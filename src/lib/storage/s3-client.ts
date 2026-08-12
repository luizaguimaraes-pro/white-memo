import { S3Client } from '@aws-sdk/client-s3';
import { env } from '@/env';

// Instância singleton do cliente S3 para evitar vazamento de conexões (connection pooling)
export const s3Client = new S3Client({
  endpoint: env.S3_ENDPOINT,
  region: env.S3_REGION,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY,
    secretAccessKey: env.S3_SECRET_KEY,
  },
  // Necessário habilitar forcePathStyle para compatibilidade estrita com MinIO / LocalStack
  // Em vez de bucket.endpoint.com, as requisições vão para endpoint.com/bucket
  forcePathStyle: true,
});

export const BUCKET_NAME = env.S3_BUCKET_NAME;
