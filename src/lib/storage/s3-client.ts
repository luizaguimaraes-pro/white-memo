import { S3Client } from '@aws-sdk/client-s3';
import { env } from '@/env';

let currentClient: S3Client | null = null;
let currentConfigKey = '';

/**
 * Retorna a instância ativa do cliente S3, reconstruindo-a automaticamente
 * caso as variáveis de ambiente em memória tenham sido alteradas via painel administrativo.
 */
export function getS3Client(): S3Client {
  const endpoint = process.env.S3_ENDPOINT || env.S3_ENDPOINT;
  const region = process.env.S3_REGION || env.S3_REGION;
  const accessKeyId = process.env.S3_ACCESS_KEY || env.S3_ACCESS_KEY;
  const secretAccessKey = process.env.S3_SECRET_KEY || env.S3_SECRET_KEY;
  const configKey = `${endpoint}|${region}|${accessKeyId}|${secretAccessKey}`;

  if (!currentClient || currentConfigKey !== configKey) {
    currentClient = new S3Client({
      endpoint,
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      forcePathStyle: true,
    });
    currentConfigKey = configKey;
  }

  return currentClient;
}

/**
 * Retorna o nome do bucket ativo atualmente configurado.
 */
export function getBucketName(): string {
  return process.env.S3_BUCKET_NAME || env.S3_BUCKET_NAME;
}

/**
 * Retorna o tempo de expiração (TTL) em segundos para Pre-signed URLs de upload (default: 600s / 10min).
 * Configurável dinamicamente via STORAGE_PRESIGNED_TTL_SECONDS no .env.
 */
export function getPresignedUrlTtl(): number {
  const custom = Number(process.env.STORAGE_PRESIGNED_TTL_SECONDS);
  if (!isNaN(custom) && custom >= 60 && custom <= 3600) {
    return custom;
  }
  return 600;
}

/**
 * Live-binding do nome do bucket ativo para compatibilidade legada.
 */
export let BUCKET_NAME = process.env.S3_BUCKET_NAME || env.S3_BUCKET_NAME;

export function refreshS3ClientConfig(): void {
  BUCKET_NAME = process.env.S3_BUCKET_NAME || env.S3_BUCKET_NAME;
  currentClient = null;
  currentConfigKey = '';
}

/**
 * Proxy transparente para s3Client: garante que todas as chamadas (send, middleware, etc.)
 * e operações de assinatura (getSignedUrl) sejam delegadas para a instância com
 * as credenciais mais recentes da memória, sem exigir reinicialização do servidor.
 */
export const s3Client = new Proxy({} as S3Client, {
  get(_target, prop, receiver) {
    const client = getS3Client();
    const value = Reflect.get(client, prop, receiver);
    if (typeof value === 'function') {
      return value.bind(client);
    }
    return value;
  },
});
