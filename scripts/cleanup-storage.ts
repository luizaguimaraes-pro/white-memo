import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { S3Client, ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';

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
  console.log(`Iniciando varredura no bucket "${bucketName}" no MinIO (${endpoint})...`);

  // 1. Listar todos os objetos no bucket do MinIO
  const listRes = await s3.send(new ListObjectsV2Command({ Bucket: bucketName }));
  const objects = listRes.Contents || [];

  console.log(`Total de objetos encontrados no MinIO: ${objects.length}`);

  const toDelete: Array<{ Key: string }> = [];

  for (const obj of objects) {
    if (!obj.Key) continue;
    // Identificar chaves com a lógica antiga de data (ex: marca/2026/..., acervos/2026/..., etc.)
    if (/\/\d{4}\/\d{2}\//.test(obj.Key) || /\/\d{4}\//.test(obj.Key)) {
      console.log(` -> Marcado para exclusão no MinIO: ${obj.Key}`);
      toDelete.push({ Key: obj.Key });
    }
  }

  if (toDelete.length > 0) {
    await s3.send(
      new DeleteObjectsCommand({
        Bucket: bucketName,
        Delete: {
          Objects: toDelete,
        },
      })
    );
    console.log(`✅ ${toDelete.length} objetos antigos com estrutura de ano/mês foram removidos do MinIO.`);
  } else {
    console.log('Nenhum objeto com estrutura antiga de data encontrado no MinIO.');
  }

  // 2. Limpar a pasta local public/uploads/
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  if (fs.existsSync(uploadsDir)) {
    console.log(`Limpando subpastas de data em ${uploadsDir}...`);

    function cleanDir(currentPath: string) {
      const entries = fs.readdirSync(currentPath, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        if (entry.isDirectory()) {
          // Se o diretório for um ano (ex: 2026)
          if (/^\d{4}$/.test(entry.name)) {
            console.log(` -> Removendo pasta local antiga: ${fullPath}`);
            fs.rmSync(fullPath, { recursive: true, force: true });
          } else {
            cleanDir(fullPath);
          }
        }
      }
    }

    cleanDir(uploadsDir);
    console.log('✅ Subpastas locais antigas foram removidas.');
  }

  // 3. Exibir inventário atual e limpo do bucket MinIO
  const updatedList = await s3.send(new ListObjectsV2Command({ Bucket: bucketName }));
  const remaining = updatedList.Contents || [];

  console.log('\n--- Inventário Atual do Bucket MinIO ---');
  for (const obj of remaining) {
    console.log(` • ${obj.Key} (${obj.Size} bytes)`);
  }
}

main().catch((err) => {
  console.error('Erro na limpeza do storage:', err);
  process.exit(1);
});
