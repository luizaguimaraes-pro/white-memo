import 'server-only';
import path from 'node:path';
import {
  S3Client,
  ListObjectsV2Command,
  DeleteObjectsCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';

import type {
  StorageCleanupResult,
  StorageCleanupOptions as BaseStorageCleanupOptions,
} from './types';

export type { StorageCleanupResult };

export interface StorageCleanupOptions extends BaseStorageCleanupOptions {
  readonly s3Override?: S3Client;
}

/**
 * Normaliza URLs salvas no banco para a respectiva chave de objeto no S3.
 */
export function normalizeUrlToKey(url?: string | null): string | null {
  if (!url) return null;
  const clean = url.split(/[?#]/)[0];
  const match = clean.match(/^\/api\/media\/(.+)$/);
  if (match) return match[1];
  if (clean.startsWith('/uploads/')) return clean.replace('/uploads/', '');
  if (clean.startsWith('uploads/')) return clean.replace('uploads/', '');
  return clean.replace(/^\//, '');
}

/**
 * Mapeia todas as chaves de arquivos de mídia ativamente referenciadas no banco de dados.
 */
export async function collectActiveStorageKeys(): Promise<Set<string>> {
  const activeKeys = new Set<string>();

  const addKeyAndDerivatives = (k: string | null) => {
    if (!k) return;
    activeKeys.add(k);
    const dir = path.dirname(k);
    const base = path.basename(k);
    const name = base.replace(/\.[^.]+$/, '');
    activeKeys.add(path.join(dir, `thumb_${name}.webp`).replace(/^\.\//, ''));
    activeKeys.add(path.join(dir, `thumb_${base}.webp`).replace(/^\.\//, ''));
    activeKeys.add(path.join(dir, `${name}.webp`).replace(/^\.\//, ''));
  };

  try {
    // 1. Coleções
    const collections = await prisma.collection.findMany({ select: { coverUrl: true } });
    for (const c of collections) {
      addKeyAndDerivatives(normalizeUrlToKey(c.coverUrl));
    }

    // 2. Grupos
    const groups = await prisma.group.findMany({ select: { coverUrl: true } });
    for (const g of groups) {
      addKeyAndDerivatives(normalizeUrlToKey(g.coverUrl));
    }

    // 3. Personalidades e Álbuns
    const people = await prisma.person.findMany({ select: { coverUrl: true } });
    for (const p of people) {
      addKeyAndDerivatives(normalizeUrlToKey(p.coverUrl));
    }

    const albums = await prisma.personAlbumImage.findMany({ select: { url: true } });
    for (const a of albums) {
      addKeyAndDerivatives(normalizeUrlToKey(a.url));
    }

    // 4. Arquivos de Mídia de Itens de Acervo
    const mediaFiles = await prisma.mediaFile.findMany({
      select: { url: true, thumbnailUrl: true },
    });
    for (const m of mediaFiles) {
      addKeyAndDerivatives(normalizeUrlToKey(m.url));
      addKeyAndDerivatives(normalizeUrlToKey(m.thumbnailUrl));
    }
  } catch (error) {
    logger.error({ err: error }, '[GarbageCollector] Falha ao consultar chaves ativas no banco');
    throw error;
  }

  return activeKeys;
}

/**
 * Determina se a chave pertence a pastas estruturais protegidas de marca e layout.
 */
export function isProtectedStorageKey(key: string): boolean {
  if (!key) return true;
  const protectedPrefixes = ['marca/', 'home/', 'logos/', 'site/', 'defaults/'];
  return protectedPrefixes.some((prefix) => key.startsWith(prefix));
}

/**
 * Cria ou recupera cliente S3 configurado para a operação.
 */
function getClient(options?: StorageCleanupOptions): { s3: S3Client; bucketName: string } {
  if (options?.s3Override && options?.bucketOverride) {
    return { s3: options.s3Override, bucketName: options.bucketOverride };
  }

  const endpoint = process.env.S3_ENDPOINT || 'http://localhost:9000';
  const bucketName = options?.bucketOverride || process.env.S3_BUCKET_NAME || 'whitememo-local';

  const s3 =
    options?.s3Override ||
    new S3Client({
      endpoint,
      region: process.env.S3_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || 'admin',
        secretAccessKey: process.env.S3_SECRET_KEY || 'admin123',
      },
      forcePathStyle: true,
    });

  return { s3, bucketName };
}

/**
 * Executa a higienização inteligente do armazenamento:
 * - Localiza e expurga mídias temporárias expiradas (uploads/tmp/ > 24h)
 * - Identifica arquivos órfãos sem referência no PostgreSQL
 * - Deleta de forma transacional e calcula os bytes liberados
 */
export async function runStorageCleanup(
  options: StorageCleanupOptions = {}
): Promise<StorageCleanupResult> {
  const { s3, bucketName } = getClient(options);
  const maxAgeHours = options.maxAgeHoursTmp ?? 24;
  const now = Date.now();
  const maxAgeMs = maxAgeHours * 60 * 60 * 1000;

  const errors: string[] = [];
  let scannedCount = 0;
  let deletedCount = 0;
  let preservedCount = 0;
  let freedBytes = 0;

  try {
    const activeKeys = await collectActiveStorageKeys();

    const keysToDelete: Array<{ key: string; size: number }> = [];
    let continuationToken: string | undefined = undefined;

    do {
      const listCmd: ListObjectsV2Command = new ListObjectsV2Command({
        Bucket: bucketName,
        ContinuationToken: continuationToken,
        MaxKeys: 1000,
      });

      const resp = await s3.send(listCmd);
      const contents = resp.Contents || [];
      scannedCount += contents.length;

      for (const obj of contents) {
        const key = obj.Key;
        if (!key) continue;

        const size = obj.Size ?? 0;

        // 1. Arquivos de marca/layout sempre protegidos
        if (isProtectedStorageKey(key)) {
          preservedCount++;
          continue;
        }

        // 2. Arquivos na pasta temporária (uploads/tmp/)
        if (key.startsWith('uploads/tmp/') || key.startsWith('tmp/')) {
          const lastModified = obj.LastModified ? new Date(obj.LastModified).getTime() : now;
          if (now - lastModified > maxAgeMs) {
            keysToDelete.push({ key, size });
          } else {
            preservedCount++;
          }
          continue;
        }

        // 3. Arquivos de acervo referenciados no banco
        if (activeKeys.has(key)) {
          preservedCount++;
          continue;
        }

        // 4. Arquivo órfão detectado
        keysToDelete.push({ key, size });
      }

      continuationToken = resp.NextContinuationToken;
    } while (continuationToken);

    // Executa a exclusão se não for simulação (dry-run)
    if (!options.dryRun && keysToDelete.length > 0) {
      // Deleta em lotes de até 1000 chaves (limite do DeleteObjectsCommand)
      for (let i = 0; i < keysToDelete.length; i += 1000) {
        const batch = keysToDelete.slice(i, i + 1000);
        try {
          await s3.send(
            new DeleteObjectsCommand({
              Bucket: bucketName,
              Delete: {
                Objects: batch.map((b) => ({ Key: b.key })),
                Quiet: true,
              },
            })
          );
          deletedCount += batch.length;
          freedBytes += batch.reduce((sum, b) => sum + b.size, 0);
        } catch (batchErr) {
          // Fallback para deleção individual caso o lote falhe
          for (const item of batch) {
            try {
              await s3.send(new DeleteObjectCommand({ Bucket: bucketName, Key: item.key }));
              deletedCount++;
              freedBytes += item.size;
            } catch (singleErr) {
              const msg = `Falha ao excluir chave ${item.key}: ${
                singleErr instanceof Error ? singleErr.message : String(singleErr)
              }`;
              errors.push(msg);
              logger.warn({ key: item.key, err: singleErr }, '[GarbageCollector] Falha ao excluir objeto');
            }
          }
        }
      }
    } else if (options.dryRun) {
      deletedCount = keysToDelete.length;
      freedBytes = keysToDelete.reduce((sum, b) => sum + b.size, 0);
    }

    logger.info(
      {
        scannedCount,
        deletedCount,
        preservedCount,
        freedBytes,
        dryRun: Boolean(options.dryRun),
      },
      '[GarbageCollector] Higienização de armazenamento concluída'
    );

    return {
      scannedCount,
      deletedCount,
      preservedCount,
      freedBytes,
      errors,
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    errors.push(errMsg);
    logger.error({ err: error }, '[GarbageCollector] Erro durante higienização de armazenamento');
    return {
      scannedCount,
      deletedCount,
      preservedCount,
      freedBytes,
      errors,
    };
  }
}
