import { S3Client, ListObjectsV2Command, DeleteObjectsCommand, type ListObjectsV2CommandOutput } from '@aws-sdk/client-s3';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/index.js';

const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
  region: process.env.S3_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY || 'admin',
    secretAccessKey: process.env.S3_SECRET_KEY || 'admin123',
  },
  forcePathStyle: true,
});

const BUCKET = process.env.S3_BUCKET_NAME || 'whitememo-local';
const dbUrl = process.env.DATABASE_URL || 'postgresql://snm_admin:snm_password_2026_sec!@localhost:5433/white_memo?schema=public';
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: dbUrl }) });

async function run() {
  console.log(`[Storage Cleanup] Conectando ao bucket "${BUCKET}" em ${process.env.S3_ENDPOINT || 'http://localhost:9000'}...`);
  let continuationToken: string | undefined = undefined;
  const allObjects: Array<{ Key: string; Size?: number }> = [];

  do {
    const res: ListObjectsV2CommandOutput = await s3.send(
      new ListObjectsV2Command({
        Bucket: BUCKET,
        ContinuationToken: continuationToken,
      })
    );
    if (res.Contents) {
      for (const item of res.Contents) {
        if (item.Key) allObjects.push({ Key: item.Key, Size: item.Size });
      }
    }
    continuationToken = res.NextContinuationToken;
  } while (continuationToken);

  console.log(`\n[Storage Cleanup] Total de objetos encontrados no MinIO: ${allObjects.length}`);
  for (const obj of allObjects) {
    console.log(`  - ${obj.Key} (${obj.Size} bytes)`);
  }

  // Buscar todas as mídias, capas e álbuns ativos no banco de dados
  const [items, mediaFiles, collections, persons, groups, albumImages, systemSettings] = await Promise.all([
    prisma.item.findMany({ select: { id: true } }),
    prisma.mediaFile.findMany({ select: { id: true, url: true, thumbnailUrl: true } }),
    prisma.collection.findMany({ select: { id: true, coverUrl: true } }),
    prisma.person.findMany({ select: { id: true, coverUrl: true } }),
    prisma.group.findMany({ select: { id: true, coverUrl: true } }),
    prisma.personAlbumImage.findMany({ select: { id: true, url: true } }),
    prisma.systemSetting.findMany(),
  ]);

  const activeKeys = new Set<string>();

  const extractKey = (url?: string | null) => {
    if (!url) return;
    const clean = url.split('?')[0].trim();
    if (clean.startsWith('/api/media/')) {
      const key = clean.replace(/^\/api\/media\//, '');
      activeKeys.add(key);

      // Adicionar derivadas esperadas
      if (key.includes('/originals/')) {
        activeKeys.add(key.replace('/originals/', '/thumbs/').replace(/\.[^.]+$/, '.webp'));
        activeKeys.add(key.replace('/originals/', '/webp/').replace(/\.[^.]+$/, '.webp'));
      }
      if (key.includes('/capa/originals/')) {
        activeKeys.add(key.replace('/capa/originals/', '/capa/thumbs/').replace(/\.[^.]+$/, '.webp'));
        activeKeys.add(key.replace('/capa/originals/', '/capa/webp/').replace(/\.[^.]+$/, '.webp'));
      }
      if (key.startsWith('home/banners/')) {
        const file = key.replace('home/banners/', '');
        activeKeys.add(`home/banners/thumbs/${file.replace(/\.[^.]+$/, '.webp')}`);
        activeKeys.add(`home/banners/webp/${file.replace(/\.[^.]+$/, '.webp')}`);
      }
      if (key.startsWith('marca/logos/')) {
        const file = key.replace('marca/logos/', '');
        activeKeys.add(`marca/logos/thumbs/${file.replace(/\.[^.]+$/, '.webp')}`);
        activeKeys.add(`marca/logos/webp/${file.replace(/\.[^.]+$/, '.webp')}`);
      }
    }
  };

  mediaFiles.forEach((m) => {
    extractKey(m.url);
    extractKey(m.thumbnailUrl);
  });
  collections.forEach((c) => extractKey(c.coverUrl));
  persons.forEach((p) => extractKey(p.coverUrl));
  groups.forEach((g) => extractKey(g.coverUrl));
  albumImages.forEach((a) => extractKey(a.url));

  // Checar configurações do sistema (ex: home sections, logos)
  for (const s of systemSettings) {
    const raw = JSON.stringify(s.value);
    const matches = raw.match(/\/api\/media\/[a-zA-Z0-9_\-\/.]+/g);
    if (matches) {
      matches.forEach((m) => extractKey(m));
    }
  }

  console.log(`\n[Storage Cleanup] Chaves ativas em uso no Banco: ${activeKeys.size}`);
  for (const k of activeKeys) {
    console.log(`  * [ATIVO] ${k}`);
  }

  const orphanObjects = allObjects.filter((o) => !activeKeys.has(o.Key));
  console.log(`\n[Storage Cleanup] Objetos órfãos / apagados no banco a serem removidos do MinIO (${orphanObjects.length}):`);
  for (const o of orphanObjects) {
    console.log(`  x [DELETAR] ${o.Key}`);
  }

  if (orphanObjects.length > 0) {
    console.log(`\n[Storage Cleanup] Excluindo ${orphanObjects.length} arquivos do MinIO...`);
    const batchSize = 500;
    for (let i = 0; i < orphanObjects.length; i += batchSize) {
      const chunk = orphanObjects.slice(i, i + batchSize);
      await s3.send(
        new DeleteObjectsCommand({
          Bucket: BUCKET,
          Delete: {
            Objects: chunk.map((c) => ({ Key: c.Key })),
          },
        })
      );
    }
    console.log('[Storage Cleanup] ✅ Todos os arquivos órfãos foram removidos do MinIO com sucesso!');
  } else {
    console.log('[Storage Cleanup] ✅ O bucket já está limpo, sem arquivos órfãos.');
  }

  await prisma.$disconnect();
}

run().catch((err) => {
  console.error('[Storage Cleanup] Erro:', err);
  process.exit(1);
});
