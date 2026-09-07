import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  parseEndpointTarget,
  testStorageConnectivity,
  createStorageBucket,
} from '../connectivity';

const mockSend = vi.fn();
vi.mock('@aws-sdk/client-s3', () => {
  return {
    S3Client: class {
      send = mockSend;
    },
    HeadBucketCommand: class {
      constructor(public params: unknown) {}
    },
    CreateBucketCommand: class {
      constructor(public params: unknown) {}
    },
  };
});

const mockProbeTcpPort = vi.fn();
vi.mock('@/lib/network/port-checker', () => ({
  probeTcpPort: (...args: unknown[]) => mockProbeTcpPort(...args),
}));

describe('S3 / MinIO Connectivity & Port Diagnostics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('parseEndpointTarget', () => {
    it('extrai host e porta de endpoint http local', () => {
      const res = parseEndpointTarget('http://localhost:9000');
      expect(res.valid).toBe(true);
      expect(res.host).toBe('localhost');
      expect(res.port).toBe(9000);
      expect(res.protocol).toBe('http:');
    });

    it('extrai porta padrão 443 para endpoints https na nuvem', () => {
      const res = parseEndpointTarget('https://s3.us-east-1.amazonaws.com');
      expect(res.valid).toBe(true);
      expect(res.host).toBe('s3.us-east-1.amazonaws.com');
      expect(res.port).toBe(443);
      expect(res.protocol).toBe('https:');
    });

    it('retorna inválido para string malformada', () => {
      const res = parseEndpointTarget('nao-e-url');
      expect(res.valid).toBe(false);
    });
  });

  describe('testStorageConnectivity', () => {
    it('detecta porta fechada / MinIO desligado (ECONNREFUSED)', async () => {
      mockProbeTcpPort.mockResolvedValue({
        reachable: false,
        code: 'ECONNREFUSED',
        message: 'Conexão recusada',
      });

      const res = await testStorageConnectivity({
        s3Endpoint: 'http://localhost:9000',
        s3BucketName: 'whitememo-local',
        s3Region: 'us-east-1',
        s3AccessKey: 'admin',
        s3SecretKey: 'password123',
      });

      expect(res.success).toBe(false);
      expect(res.status).toBe('PORT_CLOSED');
      expect(res.suggestedCommand).toContain('docker compose up -d minio');
    });

    it('detecta timeout de rede / firewall', async () => {
      mockProbeTcpPort.mockResolvedValue({
        reachable: false,
        code: 'ETIMEDOUT',
        message: 'Timeout',
      });

      const res = await testStorageConnectivity({
        s3Endpoint: 'http://192.168.1.100:9000',
        s3BucketName: 'whitememo-local',
        s3Region: 'us-east-1',
        s3AccessKey: 'admin',
        s3SecretKey: 'password123',
      });

      expect(res.success).toBe(false);
      expect(res.status).toBe('NETWORK_TIMEOUT');
    });

    it('retorna CONNECTED quando porta está aberta e bucket existe', async () => {
      mockProbeTcpPort.mockResolvedValue({
        reachable: true,
        latencyMs: 5,
        message: 'OK',
      });
      mockSend.mockResolvedValue({});

      const res = await testStorageConnectivity({
        s3Endpoint: 'http://localhost:9000',
        s3BucketName: 'whitememo-local',
        s3Region: 'us-east-1',
        s3AccessKey: 'admin',
        s3SecretKey: 'password123',
      });

      expect(res.success).toBe(true);
      expect(res.status).toBe('CONNECTED');
      expect(res.latencyMs).toBeDefined();
    });

    it('detecta quando bucket não existe e sinaliza canCreateBucket = true', async () => {
      mockProbeTcpPort.mockResolvedValue({
        reachable: true,
        latencyMs: 5,
        message: 'OK',
      });
      const notFoundError = new Error('Not Found');
      (notFoundError as unknown as { $metadata: { httpStatusCode: number } }).$metadata = { httpStatusCode: 404 };
      mockSend.mockRejectedValue(notFoundError);

      const res = await testStorageConnectivity({
        s3Endpoint: 'http://localhost:9000',
        s3BucketName: 'bucket-novo',
        s3Region: 'us-east-1',
        s3AccessKey: 'admin',
        s3SecretKey: 'password123',
      });

      expect(res.success).toBe(false);
      expect(res.status).toBe('BUCKET_NOT_FOUND');
      expect(res.canCreateBucket).toBe(true);
    });

    it('detecta credenciais inválidas (403 Forbidden)', async () => {
      mockProbeTcpPort.mockResolvedValue({
        reachable: true,
        latencyMs: 5,
        message: 'OK',
      });
      const authError = new Error('Forbidden');
      (authError as unknown as { $metadata: { httpStatusCode: number } }).$metadata = { httpStatusCode: 403 };
      mockSend.mockRejectedValue(authError);

      const res = await testStorageConnectivity({
        s3Endpoint: 'http://localhost:9000',
        s3BucketName: 'whitememo-local',
        s3Region: 'us-east-1',
        s3AccessKey: 'admin',
        s3SecretKey: 'senha-errada',
      });

      expect(res.success).toBe(false);
      expect(res.status).toBe('AUTH_FAILED');
    });

    it('detecta serviço não-S3 ocupando a porta (ex: Portainer/Nginx)', async () => {
      mockProbeTcpPort.mockResolvedValue({
        reachable: true,
        latencyMs: 5,
        message: 'OK',
      });
      const parseError = new Error('Non-XML body received');
      mockSend.mockRejectedValue(parseError);

      const res = await testStorageConnectivity({
        s3Endpoint: 'http://localhost:9000',
        s3BucketName: 'whitememo-local',
        s3Region: 'us-east-1',
        s3AccessKey: 'admin',
        s3SecretKey: 'senha123',
      });

      expect(res.success).toBe(false);
      expect(res.status).toBe('NON_S3_SERVICE');
      expect(res.suggestedCommand).toContain('sudo ss -tulpn');
    });
  });

  describe('createStorageBucket', () => {
    it('cria bucket com sucesso', async () => {
      mockSend.mockResolvedValue({});
      const res = await createStorageBucket({
        s3Endpoint: 'http://localhost:9000',
        s3BucketName: 'novo-bucket',
        s3Region: 'us-east-1',
        s3AccessKey: 'admin',
        s3SecretKey: 'senha123',
      });

      expect(res.success).toBe(true);
      expect(res.message).toContain('criado com sucesso');
    });
  });
});
