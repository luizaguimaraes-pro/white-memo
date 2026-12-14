/**
 * Script de migração e reorganização da hierarquia do Storage (MinIO / S3).
 *
 * Transfere arquivos legados da estrutura plana para a nova taxonomia hierárquica
 * por domínio e subpastas contextuais (originals/, thumbs/, etc.), atualizando
 * atomicamente as referências de URL no banco de dados Postgres / Prisma.
 *
 * Execução: npx tsx scripts/migrate-storage-hierarchy.ts
 */

import { prisma } from '../src/lib/db';
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '../src/lib/storage/s3-client';
import { buildStorageKey } from '../src/lib/storage/path-builder';
import { StorageFolder, MediaVariant } from '../src/lib/storage/contracts';
import { parseMediaFraming, stringifyMediaFraming } from '../src/lib/media/framing';

async function fileExistsInS3(key: string): Promise<boolean> {
  try {
    await s3Client.send(new HeadObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
    return true;
  } catch {
    return false;
  }
}

async function moveS3Object(sourceKey: string, targetKey: string): Promise<boolean> {
  if (sourceKey === targetKey) return true;

  try {
    const exists = await fileExistsInS3(sourceKey);
    if (!exists) {
      console.warn(`  [Aviso] Objeto de origem não encontrado no bucket: ${sourceKey}`);
      return false;
    }

    // 1. Copia para o novo caminho hierárquico
    await s3Client.send(
      new CopyObjectCommand({
        Bucket: BUCKET_NAME,
        CopySource: `${BUCKET_NAME}/${encodeURIComponent(sourceKey)}`,
        Key: targetKey,
      })
    );

    // 2. Remove o objeto legado da raiz antiga
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: sourceKey,
      })
    );

    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  [Erro] Falha ao mover objeto de ${sourceKey} para ${targetKey}:`, msg);
    return false;
  }
}

async function migrateAcervoFiles() {
  console.log('\n📦 Migrando arquivos de Acervo (MediaFiles)...');
  const mediaFiles = await prisma.mediaFile.findMany({
    include: { item: { select: { createdAt: true } } },
  });

  let migratedCount = 0;

  for (const media of mediaFiles) {
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(media.url);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');

    // Se já estiver na estrutura nova hierárquica (com /originals/), pula
    if (oldKey.includes('/originals/')) continue;

    const fileId = media.id;
    const createdAt = media.item?.createdAt || new Date();
    const originalName = media.originalName || media.fileName || `${fileId}.bin`;

    const newKey = buildStorageKey(StorageFolder.ACERVOS, {
      fileId,
      originalName,
      date: createdAt,
      variant: MediaVariant.MASTER,
    });

    console.log(`  -> Movendo: ${oldKey} => ${newKey}`);
    const moved = await moveS3Object(oldKey, newKey);

    if (moved) {
      const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);

      // Tratar thumbnail se houver
      let newThumbUrl: string | null = null;
      if (media.thumbnailUrl) {
        const { cleanUrl: cleanThumbUrl, focalPoint: thumbFocal, fitMode: thumbFit } = parseMediaFraming(media.thumbnailUrl);
        const oldThumbKey = cleanThumbUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
        const newThumbKey = buildStorageKey(StorageFolder.ACERVOS, {
          fileId,
          originalName,
          date: createdAt,
          variant: MediaVariant.THUMBNAIL,
        });

        if (oldThumbKey !== oldKey) {
          await moveS3Object(oldThumbKey, newThumbKey);
        }
        newThumbUrl = stringifyMediaFraming(`/api/media/${newThumbKey}`, thumbFocal, thumbFit);
      }

      await prisma.mediaFile.update({
        where: { id: media.id },
        data: {
          url: newUrl,
          thumbnailUrl: newThumbUrl,
        },
      });

      migratedCount++;
    }
  }

  console.log(`  ✅ Acervos migrados: ${migratedCount} arquivos.`);
}

async function migrateCollections() {
  console.log('\n📚 Migrando capas de Coleções...');
  const collections = await prisma.collection.findMany({
    where: { coverUrl: { not: null } },
  });

  let count = 0;
  for (const col of collections) {
    if (!col.coverUrl) continue;
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(col.coverUrl);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');

    // Se já estiver na estrutura nova (colecoes/{slug}/capa_...), pula
    if (oldKey.startsWith(`colecoes/${col.slug}/`)) continue;

    const ext = oldKey.split('.').pop() || 'webp';
    const newKey = buildStorageKey(StorageFolder.COLECOES, {
      slug: col.slug,
      fileId: col.id,
      ext,
    });

    console.log(`  -> Movendo capa: ${oldKey} => ${newKey}`);
    const moved = await moveS3Object(oldKey, newKey);
    if (moved) {
      const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      await prisma.collection.update({
        where: { id: col.id },
        data: { coverUrl: newUrl },
      });
      count++;
    }
  }
  console.log(`  ✅ Coleções migradas: ${count} capas.`);
}

async function migrateGroups() {
  console.log('\n🏷️ Migrando capas de Grupos de Coleção...');
  const groups = await prisma.group.findMany({
    where: { coverUrl: { not: null } },
  });

  let count = 0;
  for (const grp of groups) {
    if (!grp.coverUrl) continue;
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(grp.coverUrl);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');

    if (oldKey.startsWith(`grupos/${grp.slug}/`)) continue;

    const ext = oldKey.split('.').pop() || 'webp';
    const newKey = buildStorageKey(StorageFolder.GRUPOS, {
      slug: grp.slug,
      fileId: grp.id,
      ext,
    });

    console.log(`  -> Movendo capa do grupo: ${oldKey} => ${newKey}`);
    const moved = await moveS3Object(oldKey, newKey);
    if (moved) {
      const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      await prisma.group.update({
        where: { id: grp.id },
        data: { coverUrl: newUrl },
      });
      count++;
    }
  }
  console.log(`  ✅ Grupos migrados: ${count} capas.`);
}

async function migratePersonalities() {
  console.log('\n👤 Migrando personalidades (capas e álbuns)...');
  const people = await prisma.person.findMany({
    include: { albumImages: true },
  });

  let count = 0;
  for (const person of people) {
    // 1. Capa
    if (person.coverUrl) {
      const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(person.coverUrl);
      const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');

      if (!oldKey.startsWith(`personalidades/${person.slug}/capa_`)) {
        const ext = oldKey.split('.').pop() || 'webp';
        const newKey = buildStorageKey(StorageFolder.PERSONALIDADES, {
          slug: person.slug,
          fileId: person.id,
          ext,
        });

        console.log(`  -> Movendo retrato: ${oldKey} => ${newKey}`);
        const moved = await moveS3Object(oldKey, newKey);
        if (moved) {
          const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
          await prisma.person.update({
            where: { id: person.id },
            data: { coverUrl: newUrl },
          });
          count++;
        }
      }
    }

    // 2. Álbum
    for (const item of person.albumImages) {
      const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(item.url);
      const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');

      if (!oldKey.includes('/album/')) {
        const newKey = buildStorageKey(StorageFolder.PERSONALIDADES, {
          slug: person.slug,
          subCategory: 'album',
          fileId: item.id,
          originalName: item.fileName || `${item.id}.jpg`,
          variant: MediaVariant.MASTER,
        });

        console.log(`  -> Movendo foto de álbum: ${oldKey} => ${newKey}`);
        const moved = await moveS3Object(oldKey, newKey);
        if (moved) {
          const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
          await prisma.personAlbumImage.update({
            where: { id: item.id },
            data: { url: newUrl },
          });
        }
      }
    }
  }
  console.log(`  ✅ Personalidades migradas.`);
}

async function main() {
  console.log('🚀 Iniciando migração de taxonomia e hierarquia do Storage...');
  try {
    await migrateAcervoFiles();
    await migrateCollections();
    await migrateGroups();
    await migratePersonalities();
    console.log('\n🎉 Hierarquia de pastas no Storage atualizada com sucesso!');
  } catch (error) {
    console.error('❌ Erro durante a migração do storage:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
