'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { Prisma } from '@/generated/prisma';
import { audit, can, CAN_EDIT, CAN_PUBLISH, getCurrentUser } from '@/lib/auth';
import { AuditAction, AuditEntity } from '@/lib/constants';
import { sanitizeNullableRichHtml } from '@/lib/security/sanitize-html';
import { storeFiles, storeDocumentCover, deleteStoredFile, downloadExternalImage, mediaTypeOf } from '@/lib/uploads';
import { CopyObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { buildStorageKey, generateStorageId } from '@/lib/storage/path-builder';
import {
  toEmbedUrl,
  STATUS_LABEL,
  getMediaComposition,
  getItemCoverUrl,
  detectVideoPlatform,
  detectVideoMimeType,
  getYoutubeThumbnail,
  ITEM_CUSTOM_COVER_CAPTION,
  isDedicatedItemCoverFile,
  resolveDedicatedItemCoverFile,
  filterNonDedicatedCoverFiles,
} from '@/lib/acervo';
import { decodeFramingValue, stringifyMediaFraming } from '@/lib/media/framing';
import { ensureFirstPdfCoverForItem } from '@/lib/media/pdf-thumbnail-server';
import { StorageFolder, type StorageFolderInput } from '@/lib/storage/contracts';
import { mediaQueue } from '@/lib/queue/media-queue';
import { logger } from '@/lib/logger';
import {
  Role,
  PublishStatus,
  CollectionKind,
  DatePrecision,
  MediaType,
  OcrStatus,
} from '@/generated/prisma';
import { enqueueOcrJob } from '@/lib/queue/ocr-queue';
import {
  DATE_PERIOD_TYPE,
  type DatePeriodType,
} from '@/lib/schemas/item';

const PUBLISH_RESTRICTED_STATUSES: readonly PublishStatus[] = [
  PublishStatus.APROVADO,
  PublishStatus.PUBLICADO,
];

export interface FormState {
  error?: string;
  ok?: boolean;
}

/**
 * Toda action começa por aqui.
 *
 * A checagem do layout protege a navegação; esta protege a mutação. Sem as
 * duas, quem conhecesse o endpoint da action executaria a alteração mesmo sem
 * ver o painel — o erro clássico de bloquear apenas na interface.
 */
async function authorize(allowed: readonly Role[]) {
  const user = await getCurrentUser();
  if (!can(user, allowed)) return null;
  return user!;
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

const SLUG_ENTITY_TABLE = {
  ITEM: 'item',
  COLLECTION: 'collection',
  GROUP: 'group',
  PERSON: 'person',
} as const;

type SlugEntityTable = (typeof SLUG_ENTITY_TABLE)[keyof typeof SLUG_ENTITY_TABLE];

/** Garante slug único acrescentando sufixo numérico quando houver colisão. */
async function uniqueSlug(
  table: SlugEntityTable,
  desired: string,
  currentId?: string,
): Promise<string> {
  const base = desired || 'sem-titulo';
  let candidate = base;
  let counter = 2;

  for (;;) {
    const found =
      table === SLUG_ENTITY_TABLE.ITEM
        ? await prisma.item.findUnique({ where: { slug: candidate }, select: { id: true } })
        : table === SLUG_ENTITY_TABLE.COLLECTION
          ? await prisma.collection.findUnique({ where: { slug: candidate }, select: { id: true } })
          : table === SLUG_ENTITY_TABLE.PERSON
            ? await prisma.person.findUnique({ where: { slug: candidate }, select: { id: true } })
            : await prisma.group.findUnique({ where: { slug: candidate }, select: { id: true } });

    if (!found || found.id === currentId) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

function text(form: FormData, key: string): string | null {
  const value = String(form.get(key) ?? '').trim();
  return value.length > 0 ? value : null;
}

/**
 * Data da **primeira** publicação, preservada.
 *
 * Recalcular `new Date()` a cada salvamento — que é o que este projeto fazia —
 * transforma "publicado em" em "mexido pela última vez em", e uma correção de
 * vírgula num item de 2019 o joga para o topo de qualquer lista cronológica.
 * Despublicar limpa: o registro voltou a não ser público, e guardar a data
 * antiga faria a próxima publicação parecer retroativa.
 */
function publicationDate(status: PublishStatus, current: Date | null | undefined): Date | null {
  if (status !== PublishStatus.PUBLICADO) return null;
  return current ?? new Date();
}

/* ── Itens ────────────────────────────────────────────────────────────── */

const itemSchema = z.object({
  title: z.string().min(2, 'O título precisa de pelo menos 2 caracteres.'),
  type: z.enum(MediaType),
  status: z.enum(PublishStatus),
  rights: z.string().max(1000, 'O texto de direitos autorais é muito longo.').nullable().optional(),
});

/** Meia-noite UTC: sem isso a data recua um dia em fuso negativo. */
function utcDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/**
 * Lê a datação conforme a precisão escolhida.
 *
 * Cada precisão tem seu próprio campo no formulário — pedir "dia/mês/ano" e
 * deixar o curador apagar o que não sabe produz datas half-filled que nenhuma
 * consulta consegue interpretar depois.
 */
function parseDate(form: FormData) {
  const precision = text(form, 'datePrecision');
  const empty = { datePrecision: null, dateStart: null, dateEnd: null };
  if (!precision) return empty;

  if (precision === DatePrecision.DIA) {
    const day = text(form, 'dateDay');
    return day ? { datePrecision: DatePrecision.DIA, dateStart: utcDate(day), dateEnd: null } : empty;
  }
  if (precision === DatePrecision.MES) {
    const month = text(form, 'dateMonth'); // formato AAAA-MM
    return month
      ? { datePrecision: DatePrecision.MES, dateStart: utcDate(`${month}-01`), dateEnd: null }
      : empty;
  }
  if (precision === DatePrecision.ANO) {
    const year = text(form, 'dateYear');
    return year
      ? { datePrecision: DatePrecision.ANO, dateStart: utcDate(`${year}-01-01`), dateEnd: null }
      : empty;
  }
  if (precision === DatePrecision.PERIODO) {
    const periodType =
      (text(form, 'datePeriodType') as DatePeriodType) ||
      (text(form, 'dateMonthStart') || text(form, 'dateMonthEnd')
        ? DATE_PERIOD_TYPE.MES
        : text(form, 'dateDayStart') || text(form, 'dateDayEnd')
          ? DATE_PERIOD_TYPE.DIA
          : DATE_PERIOD_TYPE.ANO);

    if (periodType === DATE_PERIOD_TYPE.DIA) {
      const from = text(form, 'dateDayStart');
      const to = text(form, 'dateDayEnd');
      if (!from) return empty;
      return {
        datePrecision: DatePrecision.PERIODO,
        dateStart: utcDate(from),
        dateEnd: to ? utcDate(to) : null,
      };
    }

    if (periodType === DATE_PERIOD_TYPE.MES) {
      const from = text(form, 'dateMonthStart');
      const to = text(form, 'dateMonthEnd');
      if (!from) return empty;
      let dateEnd: Date | null = null;
      if (to) {
        const [toYear, toMonth] = to.split('-').map((v) => parseInt(v, 10));
        // Último dia do mês em UTC (ano, mês 1-based, dia 0)
        dateEnd = new Date(Date.UTC(toYear, toMonth, 0));
      }
      return {
        datePrecision: DatePrecision.PERIODO,
        dateStart: utcDate(`${from}-01`),
        dateEnd,
      };
    }

    const from = text(form, 'dateYearStart');
    const to = text(form, 'dateYearEnd');
    if (!from) return empty;
    return {
      datePrecision: DatePrecision.PERIODO,
      dateStart: utcDate(`${from}-01-01`),
      dateEnd: to ? utcDate(`${to}-12-31`) : null,
    };
  }
  return empty;
}

/**
 * Trata o envio de capa em formulários que têm imagem principal única (Grupo, Coleção, Personalidade).
 *
 * Suporta tanto envio de arquivo binário (upload local) quanto link direto de URL de imagem externa.
 * Devolve a nova URL com diretivas de enquadramento quando um arquivo ou link foi enviado,
 * `null` quando o curador pediu remoção, e mantém a `currentUrl` quando o campo veio vazio.
 */
async function resolveCover(
  form: FormData,
  currentUrl: string | null,
  folder: StorageFolderInput = StorageFolder.GERAL,
): Promise<{ url: string | null; error?: string }> {
  const incoming = form.get('capa');
  const urlInput = (form.get('capaUrl') as string | null)?.trim() || null;
  const focalPointStr = form.get('capaFocalPoint') as string | null;
  const fitMode = (form.get('capaFitMode') as 'cover' | 'contain' | null) || 'cover';

  let focalPoint: { x: number; y: number } | undefined = undefined;
  if (focalPointStr) {
    const [x, y] = focalPointStr.split(',').map(Number);
    if (!isNaN(x) && !isNaN(y)) {
      focalPoint = { x, y };
    }
  }

  // 1. Envio de novo arquivo binário (upload local)
  if (incoming instanceof File && incoming.size > 0) {
    const { stored, rejected } = await storeFiles([incoming], folder);
    if (rejected.length > 0) {
      return { url: currentUrl, error: `Capa não aceita: ${rejected[0].reason}.` };
    }
    // A imagem anterior sai do storage se era local: capa substituída não tem mais uso.
    if (currentUrl && currentUrl.startsWith('/api/media/')) await deleteStoredFile(currentUrl);
    const preferredCover = stored[0].displayUrl ?? stored[0].thumbnailUrl ?? stored[0].url;
    const framedUrl = stringifyMediaFraming(preferredCover, focalPoint, fitMode);
    return { url: framedUrl };
  }

  // 2. Remoção explícita da capa
  if (form.get('removerCapa')) {
    if (currentUrl && currentUrl.startsWith('/api/media/')) await deleteStoredFile(currentUrl);
    return { url: null };
  }

  // 3. Link de URL externa informado
  if (urlInput) {
    let validUrl: URL;
    try {
      const withProto = /^https?:\/\//i.test(urlInput) ? urlInput : `https://${urlInput}`;
      validUrl = new URL(withProto);
      if (validUrl.protocol !== 'http:' && validUrl.protocol !== 'https:') {
        return { url: currentUrl, error: 'URL de capa inválida. Use um endereço HTTP ou HTTPS.' };
      }
    } catch {
      return { url: currentUrl, error: 'URL de capa inválida.' };
    }

    // Se já for uma URL local do bucket (/api/media/...), apenas reaplica o framing
    if (urlInput.startsWith('/api/media/')) {
      const framedUrl = stringifyMediaFraming(urlInput, focalPoint, fitMode);
      return { url: framedUrl };
    }

    // Baixa a imagem externa e grava no bucket
    const downloadedFile = await downloadExternalImage(validUrl.toString());
    if (!downloadedFile) {
      return {
        url: currentUrl,
        error: 'Não foi possível baixar a imagem da URL informada. Verifique se o link está acessível.',
      };
    }

    const { stored, rejected } = await storeFiles([downloadedFile], folder);
    if (rejected.length > 0) {
      return { url: currentUrl, error: `Capa não aceita: ${rejected[0].reason}.` };
    }

    if (currentUrl && currentUrl.startsWith('/api/media/')) await deleteStoredFile(currentUrl);
    const framedUrl = stringifyMediaFraming(stored[0].url, focalPoint, fitMode);
    return { url: framedUrl };
  }

  // 4. Se a imagem não foi trocada, mas o enquadramento foi ajustado:
  if (currentUrl && (focalPointStr || fitMode)) {
    const framedUrl = stringifyMediaFraming(currentUrl, focalPoint, fitMode);
    return { url: framedUrl };
  }

  return { url: currentUrl };
}

/** Busca apenas personalidades que já existem no banco (sem criar novas automaticamente). */
async function findExistingPeople(names: string[]) {
  if (names.length === 0) return [];
  const cleanNames = names.map((n) => n.trim()).filter(Boolean);

  const allPersons = await prisma.person.findMany();
  return allPersons.filter((p) => {
    const pSlug = slugify(p.name);
    const pNameLower = p.name.trim().toLowerCase();
    return cleanNames.some(
      (name) =>
        slugify(name) === pSlug ||
        slugify(name) === p.slug ||
        name.trim().toLowerCase() === pNameLower,
    );
  });
}

export async function saveItem(_state: FormState, form: FormData): Promise<FormState> {
  const user = await authorize(CAN_EDIT);
  if (!user) return { error: 'Você não tem permissão para editar o acervo.' };

  const parsed = itemSchema.safeParse({
    title: String(form.get('title') ?? '').trim(),
    type: form.get('type'),
    status: form.get('status'),
    rights: text(form, 'rights'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { title, type, status, rights } = parsed.data;

  // Publicar é decisão de curadoria, não de quem cataloga.
  if (PUBLISH_RESTRICTED_STATUSES.includes(status) && !can(user, CAN_PUBLISH)) {
    return { error: 'Seu papel permite editar, mas não aprovar ou publicar.' };
  }

  // Converte e valida links de vídeo (YouTube, Vimeo, IPTVMax ou URLs de incorporação válidas)
  const embedRaw = text(form, 'embedUrl');
  const embedUrl = embedRaw ? toEmbedUrl(embedRaw) : null;
  if (embedRaw && !embedUrl) {
    return { error: 'Link de vídeo não reconhecido. Use um endereço do YouTube, Vimeo, IPTVMax ou link de incorporação válido.' };
  }

  const eventName = text(form, 'event');
  const event = eventName
    ? await prisma.event.upsert({
        where: { slug: slugify(eventName) },
        update: {},
        create: { slug: slugify(eventName), name: eventName },
      })
    : null;

  const id = text(form, 'id');
  const slug = await uniqueSlug(SLUG_ENTITY_TABLE.ITEM, slugify(text(form, 'slug') ?? title), id ?? undefined);

  // Lido antes de montar `data`: a data da primeira publicação vem daqui.
  const before = id ? await prisma.item.findUnique({ where: { id } }) : null;

  const rawPeople = text(form, 'people');
  const peopleNames = (rawPeople ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);

  const data = {
    slug,
    title,
    description: sanitizeNullableRichHtml(text(form, 'description')),
    type,
    embedUrl,
    ...parseDate(form),
    rights: rights ?? null,
    locationCountry: text(form, 'locationCountry'),
    locationState: text(form, 'locationState'),
    locationCity: text(form, 'locationCity'),
    eventId: event?.id ?? null,
    peopleText: rawPeople,
    status,
    publishedAt: publicationDate(status, before?.publishedAt),
  };

  // Pessoas, evento e localização entram no índice de busca
  const searchText = [
    ...peopleNames,
    eventName,
    data.locationCity,
    data.locationState,
    data.locationCountry,
  ]
    .filter(Boolean)
    .join(' ');

  let saved = id
    ? await prisma.item.update({ where: { id }, data: { ...data, searchText } })
    : await prisma.item.create({ data: { ...data, searchText } });

  /* ── Vínculos ── */

  const collectionIds = [...new Set(form.getAll('collectionIds').map(String).filter(Boolean))];
  const previousCollectionLinks = id
    ? await prisma.collectionOnItem.findMany({
        where: { itemId: saved.id },
        select: { collectionId: true },
      })
    : [];
  const existingCollectionSet = new Set(previousCollectionLinks.map((l) => l.collectionId));

  await prisma.collectionOnItem.deleteMany({
    where: { itemId: saved.id, collectionId: { notIn: collectionIds.length ? collectionIds : ['—'] } },
  });
  for (const collectionId of collectionIds) {
    let nextPosition = 0;
    if (!existingCollectionSet.has(collectionId)) {
      const lastInCollection = await prisma.collectionOnItem.findFirst({
        where: { collectionId },
        orderBy: { position: 'desc' },
        select: { position: true },
      });
      nextPosition = (lastInCollection?.position ?? -1) + 1;
    }
    await prisma.collectionOnItem.upsert({
      where: { itemId_collectionId: { itemId: saved.id, collectionId } },
      // Preserva a ordem curatorial já definida na tela da coleção ao editar o item.
      update: {},
      create: { itemId: saved.id, collectionId, position: nextPosition },
    });
  }

  const groupIds = [...new Set(form.getAll('groupIds').map(String).filter(Boolean))];
  const previousGroupLinks = id
    ? await prisma.groupOnItem.findMany({
        where: { itemId: saved.id },
        select: { groupId: true },
      })
    : [];
  const existingGroupSet = new Set(previousGroupLinks.map((l) => l.groupId));

  await prisma.groupOnItem.deleteMany({
    where: { itemId: saved.id, groupId: { notIn: groupIds.length ? groupIds : ['—'] } },
  });
  for (const groupId of groupIds) {
    let nextPosition = 0;
    if (!existingGroupSet.has(groupId)) {
      const lastInGroup = await prisma.groupOnItem.findFirst({
        where: { groupId },
        orderBy: { position: 'desc' },
        select: { position: true },
      });
      nextPosition = (lastInGroup?.position ?? -1) + 1;
    }
    await prisma.groupOnItem.upsert({
      where: { groupId_itemId: { groupId, itemId: saved.id } },
      // Preserva a ordem curatorial já definida na tela do agrupamento ao editar o item.
      update: {},
      create: { groupId, itemId: saved.id, position: nextPosition },
    });
  }

  // Vincula apenas personalidades que já existem no banco (sem criar novas)
  const existingPeople = await findExistingPeople(peopleNames);
  await prisma.personOnItem.deleteMany({ where: { itemId: saved.id } });
  if (existingPeople.length > 0) {
    await prisma.personOnItem.createMany({
      data: existingPeople.map((person) => ({ itemId: saved.id, personId: person.id })),
    });
  }

  /* ── Mídia ── */

  // Remoções primeiro: liberar espaço antes de gravar o que chegou.
  const toRemove = form.getAll('removerArquivo').map(String).filter(Boolean);
  if (toRemove.length > 0) {
    const files = await prisma.mediaFile.findMany({
      where: { id: { in: toRemove }, itemId: saved.id },
    });
    await prisma.mediaFile.deleteMany({ where: { id: { in: files.map((f) => f.id) } } });
    const urlsToDelete = files.flatMap((f) => [f.url, f.thumbnailUrl].filter(Boolean) as string[]);
    await Promise.allSettled(urlsToDelete.map((url) => deleteStoredFile(url)));
  }

  const incoming = form.getAll('arquivos').filter((entry): entry is File => entry instanceof File);
  const { stored, rejected } = await storeFiles(incoming, 'acervos');

  const tempToCreatedMediaIdMap = new Map<string, string>();

  if (stored.length > 0) {
    const last = await prisma.mediaFile.findFirst({
      where: { itemId: saved.id },
      orderBy: { position: 'desc' },
      select: { position: true },
    });
    let position = (last?.position ?? -1) + 1;

    // Uma legenda e enquadramento por arquivo escolhido, na ordem do FileDrop.
    const captions = form.getAll('captions').map(String);
    const framings = form.getAll('framing').map(String);

    // Processar capas de imagem atribuídas a novos documentos enviados
    for (let i = 0; i < stored.length; i++) {
      const coverFile = form.get(`capaNovoArquivo:${i}`);
      if (coverFile instanceof File && coverFile.size > 0 && stored[i]) {
        const { stored: uploadedCover } = await storeDocumentCover(
          coverFile,
          stored[i].fileId,
          'acervos',
          saved.createdAt,
        );
        if (uploadedCover) {
          stored[i].thumbnailUrl = uploadedCover.thumbnailUrl ?? uploadedCover.url;
        }
      }
    }

    await prisma.mediaFile.createMany({
      data: stored.map((file) => {
        const framingStr = framings[file.index] || '';
        const { focalPoint, fitMode } = decodeFramingValue(framingStr);
        const url = stringifyMediaFraming(file.url, focalPoint, fitMode);
        const thumbnailUrl = file.thumbnailUrl
          ? stringifyMediaFraming(file.thumbnailUrl, focalPoint, fitMode)
          : file.mediaType === MediaType.IMAGEM
          ? stringifyMediaFraming(file.url, focalPoint, fitMode)
          : null;

        return {
          id: file.fileId,
          itemId: saved.id,
          url,
          thumbnailUrl,
          fileName: file.fileName,
          originalName: file.originalName,
          mimeType: file.mimeType,
          sizeBytes: file.sizeBytes,
          checksum: file.checksum,
          position: position++,
          caption: captions[file.index]?.trim() || null,
        };
      }),
    });

    // Enfileira jobs de OCR para extração atômica de texto das mídias enviadas
    for (const file of stored) {
      tempToCreatedMediaIdMap.set(`novo:${file.index}`, file.fileId);
      const isDocOrImg = file.mimeType.includes('pdf') || file.mimeType.startsWith('image/');
      if (isDocOrImg) {
        enqueueOcrJob(file.fileId).catch((err) => {
          logger.error({ err, fileId: file.fileId }, 'Falha ao enfileirar job de OCR');
        });
      }
    }

    // Preserva a escolha do curador para LIVRO ou MULTIMIDIA (ex.: um livro é composto
    // por PDF/imagens; um acervo multimídia reúne formatos heterogêneos).
    // Caso contrário, avalia a composição geral: se houver formatos mistos, classifica como MULTIMIDIA.
    const explicitType = form.get('type') as string | null;
    const isCuratorProtected = explicitType === MediaType.LIVRO || explicitType === MediaType.MULTIMIDIA;

    if (!isCuratorProtected) {
      const rawCurrentFiles = await prisma.mediaFile.findMany({
        where: { itemId: saved.id },
        orderBy: { position: 'asc' },
        select: { id: true, mimeType: true, fileName: true, originalName: true, caption: true, url: true, thumbnailUrl: true },
      });
      const currentFiles = filterNonDedicatedCoverFiles({ embedUrl: saved.embedUrl, files: rawCurrentFiles });
      const existingUrls = new Set(currentFiles.map((f) => f.url));
      const allFiles = [
        ...(saved.embedUrl
          ? [
              {
                mimeType: detectVideoMimeType(saved.embedUrl),
                fileName: 'video-principal',
                url: saved.embedUrl,
              },
            ]
          : []),
        ...currentFiles,
        ...stored
          .filter((s) => !existingUrls.has(s.url))
          .map((s) => ({ mimeType: s.mimeType, fileName: s.fileName, url: s.url })),
      ];
      const composition = getMediaComposition(allFiles);

      if (composition.isMixed) {
        if (saved.type !== 'MULTIMIDIA') {
          saved = await prisma.item.update({ where: { id: saved.id }, data: { type: 'MULTIMIDIA' } });
        }
      } else if (composition.typesPresent.length === 1 && composition.typesPresent[0] !== saved.type) {
        saved = await prisma.item.update({ where: { id: saved.id }, data: { type: composition.typesPresent[0] } });
      }
    }
  }

  /* ── Staged Uploads (vídeos e arquivos grandes enviados direto ao S3 via pre-signed URL) ── */

  const stagedEntries = form.getAll('stagedUpload').map(String).filter(Boolean);
  if (stagedEntries.length > 0) {
    const last = await prisma.mediaFile.findFirst({
      where: { itemId: saved.id },
      orderBy: { position: 'desc' },
      select: { position: true },
    });
    let position = (last?.position ?? -1) + 1;

    for (const entry of stagedEntries) {
      let parsed: {
        tempId?: string;
        fileKey: string;
        fileName: string;
        fileType: string;
        fileSize: number;
        caption?: string;
        index?: number;
      };
      try {
        parsed = JSON.parse(entry);
      } catch {
        continue; // Entrada inválida, ignorar silenciosamente
      }

      // Validar que a chave está no staging area
      if (!parsed.fileKey?.startsWith('uploads/tmp/')) continue;

      const fileId = generateStorageId();
      const inferredType = mediaTypeOf(parsed.fileType);
      if (!inferredType) continue;

      // Construir caminho definitivo
      const ext = parsed.fileName.includes('.') ? parsed.fileName.split('.').pop() : 'bin';
      const definitiveKey = buildStorageKey('acervos', {
        fileId,
        originalName: parsed.fileName,
        date: saved.createdAt,
        ext,
      });

      // Mover do staging para o caminho definitivo via Copy + Delete
      try {
        await s3Client.send(new CopyObjectCommand({
          Bucket: BUCKET_NAME,
          CopySource: encodeURI(`${BUCKET_NAME}/${parsed.fileKey}`),
          Key: definitiveKey,
          ContentType: parsed.fileType,
        }));

        await s3Client.send(new DeleteObjectCommand({
          Bucket: BUCKET_NAME,
          Key: parsed.fileKey,
        }));
      } catch (s3Err) {
        logger.error({ error: s3Err, fileKey: parsed.fileKey }, 'Falha ao mover staged upload');
        continue;
      }

      // Processar capa de documento se enviada
      let coverThumbnailUrl: string | null = null;
      if (parsed.index !== undefined) {
        const coverFile = form.get(`capaNovoArquivo:${parsed.index}`);
        if (coverFile instanceof File && coverFile.size > 0) {
          const { stored: uploadedCover } = await storeDocumentCover(
            coverFile,
            fileId,
            'acervos',
            saved.createdAt,
          );
          if (uploadedCover) {
            coverThumbnailUrl = uploadedCover.thumbnailUrl ?? uploadedCover.url;
          }
        }
      }

      const url = `/api/media/${definitiveKey}`;

      await prisma.mediaFile.create({
        data: {
          id: fileId,
          itemId: saved.id,
          url,
          thumbnailUrl: coverThumbnailUrl,
          fileName: parsed.fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_'),
          originalName: parsed.fileName,
          mimeType: parsed.fileType,
          sizeBytes: parsed.fileSize,
          checksum: null,
          position: position++,
          caption: parsed.caption?.trim() || null,
        },
      });
      if (parsed.tempId) {
        tempToCreatedMediaIdMap.set(`staged:${parsed.tempId}`, fileId);
      }

      if (parsed.fileType.includes('pdf') || parsed.fileType.startsWith('image/')) {
        enqueueOcrJob(fileId).catch((err) => {
          logger.error({ err, fileId }, 'Falha ao enfileirar job de OCR');
        });
      }

      if (inferredType === MediaType.IMAGEM && !coverThumbnailUrl) {
        mediaQueue.enqueue({
          mediaFileId: fileId,
          originalKey: definitiveKey,
          folderCategory: StorageFolder.ACERVOS,
          mimeType: parsed.fileType,
          originalName: parsed.fileName,
          sizeBytes: parsed.fileSize,
        });
      }

      // Atualizar tipo apenas se curador não escolheu LIVRO ou MULTIMIDIA
      if (saved.type !== MediaType.LIVRO && saved.type !== MediaType.MULTIMIDIA) {
        const rawCurrentFiles = await prisma.mediaFile.findMany({
          where: { itemId: saved.id },
          orderBy: { position: 'asc' },
          select: { id: true, mimeType: true, fileName: true, originalName: true, caption: true, url: true, thumbnailUrl: true },
        });
        const currentFiles = filterNonDedicatedCoverFiles({ embedUrl: saved.embedUrl, files: rawCurrentFiles });
        const existingUrls = new Set(currentFiles.map((f) => f.url));
        const allFiles = [
          ...(saved.embedUrl
            ? [
                {
                  mimeType: detectVideoMimeType(saved.embedUrl),
                  fileName: 'video-principal',
                  url: saved.embedUrl,
                },
              ]
            : []),
          ...currentFiles,
          ...(existingUrls.has(url) ? [] : [{ mimeType: parsed.fileType, fileName: parsed.fileName, url }]),
        ];
        const composition = getMediaComposition(allFiles);
        if (composition.isMixed) {
          saved = await prisma.item.update({ where: { id: saved.id }, data: { type: MediaType.MULTIMIDIA } });
        } else if (composition.typesPresent.length === 1 && composition.typesPresent[0] !== saved.type) {
          saved = await prisma.item.update({ where: { id: saved.id }, data: { type: composition.typesPresent[0] } });
        }
      }
    }
  }

  /* ── Vídeos e Transmissões Externas (YouTube, Vimeo, IPTVMax via URL) ── */
  const externalMediaJsonStr = text(form, 'externalMediaJson');

  if (externalMediaJsonStr) {
    let externalEntries: Array<{
      tempId?: string;
      url: string;
      caption?: string | null;
      thumbnailUrl?: string | null;
      mimeType?: string | null;
    }> = [];
    try {
      externalEntries = JSON.parse(externalMediaJsonStr);
    } catch {
      externalEntries = [];
    }

    if (Array.isArray(externalEntries) && externalEntries.length > 0) {
      const last = await prisma.mediaFile.findFirst({
        where: { itemId: saved.id },
        orderBy: { position: 'desc' },
        select: { position: true },
      });
      let position = (last?.position ?? -1) + 1;

      for (const entry of externalEntries) {
        if (!entry.url) continue;
        const validEmbed = toEmbedUrl(entry.url);
        if (!validEmbed) continue;

        const detected = detectVideoPlatform(entry.url);
        const mimeType = entry.mimeType || detectVideoMimeType(entry.url);
        const autoThumb =
          entry.url.includes('youtube') || entry.url.includes('youtu.be')
            ? getYoutubeThumbnail(entry.url)
            : null;
        const finalThumb = entry.thumbnailUrl || autoThumb;

        const fileId = generateStorageId();
        const created = await prisma.mediaFile.create({
          data: {
            id: fileId,
            itemId: saved.id,
            url: entry.url.trim(),
            thumbnailUrl: finalThumb,
            fileName: `video-${Date.now()}`,
            originalName: entry.caption || `Vídeo (${detected?.label ?? 'Externo'})`,
            mimeType,
            sizeBytes: null,
            checksum: null,
            position: position++,
            caption: entry.caption?.trim() || null,
            ocrStatus: OcrStatus.NAO_APLICAVEL,
          },
        });

        if (entry.tempId) {
          tempToCreatedMediaIdMap.set(entry.tempId, created.id);
        }
      }

      // Reavalia composição para classificar como VIDEO ou MULTIMIDIA
      const explicitType = form.get('type') as string | null;
      if (saved.type !== MediaType.LIVRO && saved.type !== MediaType.MULTIMIDIA && explicitType !== MediaType.LIVRO) {
        const rawCurrentFiles = await prisma.mediaFile.findMany({
          where: { itemId: saved.id },
          orderBy: { position: 'asc' },
          select: { id: true, mimeType: true, fileName: true, originalName: true, caption: true, url: true, thumbnailUrl: true },
        });
        const currentFiles = filterNonDedicatedCoverFiles({ embedUrl: saved.embedUrl, files: rawCurrentFiles });
        const composition = getMediaComposition([
          ...(saved.embedUrl
            ? [
                {
                  mimeType: detectVideoMimeType(saved.embedUrl),
                  fileName: 'video-principal',
                  url: saved.embedUrl,
                },
              ]
            : []),
          ...currentFiles,
        ]);
        if (composition.isMixed) {
          saved = await prisma.item.update({ where: { id: saved.id }, data: { type: MediaType.MULTIMIDIA } });
        } else if (composition.typesPresent.length === 1 && composition.typesPresent[0] !== saved.type) {
          saved = await prisma.item.update({ where: { id: saved.id }, data: { type: composition.typesPresent[0] } });
        }
      }
    }
  }

  // Reconcilia o tipo quando há embedUrl sem novos uploads nesta submissão (ou após remoção de anexos)
  if (
    stored.length === 0 &&
    stagedEntries.length === 0 &&
    (Boolean(saved.embedUrl) || toRemove.length > 0)
  ) {
    const explicitType = form.get('type') as string | null;
    if (explicitType !== MediaType.LIVRO && explicitType !== MediaType.MULTIMIDIA) {
      const rawCurrentFiles = await prisma.mediaFile.findMany({
        where: { itemId: saved.id },
        orderBy: { position: 'asc' },
        select: { id: true, mimeType: true, fileName: true, originalName: true, caption: true, url: true, thumbnailUrl: true },
      });
      const currentFiles = filterNonDedicatedCoverFiles({ embedUrl: saved.embedUrl, files: rawCurrentFiles });
      const composition = getMediaComposition([
        ...(saved.embedUrl
          ? [
              {
                mimeType: detectVideoMimeType(saved.embedUrl),
                fileName: 'video-principal',
                url: saved.embedUrl,
              },
            ]
          : []),
        ...currentFiles,
      ]);
      if (composition.isMixed && saved.type !== MediaType.MULTIMIDIA) {
        saved = await prisma.item.update({ where: { id: saved.id }, data: { type: MediaType.MULTIMIDIA } });
      } else if (!composition.isMixed && composition.typesPresent.length === 1 && composition.typesPresent[0] !== saved.type) {
        saved = await prisma.item.update({ where: { id: saved.id }, data: { type: composition.typesPresent[0] } });
      }
    }
  }

  /* ── Legendas e Enquadramentos dos arquivos já enviados ── */

  // O campo se chama `legenda:<id>`, então não há lista paralela para
  // desalinhar: cada valor já vem sabendo a que arquivo pertence.
  const editedCaptions = new Map<string, string | null>();
  const editedFramings = new Map<string, { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' }>();

  for (const [key, value] of form.entries()) {
    if (key.startsWith('legenda:')) {
      const trimmed = String(value).trim();
      editedCaptions.set(key.slice('legenda:'.length), trimmed || null);
    } else if (key.startsWith('enquadramento:')) {
      const trimmed = String(value).trim();
      if (trimmed) {
        editedFramings.set(key.slice('enquadramento:'.length), decodeFramingValue(trimmed));
      }
    }
  }

  if (editedCaptions.size > 0) {
    await Promise.all(
      [...editedCaptions].map(([fileId, caption]) =>
        prisma.mediaFile.updateMany({
          where: { id: fileId, itemId: saved.id },
          data: { caption },
        }),
      ),
    );
  }

  if (editedFramings.size > 0) {
    const existingFiles = await prisma.mediaFile.findMany({
      where: { id: { in: [...editedFramings.keys()] }, itemId: saved.id },
      select: { id: true, url: true, thumbnailUrl: true },
    });

    await Promise.all(
      existingFiles.map((file) => {
        const framing = editedFramings.get(file.id);
        if (!framing) return null;
        const newUrl = stringifyMediaFraming(file.url, framing.focalPoint, framing.fitMode);
        const newThumb = file.thumbnailUrl
          ? stringifyMediaFraming(file.thumbnailUrl, framing.focalPoint, framing.fitMode)
          : null;

        return prisma.mediaFile.update({
          where: { id: file.id },
          data: { url: newUrl, thumbnailUrl: newThumb },
        });
      }),
    );
  }

  /* ── Capas personalizadas para documentos existentes (PDF, etc.) ── */
  const docCoversByFileId = new Map<string, File>();
  for (const [key, value] of form.entries()) {
    if (key.startsWith('capaDocumento:') && value instanceof File && value.size > 0) {
      docCoversByFileId.set(key.slice('capaDocumento:'.length), value);
    }
  }
  for (const [fileId, value] of docCoversByFileId.entries()) {
    const existingFile = await prisma.mediaFile.findUnique({
      where: { id: fileId },
      include: { item: { select: { createdAt: true } } },
    });
    const { stored: storedCover } = await storeDocumentCover(
      value,
      fileId,
      'acervos',
      existingFile?.item?.createdAt || new Date(),
    );
    if (storedCover) {
      const coverThumbUrl = storedCover.thumbnailUrl ?? storedCover.url;
      await prisma.mediaFile.updateMany({
        where: { id: fileId, itemId: saved.id },
        data: { thumbnailUrl: coverThumbUrl },
      });
    }
  }

  const removedDocCovers = form.getAll('removerCapaDocumento').map(String).filter(Boolean);
  if (removedDocCovers.length > 0) {
    const files = await prisma.mediaFile.findMany({
      where: { id: { in: removedDocCovers }, itemId: saved.id },
      select: { id: true, thumbnailUrl: true },
    });
    await prisma.mediaFile.updateMany({
      where: { id: { in: removedDocCovers }, itemId: saved.id },
      data: { thumbnailUrl: null },
    });
    for (const f of files) {
      if (f.thumbnailUrl) await deleteStoredFile(f.thumbnailUrl);
    }
  }

  /* ── Capa Dedicada do Item (Upload de Arquivo Local OU Link de URL Externa) ── */
  const incomingCoverFile = form.get('capa');
  const hasUploadedCoverFile = incomingCoverFile instanceof File && incomingCoverFile.size > 0;
  const itemCapaUrl = text(form, 'capaUrl');
  const removerCapaUrl = Boolean(form.get('removerCapaUrl') || form.get('removerCapa'));
  const itemCapaFocalPointStr = form.get('capaFocalPoint') as string | null;
  const itemCapaFitMode = (form.get('capaFitMode') as 'cover' | 'contain' | null) || 'cover';

  let itemFocalPoint: { x: number; y: number } | undefined = undefined;
  if (itemCapaFocalPointStr) {
    const [x, y] = itemCapaFocalPointStr.split(',').map(Number);
    if (!isNaN(x) && !isNaN(y)) {
      itemFocalPoint = { x, y };
    }
  }

  const existingItemFilesForCover = await prisma.mediaFile.findMany({
    where: { itemId: saved.id },
    orderBy: { position: 'asc' },
  });
  const explicitDedicatedCovers = existingItemFilesForCover.filter((f) => isDedicatedItemCoverFile(f));
  const legacyResolvedCover =
    explicitDedicatedCovers.length === 0
      ? resolveDedicatedItemCoverFile({ embedUrl: saved.embedUrl, files: existingItemFilesForCover })
      : null;
  const existingDedicatedCovers = legacyResolvedCover
    ? [legacyResolvedCover]
    : explicitDedicatedCovers;

  const upsertDedicatedItemCover = async (payload: {
    url: string;
    thumbnailUrl: string | null;
    fileName: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    checksum: string | null;
  }): Promise<void> => {
    const framedCoverUrl = stringifyMediaFraming(payload.url, itemFocalPoint, itemCapaFitMode);
    const framedThumbUrl = stringifyMediaFraming(
      payload.thumbnailUrl || payload.url,
      itemFocalPoint,
      itemCapaFitMode,
    );

    const primaryExistingCover = existingDedicatedCovers[0];
    if (primaryExistingCover) {
      if (primaryExistingCover.url !== framedCoverUrl) {
        if (primaryExistingCover.url.startsWith('/api/media/')) {
          await deleteStoredFile(primaryExistingCover.url);
        }
        if (
          primaryExistingCover.thumbnailUrl &&
          primaryExistingCover.thumbnailUrl !== primaryExistingCover.url &&
          primaryExistingCover.thumbnailUrl.startsWith('/api/media/')
        ) {
          await deleteStoredFile(primaryExistingCover.thumbnailUrl);
        }
      }

      await prisma.mediaFile.update({
        where: { id: primaryExistingCover.id },
        data: {
          url: framedCoverUrl,
          thumbnailUrl: framedThumbUrl,
          fileName: payload.fileName,
          originalName: payload.originalName,
          mimeType: payload.mimeType,
          sizeBytes: payload.sizeBytes,
          checksum: payload.checksum,
          position: 0,
          caption: ITEM_CUSTOM_COVER_CAPTION,
        },
      });
    } else {
      await prisma.mediaFile.updateMany({
        where: { itemId: saved.id },
        data: { position: { increment: 1 } },
      });

      await prisma.mediaFile.create({
        data: {
          itemId: saved.id,
          url: framedCoverUrl,
          thumbnailUrl: framedThumbUrl,
          fileName: payload.fileName,
          originalName: payload.originalName,
          mimeType: payload.mimeType,
          sizeBytes: payload.sizeBytes,
          checksum: payload.checksum,
          position: 0,
          caption: ITEM_CUSTOM_COVER_CAPTION,
        },
      });
    }
  };

  if (hasUploadedCoverFile) {
    const { stored: storedCover, rejected: coverRejected } = await storeFiles([incomingCoverFile], 'acervos');
    if (coverRejected.length > 0) {
      return { error: `Capa não aceita: ${coverRejected[0].reason}.` };
    }
    if (storedCover.length > 0) {
      const uploaded = storedCover[0];
      await upsertDedicatedItemCover({
        url: uploaded.url,
        thumbnailUrl: uploaded.thumbnailUrl ?? uploaded.url,
        fileName: uploaded.fileName,
        originalName: uploaded.originalName,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        checksum: uploaded.checksum,
      });
    }
  } else if (removerCapaUrl) {
    if (existingDedicatedCovers.length > 0) {
      await prisma.mediaFile.deleteMany({
        where: { id: { in: existingDedicatedCovers.map((f) => f.id) } },
      });
      for (const f of existingDedicatedCovers) {
        if (f.url.startsWith('/api/media/')) await deleteStoredFile(f.url);
        if (f.thumbnailUrl && f.thumbnailUrl.startsWith('/api/media/')) await deleteStoredFile(f.thumbnailUrl);
      }
    }
  } else if (itemCapaUrl) {
    if (
      itemCapaUrl.startsWith('/api/media/') ||
      itemCapaUrl.startsWith('/api/uploads/') ||
      itemCapaUrl.startsWith('/uploads/')
    ) {
      const matchingExisting = existingDedicatedCovers[0];
      if (matchingExisting) {
        const framedCoverUrl = stringifyMediaFraming(itemCapaUrl, itemFocalPoint, itemCapaFitMode);
        const framedThumbUrl = stringifyMediaFraming(
          matchingExisting.thumbnailUrl || itemCapaUrl,
          itemFocalPoint,
          itemCapaFitMode,
        );
        await prisma.mediaFile.update({
          where: { id: matchingExisting.id },
          data: {
            url: framedCoverUrl,
            thumbnailUrl: framedThumbUrl,
            caption: ITEM_CUSTOM_COVER_CAPTION,
          },
        });
      } else {
        await upsertDedicatedItemCover({
          url: itemCapaUrl,
          thumbnailUrl: itemCapaUrl,
          fileName: 'cover-external',
          originalName: 'Capa da Imagem',
          mimeType: 'image/jpeg',
          sizeBytes: 0,
          checksum: null,
        });
      }
    } else {
      let validUrl: URL | null = null;
      try {
        const withProto = /^https?:\/\//i.test(itemCapaUrl) ? itemCapaUrl : `https://${itemCapaUrl}`;
        const parsedUrl = new URL(withProto);
        if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') {
          validUrl = parsedUrl;
        }
      } catch {
        validUrl = null;
      }

      if (validUrl) {
        let finalCoverUrl = itemCapaUrl;
        let finalFileName = 'cover-external';
        let finalOriginalName = 'Capa da Imagem';
        let finalMimeType = 'image/jpeg';
        let finalSizeBytes = 0;
        let finalChecksum: string | null = null;
        let finalThumbUrl: string | null = null;

        const downloadedFile = await downloadExternalImage(validUrl.toString());
        if (downloadedFile) {
          const { stored: storedCover } = await storeFiles([downloadedFile], 'acervos');
          if (storedCover.length > 0) {
            finalCoverUrl = storedCover[0].url;
            finalFileName = storedCover[0].fileName;
            finalOriginalName = storedCover[0].originalName;
            finalMimeType = storedCover[0].mimeType;
            finalSizeBytes = storedCover[0].sizeBytes;
            finalChecksum = storedCover[0].checksum;
            finalThumbUrl = storedCover[0].thumbnailUrl ?? storedCover[0].url;
          }
        }

        await upsertDedicatedItemCover({
          url: finalCoverUrl,
          thumbnailUrl: finalThumbUrl,
          fileName: finalFileName,
          originalName: finalOriginalName,
          mimeType: finalMimeType,
          sizeBytes: finalSizeBytes,
          checksum: finalChecksum,
        });
      }
    }
  } else if (existingDedicatedCovers.length > 0 && (itemCapaFocalPointStr || itemCapaFitMode)) {
    const currentDedicated = existingDedicatedCovers[0];
    const framedCoverUrl = stringifyMediaFraming(currentDedicated.url, itemFocalPoint, itemCapaFitMode);
    const framedThumbUrl = currentDedicated.thumbnailUrl
      ? stringifyMediaFraming(currentDedicated.thumbnailUrl, itemFocalPoint, itemCapaFitMode)
      : framedCoverUrl;
    await prisma.mediaFile.update({
      where: { id: currentDedicated.id },
      data: {
        url: framedCoverUrl,
        thumbnailUrl: framedThumbUrl,
        caption: ITEM_CUSTOM_COVER_CAPTION,
      },
    });
  }

  /* ── Ordem dos arquivos e Definição de Capa ── */

  // Capa do item: o acervo público usa sempre o primeiro arquivo, então
  // "definir como capa" é reordenar para a primeira posição.
  const rawCoverFileId = text(form, 'capaArquivo');
  const coverFileId =
    rawCoverFileId && tempToCreatedMediaIdMap.has(rawCoverFileId)
      ? tempToCreatedMediaIdMap.get(rawCoverFileId)!
      : rawCoverFileId;

  const rawRequestedOrder = (text(form, 'ordemArquivos') ?? '').split(',').filter(Boolean);
  const requestedOrder = rawRequestedOrder.map((id) => tempToCreatedMediaIdMap.get(id) || id);

  let newlyUploadedCoverId: string | null = null;
  if (coverFileId?.startsWith('novo:')) {
    const newIndex = parseInt(coverFileId.slice('novo:'.length), 10);
    const allFiles = await prisma.mediaFile.findMany({
      where: { itemId: saved.id },
      orderBy: { position: 'asc' },
      select: { id: true },
    });
    if (!isNaN(newIndex) && allFiles[newIndex]) {
      newlyUploadedCoverId = allFiles[newIndex].id;
    }
  }

  const effectiveCoverId = newlyUploadedCoverId ?? (coverFileId && !coverFileId.startsWith('novo:') ? coverFileId : null);

  if (effectiveCoverId || requestedOrder.length > 0) {
    const remaining = await prisma.mediaFile.findMany({
      where: { itemId: saved.id },
      orderBy: { position: 'asc' },
      select: { id: true, url: true, thumbnailUrl: true, mimeType: true, fileName: true, originalName: true, caption: true },
    });
    const present = new Set(remaining.map((file) => file.id));
    const resolvedDedicated = resolveDedicatedItemCoverFile({ embedUrl: saved.embedUrl, files: remaining });
    const dedicatedCoverIds = remaining
      .filter((file) => isDedicatedItemCoverFile(file) || file.id === resolvedDedicated?.id)
      .map((file) => file.id);
    const dedicatedSet = new Set(dedicatedCoverIds);

    // A ordem pedida manda sobre os anexos da galeria, mantendo capas dedicadas fixadas na posição 0
    // (a menos que o curador tenha escolhido explicitamente um anexo da galeria como capa principal).
    const gallerySorted = [
      ...requestedOrder.filter((id) => present.has(id) && !dedicatedSet.has(id)),
      ...remaining
        .map((file) => file.id)
        .filter((id) => !requestedOrder.includes(id) && !dedicatedSet.has(id)),
    ];

    const ordered = effectiveCoverId
      ? [
          ...gallerySorted.filter((id) => id === effectiveCoverId),
          ...dedicatedCoverIds,
          ...gallerySorted.filter((id) => id !== effectiveCoverId),
        ]
      : [...dedicatedCoverIds, ...gallerySorted];

    await prisma.$transaction(
      ordered.map((fileId, index) =>
        prisma.mediaFile.update({ where: { id: fileId }, data: { position: index } }),
      ),
    );
  }

  // Se o 1º arquivo do item for um PDF sem capa (e o curador não pediu para remover a capa),
  // gera automaticamente a capa a partir da 1ª página do PDF sem alterar a ordem.
  await ensureFirstPdfCoverForItem(saved.id, saved.createdAt, new Set(removedDocCovers));

  await audit({
    userId: user.id,
    action: id ? AuditAction.ITEM_ATUALIZADO : AuditAction.ITEM_CRIADO,
    entity: AuditEntity.Item,
    entityId: saved.id,
    before,
    after: saved,
  });

  revalidatePath('/admin/itens');
  revalidatePath(`/admin/itens/${saved.id}`);
  revalidatePath('/');
  revalidatePath(`/item/${saved.slug}`);
  if (before && before.slug !== saved.slug) {
    revalidatePath(`/item/${before.slug}`);
  }

  const affectedCollectionIds = [...new Set([...previousCollectionLinks.map((l) => l.collectionId), ...collectionIds])];
  if (affectedCollectionIds.length > 0) {
    const affectedCollections = await prisma.collection.findMany({
      where: { id: { in: affectedCollectionIds } },
      select: { id: true, slug: true },
    });
    for (const col of affectedCollections) {
      revalidatePath(`/admin/colecoes/${col.id}`);
      revalidatePath(`/c/${col.slug}`);
    }
  }

  const affectedGroupIds = [...new Set([...previousGroupLinks.map((l) => l.groupId), ...groupIds])];
  if (affectedGroupIds.length > 0) {
    const affectedGroups = await prisma.group.findMany({
      where: { id: { in: affectedGroupIds } },
      select: { id: true, slug: true },
    });
    for (const grp of affectedGroups) {
      revalidatePath(`/admin/grupos/${grp.id}`);
      revalidatePath(`/g/${grp.slug}`);
    }
  }

  // Um envio parcialmente inválido não pode sair silencioso: o curador precisa
  // saber exatamente qual arquivo ficou de fora e por quê.
  if (rejected.length > 0) {
    const detalhe = rejected.map((r) => `${r.fileName} (${r.reason})`).join('; ');
    redirect(`/admin/itens/${saved.id}?recusados=${encodeURIComponent(detalhe)}`);
  }

  redirect(`/admin/itens/${saved.id}?salvo=1`);
}

export async function deleteItem(form: FormData) {
  const user = await authorize(CAN_PUBLISH);
  if (!user) redirect('/admin?erro=permissao');

  const id = String(form.get('id'));
  const before = await prisma.item.findUnique({ where: { id }, include: { files: true } });
  if (!before) redirect('/admin/itens');

  await prisma.item.delete({ where: { id } });
  // O cascade limpa as linhas de MediaFile; os binários no MinIO/storage não somem sozinhos.
  const filesToDelete = before.files.flatMap((file) => [file.url, file.thumbnailUrl].filter(Boolean) as string[]);
  await Promise.allSettled(filesToDelete.map((url) => deleteStoredFile(url)));
  await audit({ userId: user.id, action: AuditAction.ITEM_EXCLUIDO, entity: AuditEntity.Item, entityId: id, before });

  revalidatePath('/admin/itens');
  revalidatePath('/');
  redirect('/admin/itens');
}

/* ── Coleções ─────────────────────────────────────────────────────────── */

export async function saveCollection(_state: FormState, form: FormData): Promise<FormState> {
  const user = await authorize(CAN_EDIT);
  if (!user) return { error: 'Você não tem permissão para editar o acervo.' };

  const title = String(form.get('title') ?? '').trim();
  if (title.length < 2) return { error: 'O título precisa de pelo menos 2 caracteres.' };

  const status = (form.get('status') ?? PublishStatus.RASCUNHO) as PublishStatus;

  if (PUBLISH_RESTRICTED_STATUSES.includes(status) && !can(user, CAN_PUBLISH)) {
    return { error: 'Seu papel permite editar, mas não aprovar ou publicar.' };
  }

  const id = text(form, 'id');
  const before = id ? await prisma.collection.findUnique({ where: { id } }) : null;

  const cover = await resolveCover(form, before?.coverUrl ?? null, 'colecoes');
  if (cover.error) return { error: cover.error };

  const slug = await uniqueSlug(SLUG_ENTITY_TABLE.COLLECTION, slugify(text(form, 'slug') ?? title), id ?? undefined);
  const referenceRaw = text(form, 'referenceDate');

  // Só o que o formulário oferece. Um valor inventado no envio cairia no
  // padrão em vez de derrubar a gravação inteira.
  const kind: CollectionKind =
    form.get('kind') === CollectionKind.PERSONALIDADE
      ? CollectionKind.PERSONALIDADE
      : CollectionKind.PADRAO;

  const data = {
    coverUrl: cover.url,
    slug,
    title,
    description: sanitizeNullableRichHtml(text(form, 'description')),
    eyebrow: text(form, 'eyebrow'),
    groupId: text(form, 'groupId'),
    featured: form.get('featured') === 'on',
    position: Number(form.get('position') ?? 0) || 0,
    referenceDate: referenceRaw ? new Date(referenceRaw) : null,
    kind,
    status,
    publishedAt: publicationDate(status, before?.publishedAt),
  };

  const saved = id
    ? await prisma.collection.update({ where: { id }, data })
    : await prisma.collection.create({ data });

  /* ── Personalidades ── */

  // A seleção da tela é a verdade: apaga os vínculos e regrava. São poucas
  // linhas por coleção, e reconciliar diferença aqui só traria caso de borda.
  const personIds = [...new Set(form.getAll('personIds').map(String).filter(Boolean))];
  await prisma.collectionOnPerson.deleteMany({ where: { collectionId: saved.id } });
  if (personIds.length > 0) {
    await prisma.collectionOnPerson.createMany({
      data: personIds.map((personId) => ({ collectionId: saved.id, personId })),
    });
  }

  /* ── Ordem dos itens do acervo (quando reordenados inline na tela da coleção) ── */
  const orderedItemIds = [...new Set(form.getAll('orderedItemIds').map(String).filter(Boolean))];
  if (id && orderedItemIds.length > 0) {
    await prisma.$transaction(
      orderedItemIds.map((itemId, index) =>
        prisma.collectionOnItem.updateMany({
          where: { itemId, collectionId: saved.id },
          data: { position: index },
        }),
      ),
    );
  }

  await audit({
    userId: user.id,
    action: id ? AuditAction.COLECAO_ATUALIZADA : AuditAction.COLECAO_CRIADA,
    entity: AuditEntity.Collection,
    entityId: saved.id,
    before,
    after: saved,
  });

  revalidatePath('/admin/colecoes');
  revalidatePath(`/admin/colecoes/${saved.id}`);
  revalidatePath('/');
  revalidatePath(`/c/${saved.slug}`);
  if (before && before.slug !== saved.slug) {
    revalidatePath(`/c/${before.slug}`);
  }
  redirect(`/admin/colecoes?salvo=${saved.id}`);
}

/* ── Grupos ───────────────────────────────────────────────────────────── */

export async function saveGroup(_state: FormState, form: FormData): Promise<FormState> {
  const user = await authorize(CAN_EDIT);
  if (!user) return { error: 'Você não tem permissão para editar o acervo.' };

  const name = String(form.get('name') ?? '').trim();
  if (name.length < 2) return { error: 'O nome precisa de pelo menos 2 caracteres.' };

  const id = text(form, 'id');
  const before = id ? await prisma.group.findUnique({ where: { id } }) : null;

  const cover = await resolveCover(form, before?.coverUrl ?? null, 'grupos');
  if (cover.error) return { error: cover.error };

  const slug = await uniqueSlug(SLUG_ENTITY_TABLE.GROUP, slugify(text(form, 'slug') ?? name), id ?? undefined);

  const data = {
    coverUrl: cover.url,
    slug,
    name,
    description: sanitizeNullableRichHtml(text(form, 'description')),
    eyebrow: text(form, 'eyebrow'),
    parentId: form.has('parentId') ? text(form, 'parentId') || null : (before?.parentId ?? null),
    featured: form.get('featured') === 'on',
    position: Number(form.get('position') ?? 0) || 0,
  };

  const saved = id
    ? await prisma.group.update({ where: { id }, data })
    : await prisma.group.create({ data });

  /* ── Ordem de coleções e itens diretos (quando reordenados inline na tela do agrupamento) ── */
  const orderedCollectionIds = [...new Set(form.getAll('orderedCollectionIds').map(String).filter(Boolean))];
  if (id && orderedCollectionIds.length > 0) {
    await prisma.$transaction(
      orderedCollectionIds.flatMap((collectionId, index) => [
        prisma.groupOnCollection.updateMany({
          where: { groupId: saved.id, collectionId },
          data: { position: index },
        }),
        prisma.collection.updateMany({
          where: { id: collectionId, groupId: saved.id },
          data: { position: index },
        }),
      ]),
    );
  }

  const orderedItemIds = [...new Set(form.getAll('orderedItemIds').map(String).filter(Boolean))];
  if (id && orderedItemIds.length > 0) {
    await prisma.$transaction(
      orderedItemIds.map((itemId, index) =>
        prisma.groupOnItem.updateMany({
          where: { groupId: saved.id, itemId },
          data: { position: index },
        }),
      ),
    );
  }

  await audit({
    userId: user.id,
    action: id ? AuditAction.GRUPO_ATUALIZADO : AuditAction.GRUPO_CRIADO,
    entity: AuditEntity.Group,
    entityId: saved.id,
    before,
    after: saved,
  });

  revalidatePath('/admin/grupos');
  revalidatePath(`/admin/grupos/${saved.id}`);
  revalidatePath('/');
  revalidatePath(`/g/${saved.slug}`);
  if (before && before.slug !== saved.slug) {
    revalidatePath(`/g/${before.slug}`);
  }
  redirect(`/admin/grupos?salvo=${saved.id}`);
}

export async function deleteGroup(form: FormData) {
  const user = await authorize(CAN_PUBLISH);
  if (!user) redirect('/admin?erro=permissao');

  const id = String(form.get('id'));
  const before = await prisma.group.findUnique({ where: { id } });
  if (!before) redirect('/admin/grupos');

  await prisma.group.delete({ where: { id } });
  if (before.coverUrl) await deleteStoredFile(before.coverUrl);
  await audit({ userId: user.id, action: AuditAction.GRUPO_EXCLUIDO, entity: AuditEntity.Group, entityId: id, before });

  revalidatePath('/admin/grupos');
  revalidatePath('/');
  redirect('/admin/grupos');
}

export async function deleteCollection(form: FormData) {
  const user = await authorize(CAN_PUBLISH);
  if (!user) redirect('/admin?erro=permissao');

  const id = String(form.get('id'));
  const before = await prisma.collection.findUnique({ where: { id } });
  if (!before) redirect('/admin/colecoes');

  await prisma.collection.delete({ where: { id } });
  if (before.coverUrl) await deleteStoredFile(before.coverUrl);
  await audit({ userId: user.id, action: AuditAction.COLECAO_EXCLUIDA, entity: AuditEntity.Collection, entityId: id, before });

  revalidatePath('/admin/colecoes');
  revalidatePath('/');
  redirect('/admin/colecoes');
}

export async function savePerson(_state: FormState, form: FormData): Promise<FormState> {
  const user = await authorize(CAN_EDIT);
  if (!user) return { error: 'Você não tem permissão para editar o acervo.' };

  const name = text(form, 'name');
  if (!name || name.length < 2) return { error: 'O nome precisa de pelo menos 2 caracteres.' };

  const status = (form.get('status') ?? PublishStatus.RASCUNHO) as PublishStatus;

  // Recusa em vez de rebaixar em silêncio. Rebaixar para EM_REVISAO — que era
  // o que esta action fazia — devolve a tela dizendo "salvo" com um estado
  // diferente do escolhido, e o curador só descobre revisitando o registro.
  if (PUBLISH_RESTRICTED_STATUSES.includes(status) && !can(user, CAN_PUBLISH)) {
    return { error: 'Seu papel permite editar, mas não aprovar ou publicar.' };
  }

  const id = text(form, 'id');
  const before = id
    ? await prisma.person.findUnique({ where: { id }, include: { albumImages: true } })
    : null;
  if (id && !before) return { error: 'Personalidade não encontrada.' };

  const cover = await resolveCover(form, before?.coverUrl ?? null, 'personalidades');
  if (cover.error) return { error: cover.error };

  const slug = await uniqueSlug(SLUG_ENTITY_TABLE.PERSON, slugify(text(form, 'slug') ?? name), id ?? undefined);
  const birth = text(form, 'birthDate');
  const death = text(form, 'deathDate');

  /* ── Cargos / Períodos (PersonRole) ── */
  const rolesJsonStr = text(form, 'rolesJson');
  let parsedRolesList: Array<{ id?: string; title: string; period: string | null; color: string | null }> | null = null;
  if (rolesJsonStr !== null && rolesJsonStr !== undefined) {
    try {
      const parsed = JSON.parse(rolesJsonStr);
      if (Array.isArray(parsed)) {
        parsedRolesList = parsed
          .map((r) => ({
            id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : undefined,
            title: typeof r.title === 'string' ? r.title.trim() : '',
            period: typeof r.period === 'string' && r.period.trim() ? r.period.trim() : null,
            color: typeof r.color === 'string' && r.color.trim() ? r.color.trim() : null,
          }))
          .filter((r) => r.title.length > 0);
      }
    } catch {
      parsedRolesList = null;
    }
  }

  const data = {
    name,
    slug,
    biography: sanitizeNullableRichHtml(text(form, 'biography')),
    role: parsedRolesList !== null ? (parsedRolesList[0]?.title ?? null) : text(form, 'role'),
    // Meio-dia UTC: a data de nascimento não pode recuar um dia em fuso negativo.
    birthDate: birth ? new Date(`${birth}T12:00:00.000Z`) : null,
    deathDate: death ? new Date(`${death}T12:00:00.000Z`) : null,
    featured: form.get('featured') === 'on',
    showCollections: form.get('showCollections') === 'on',
    showItems: form.get('showItems') === 'on',
    status,
    coverUrl: cover.url,
  };

  let saved;
  try {
    saved = id
      ? await prisma.person.update({ where: { id }, data })
      : await prisma.person.create({ data });
  } catch (failure) {
    // P2002 é violação de unicidade — aqui só o slug é único, então a
    // mensagem pode ser específica sem adivinhar qual campo colidiu.
    if (failure instanceof Prisma.PrismaClientKnownRequestError && failure.code === 'P2002') {
      return { error: 'Este endereço (slug) já está em uso por outra personalidade.' };
    }
    throw failure;
  }

  /* ── Sincronizar PersonRole ── */
  if (parsedRolesList !== null) {
    const keptIds = parsedRolesList.map((r) => r.id).filter(Boolean) as string[];
    // Apagar os que não estão mais na lista
    await prisma.personRole.deleteMany({
      where: {
        personId: saved.id,
        ...(keptIds.length > 0 ? { id: { notIn: keptIds } } : {}),
      },
    });

    // Atualizar existentes ou inserir novos
    for (let i = 0; i < parsedRolesList.length; i++) {
      const r = parsedRolesList[i];
      if (r.id) {
        await prisma.personRole.updateMany({
          where: { id: r.id, personId: saved.id },
          data: {
            title: r.title,
            period: r.period,
            color: r.color,
            position: i,
          },
        });
      } else {
        await prisma.personRole.create({
          data: {
            personId: saved.id,
            title: r.title,
            period: r.period,
            color: r.color,
            position: i,
          },
        });
      }
    }
  }

  /* ── Álbum ── */

  // Remoção explícita, por caixa marcada. A versão anterior apagava tudo que
  // não viesse no envio, o que transformava qualquer formulário submetido sem
  // o campo — um erro de marcação, um bloqueio de JavaScript — num apagamento
  // silencioso do álbum inteiro.
  const removeAlbum = form.getAll('removerAlbum').map(String).filter(Boolean);
  if (removeAlbum.length > 0) {
    const going = await prisma.personAlbumImage.findMany({
      where: { id: { in: removeAlbum }, personId: saved.id },
    });
    await prisma.personAlbumImage.deleteMany({ where: { id: { in: going.map((i) => i.id) } } });
    await Promise.all(going.map((image) => deleteStoredFile(image.url)));
  }

  // Legendas, metadados (evento, localização, data, pessoas, direitos) e enquadramentos das imagens do álbum.
  const albumCaptions = new Map<string, string | null>();
  const albumFramings = new Map<string, { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' }>();
  type ParsedAlbumMeta = {
    event: string | null;
    locationCountry: string | null;
    locationState: string | null;
    locationCity: string | null;
    dateText: string | null;
    peopleText: string | null;
    rights: string | null;
  };
  const albumMetaByKey = new Map<string, ParsedAlbumMeta>();

  const cleanMetaStr = (val: unknown, maxLen: number): string | null => {
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    return trimmed ? trimmed.slice(0, maxLen) : null;
  };

  for (const [key, value] of form.entries()) {
    if (key.startsWith('albumLegenda:')) {
      albumCaptions.set(key.slice('albumLegenda:'.length), String(value).trim() || null);
    } else if (key.startsWith('albumMeta:')) {
      const targetKey = key.slice('albumMeta:'.length);
      try {
        const raw = JSON.parse(String(value)) as Record<string, unknown>;
        if (raw && typeof raw === 'object') {
          albumMetaByKey.set(targetKey, {
            event: cleanMetaStr(raw.event, 300),
            locationCountry: cleanMetaStr(raw.locationCountry, 100),
            locationState: cleanMetaStr(raw.locationState, 100),
            locationCity: cleanMetaStr(raw.locationCity, 200),
            dateText: cleanMetaStr(raw.dateText, 120),
            peopleText: cleanMetaStr(raw.peopleText, 1000),
            rights: cleanMetaStr(raw.rights, 1000),
          });
        }
      } catch {
        // Ignora JSON malformado
      }
    } else if (key.startsWith('enquadramento:')) {
      const trimmed = String(value).trim();
      if (trimmed) {
        albumFramings.set(key.slice('enquadramento:'.length), decodeFramingValue(trimmed));
      }
    }
  }

  const existingAlbumUpdateIds = new Set<string>([
    ...albumCaptions.keys(),
    ...[...albumMetaByKey.keys()].filter((k) => !k.startsWith('novo:') && !k.startsWith('staged:')),
  ]);

  await Promise.all(
    [...existingAlbumUpdateIds].map((imageId) => {
      const updateData: {
        caption?: string | null;
        event?: string | null;
        locationCountry?: string | null;
        locationState?: string | null;
        locationCity?: string | null;
        dateText?: string | null;
        peopleText?: string | null;
        rights?: string | null;
      } = {};
      if (albumCaptions.has(imageId)) {
        updateData.caption = albumCaptions.get(imageId) ?? null;
      }
      const meta = albumMetaByKey.get(imageId);
      if (meta) {
        updateData.event = meta.event;
        updateData.locationCountry = meta.locationCountry;
        updateData.locationState = meta.locationState;
        updateData.locationCity = meta.locationCity;
        updateData.dateText = meta.dateText;
        updateData.peopleText = meta.peopleText;
        updateData.rights = meta.rights;
      }
      // `updateMany` com `personId` no filtro: sem o escopo, um envio forjado
      // reescreveria os metadados do álbum de outra pessoa.
      return prisma.personAlbumImage.updateMany({
        where: { id: imageId, personId: saved.id },
        data: updateData,
      });
    }),
  );

  if (albumFramings.size > 0) {
    const existingAlbumImages = await prisma.personAlbumImage.findMany({
      where: { id: { in: [...albumFramings.keys()] }, personId: saved.id },
      select: { id: true, url: true },
    });
    await Promise.all(
      existingAlbumImages.map((img) => {
        const framing = albumFramings.get(img.id);
        if (!framing) return null;
        return prisma.personAlbumImage.update({
          where: { id: img.id },
          data: { url: stringifyMediaFraming(img.url, framing.focalPoint, framing.fitMode) },
        });
      }),
    );
  }

  const albumFiles = form.getAll('albumFiles').filter((e): e is File => e instanceof File);
  const albumNewCaptions = form.getAll('albumLegendasNovas').map(String);
  const albumNewFramings = form.getAll('framing').map(String);
  const { stored: albumStored, rejected: albumRejected } = await storeFiles(albumFiles, 'personalidades');

  const tempToCreatedAlbumIdMap = new Map<string, string>();

  if (albumStored.length > 0) {
    const last = await prisma.personAlbumImage.findFirst({
      where: { personId: saved.id },
      orderBy: { position: 'desc' },
      select: { position: true },
    });
    let position = (last?.position ?? -1) + 1;

    for (const file of albumStored) {
      const framingStr = albumNewFramings[file.index] || '';
      const rawUrl = file.displayUrl ?? file.url;
      const finalUrl = framingStr
        ? (() => {
            const { focalPoint, fitMode } = decodeFramingValue(framingStr);
            return stringifyMediaFraming(rawUrl, focalPoint, fitMode);
          })()
        : rawUrl;
      const newMeta = albumMetaByKey.get(`novo:${file.index}`);
      const created = await prisma.personAlbumImage.create({
        data: {
          personId: saved.id,
          url: finalUrl,
          fileName: file.fileName,
          originalName: file.originalName,
          mimeType: file.mimeType,
          sizeBytes: file.sizeBytes,
          checksum: file.checksum,
          // Pelo índice no lote ENVIADO: um arquivo recusado no meio deslocaria
          // as legendas seguintes para a imagem errada.
          caption: albumNewCaptions[file.index]?.trim() || null,
          ...(newMeta
            ? {
                event: newMeta.event,
                locationCountry: newMeta.locationCountry,
                locationState: newMeta.locationState,
                locationCity: newMeta.locationCity,
                dateText: newMeta.dateText,
                peopleText: newMeta.peopleText,
                rights: newMeta.rights,
              }
            : {}),
          position: position++,
        },
        select: { id: true },
      });
      tempToCreatedAlbumIdMap.set(`novo:${file.index}`, created.id);
    }
  }

  // Ordem final, do jeito que ficou na tela (inclui recém-enviadas via `novo:<idx>`).
  const rawAlbumOrder = (text(form, 'ordemAlbum') ?? '').split(',').filter(Boolean);
  const albumOrder = rawAlbumOrder.map((imageId) => tempToCreatedAlbumIdMap.get(imageId) || imageId);
  if (albumOrder.length > 0) {
    const present = await prisma.personAlbumImage.findMany({
      where: { personId: saved.id },
      orderBy: { position: 'asc' },
      select: { id: true },
    });
    const ids = new Set(present.map((i) => i.id));
    const ordered = [
      ...albumOrder.filter((imageId) => ids.has(imageId)),
      ...present.map((i) => i.id).filter((imageId) => !albumOrder.includes(imageId)),
    ];
    await prisma.$transaction(
      ordered.map((imageId, index) =>
        prisma.personAlbumImage.update({ where: { id: imageId }, data: { position: index } }),
      ),
    );
  }

  await audit({
    userId: user.id,
    action: id ? AuditAction.PESSOA_EDITADA : AuditAction.PESSOA_CRIADA,
    entity: AuditEntity.Person,
    entityId: saved.id,
    before,
    after: saved,
  });

  revalidatePath('/admin/personalidades');
  revalidatePath(`/admin/personalidades/${saved.id}`);
  revalidatePath('/p');
  revalidatePath('/');
  revalidatePath(`/p/${saved.slug}`);
  if (before && before.slug !== saved.slug) {
    revalidatePath(`/p/${before.slug}`);
  }

  if (albumRejected.length > 0) {
    const detalhe = albumRejected.map((r) => `${r.fileName} (${r.reason})`).join('; ');
    redirect(`/admin/personalidades/${saved.id}?recusados=${encodeURIComponent(detalhe)}`);
  }

  redirect(`/admin/personalidades/${saved.id}?salvo=1`);
}


export async function deletePerson(form: FormData) {
  const user = await authorize(CAN_PUBLISH);
  if (!user) redirect('/admin?erro=permissao');

  const id = String(form.get('id'));
  const before = await prisma.person.findUnique({ 
    where: { id },
    include: { albumImages: true }
  });
  if (!before) redirect('/admin/personalidades');

  // Limpar os arquivos de armazenamento (MinIO / S3 e local) antes de deletar do banco
  const filesToDelete = [
    ...(before.coverUrl ? [before.coverUrl] : []),
    ...before.albumImages.map((img) => img.url),
  ];

  await Promise.allSettled(filesToDelete.map((url) => deleteStoredFile(url)));

  await prisma.person.delete({ where: { id } });

  await audit({ userId: user.id, action: AuditAction.PESSOA_EXCLUIDA, entity: AuditEntity.Person, entityId: id });

  revalidatePath('/admin/personalidades');
  revalidatePath('/p');
  revalidatePath('/');
  redirect('/admin/personalidades');
}

/* ── Reordenação ──────────────────────────────────────────────────────── */

export async function reorderGroups(orderedIds: string[]) {
  const user = await authorize(CAN_PUBLISH);
  if (!user) throw new Error('Não autorizado');

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.group.update({
        where: { id },
        data: { position: index },
      })
    )
  );

  revalidatePath('/admin/grupos');
  revalidatePath('/');
}

export async function reorderCollections(orderedIds: string[]) {
  const user = await authorize(CAN_PUBLISH);
  if (!user) throw new Error('Não autorizado');

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.collection.update({
        where: { id },
        data: { position: index },
      })
    )
  );

  revalidatePath('/admin/colecoes');
  revalidatePath('/');
}

/**
 * Ordem dos itens dentro de uma coleção.
 *
 * `CollectionOnItem.position` existia desde o início sem nenhuma tela: a ordem
 * só se definia pela sequência em que o curador marcava as coleções no
 * formulário do item, o que é o avesso do trabalho — a ordem de uma coleção é
 * decisão narrativa dela, não do item.
 */
export async function reorderCollectionItems(collectionId: string, orderedIds: string[]) {
  const user = await authorize(CAN_EDIT);
  if (!user) throw new Error('Não autorizado');

  const collection = await prisma.collection.findUnique({
    where: { id: collectionId },
    select: { slug: true },
  });
  if (!collection) throw new Error('Coleção não encontrada');

  // O `collectionId` no `where` de cada update é o que impede um envio forjado
  // de mexer na ordem de outra coleção.
  await prisma.$transaction(
    orderedIds.map((itemId, index) =>
      prisma.collectionOnItem.updateMany({
        where: { itemId, collectionId },
        data: { position: index },
      }),
    ),
  );

  await audit({
    userId: user.id,
    action: AuditAction.COLECAO_ITENS_REORDENADOS,
    entity: AuditEntity.Collection,
    entityId: collectionId,
    after: { orderedIds },
  });

  revalidatePath(`/admin/colecoes/${collectionId}`);
  revalidatePath(`/c/${collection.slug}`);
  revalidatePath('/');
}

/**
 * Ordem das coleções vinculadas a um agrupamento (via `groupId` direto ou tabela `GroupOnCollection`).
 */
export async function reorderGroupCollections(groupId: string, orderedIds: string[]) {
  const user = await authorize(CAN_EDIT);
  if (!user) throw new Error('Não autorizado');

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { slug: true },
  });
  if (!group) throw new Error('Agrupamento não encontrado');

  await prisma.$transaction(
    orderedIds.flatMap((collectionId, index) => [
      prisma.groupOnCollection.updateMany({
        where: { groupId, collectionId },
        data: { position: index },
      }),
      prisma.collection.updateMany({
        where: { id: collectionId, groupId },
        data: { position: index },
      }),
    ]),
  );

  await audit({
    userId: user.id,
    action: AuditAction.GRUPO_COLECOES_REORDENADAS,
    entity: AuditEntity.Group,
    entityId: groupId,
    after: { orderedIds },
  });

  revalidatePath(`/admin/grupos/${groupId}`);
  revalidatePath('/admin/grupos');
  revalidatePath('/admin/colecoes');
  revalidatePath(`/g/${group.slug}`);
  revalidatePath('/');
}

/**
 * Ordem dos itens vinculados diretamente a um agrupamento (`GroupOnItem`).
 */
export async function reorderGroupItems(groupId: string, orderedIds: string[]) {
  const user = await authorize(CAN_EDIT);
  if (!user) throw new Error('Não autorizado');

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { slug: true },
  });
  if (!group) throw new Error('Agrupamento não encontrado');

  await prisma.$transaction(
    orderedIds.map((itemId, index) =>
      prisma.groupOnItem.updateMany({
        where: { groupId, itemId },
        data: { position: index },
      }),
    ),
  );

  await audit({
    userId: user.id,
    action: AuditAction.GRUPO_ITENS_REORDENADOS,
    entity: AuditEntity.Group,
    entityId: groupId,
    after: { orderedIds },
  });

  revalidatePath(`/admin/grupos/${groupId}`);
  revalidatePath(`/g/${group.slug}`);
  revalidatePath('/');
}

export async function getCollectionItemsForReorder(collectionId: string) {
  const user = await authorize(CAN_EDIT);
  if (!user) throw new Error('Não autorizado');

  const links = await prisma.collectionOnItem.findMany({
    where: {
      collectionId,
      item: { status: { not: PublishStatus.RASCUNHO } },
    },
    orderBy: [{ position: 'asc' }, { item: { dateStart: 'desc' } }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }],
    include: {
      item: {
        select: {
          id: true,
          slug: true,
          title: true,
          status: true,
          type: true,
          embedUrl: true,
          files: {
            orderBy: { position: 'asc' },
            select: { url: true, thumbnailUrl: true, mimeType: true, fileName: true },
          },
        },
      },
    },
  });

  return links.map((link) => {
    const coverUrl =
      getItemCoverUrl(link.item) ??
      (link.item.embedUrl ? getYoutubeThumbnail(link.item.embedUrl) : null) ??
      null;
    return {
      id: link.item.id,
      label: link.item.title,
      subtitle: STATUS_LABEL[link.item.status],
      coverUrl,
    };
  });
}

export async function getGroupsForReorder() {
  const user = await authorize(CAN_PUBLISH);
  if (!user) throw new Error('Não autorizado');

  const groups = await prisma.group.findMany({
    orderBy: { position: 'asc' },
    select: { id: true, name: true, slug: true },
  });

  return groups.map((g) => ({
    id: g.id,
    label: g.name,
    subtitle: `/g/${g.slug}`,
  }));
}

export async function getCollectionsForReorder() {
  const user = await authorize(CAN_PUBLISH);
  if (!user) throw new Error('Não autorizado');

  const collections = await prisma.collection.findMany({
    orderBy: [{ group: { position: 'asc' } }, { position: 'asc' }],
    select: { id: true, title: true, group: { select: { name: true } } },
  });

  return collections.map((c) => ({
    id: c.id,
    label: c.title,
    subtitle: c.group?.name ?? 'Sem grupo',
  }));
}
