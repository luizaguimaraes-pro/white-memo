import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { prisma } from '@/lib/db';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { resolveLocalFile } from '@/lib/storage/local-media-resolver';
import { StorageFolder, type ProcessingResult, type StorageFolderInput } from '@/lib/storage/contracts';
import {
  extractS3KeyFromUrl,
  isConvertibleLocalImageUrl,
  legacyUploadUrlToS3BaseKey,
  preserveFramingSuffix,
} from '@/lib/storage/media-variants';
import { generateAndUploadWebpDerivatives } from '@/lib/storage/webp-processor';

const CONCURRENCY = 4;
const isDryRun = process.argv.includes('--dry-run');

const processedCache = new Map<string, ProcessingResult | null>();
const counters = {
  processedImages: 0,
  cacheHits: 0,
  missingSource: 0,
  failed: 0,
  mediaFilesUpdated: 0,
  collectionsUpdated: 0,
  groupsUpdated: 0,
  personsUpdated: 0,
  albumImagesUpdated: 0,
  jsonDocsUpdated: 0,
};

function inferFolderCategory(key: string): StorageFolderInput {
  if (key.startsWith('colecoes/')) return StorageFolder.COLECOES;
  if (key.startsWith('grupos/')) return StorageFolder.GRUPOS;
  if (key.startsWith('personalidades/')) return StorageFolder.PERSONALIDADES;
  if (key.startsWith('home/')) return StorageFolder.HOME;
  if (key.startsWith('marca/')) return StorageFolder.MARCA;
  return StorageFolder.ACERVOS;
}

async function processImageUrlToWebp(sourceUrl: string): Promise<ProcessingResult | null> {
  const cleanUrl = sourceUrl.split(/[?#]/)[0];
  if (!isConvertibleLocalImageUrl(cleanUrl)) {
    return null;
  }

  if (processedCache.has(cleanUrl)) {
    counters.cacheHits++;
    return processedCache.get(cleanUrl) ?? null;
  }

  let buffer: Buffer | null = null;
  let targetKey: string | null = null;

  const s3Key = extractS3KeyFromUrl(cleanUrl);
  if (s3Key) {
    targetKey = s3Key;
    try {
      const res = await s3Client.send(
        new GetObjectCommand({ Bucket: BUCKET_NAME, Key: s3Key }),
      );
      if (res.Body) {
        const bytes = await (
          res.Body as unknown as { transformToByteArray: () => Promise<Uint8Array> }
        ).transformToByteArray();
        buffer = Buffer.from(bytes);
      }
    } catch {
      buffer = null;
    }

    // Fallback idêntico ao /api/media/[...key]: arquivos V1 sincronizados em LEGACY_UPLOAD_DIRS
    if (!buffer) {
      const localPath = resolveLocalFile(s3Key) ?? resolveLocalFile(path.basename(s3Key));
      if (localPath) {
        try {
          buffer = await fs.readFile(localPath);
        } catch {
          buffer = null;
        }
      }
    }
  } else if (cleanUrl.startsWith('/api/uploads/')) {
    targetKey = legacyUploadUrlToS3BaseKey(cleanUrl);
    const relPath = cleanUrl.slice('/api/uploads/'.length).replace(/^\/+/, '');
    const fullPath = resolveLocalFile(relPath) ?? resolveLocalFile(path.basename(relPath));
    if (fullPath) {
      try {
        buffer = await fs.readFile(fullPath);
      } catch {
        buffer = null;
      }
    }
  }

  if (!buffer || !targetKey) {
    counters.missingSource++;
    processedCache.set(cleanUrl, null);
    return null;
  }

  if (isDryRun) {
    counters.processedImages++;
    const simulated: ProcessingResult = {
      thumbnailKey: targetKey,
      thumbnailUrl: `/api/media/${targetKey}.webp`,
      displayKey: targetKey,
      displayUrl: `/api/media/${targetKey}.webp`,
    };
    processedCache.set(cleanUrl, simulated);
    return simulated;
  }

  try {
    const result = await generateAndUploadWebpDerivatives(
      buffer,
      targetKey,
      inferFolderCategory(targetKey),
      path.basename(targetKey),
    );
    processedCache.set(cleanUrl, result);
    if (result) {
      counters.processedImages++;
    }
    return result;
  } catch (err) {
    counters.failed++;
    console.warn(`[Backfill WebP] Falha ao converter ${cleanUrl}:`, err instanceof Error ? err.message : err);
    processedCache.set(cleanUrl, null);
    return null;
  }
}

async function runPool<T>(items: T[], worker: (item: T) => Promise<void>) {
  let index = 0;
  async function next() {
    while (index < items.length) {
      const current = items[index++];
      await worker(current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => next()));
}

async function backfillMediaFiles() {
  const candidates = await prisma.mediaFile.findMany({
    select: {
      id: true,
      url: true,
      thumbnailUrl: true,
      mimeType: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const pending = candidates.filter((row) => {
    const thumbClean = row.thumbnailUrl?.split(/[?#]/)[0]?.toLowerCase() ?? '';
    const needsThumb = !thumbClean || !thumbClean.endsWith('.webp');
    if (!needsThumb) return false;
    return (
      isConvertibleLocalImageUrl(row.thumbnailUrl) ||
      isConvertibleLocalImageUrl(row.url)
    );
  });

  console.log(`[Backfill WebP] MediaFile pendentes: ${pending.length} de ${candidates.length}`);

  await runPool(pending, async (row) => {
    const sourceUrl = isConvertibleLocalImageUrl(row.thumbnailUrl)
      ? row.thumbnailUrl!
      : row.url;
    const result = await processImageUrlToWebp(sourceUrl);
    if (!result) return;

    const nextThumb = preserveFramingSuffix(
      result.thumbnailUrl,
      row.thumbnailUrl || row.url,
    );

    if (!isDryRun) {
      await prisma.mediaFile.update({
        where: { id: row.id },
        data: { thumbnailUrl: nextThumb },
      });
    }
    counters.mediaFilesUpdated++;
  });
}

async function backfillCoverTable<T extends { id: string; coverUrl: string | null }>(
  label: string,
  rows: T[],
  updateFn: (id: string, nextCover: string) => Promise<unknown>,
  counterKey: 'collectionsUpdated' | 'groupsUpdated' | 'personsUpdated',
) {
  const pending = rows.filter((r) => isConvertibleLocalImageUrl(r.coverUrl));
  console.log(`[Backfill WebP] ${label} pendentes: ${pending.length} de ${rows.length}`);

  await runPool(pending, async (row) => {
    const current = row.coverUrl!;
    const result = await processImageUrlToWebp(current);
    if (!result) return;
    const targetClean = result.displayUrl ?? result.thumbnailUrl;
    const nextUrl = preserveFramingSuffix(targetClean, current);
    if (!isDryRun) {
      await updateFn(row.id, nextUrl);
    }
    counters[counterKey]++;
  });
}

async function backfillPersonAlbumImages() {
  const rows = await prisma.personAlbumImage.findMany({
    select: { id: true, url: true },
  });
  const pending = rows.filter((r) => isConvertibleLocalImageUrl(r.url));
  console.log(`[Backfill WebP] PersonAlbumImage pendentes: ${pending.length} de ${rows.length}`);

  await runPool(pending, async (row) => {
    const result = await processImageUrlToWebp(row.url);
    if (!result) return;
    const nextUrl = preserveFramingSuffix(result.displayUrl ?? result.thumbnailUrl, row.url);
    if (!isDryRun) {
      await prisma.personAlbumImage.update({
        where: { id: row.id },
        data: { url: nextUrl },
      });
    }
    counters.albumImagesUpdated++;
  });
}

async function transformJsonNode(node: unknown): Promise<{ value: unknown; changed: boolean }> {
  if (typeof node === 'string') {
    if (!isConvertibleLocalImageUrl(node)) {
      return { value: node, changed: false };
    }
    const result = await processImageUrlToWebp(node);
    if (!result) return { value: node, changed: false };
    const nextUrl = preserveFramingSuffix(result.displayUrl ?? result.thumbnailUrl, node);
    return { value: nextUrl, changed: nextUrl !== node };
  }

  if (Array.isArray(node)) {
    let anyChanged = false;
    const out: unknown[] = [];
    for (const entry of node) {
      const res = await transformJsonNode(entry);
      if (res.changed) anyChanged = true;
      out.push(res.value);
    }
    return { value: anyChanged ? out : node, changed: anyChanged };
  }

  if (node && typeof node === 'object') {
    let anyChanged = false;
    const record = node as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(record)) {
      const res = await transformJsonNode(v);
      if (res.changed) anyChanged = true;
      out[k] = res.value;
    }
    return { value: anyChanged ? out : node, changed: anyChanged };
  }

  return { value: node, changed: false };
}

async function backfillJsonConfigsAndPages() {
  const settings = await prisma.systemSetting.findMany({
    where: { key: { in: ['home_sections', 'portal_custom_config', 'tenant_config'] } },
  });

  for (const setting of settings) {
    const res = await transformJsonNode(setting.value);
    if (res.changed) {
      if (!isDryRun) {
        await prisma.systemSetting.update({
          where: { key: setting.key },
          data: { value: res.value as object },
        });
      }
      counters.jsonDocsUpdated++;
    }
  }

  const pages = await prisma.page.findMany({
    select: { id: true, slug: true, sections: true },
  });
  for (const page of pages) {
    const res = await transformJsonNode(page.sections);
    if (res.changed) {
      if (!isDryRun) {
        await prisma.page.update({
          where: { id: page.id },
          data: { sections: res.value as object },
        });
      }
      counters.jsonDocsUpdated++;
    }
  }
}

async function main() {
  console.log(`\n[Backfill WebP] Iniciando em modo: ${isDryRun ? 'DRY-RUN' : 'PRODUÇÃO (APPLY)'} | Bucket: ${BUCKET_NAME}`);
  await backfillMediaFiles();

  const [collections, groups, persons] = await Promise.all([
    prisma.collection.findMany({ select: { id: true, coverUrl: true } }),
    prisma.group.findMany({ select: { id: true, coverUrl: true } }),
    prisma.person.findMany({ select: { id: true, coverUrl: true } }),
  ]);

  await backfillCoverTable(
    'Collection',
    collections,
    (id, coverUrl) => prisma.collection.update({ where: { id }, data: { coverUrl } }),
    'collectionsUpdated',
  );
  await backfillCoverTable(
    'Group',
    groups,
    (id, coverUrl) => prisma.group.update({ where: { id }, data: { coverUrl } }),
    'groupsUpdated',
  );
  await backfillCoverTable(
    'Person',
    persons,
    (id, coverUrl) => prisma.person.update({ where: { id }, data: { coverUrl } }),
    'personsUpdated',
  );

  await backfillPersonAlbumImages();
  await backfillJsonConfigsAndPages();

  console.log('\n[Backfill WebP] Resumo Final:', counters);
}

main()
  .catch((err) => {
    console.error('[Backfill WebP] Erro fatal:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
