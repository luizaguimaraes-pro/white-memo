import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { S3Client, ListObjectsV2Command, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { prisma } from '../src/lib/db';

const endpoint = process.env.S3_ENDPOINT || 'http://localhost:9000';
const accessKeyId = process.env.S3_ACCESS_KEY || 'admin';
const secretAccessKey = process.env.S3_SECRET_KEY || 'admin123';
const bucketName = process.env.S3_BUCKET_NAME || 'whitememo-local';

const s3 = new S3Client({
  endpoint,
  region: process.env.S3_REGION || 'us-east-1',
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
  forcePathStyle: true,
});

function normalizeUrlToKey(url?: string | null): string | null {
  if (!url) return null;
  const clean = url.split(/[?#]/)[0];
  const match = clean.match(/^\/api\/media\/(.+)$/);
  if (match) return match[1];
  if (clean.startsWith('/uploads/')) return clean.replace('/uploads/', '');
  if (clean.startsWith('uploads/')) return clean.replace('uploads/', '');
  return clean;
}

async function collectActiveKeys(): Promise<Set<string>> {
  const activeKeys = new Set<string>();

  // 1. Coleções
  const collections = await prisma.collection.findMany({ select: { coverUrl: true } });
  for (const c of collections) {
    const k = normalizeUrlToKey(c.coverUrl);
    if (k) {
      activeKeys.add(k);
      // Inclui a respectiva thumbnail WebP
      const dir = path.dirname(k);
      const base = path.basename(k);
      const name = base.replace(/\.[^.]+$/, '');
      activeKeys.add(path.join(dir, `thumb_${name}.webp`).replace(/^\.\//, ''));
      activeKeys.add(path.join(dir, `thumb_${base}.webp`).replace(/^\.\//, ''));
    }
  }

  // 2. Grupos
  const groups = await prisma.group.findMany({ select: { coverUrl: true } });
  for (const g of groups) {
    const k = normalizeUrlToKey(g.coverUrl);
    if (k) {
      activeKeys.add(k);
      const dir = path.dirname(k);
      const base = path.basename(k);
      const name = base.replace(/\.[^.]+$/, '');
      activeKeys.add(path.join(dir, `thumb_${name}.webp`).replace(/^\.\//, ''));
      activeKeys.add(path.join(dir, `thumb_${base}.webp`).replace(/^\.\//, ''));
    }
  }

  // 3. Personalidades e Álbuns
  const people = await prisma.person.findMany({ select: { coverUrl: true } });
  for (const p of people) {
    const k = normalizeUrlToKey(p.coverUrl);
    if (k) {
      activeKeys.add(k);
      const dir = path.dirname(k);
      const base = path.basename(k);
      const name = base.replace(/\.[^.]+$/, '');
      activeKeys.add(path.join(dir, `thumb_${name}.webp`).replace(/^\.\//, ''));
    }
  }

  const albums = await prisma.personAlbumImage.findMany({ select: { url: true } });
  for (const a of albums) {
    const k = normalizeUrlToKey(a.url);
    if (k) activeKeys.add(k);
  }

  // 4. MediaFile (Itens do Acervo)
  const mediaFiles = await prisma.mediaFile.findMany({ select: { url: true, thumbnailUrl: true } });
  for (const m of mediaFiles) {
    const k = normalizeUrlToKey(m.url);
    if (k) activeKeys.add(k);
    const tk = normalizeUrlToKey(m.thumbnailUrl);
    if (tk) activeKeys.add(tk);
  }

  // 5. Marca do Tenant (toda a pasta 'marca/' é preservada por regra)
  return activeKeys;
}

async function main() {
  console.log('🔍 Mapeando chaves de mídia em uso no banco de dados e na configuração...');
  const activeKeys = await collectActiveKeys();
  console.log(`Chaves ativas encontradas: ${activeKeys.size}`);

  console.log(`\n📦 Listando objetos no bucket MinIO "${bucketName}"...`);
  const listResp = await s3.send(new ListObjectsV2Command({ Bucket: bucketName }));
  const objects = listResp.Contents || [];

  let orphanCount = 0;
  let preservedCount = 0;

  for (const obj of objects) {
    const key = obj.Key;
    if (!key) continue;

    // Preserva arquivos de marca institucional
    if (key.startsWith('marca/')) {
      console.log(`🛡️  [Preservado - Marca]: ${key}`);
      preservedCount++;
      continue;
    }

    if (activeKeys.has(key)) {
      console.log(`✅ [Ativo]: ${key}`);
      preservedCount++;
    } else {
      console.log(`🗑️  [Órfão detectado]: ${key} (${obj.Size} bytes) -> Excluindo...`);
      await s3.send(new DeleteObjectCommand({ Bucket: bucketName, Key: key }));

      // Exclui também cópia local se existir
      const localPath = path.join(process.cwd(), 'public', 'uploads', key);
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
      orphanCount++;
    }
  }

  // Limpeza de arquivos locais na pasta public/uploads
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  if (fs.existsSync(uploadsDir)) {
    const cleanLocalDir = (dir: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relKey = path.relative(uploadsDir, fullPath);
        if (entry.isDirectory()) {
          cleanLocalDir(fullPath);
          if (fs.readdirSync(fullPath).length === 0) {
            fs.rmdirSync(fullPath);
          }
        } else if (entry.isFile()) {
          if (!relKey.startsWith('marca/') && !activeKeys.has(relKey)) {
            console.log(`🗑️  [Órfão local excluído]: ${relKey}`);
            fs.unlinkSync(fullPath);
          }
        }
      }
    };
    cleanLocalDir(uploadsDir);
  }

  console.log('\n================ RESUMO DA LIMPEZA ================');
  console.log(`Total de objetos verificados : ${objects.length}`);
  console.log(`Objetos ativos preservados   : ${preservedCount}`);
  console.log(`Objetos órfãos excluídos     : ${orphanCount}`);
  console.log('====================================================\n');
}

main()
  .then(() => prisma.$disconnect())
  .catch((err) => {
    console.error('Erro na limpeza de órfãos:', err);
    prisma.$disconnect();
    process.exit(1);
  });
