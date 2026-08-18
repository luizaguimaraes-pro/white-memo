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

interface CollectionCoverSpec {
  slug: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  patternType: 'waves' | 'grid' | 'circles' | 'cadastral';
  primaryColor: string;
  secondaryColor: string;
}

function createBrandedCoverSvg(spec: CollectionCoverSpec): string {
  let patternGraphics = '';

  if (spec.patternType === 'waves') {
    patternGraphics = `
      <path d="M 0 320 Q 200 200, 400 320 T 800 320 L 800 600 L 0 600 Z" fill="rgba(255,255,255,0.05)" />
      <path d="M 0 390 Q 200 270, 400 390 T 800 390 L 800 600 L 0 600 Z" fill="rgba(255,255,255,0.07)" />
      <path d="M 0 460 Q 200 340, 400 460 T 800 460 L 800 600 L 0 600 Z" fill="rgba(255,255,255,0.09)" />
      <circle cx="160" cy="180" r="100" stroke="rgba(255,255,255,0.12)" stroke-width="2" fill="none"/>
    `;
  } else if (spec.patternType === 'grid') {
    patternGraphics = `
      <defs>
        <pattern id="grid-pattern" width="36" height="36" patternUnits="userSpaceOnUse">
          <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1.2"/>
        </pattern>
      </defs>
      <rect width="800" height="600" fill="url(#grid-pattern)" />
      <circle cx="680" cy="140" r="200" stroke="rgba(255,255,255,0.1)" stroke-width="2" fill="none" />
      <circle cx="680" cy="140" r="120" stroke="rgba(255,255,255,0.07)" stroke-width="1.5" fill="none" />
      <circle cx="680" cy="140" r="50" stroke="rgba(255,255,255,0.12)" stroke-width="2" fill="rgba(255,255,255,0.03)" />
      <path d="M 80 480 L 300 260 L 500 440 L 720 280" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="2.5" stroke-dasharray="6,6"/>
    `;
  } else if (spec.patternType === 'circles') {
    patternGraphics = `
      <circle cx="400" cy="300" r="260" stroke="rgba(255,255,255,0.05)" stroke-width="1.5" fill="none" />
      <circle cx="400" cy="300" r="190" stroke="rgba(255,255,255,0.08)" stroke-width="2" fill="none" />
      <circle cx="400" cy="300" r="110" stroke="rgba(255,255,255,0.12)" stroke-width="2.5" fill="none" />
      <circle cx="400" cy="300" r="45" fill="rgba(255,255,255,0.1)" />
      <line x1="80" y1="300" x2="720" y2="300" stroke="rgba(255,255,255,0.07)" stroke-width="1.5" stroke-dasharray="4,4"/>
      <line x1="400" y1="40" x2="400" y2="560" stroke="rgba(255,255,255,0.07)" stroke-width="1.5" stroke-dasharray="4,4"/>
    `;
  } else {
    patternGraphics = `
      <defs>
        <pattern id="diag-pattern" width="28" height="28" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="28" stroke="rgba(255,255,255,0.05)" stroke-width="1.2" />
        </pattern>
      </defs>
      <rect width="800" height="600" fill="url(#diag-pattern)" />
      <rect x="120" y="100" width="560" height="400" rx="16" stroke="rgba(255,255,255,0.12)" stroke-width="2" fill="none" />
      <rect x="150" y="130" width="500" height="340" rx="10" stroke="rgba(255,255,255,0.07)" stroke-width="1.5" fill="none" stroke-dasharray="8,6"/>
      <circle cx="620" cy="180" r="35" fill="rgba(255,255,255,0.1)"/>
    `;
  }

  // Divisão de títulos longos para garantir layout impecável dentro da área segura
  const words = spec.title.split(' ');
  let line1 = spec.title;
  let line2 = '';
  if (words.length > 3 && spec.title.length > 22) {
    const mid = Math.ceil(words.length / 2);
    line1 = words.slice(0, mid).join(' ');
    line2 = words.slice(mid).join(' ');
  }

  const svg = `
<svg width="800" height="600" viewBox="0 0 800 600" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg-${spec.slug}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${spec.primaryColor}" />
      <stop offset="55%" stop-color="${spec.secondaryColor}" />
      <stop offset="100%" stop-color="#07223D" />
    </linearGradient>
    <radialGradient id="glow-${spec.slug}" cx="85%" cy="15%" r="70%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
    <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.3"/>
    </filter>
  </defs>

  <!-- Fundo com gradiente institucional e iluminação radial suave -->
  <rect width="800" height="600" fill="url(#bg-${spec.slug})" />
  <rect width="800" height="600" fill="url(#glow-${spec.slug})" />

  <!-- Padrão gráfico decorativo -->
  ${patternGraphics}

  <!-- Bloco de Conteúdo Seguro (Safe Area Padding: 48px de margem) -->
  <g transform="translate(48, 380)">
    <!-- Tag / Eyebrow Pill -->
    <rect x="0" y="-36" width="${spec.eyebrow.length * 10 + 26}" height="26" rx="13" fill="rgba(255, 255, 255, 0.18)" />
    <text x="${(spec.eyebrow.length * 10 + 26) / 2}" y="-19" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="11" font-weight="800" text-anchor="middle" letter-spacing="1.5">${spec.eyebrow}</text>

    <!-- Título da Coleção com tipografia nítida e sombra suave -->
    <text x="0" y="24" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="32" font-weight="800" filter="url(#shadow)">${line1}</text>
    ${line2 ? `<text x="0" y="62" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="32" font-weight="800" filter="url(#shadow)">${line2}</text>` : ''}

    <!-- Subtítulo / Descrição Curta -->
    <text x="0" y="${line2 ? '102' : '64'}" fill="rgba(255, 255, 255, 0.78)" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="400">${spec.subtitle}</text>
  </g>
</svg>
  `.trim();

  return svg;
}

async function uploadAndProcessCover(spec: CollectionCoverSpec) {
  const svgContent = createBrandedCoverSvg(spec);
  const svgBuffer = Buffer.from(svgContent, 'utf8');

  // Master em SVG
  const masterKey = `colecoes/${spec.slug}.svg`;
  const checksum = createHash('sha256').update(svgBuffer).digest('hex');

  await s3.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: masterKey,
      Body: svgBuffer,
      ContentType: 'image/svg+xml',
      ContentLength: svgBuffer.length,
      Metadata: {
        [S3MetadataKey.ORIGINAL_FILENAME]: `${spec.slug}.svg`,
        [S3MetadataKey.FOLDER_CATEGORY]: StorageFolder.COLECOES,
        [S3MetadataKey.CHECKSUM_SHA256]: checksum,
        [S3MetadataKey.MEDIA_TYPE]: 'IMAGEM',
        [S3MetadataKey.VARIANT]: MediaVariant.MASTER,
        [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
        [S3MetadataKey.WIDTH]: '800',
        [S3MetadataKey.HEIGHT]: '600',
      },
    })
  );

  // Processamento com Sharp: Gera Derivada WebP Thumbnail (480x360)
  const thumbBuffer = await sharp(svgBuffer)
    .resize(480, 360, { fit: 'cover' })
    .webp({ quality: 85 })
    .toBuffer();

  const thumbKey = `colecoes/thumb_${spec.slug}.webp`;
  const thumbChecksum = createHash('sha256').update(thumbBuffer).digest('hex');

  await s3.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: thumbKey,
      Body: thumbBuffer,
      ContentType: 'image/webp',
      ContentLength: thumbBuffer.length,
      Metadata: {
        [S3MetadataKey.ORIGINAL_FILENAME]: `thumb_${spec.slug}.webp`,
        [S3MetadataKey.FOLDER_CATEGORY]: StorageFolder.COLECOES,
        [S3MetadataKey.PARENT_MASTER_KEY]: masterKey,
        [S3MetadataKey.CHECKSUM_SHA256]: thumbChecksum,
        [S3MetadataKey.MEDIA_TYPE]: 'IMAGEM',
        [S3MetadataKey.VARIANT]: MediaVariant.THUMBNAIL,
        [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
        [S3MetadataKey.WIDTH]: '480',
        [S3MetadataKey.HEIGHT]: '360',
      },
    })
  );

  // Fallback em disco local
  const localDir = path.join(process.cwd(), 'public', 'uploads', 'colecoes');
  fs.mkdirSync(localDir, { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), 'public', 'uploads', masterKey), svgBuffer);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'uploads', thumbKey), thumbBuffer);

  // Atualizar Coleção no Banco com cache buster
  const coverUrl = `/api/media/${masterKey}?v=${checksum.slice(0, 8)}`;
  await prisma.collection.updateMany({
    where: { slug: spec.slug },
    data: { coverUrl },
  });

  console.log(`[Storage Pipeline] Capa processada para "${spec.title}": Master SVG + Thumbnail WebP (URL: ${coverUrl}).`);
}

async function main() {
  console.log('🚀 Iniciando pipeline de geração e processamento de capas profissionais...');

  const specs: CollectionCoverSpec[] = [
    {
      slug: 'serie-atos-normativos',
      eyebrow: 'SÉRIE',
      title: 'Série Atos Normativos',
      subtitle: 'Decretos, portarias e resoluções oficiais',
      patternType: 'waves',
      primaryColor: '#004E91',
      secondaryColor: '#0F61AC',
    },
    {
      slug: 'plantas-urbanas',
      eyebrow: 'COLEÇÃO',
      title: 'Plantas urbanas',
      subtitle: 'Levantamentos cadastrais e expansão urbana',
      patternType: 'grid',
      primaryColor: '#005FA8',
      secondaryColor: '#0084C7',
    },
    {
      slug: 'fundo-secretaria-de-obras',
      eyebrow: 'FUNDO',
      title: 'Secretaria de Obras',
      subtitle: 'Projetos e plantas de infraestrutura (1892-1974)',
      patternType: 'cadastral',
      primaryColor: '#0A3B66',
      secondaryColor: '#0F61AC',
    },
    {
      slug: 'fundo-junta-comercial',
      eyebrow: 'FUNDO',
      title: 'Junta Comercial',
      subtitle: 'Registros de firmas e atos comerciais históricos',
      patternType: 'circles',
      primaryColor: '#003A6C',
      secondaryColor: '#0070B8',
    },
  ];

  for (const spec of specs) {
    await uploadAndProcessCover(spec);
  }

  console.log('✅ Todas as capas profissionais foram geradas, processadas (WebP Thumbnail) e sincronizadas!');
}

main()
  .then(() => prisma.$disconnect())
  .catch((err) => {
    console.error('Erro na execução da pipeline:', err);
    prisma.$disconnect();
    process.exit(1);
  });
