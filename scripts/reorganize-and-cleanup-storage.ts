/**
 * Script de Reorganização e Limpeza de Órfãos no Storage (MinIO / S3).
 *
 * Garante que 100% dos arquivos estejam organizados na taxonomia estrita:
 * bucket-principal/
 * ├── acervos/{ano}/{mes}/{fileId}/originals/ | webp/ | thumbs/ | capa/originals/ | capa/thumbs/
 * ├── colecoes/{colecaoSlug}/capa_*.webp | thumbs/
 * ├── grupos/{grupoSlug}/capa_*.webp
 * ├── personalidades/{pessoaSlug}/capa_*.webp | album/{id}/originals/ | thumbs/
 * ├── marca/logos/ | favicon/ | brasao/
 * ├── home/banners/
 * └── tmp/
 *
 * Identifica e remove todos os arquivos órfãos não referenciados no banco.
 *
 * Execução: npx tsx --env-file=.env scripts/reorganize-and-cleanup-storage.ts
 */

import { prisma } from '../src/lib/db';
import {
  ListObjectsV2Command,
  CopyObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  type ListObjectsV2CommandOutput,
} from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '../src/lib/storage/s3-client';
import { buildStorageKey } from '../src/lib/storage/path-builder';
import { StorageFolder, MediaVariant } from '../src/lib/storage/contracts';
import { parseMediaFraming, stringifyMediaFraming } from '../src/lib/media/framing';

async function fileExists(key: string): Promise<boolean> {
  try {
    await s3Client.send(new HeadObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
    return true;
  } catch {
    return false;
  }
}

async function moveObject(sourceKey: string, targetKey: string): Promise<boolean> {
  if (sourceKey === targetKey) return true;

  try {
    const exists = await fileExists(sourceKey);
    if (!exists) {
      console.warn(`  ⚠️ Objeto fonte não encontrado: ${sourceKey}`);
      return false;
    }

    await s3Client.send(
      new CopyObjectCommand({
        Bucket: BUCKET_NAME,
        CopySource: `${BUCKET_NAME}/${encodeURIComponent(sourceKey)}`,
        Key: targetKey,
      })
    );

    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: sourceKey,
      })
    );

    console.log(`  📦 Movido: ${sourceKey} -> ${targetKey}`);
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  ❌ Erro ao mover ${sourceKey} para ${targetKey}:`, msg);
    return false;
  }
}

async function reorganizeBrandLogos(): Promise<Set<string>> {
  console.log('\n🎨 1. Reorganizando Marca e Identidade Visual (marca/logos/, marca/favicon/)...');
  const referencedKeys = new Set<string>();

  const setting = await prisma.systemSetting.findUnique({
    where: { key: 'tenant_config' },
  });

  if (!setting || typeof setting.value !== 'object') return referencedKeys;

  const config = setting.value as {
    brand?: {
      favicon?: string;
      logo?: {
        mark?: { src?: string };
        header?: { src?: string };
        headerDark?: { src?: string };
        secondary?: { src?: string };
      };
    };
  };
  let modified = false;

  const brand = config.brand || {};
  const logo = brand.logo || {};

  // Favicon
  if (brand.favicon && typeof brand.favicon === 'string') {
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(brand.favicon);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
    const filename = oldKey.split('/').pop() || 'favicon.png';
    const newKey = `marca/favicon/${filename}`;

    if (oldKey !== newKey) {
      await moveObject(oldKey, newKey);
      brand.favicon = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      modified = true;
    }
    referencedKeys.add(newKey);
  }

  // Logo Mark
  if (logo.mark?.src && typeof logo.mark.src === 'string') {
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(logo.mark.src);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
    const filename = oldKey.split('/').pop() || 'logo-mark.png';
    const sub = filename.includes('favicon') ? 'favicon' : 'logos';
    const newKey = `marca/${sub}/${filename}`;

    if (oldKey !== newKey) {
      await moveObject(oldKey, newKey);
      logo.mark.src = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      modified = true;
    }
    referencedKeys.add(newKey);
  }

  // Header Logo
  if (logo.header?.src && typeof logo.header.src === 'string') {
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(logo.header.src);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
    const filename = oldKey.split('/').pop() || 'logo-header.png';
    const newKey = `marca/logos/${filename}`;

    if (oldKey !== newKey) {
      await moveObject(oldKey, newKey);
      logo.header.src = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      modified = true;
    }
    referencedKeys.add(newKey);
  }

  // HeaderDark Logo
  if (logo.headerDark?.src && typeof logo.headerDark.src === 'string') {
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(logo.headerDark.src);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
    const filename = oldKey.split('/').pop() || 'logo-header-dark.png';
    const newKey = `marca/logos/${filename}`;

    if (oldKey !== newKey) {
      await moveObject(oldKey, newKey);
      logo.headerDark.src = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      modified = true;
    }
    referencedKeys.add(newKey);
  }

  // Secondary Logo
  if (logo.secondary?.src && typeof logo.secondary.src === 'string') {
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(logo.secondary.src);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
    const filename = oldKey.split('/').pop() || 'logo-secondary.png';
    const newKey = `marca/logos/${filename}`;

    if (oldKey !== newKey) {
      await moveObject(oldKey, newKey);
      logo.secondary.src = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      modified = true;
    }
    referencedKeys.add(newKey);
  }

  if (modified) {
    await prisma.systemSetting.update({
      where: { key: 'tenant_config' },
      data: { value: config },
    });
    console.log('  ✅ tenant_config atualizado com as novas URLs de marca.');
  }

  return referencedKeys;
}

async function reorganizeAcervos(): Promise<Set<string>> {
  console.log('\n🏛️ 2. Reorganizando Acervos (acervos/{YYYY}/{MM}/{fileId}/originals/ | thumbs/ | capa/)...');
  const referencedKeys = new Set<string>();

  const mediaFiles = await prisma.mediaFile.findMany({
    include: { item: { select: { createdAt: true } } },
  });

  for (const media of mediaFiles) {
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(media.url);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
    const fileId = media.id;
    const createdAt = media.item?.createdAt || new Date();
    const originalName = media.originalName || media.fileName || `${fileId}.bin`;

    const newKey = buildStorageKey(StorageFolder.ACERVOS, {
      fileId,
      originalName,
      date: createdAt,
      variant: MediaVariant.MASTER,
    });

    if (oldKey !== newKey) {
      await moveObject(oldKey, newKey);
      const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      await prisma.mediaFile.update({
        where: { id: media.id },
        data: { url: newUrl },
      });
    }
    referencedKeys.add(newKey);

    // Derivative WebP se existir
    const possibleWebpKey = newKey.replace('/originals/', '/webp/').replace(/\.[^.]+$/, '.webp');
    if (await fileExists(possibleWebpKey)) {
      referencedKeys.add(possibleWebpKey);
    }

    // Thumbnails e Capas de Documento
    if (media.thumbnailUrl) {
      const isDoc = !media.mimeType.startsWith('image/');
      const { cleanUrl: cleanThumbUrl, focalPoint: thumbFocal, fitMode: thumbFit } = parseMediaFraming(media.thumbnailUrl);
      const oldThumbKey = cleanThumbUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
      const newThumbKey = buildStorageKey(StorageFolder.ACERVOS, {
        fileId,
        originalName,
        date: createdAt,
        variant: isDoc ? MediaVariant.DOC_COVER_THUMBNAIL : MediaVariant.THUMBNAIL,
      });

      if (oldThumbKey !== newThumbKey) {
        await moveObject(oldThumbKey, newThumbKey);
        const newThumbUrl = stringifyMediaFraming(`/api/media/${newThumbKey}`, thumbFocal, thumbFit);
        await prisma.mediaFile.update({
          where: { id: media.id },
          data: { thumbnailUrl: newThumbUrl },
        });
      }
      referencedKeys.add(newThumbKey);

      // Se for documento, mover também o original da capa se estava em pasta antiga
      if (isDoc) {
        const oldBaseDir = oldThumbKey.substring(0, oldThumbKey.lastIndexOf('/'));
        const parentDir = oldBaseDir.substring(0, oldBaseDir.lastIndexOf('/'));
        if (parentDir && parentDir !== `acervos/${createdAt.getUTCFullYear()}/${(createdAt.getUTCMonth() + 1).toString().padStart(2, '0')}/${fileId}`) {
          try {
            const listRes = await s3Client.send(
              new ListObjectsV2Command({
                Bucket: BUCKET_NAME,
                Prefix: `${parentDir}/originals/`,
              })
            );
            for (const item of listRes.Contents || []) {
              if (item.Key && item.Key !== newKey) {
                const coverOrigFilename = item.Key.split('/').pop() || 'capa.jpg';
                const newCoverOrigKey = buildStorageKey(StorageFolder.ACERVOS, {
                  fileId,
                  originalName: coverOrigFilename,
                  date: createdAt,
                  variant: MediaVariant.DOC_COVER,
                });
                if (item.Key !== newCoverOrigKey) {
                  await moveObject(item.Key, newCoverOrigKey);
                }
                referencedKeys.add(newCoverOrigKey);
              }
            }
          } catch (_) {}
        }
      }
    }
  }

  return referencedKeys;
}

async function reorganizeCollections(): Promise<Set<string>> {
  console.log('\n📚 3. Reorganizando Coleções (colecoes/{slug}/capa_*.webp | thumbs/)...');
  const referencedKeys = new Set<string>();

  const collections = await prisma.collection.findMany({
    where: { coverUrl: { not: null } },
  });

  for (const col of collections) {
    if (!col.coverUrl) continue;
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(col.coverUrl);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
    const ext = oldKey.split('.').pop() || 'webp';

    const newKey = buildStorageKey(StorageFolder.COLECOES, {
      slug: col.slug,
      fileId: col.id,
      ext,
    });

    if (oldKey !== newKey) {
      await moveObject(oldKey, newKey);
      const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      await prisma.collection.update({
        where: { id: col.id },
        data: { coverUrl: newUrl },
      });
    }
    referencedKeys.add(newKey);
  }

  return referencedKeys;
}

async function reorganizeGroups(): Promise<Set<string>> {
  console.log('\n🏷️ 4. Reorganizando Grupos (grupos/{slug}/capa_*.webp)...');
  const referencedKeys = new Set<string>();

  const groups = await prisma.group.findMany({
    where: { coverUrl: { not: null } },
  });

  for (const grp of groups) {
    if (!grp.coverUrl) continue;
    const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(grp.coverUrl);
    const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
    const ext = oldKey.split('.').pop() || 'webp';

    const newKey = buildStorageKey(StorageFolder.GRUPOS, {
      slug: grp.slug,
      fileId: grp.id,
      ext,
    });

    if (oldKey !== newKey) {
      await moveObject(oldKey, newKey);
      const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
      await prisma.group.update({
        where: { id: grp.id },
        data: { coverUrl: newUrl },
      });
    }
    referencedKeys.add(newKey);
  }

  return referencedKeys;
}

async function reorganizePersonalities(): Promise<Set<string>> {
  console.log('\n👤 5. Reorganizando Personalidades (personalidades/{slug}/capa_*.webp | album/)...');
  const referencedKeys = new Set<string>();

  const people = await prisma.person.findMany({
    include: { albumImages: true },
  });

  for (const person of people) {
    // 1. Capa
    if (person.coverUrl) {
      const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(person.coverUrl);
      const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
      const ext = oldKey.split('.').pop() || 'webp';

      const newKey = buildStorageKey(StorageFolder.PERSONALIDADES, {
        slug: person.slug,
        fileId: person.id,
        ext,
      });

      if (oldKey !== newKey) {
        await moveObject(oldKey, newKey);
        const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
        await prisma.person.update({
          where: { id: person.id },
          data: { coverUrl: newUrl },
        });
      }
      referencedKeys.add(newKey);
    }

    // 2. Álbum
    for (const item of person.albumImages) {
      const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(item.url);
      const oldKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');
      const newKey = buildStorageKey(StorageFolder.PERSONALIDADES, {
        slug: person.slug,
        subCategory: 'album',
        fileId: item.id,
        originalName: item.fileName || `${item.id}.jpg`,
        variant: MediaVariant.MASTER,
      });

      if (oldKey !== newKey) {
        await moveObject(oldKey, newKey);
        const newUrl = stringifyMediaFraming(`/api/media/${newKey}`, focalPoint, fitMode);
        await prisma.personAlbumImage.update({
          where: { id: item.id },
          data: { url: newUrl },
        });
      }
      referencedKeys.add(newKey);
    }
  }

  return referencedKeys;
}

async function purgeOrphanObjects(activeKeys: Set<string>) {
  console.log('\n🧹 6. Varrendo bucket e expurgando arquivos órfãos...');
  let continuationToken: string | undefined = undefined;
  let orphanCount = 0;

  do {
    const res: ListObjectsV2CommandOutput = await s3Client.send(
      new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        ContinuationToken: continuationToken,
      })
    );
    const objects = res.Contents || [];

    for (const obj of objects) {
      if (!obj.Key) continue;
      if (!activeKeys.has(obj.Key)) {
        console.log(`  🗑️ Deletando órfão não referenciado: ${obj.Key}`);
        await s3Client.send(
          new DeleteObjectCommand({
            Bucket: BUCKET_NAME,
            Key: obj.Key,
          })
        );
        orphanCount++;
      }
    }

    continuationToken = res.NextContinuationToken;
  } while (continuationToken);

  console.log(`  ✅ Total de arquivos órfãos expurgados: ${orphanCount}`);
}

async function main() {
  console.log('🚀 Iniciando reorganização estrita e expurgo do Storage...');
  try {
    const brandKeys = await reorganizeBrandLogos();
    const acervoKeys = await reorganizeAcervos();
    const collectionKeys = await reorganizeCollections();
    const groupKeys = await reorganizeGroups();
    const personalityKeys = await reorganizePersonalities();

    const allActiveKeys = new Set<string>([
      ...brandKeys,
      ...acervoKeys,
      ...collectionKeys,
      ...groupKeys,
      ...personalityKeys,
    ]);

    console.log(`\n📊 Total de arquivos ativos no sistema: ${allActiveKeys.size}`);
    await purgeOrphanObjects(allActiveKeys);

    console.log('\n✨ Auditoria, reorganização e limpeza do Bucket concluídas com sucesso!');
  } catch (error) {
    console.error('❌ Erro fatal:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
