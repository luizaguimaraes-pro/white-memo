'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { audit, can, CAN_EDIT, CAN_PUBLISH, getCurrentUser } from '@/lib/auth';
import { storeFiles, deleteStoredFile, MAX_FILE_BYTES } from '@/lib/uploads';
import { toEmbedUrl } from '@/lib/acervo';
import type { Role, PublishStatus } from '@/generated/prisma';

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
async function authorize(allowed: Role[]) {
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

/** Garante slug único acrescentando sufixo numérico quando houver colisão. */
async function uniqueSlug(
  table: 'item' | 'collection' | 'group' | 'person',
  desired: string,
  currentId?: string,
): Promise<string> {
  const base = desired || 'sem-titulo';
  let candidate = base;
  let counter = 2;

  for (;;) {
    const found =
      table === 'item'
        ? await prisma.item.findUnique({ where: { slug: candidate }, select: { id: true } })
        : table === 'collection'
          ? await prisma.collection.findUnique({ where: { slug: candidate }, select: { id: true } })
          : table === 'person'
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

/* ── Itens ────────────────────────────────────────────────────────────── */

const itemSchema = z.object({
  title: z.string().min(2, 'O título precisa de pelo menos 2 caracteres.'),
  type: z.enum(['IMAGEM', 'DOCUMENTO', 'LIVRO', 'VIDEO', 'AUDIO']),
  status: z.enum(['RASCUNHO', 'EM_REVISAO', 'APROVADO', 'PUBLICADO', 'ARQUIVADO']),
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

  if (precision === 'DIA') {
    const day = text(form, 'dateDay');
    return day ? { datePrecision: 'DIA' as const, dateStart: utcDate(day), dateEnd: null } : empty;
  }
  if (precision === 'MES') {
    const month = text(form, 'dateMonth'); // formato AAAA-MM
    return month
      ? { datePrecision: 'MES' as const, dateStart: utcDate(`${month}-01`), dateEnd: null }
      : empty;
  }
  if (precision === 'ANO') {
    const year = text(form, 'dateYear');
    return year
      ? { datePrecision: 'ANO' as const, dateStart: utcDate(`${year}-01-01`), dateEnd: null }
      : empty;
  }
  if (precision === 'PERIODO') {
    const from = text(form, 'dateYearStart');
    const to = text(form, 'dateYearEnd');
    if (!from) return empty;
    return {
      datePrecision: 'PERIODO' as const,
      dateStart: utcDate(`${from}-01-01`),
      dateEnd: to ? utcDate(`${to}-12-31`) : null,
    };
  }
  return empty;
}

/**
 * Resolve a capa de um grupo ou coleção: imagem nova, remoção pedida, ou
 * mantém a atual.
 *
 * Um arquivo recusado devolve erro em vez de manter a capa antiga em silêncio
 * — quem acabou de enviar uma imagem precisa saber que ela não entrou.
 */
async function resolveCover(
  form: FormData,
  currentUrl: string | null,
): Promise<{ url: string | null; error?: string }> {
  const incoming = form.get('capa');

  if (incoming instanceof File && incoming.size > 0) {
    const { stored, rejected } = await storeFiles([incoming]);
    if (rejected.length > 0) {
      return { url: currentUrl, error: `Capa não aceita: ${rejected[0].reason}.` };
    }
    // A imagem anterior sai do disco: capa substituída não tem mais uso.
    if (currentUrl) await deleteStoredFile(currentUrl);
    return { url: stored[0].url };
  }

  if (form.get('removerCapa')) {
    if (currentUrl) await deleteStoredFile(currentUrl);
    return { url: null };
  }

  return { url: currentUrl };
}

/** Nomes separados por vírgula viram entidades reutilizáveis. */
async function upsertPeople(names: string[]) {
  const people = [];
  for (const raw of names) {
    const name = raw.trim();
    if (!name) continue;
    people.push(
      await prisma.person.upsert({
        where: { slug: slugify(name) },
        update: {},
        create: { slug: slugify(name), name },
      }),
    );
  }
  return people;
}

export async function saveItem(_state: FormState, form: FormData): Promise<FormState> {
  const user = await authorize(CAN_EDIT);
  if (!user) return { error: 'Você não tem permissão para editar o acervo.' };

  const parsed = itemSchema.safeParse({
    title: String(form.get('title') ?? '').trim(),
    type: form.get('type'),
    status: form.get('status'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { title, type, status } = parsed.data;

  // Publicar é decisão de curadoria, não de quem cataloga.
  if (['APROVADO', 'PUBLICADO'].includes(status) && !can(user, CAN_PUBLISH)) {
    return { error: 'Seu papel permite editar, mas não aprovar ou publicar.' };
  }

  // Link de vídeo só é aceito de host conhecido: incorporar URL arbitrária num
  // iframe entrega a página a conteúdo de terceiro.
  const embedRaw = text(form, 'embedUrl');
  const embedUrl = embedRaw ? toEmbedUrl(embedRaw) : null;
  if (embedRaw && !embedUrl) {
    return { error: 'Link de vídeo não reconhecido. Use um endereço do YouTube ou do Vimeo.' };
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
  const slug = await uniqueSlug('item', slugify(text(form, 'slug') ?? title), id ?? undefined);

  const data = {
    slug,
    title,
    description: text(form, 'description'),
    type,
    embedUrl,
    ...parseDate(form),
    rights: text(form, 'rights'),
    locationState: text(form, 'locationState'),
    // Cidade sem estado não localiza nada — some junto.
    locationCity: text(form, 'locationState') ? text(form, 'locationCity') : null,
    eventId: event?.id ?? null,
    status,
    publishedAt: status === 'PUBLICADO' ? new Date() : null,
  };

  // Pessoas, evento e localização entram no índice de busca: sem isso,
  // procurar por um nome só encontra o item se ele estiver no título.
  const peopleNames = (text(form, 'people') ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  const searchText = [...peopleNames, eventName, data.locationCity, data.locationState]
    .filter(Boolean)
    .join(' ');

  const before = id ? await prisma.item.findUnique({ where: { id } }) : null;

  let saved = id
    ? await prisma.item.update({ where: { id }, data: { ...data, searchText } })
    : await prisma.item.create({ data: { ...data, searchText } });

  /* ── Vínculos ── */

  const collectionIds = form.getAll('collectionIds').map(String).filter(Boolean);
  await prisma.collectionOnItem.deleteMany({
    where: { itemId: saved.id, collectionId: { notIn: collectionIds.length ? collectionIds : ['—'] } },
  });
  for (const [index, collectionId] of collectionIds.entries()) {
    await prisma.collectionOnItem.upsert({
      where: { itemId_collectionId: { itemId: saved.id, collectionId } },
      update: { position: index },
      create: { itemId: saved.id, collectionId, position: index },
    });
  }

  const people = await upsertPeople(peopleNames);
  await prisma.personOnItem.deleteMany({ where: { itemId: saved.id } });
  if (people.length > 0) {
    await prisma.personOnItem.createMany({
      data: people.map((person) => ({ itemId: saved.id, personId: person.id })),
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
    await Promise.all(files.map((file) => deleteStoredFile(file.url)));
  }

  const incoming = form.getAll('arquivos').filter((entry): entry is File => entry instanceof File);
  const { stored, rejected } = await storeFiles(incoming);

  if (stored.length > 0) {
    const last = await prisma.mediaFile.findFirst({
      where: { itemId: saved.id },
      orderBy: { position: 'desc' },
      select: { position: true },
    });
    let position = (last?.position ?? -1) + 1;

    await prisma.mediaFile.createMany({
      data: stored.map((file) => ({
        itemId: saved.id,
        url: file.url,
        thumbnailUrl: file.mediaType === 'IMAGEM' ? file.url : null,
        fileName: file.fileName,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        position: position++,
      })),
    });

    // O tipo passa a vir do arquivo. Deixar o select mandar produziria o erro
    // clássico de catálogo: um PDF registrado como "Imagem" porque ninguém
    // lembrou de trocar o campo.
    const inferred = stored[0].mediaType;
    if (inferred !== saved.type) {
      saved = await prisma.item.update({ where: { id: saved.id }, data: { type: inferred } });
    }
  }

  // Capa do item: o acervo público usa sempre o primeiro arquivo, então
  // "definir como capa" é reordenar — não há um segundo conceito de imagem
  // principal para manter em sincronia.
  const coverFileId = text(form, 'capaArquivo');
  if (coverFileId) {
    const remaining = await prisma.mediaFile.findMany({
      where: { itemId: saved.id },
      orderBy: { position: 'asc' },
      select: { id: true },
    });
    const ordered = [
      ...remaining.filter((file) => file.id === coverFileId),
      ...remaining.filter((file) => file.id !== coverFileId),
    ];
    await Promise.all(
      ordered.map((file, index) =>
        prisma.mediaFile.update({ where: { id: file.id }, data: { position: index } }),
      ),
    );
  }

  await audit({
    userId: user.id,
    action: id ? 'ITEM_ATUALIZADO' : 'ITEM_CRIADO',
    entity: 'Item',
    entityId: saved.id,
    before,
    after: saved,
  });

  revalidatePath('/admin/itens');
  revalidatePath('/');
  revalidatePath(`/item/${saved.slug}`);

  // Um envio parcialmente inválido não pode sair silencioso: o curador precisa
  // saber exatamente qual arquivo ficou de fora e por quê.
  if (rejected.length > 0) {
    const detalhe = rejected.map((r) => `${r.fileName} (${r.reason})`).join('; ');
    redirect(`/admin/itens/${saved.id}?recusados=${encodeURIComponent(detalhe)}`);
  }

  redirect(`/admin/itens?salvo=${saved.id}`);
}

export async function deleteItem(form: FormData) {
  const user = await authorize(CAN_PUBLISH);
  if (!user) redirect('/admin?erro=permissao');

  const id = String(form.get('id'));
  const before = await prisma.item.findUnique({ where: { id }, include: { files: true } });
  if (!before) redirect('/admin/itens');

  await prisma.item.delete({ where: { id } });
  // O cascade limpa as linhas de MediaFile; os binários no disco não somem sozinhos.
  await Promise.all(before.files.map((file) => deleteStoredFile(file.url)));
  await audit({ userId: user.id, action: 'ITEM_EXCLUIDO', entity: 'Item', entityId: id, before });

  revalidatePath('/admin/itens');
  revalidatePath('/');
  redirect('/admin/itens?excluido=1');
}

/* ── Coleções ─────────────────────────────────────────────────────────── */

export async function saveCollection(_state: FormState, form: FormData): Promise<FormState> {
  const user = await authorize(CAN_EDIT);
  if (!user) return { error: 'Você não tem permissão para editar o acervo.' };

  const title = String(form.get('title') ?? '').trim();
  if (title.length < 2) return { error: 'O título precisa de pelo menos 2 caracteres.' };

  const status = String(form.get('status') ?? 'RASCUNHO') as
    | 'RASCUNHO'
    | 'EM_REVISAO'
    | 'APROVADO'
    | 'PUBLICADO'
    | 'ARQUIVADO';

  if (['APROVADO', 'PUBLICADO'].includes(status) && !can(user, CAN_PUBLISH)) {
    return { error: 'Seu papel permite editar, mas não aprovar ou publicar.' };
  }

  const id = text(form, 'id');
  const before = id ? await prisma.collection.findUnique({ where: { id } }) : null;

  const cover = await resolveCover(form, before?.coverUrl ?? null);
  if (cover.error) return { error: cover.error };

  const slug = await uniqueSlug('collection', slugify(text(form, 'slug') ?? title), id ?? undefined);
  const referenceRaw = text(form, 'referenceDate');

  const data = {
    coverUrl: cover.url,
    slug,
    title,
    description: text(form, 'description'),
    eyebrow: text(form, 'eyebrow'),
    groupId: text(form, 'groupId'),
    featured: form.get('featured') === 'on',
    position: Number(form.get('position') ?? 0) || 0,
    referenceDate: referenceRaw ? new Date(referenceRaw) : null,
    status,
    publishedAt: status === 'PUBLICADO' ? new Date() : null,
  };

  const saved = id
    ? await prisma.collection.update({ where: { id }, data })
    : await prisma.collection.create({ data });

  await audit({
    userId: user.id,
    action: id ? 'COLECAO_ATUALIZADA' : 'COLECAO_CRIADA',
    entity: 'Collection',
    entityId: saved.id,
    before,
    after: saved,
  });

  revalidatePath('/admin/colecoes');
  revalidatePath('/');
  revalidatePath(`/c/${saved.slug}`);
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

  const cover = await resolveCover(form, before?.coverUrl ?? null);
  if (cover.error) return { error: cover.error };

  const slug = await uniqueSlug('group', slugify(text(form, 'slug') ?? name), id ?? undefined);

  const data = {
    coverUrl: cover.url,
    slug,
    name,
    description: text(form, 'description'),
    eyebrow: text(form, 'eyebrow'),
    featured: form.get('featured') === 'on',
    position: Number(form.get('position') ?? 0) || 0,
  };

  const saved = id
    ? await prisma.group.update({ where: { id }, data })
    : await prisma.group.create({ data });

  await audit({
    userId: user.id,
    action: id ? 'GRUPO_ATUALIZADO' : 'GRUPO_CRIADO',
    entity: 'Group',
    entityId: saved.id,
    before,
    after: saved,
  });

  revalidatePath('/admin/grupos');
  revalidatePath('/');
  revalidatePath(`/g/${saved.slug}`);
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
  await audit({ userId: user.id, action: 'GRUPO_EXCLUIDO', entity: 'Group', entityId: id, before });

  revalidatePath('/admin/grupos');
  revalidatePath('/');
  redirect('/admin/grupos?excluido=1');
}

export async function deleteCollection(form: FormData) {
  const user = await authorize(CAN_PUBLISH);
  if (!user) redirect('/admin?erro=permissao');

  const id = String(form.get('id'));
  const before = await prisma.collection.findUnique({ where: { id } });
  if (!before) redirect('/admin/colecoes');

  await prisma.collection.delete({ where: { id } });
  if (before.coverUrl) await deleteStoredFile(before.coverUrl);
  await audit({ userId: user.id, action: 'COLECAO_EXCLUIDA', entity: 'Collection', entityId: id, before });

  revalidatePath('/admin/colecoes');
  revalidatePath('/');
  redirect('/admin/colecoes?excluido=1');
}

export async function savePerson(_state: FormState, form: FormData): Promise<FormState> {
  const user = await authorize(CAN_EDIT);
  if (!user) return { error: 'Sem permissão' };

  const id = form.get('id') as string | null;
  const name = String(form.get('name')).trim();
  const slugCandidate = String(form.get('slug')).trim() || name;
  const slug = await uniqueSlug('person', slugify(slugCandidate), id ?? undefined);
  
  const biography = String(form.get('biography')).trim() || null;
  const role = String(form.get('role')).trim() || null;
  const birthDateRaw = form.get('birthDate') as string | null;
  const deathDateRaw = form.get('deathDate') as string | null;
  const featured = form.get('featured') === 'on';
  let status = form.get('status') as PublishStatus | null;

  if (!name) return { error: 'Nome é obrigatório.' };
  if (status && !can(user, CAN_PUBLISH) && (status === 'APROVADO' || status === 'PUBLICADO')) {
    status = 'EM_REVISAO';
  }

  const birthDate = birthDateRaw ? new Date(`${birthDateRaw}T12:00:00Z`) : null;
  const deathDate = deathDateRaw ? new Date(`${deathDateRaw}T12:00:00Z`) : null;

  let coverUrl = undefined;
  const capaFile = form.get('capa') as File | null;
  if (capaFile && capaFile.size > 0) {
    if (capaFile.size > MAX_FILE_BYTES) return { error: 'Foto muito grande (máx 15MB).' };
    const { stored } = await storeFiles([capaFile]);
    if (stored[0]) coverUrl = stored[0].url;
  }

  const data = {
    name,
    slug,
    biography,
    role,
    birthDate,
    deathDate,
    featured,
    ...(status && { status }),
    ...(coverUrl && { coverUrl }),
  };

  let personId = id;

  try {
    if (personId) {
      const before = await prisma.person.findUnique({ where: { id: personId } });
      await prisma.person.update({ where: { id: personId }, data });
      if (coverUrl && before?.coverUrl) await deleteStoredFile(before.coverUrl);
      await audit({ userId: user.id, action: 'PESSOA_EDITADA', entity: 'Person', entityId: personId });
    } else {
      const created = await prisma.person.create({ data });
      personId = created.id;
      await audit({ userId: user.id, action: 'PESSOA_CRIADA', entity: 'Person', entityId: personId });
    }

    // Processar Álbum
    const existingIds = form.getAll('existingAlbumImageIds').map(String);
    if (personId) {
      // Remover imagens que não vieram no payload (se futuramente tivermos botão de remover na UI)
      const toDelete = await prisma.personAlbumImage.findMany({
        where: { personId, id: { notIn: existingIds } }
      });
      for (const img of toDelete) {
        await deleteStoredFile(img.url);
      }
      if (toDelete.length > 0) {
        await prisma.personAlbumImage.deleteMany({
          where: { id: { in: toDelete.map(i => i.id) } }
        });
      }

      // Adicionar novas imagens
      const albumFiles = form.getAll('albumFiles') as File[];
      const validAlbumFiles = albumFiles.filter(f => f && f.size > 0 && f.size <= MAX_FILE_BYTES);
      if (validAlbumFiles.length > 0) {
        const { stored } = await storeFiles(validAlbumFiles);
        
        // Posição máxima atual
        const maxPos = await prisma.personAlbumImage.findFirst({
          where: { personId },
          orderBy: { position: 'desc' },
          select: { position: true }
        });
        let nextPos = (maxPos?.position ?? 0) + 1;

        await prisma.personAlbumImage.createMany({
          data: stored.map(s => ({
            personId: personId as string,
            url: s.url,
            position: nextPos++
          }))
        });
      }
    }
  } catch (err: any) {
    if (err.code === 'P2002') return { error: 'Este slug já está em uso.' };
    return { error: 'Erro ao salvar. Verifique os campos.' };
  }

  revalidatePath('/admin/personalidades');
  revalidatePath('/');
  redirect('/admin/personalidades?salvo=1');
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

  await prisma.person.delete({ where: { id } });
  
  // Limpar os arquivos de armazenamento
  if (before.coverUrl) await deleteStoredFile(before.coverUrl);
  for (const img of before.albumImages) {
    await deleteStoredFile(img.url);
  }

  await audit({ userId: user.id, action: 'PESSOA_EXCLUIDA', entity: 'Person', entityId: id });

  revalidatePath('/admin/personalidades');
  revalidatePath('/');
  redirect('/admin/personalidades?removido=1');
}
