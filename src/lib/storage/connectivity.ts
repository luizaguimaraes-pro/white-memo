import { S3Client, HeadBucketCommand, CreateBucketCommand } from '@aws-sdk/client-s3';
import { probeTcpPort } from '@/lib/network/port-checker';

export const STORAGE_CONNECTION_STATUS = {
  CONNECTED: 'CONNECTED',
  BUCKET_NOT_FOUND: 'BUCKET_NOT_FOUND',
  AUTH_FAILED: 'AUTH_FAILED',
  PORT_CLOSED: 'PORT_CLOSED',
  NETWORK_TIMEOUT: 'NETWORK_TIMEOUT',
  NON_S3_SERVICE: 'NON_S3_SERVICE',
  INVALID_ENDPOINT: 'INVALID_ENDPOINT',
  ERROR: 'ERROR',
} as const;

export type StorageConnectionStatus =
  (typeof STORAGE_CONNECTION_STATUS)[keyof typeof STORAGE_CONNECTION_STATUS];

export interface StorageConnectivityResult {
  readonly success: boolean;
  readonly status: StorageConnectionStatus;
  readonly message: string;
  readonly endpoint: string;
  readonly bucketName: string;
  readonly host: string;
  readonly port: number;
  readonly latencyMs?: number;
  readonly canCreateBucket?: boolean;
  readonly suggestedAction?: string;
  readonly suggestedCommand?: string;
}

export interface TestStorageConnectionParams {
  readonly s3Endpoint: string;
  readonly s3BucketName: string;
  readonly s3Region: string;
  readonly s3AccessKey: string;
  readonly s3SecretKey?: string;
}

/**
 * Extrai de forma segura o hostname e a porta de uma URL de endpoint S3.
 */
export function parseEndpointTarget(endpointUrl: string): {
  host: string;
  port: number;
  protocol: string;
  valid: boolean;
} {
  try {
    const url = new URL(endpointUrl);
    const protocol = url.protocol;
    const host = url.hostname;
    const port = url.port ? Number(url.port) : protocol === 'https:' ? 443 : 80;
    return { host, port, protocol, valid: Boolean(host) };
  } catch {
    return { host: '', port: 0, protocol: '', valid: false };
  }
}

/**
 * Valida minuciosamente a conectividade com o serviço S3/MinIO:
 * 1. Sonda a porta TCP do endpoint (detecta se a porta está fechada, timeout ou firewall).
 * 2. Valida o protocolo S3 e autenticação com as chaves fornecidas.
 * 3. Verifica a existência e permissão do bucket informado.
 * 4. Detecta se a porta está ocupada por um serviço estranho (ex: Portainer, Nginx).
 */
export async function testStorageConnectivity(
  params: TestStorageConnectionParams
): Promise<StorageConnectivityResult> {
  const { s3Endpoint, s3BucketName, s3Region, s3AccessKey, s3SecretKey } = params;

  const target = parseEndpointTarget(s3Endpoint);
  if (!target.valid) {
    return {
      success: false,
      status: 'INVALID_ENDPOINT',
      message: 'O ponto de conexão (endpoint) informado possui formato de URL inválido.',
      endpoint: s3Endpoint,
      bucketName: s3BucketName,
      host: '',
      port: 0,
    };
  }

  // Chave secreta de fallback a partir do ambiente caso o usuário tenha deixado o campo em branco no form
  const effectiveSecretKey =
    s3SecretKey && s3SecretKey.trim().length > 0
      ? s3SecretKey.trim()
      : process.env.S3_SECRET_KEY || '';

  if (!effectiveSecretKey) {
    return {
      success: false,
      status: 'AUTH_FAILED',
      message: 'Chave secreta de segurança (Secret Key) não fornecida nem encontrada no ambiente.',
      endpoint: s3Endpoint,
      bucketName: s3BucketName,
      host: target.host,
      port: target.port,
      suggestedAction: 'Preencha o campo Chave Secreta de Segurança para validar a conexão.',
    };
  }

  // 1. Sonda TCP Preliminar
  const tcpResult = await probeTcpPort(target.host, target.port, 3500);

  if (!tcpResult.reachable) {
    if (tcpResult.code === 'ECONNREFUSED') {
      return {
        success: false,
        status: 'PORT_CLOSED',
        message: `A porta ${target.port} em '${target.host}' recusou a conexão (ECONNREFUSED). O serviço de armazenamento não está rodando nesta porta ou o endereço está incorreto.`,
        endpoint: s3Endpoint,
        bucketName: s3BucketName,
        host: target.host,
        port: target.port,
        suggestedAction: target.host === 'localhost' || target.host === '127.0.0.1'
          ? 'Certifique-se de que o MinIO ou Docker está em execução.'
          : 'Verifique se o serviço remoto está ativo e se o endereço está correto.',
        suggestedCommand: target.host === 'localhost' || target.host === '127.0.0.1'
          ? 'docker compose up -d minio'
          : undefined,
      };
    }

    if (tcpResult.code === 'ETIMEDOUT') {
      return {
        success: false,
        status: 'NETWORK_TIMEOUT',
        message: `Tempo limite esgotado ao tentar alcançar '${target.host}:${target.port}'. A porta pode estar bloqueada por firewall ou restrições de rede.`,
        endpoint: s3Endpoint,
        bucketName: s3BucketName,
        host: target.host,
        port: target.port,
        suggestedAction: 'Verifique as regras de Firewall da VPS (UFW / iptables) ou Security Groups do provedor.',
        suggestedCommand: `sudo ufw status verbose`,
      };
    }

    return {
      success: false,
      status: 'ERROR',
      message: tcpResult.message,
      endpoint: s3Endpoint,
      bucketName: s3BucketName,
      host: target.host,
      port: target.port,
    };
  }

  // 2. Validação S3 com AWS SDK
  const client = new S3Client({
    endpoint: s3Endpoint,
    region: s3Region || 'us-east-1',
    credentials: {
      accessKeyId: s3AccessKey,
      secretAccessKey: effectiveSecretKey,
    },
    forcePathStyle: true,
  });

  const startTime = Date.now();

  try {
    await client.send(new HeadBucketCommand({ Bucket: s3BucketName }));
    const latencyMs = Date.now() - startTime;

    return {
      success: true,
      status: 'CONNECTED',
      message: `Conexão bem-sucedida! O bucket '${s3BucketName}' respondeu com sucesso (latência: ${latencyMs}ms). O repositório está pronto para uso.`,
      endpoint: s3Endpoint,
      bucketName: s3BucketName,
      host: target.host,
      port: target.port,
      latencyMs,
    };
  } catch (error: unknown) {
    const latencyMs = Date.now() - startTime;
    const err = error as { name?: string; message?: string; $metadata?: { httpStatusCode?: number } };
    const statusCode = err.$metadata?.httpStatusCode;
    const errName = err.name || '';
    const errMsg = err.message || '';

    // Bucket não encontrado (404)
    if (statusCode === 404 || errName === 'NotFound' || errName === 'NoSuchBucket') {
      return {
        success: false,
        status: 'BUCKET_NOT_FOUND',
        message: `O servidor S3 respondeu na porta ${target.port} e as credenciais são válidas, porém o bucket '${s3BucketName}' ainda não foi criado.`,
        endpoint: s3Endpoint,
        bucketName: s3BucketName,
        host: target.host,
        port: target.port,
        latencyMs,
        canCreateBucket: true,
        suggestedAction: `Você pode criar o bucket '${s3BucketName}' automaticamente através do botão abaixo.`,
      };
    }

    // Falha de Autenticação (403)
    if (
      statusCode === 403 ||
      errName === 'AccessDenied' ||
      errName === 'InvalidAccessKeyId' ||
      errName === 'SignatureDoesNotMatch'
    ) {
      return {
        success: false,
        status: 'AUTH_FAILED',
        message: `Acesso negado (403): O endpoint e a porta responderam, mas as credenciais (Access Key ou Secret Key) foram rejeitadas pelo provedor.`,
        endpoint: s3Endpoint,
        bucketName: s3BucketName,
        host: target.host,
        port: target.port,
        latencyMs,
        suggestedAction: 'Revise o par de chaves de autenticação informadas para o armazenamento.',
      };
    }

    // Serviço estranho ocupando a porta (retornou HTML ou corpo não-XML)
    if (
      errMsg.includes('Non-XML') ||
      errMsg.includes('Unexpected token') ||
      errMsg.includes('Deserialization') ||
      statusCode === 405 ||
      statusCode === 502
    ) {
      return {
        success: false,
        status: 'NON_S3_SERVICE',
        message: `A porta ${target.port} está aberta e respondendo, mas o serviço NÃO é compatível com o protocolo S3. Outro serviço (ex: Portainer, Nginx ou outra aplicação web) parece estar ocupando esta porta.`,
        endpoint: s3Endpoint,
        bucketName: s3BucketName,
        host: target.host,
        port: target.port,
        latencyMs,
        suggestedAction: `Descubra qual processo está escutando na porta ${target.port} ou altere a porta mapeada pelo MinIO.`,
        suggestedCommand: `sudo ss -tulpn | grep :${target.port} || sudo lsof -i :${target.port}`,
      };
    }

    return {
      success: false,
      status: 'ERROR',
      message: `Erro na comunicação com o S3: ${errMsg || 'Falha desconhecida.'}`,
      endpoint: s3Endpoint,
      bucketName: s3BucketName,
      host: target.host,
      port: target.port,
      latencyMs,
    };
  }
}

/**
 * Cria o bucket S3 programaticamente caso o teste indique que ele não existe.
 */
export async function createStorageBucket(
  params: TestStorageConnectionParams
): Promise<{ success: boolean; message: string }> {
  const { s3Endpoint, s3BucketName, s3Region, s3AccessKey, s3SecretKey } = params;

  const effectiveSecretKey =
    s3SecretKey && s3SecretKey.trim().length > 0
      ? s3SecretKey.trim()
      : process.env.S3_SECRET_KEY || '';

  if (!effectiveSecretKey) {
    return {
      success: false,
      message: 'Chave secreta não informada para criar o bucket.',
    };
  }

  try {
    const client = new S3Client({
      endpoint: s3Endpoint,
      region: s3Region || 'us-east-1',
      credentials: {
        accessKeyId: s3AccessKey,
        secretAccessKey: effectiveSecretKey,
      },
      forcePathStyle: true,
    });

    await client.send(new CreateBucketCommand({ Bucket: s3BucketName }));

    return {
      success: true,
      message: `Bucket '${s3BucketName}' criado com sucesso no servidor de armazenamento!`,
    };
  } catch (error: unknown) {
    const err = error as { message?: string };
    return {
      success: false,
      message: `Falha ao criar o bucket '${s3BucketName}': ${err.message || 'Erro desconhecido.'}`,
    };
  }
}
