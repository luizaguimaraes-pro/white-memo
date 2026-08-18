import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { createHash } from 'node:crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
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

function createSvgCover(patternType: 'grid' | 'waves' | 'circles' | 'cadastral', color: string): Buffer {
  // Arte abstrata 4:3 (800x600) geométrica e minimalista que harmoniza perfeitamente com os cards sem cortar texto
  let pattern = '';

  if (patternType === 'grid') {
    pattern = `
      <defs>
        <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.5"/>
        </pattern>
      </defs>
      <rect width="800" height="600" fill="url(#grid-pattern)" />
      <circle cx="650" cy="150" r="220" stroke="rgba(255,255,255,0.12)" stroke-width="2" fill="none" />
      <circle cx="650" cy="150" r="140" stroke="rgba(255,255,255,0.08)" stroke-width="1.5" fill="none" />
      <circle cx="650" cy="150" r="60" stroke="rgba(255,255,255,0.15)" stroke-width="2" fill="rgba(255,255,255,0.03)" />
      <path d="M 100 500 L 350 250 L 550 450 L 700 300" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="3" stroke-dasharray="6,6"/>
    `;
  } else if (patternType === 'waves') {
    pattern = `
      <path d="M 0 300 Q 200 180, 400 300 T 800 300 L 800 600 L 0 600 Z" fill="rgba(255,255,255,0.04)" />
      <path d="M 0 380 Q 200 260, 400 380 T 800 380 L 800 600 L 0 600 Z" fill="rgba(255,255,255,0.06)" />
      <path d="M 0 460 Q 200 340, 400 460 T 800 460 L 800 600 L 0 600 Z" fill="rgba(255,255,255,0.08)" />
      <circle cx="160" cy="180" r="90" stroke="rgba(255,255,255,0.12)" stroke-width="2" fill="none"/>
    `;
  } else if (patternType === 'circles') {
    pattern = `
      <circle cx="400" cy="300" r="280" stroke="rgba(255,255,255,0.06)" stroke-width="1.5" fill="none" />
      <circle cx="400" cy="300" r="200" stroke="rgba(255,255,255,0.08)" stroke-width="2" fill="none" />
      <circle cx="400" cy="300" r="120" stroke="rgba(255,255,255,0.12)" stroke-width="2.5" fill="none" />
      <circle cx="400" cy="300" r="50" fill="rgba(255,255,255,0.1)" />
      <line x1="120" y1="300" x2="680" y2="300" stroke="rgba(255,255,255,0.08)" stroke-width="1.5" stroke-dasharray="4,4"/>
      <line x1="400" y1="20" x2="400" y2="580" stroke="rgba(255,255,255,0.08)" stroke-width="1.5" stroke-dasharray="4,4"/>
    `;
  } else {
    pattern = `
      <defs>
        <pattern id="diag-pattern" width="30" height="30" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="30" stroke="rgba(255,255,255,0.06)" stroke-width="1.5" />
        </pattern>
      </defs>
      <rect width="800" height="600" fill="url(#diag-pattern)" />
      <rect x="150" y="120" width="500" height="360" rx="16" stroke="rgba(255,255,255,0.15)" stroke-width="2" fill="none" />
      <rect x="180" y="150" width="440" height="300" rx="10" stroke="rgba(255,255,255,0.08)" stroke-width="1.5" fill="none" stroke-dasharray="8,6"/>
      <circle cx="580" cy="220" r="40" fill="rgba(255,255,255,0.12)"/>
    `;
  }

  const svg = `
<svg width="800" height="600" viewBox="0 0 800 600" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${color}" />
      <stop offset="60%" stop-color="#0F61AC" />
      <stop offset="100%" stop-color="#07223D" />
    </linearGradient>
    <radialGradient id="glow" cx="85%" cy="15%" r="65%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)" />
  <rect width="800" height="600" fill="url(#glow)" />
  ${pattern}
</svg>
  `.trim();
  return Buffer.from(svg, 'utf8');
}

async function uploadFile(key: string, buffer: Buffer, contentType: string): Promise<string> {
  const checksum = createHash('sha256').update(buffer).digest('hex');

  await s3.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      ContentLength: buffer.length,
      Metadata: {
        'checksum-sha256': checksum,
        'uploaded-at': new Date().toISOString(),
      },
    })
  );

  console.log(`[Storage] Gravado no MinIO: ${bucketName}/${key}`);

  // Fallback local
  const localDir = path.join(process.cwd(), 'public', 'uploads', path.dirname(key));
  fs.mkdirSync(localDir, { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), 'public', 'uploads', key), buffer);

  return `/api/media/${key}`;
}

async function main() {
  console.log('Semando capas de coleções e mídias de acervo no MinIO...');

  // 1. Capas de Coleções (Padrões abstratos geométricos sofisticados)
  const c1 = await uploadFile(
    'colecoes/plantas-urbanas.svg',
    createSvgCover('grid', '#004E91'),
    'image/svg+xml'
  );
  const c2 = await uploadFile(
    'colecoes/fundo-obras-publicas.svg',
    createSvgCover('cadastral', '#0F61AC'),
    'image/svg+xml'
  );
  const c3 = await uploadFile(
    'colecoes/fundo-junta-comercial.svg',
    createSvgCover('circles', '#0084C7'),
    'image/svg+xml'
  );
  const c4 = await uploadFile(
    'colecoes/serie-atos-normativos.svg',
    createSvgCover('waves', '#0A3B66'),
    'image/svg+xml'
  );

  // Atualizar Coleções no Banco
  await prisma.collection.updateMany({
    where: { slug: 'plantas-urbanas' },
    data: { coverUrl: c1 },
  });
  await prisma.collection.updateMany({
    where: { slug: 'fundo-secretaria-de-obras' },
    data: { coverUrl: c2 },
  });
  await prisma.collection.updateMany({
    where: { slug: 'fundo-junta-comercial' },
    data: { coverUrl: c3 },
  });
  await prisma.collection.updateMany({
    where: { slug: 'serie-atos-normativos' },
    data: { coverUrl: c4 },
  });

  // 2. Mídias de Itens do Acervo
  const a1 = await uploadFile(
    'acervos/planta-cadastral-1938.svg',
    createSvgCover('grid', '#004E91'),
    'image/svg+xml'
  );
  const a2 = await uploadFile(
    'acervos/decretos-1950-1959.svg',
    createSvgCover('waves', '#0F61AC'),
    'image/svg+xml'
  );

  // Atualizar MediaFile no Banco
  await prisma.mediaFile.updateMany({
    where: { url: { contains: '69aac178' } },
    data: { url: a1, thumbnailUrl: a1 },
  });

  console.log('✅ Capas de coleções e itens de acervo sincronizados no MinIO e no banco de dados!');
}

main()
  .then(() => prisma.$disconnect())
  .catch((err) => {
    console.error('Erro ao semear mídias:', err);
    prisma.$disconnect();
    process.exit(1);
  });
