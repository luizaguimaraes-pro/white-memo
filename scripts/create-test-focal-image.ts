import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { prisma } from '../src/lib/db';
import { StorageFolder, MediaVariant, S3MetadataKey } from '../src/lib/storage/contracts';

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

async function main() {
  console.log('Gerando imagem de teste com texto e marcadores de foco...');

  // Imagem 1200x800 com 5 zonas distintas de texto bem visíveis
  const svg = `
<svg width="1200" height="800" viewBox="0 0 1200 800" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0F2027" />
      <stop offset="50%" stop-color="#203A43" />
      <stop offset="100%" stop-color="#2C5364" />
    </linearGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="1200" height="800" fill="url(#bg)"/>
  <rect width="1200" height="800" fill="url(#grid)"/>

  <!-- Linhas de guia em terços -->
  <line x1="400" y1="0" x2="400" y2="800" stroke="rgba(255,255,255,0.15)" stroke-dasharray="6,6" stroke-width="2"/>
  <line x1="800" y1="0" x2="800" y2="800" stroke="rgba(255,255,255,0.15)" stroke-dasharray="6,6" stroke-width="2"/>
  <line x1="0" y1="266" x2="1200" y2="266" stroke="rgba(255,255,255,0.15)" stroke-dasharray="6,6" stroke-width="2"/>
  <line x1="0" y1="533" x2="1200" y2="533" stroke="rgba(255,255,255,0.15)" stroke-dasharray="6,6" stroke-width="2"/>

  <!-- ZONA SUPERIOR (TOPO) -->
  <g transform="translate(600, 130)">
    <rect x="-350" y="-50" width="700" height="100" rx="16" fill="rgba(0, 78, 145, 0.7)" stroke="#38BDF8" stroke-width="3" />
    <text x="0" y="-10" fill="#38BDF8" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle" letter-spacing="3">ZONA SUPERIOR (TOPO 15%)</text>
    <text x="0" y="25" fill="#FFFFFF" font-family="sans-serif" font-size="26" font-weight="bold" text-anchor="middle">🔝 CABEÇALHO / TÍTULO DO DOCUMENTO</text>
  </g>

  <!-- ZONA CENTRAL (CENTRO) -->
  <g transform="translate(600, 400)">
    <rect x="-350" y="-60" width="700" height="120" rx="20" fill="rgba(15, 97, 172, 0.85)" stroke="#60A5FA" stroke-width="3" />
    <text x="0" y="-20" fill="#93C5FD" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle" letter-spacing="3">ZONA CENTRAL (CENTRO 50%)</text>
    <text x="0" y="20" fill="#FFFFFF" font-family="sans-serif" font-size="30" font-weight="bold" text-anchor="middle">🎯 DETALHE PRINCIPAL / ROSTO / FOCO</text>
    <text x="0" y="45" fill="rgba(255,255,255,0.8)" font-family="sans-serif" font-size="14" text-anchor="middle">Clique no centro para manter esta área em foco</text>
  </g>

  <!-- ZONA INFERIOR (BASE) -->
  <g transform="translate(600, 670)">
    <rect x="-350" y="-50" width="700" height="100" rx="16" fill="rgba(7, 34, 61, 0.8)" stroke="#F59E0B" stroke-width="3" />
    <text x="0" y="-10" fill="#FBBF24" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle" letter-spacing="3">ZONA INFERIOR (BASE 85%)</text>
    <text x="0" y="25" fill="#FFFFFF" font-family="sans-serif" font-size="26" font-weight="bold" text-anchor="middle">📝 ASSINATURA / CARIMBO / RODAPÉ</text>
  </g>

  <!-- LATERAIS -->
  <text x="40" y="410" fill="#94A3B8" font-family="sans-serif" font-size="20" font-weight="bold">◀ ESQ</text>
  <text x="1160" y="410" fill="#94A3B8" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="end">DIR ▶</text>
</svg>
  `.trim();

  // Converte o SVG para PNG de alta resolução usando Sharp
  const pngBuffer = await sharp(Buffer.from(svg, 'utf8'))
    .png({ quality: 90 })
    .toBuffer();

  const key = 'colecoes/documento-teste-enquadramento.png';
  const checksum = createHash('sha256').update(pngBuffer).digest('hex');

  await s3.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: pngBuffer,
      ContentType: 'image/png',
      ContentLength: pngBuffer.length,
      Metadata: {
        [S3MetadataKey.ORIGINAL_FILENAME]: 'documento-teste-enquadramento.png',
        [S3MetadataKey.FOLDER_CATEGORY]: StorageFolder.COLECOES,
        [S3MetadataKey.CHECKSUM_SHA256]: checksum,
        [S3MetadataKey.MEDIA_TYPE]: 'IMAGEM',
        [S3MetadataKey.VARIANT]: MediaVariant.MASTER,
        [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
      },
    })
  );

  // Também gera e grava a derivada thumbnail WebP
  const thumbBuffer = await sharp(pngBuffer)
    .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  const thumbKey = 'colecoes/thumb_documento-teste-enquadramento.webp';
  await s3.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: thumbKey,
      Body: thumbBuffer,
      ContentType: 'image/webp',
      ContentLength: thumbBuffer.length,
      Metadata: {
        [S3MetadataKey.ORIGINAL_FILENAME]: 'thumb_documento-teste-enquadramento.png',
        [S3MetadataKey.FOLDER_CATEGORY]: StorageFolder.COLECOES,
        [S3MetadataKey.PARENT_MASTER_KEY]: key,
        [S3MetadataKey.VARIANT]: MediaVariant.THUMBNAIL,
        [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
      },
    })
  );

  // Grava localmente para fallback
  const localDir = path.join(process.cwd(), 'public', 'uploads', 'colecoes');
  fs.mkdirSync(localDir, { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), 'public', 'uploads', key), pngBuffer);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'uploads', thumbKey), thumbBuffer);

  // Define a capa da coleção 'plantas-urbanas' com a imagem de teste
  const testCoverUrl = `/api/media/${key}`;
  await prisma.collection.updateMany({
    where: { slug: 'plantas-urbanas' },
    data: { coverUrl: testCoverUrl },
  });

  console.log('✅ Imagem de teste criada e aplicada na coleção "Plantas urbanas" com sucesso!');
  console.log(`URL da imagem: ${testCoverUrl}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch((err) => {
    console.error('Erro ao gerar imagem de teste:', err);
    prisma.$disconnect();
    process.exit(1);
  });
