import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateUploadUrl } from '../generate-upload-url';

// Mock do gerador de assinaturas (o S3 Client real não fará requisições na rede)
vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: vi.fn().mockResolvedValue('https://fake-s3-url.com/signed-url'),
}));

// Mock do crypto UUID para garantir testes previsíveis
vi.mock('crypto', () => ({
  randomUUID: () => '123e4567-e89b-12d3-a456-426614174000',
}));

describe('Server Action: generateUploadUrl', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve gerar corretamente a URL pré-assinada para uploads válidos', async () => {
    const payload = {
      fileName: 'imagem de teste.png',
      fileType: 'image/png',
      fileSize: 1024 * 1024 * 2, // 2MB
    };

    const result = await generateUploadUrl(payload);

    expect(result.success).toBe(true);
    expect(result.presignedUrl).toBe('https://fake-s3-url.com/signed-url');
    // Verifica se sanitizou espaços e injetou o UUID
    expect(result.fileKey).toBe('uploads/tmp/123e4567-e89b-12d3-a456-426614174000-imagem_de_teste.png');
    expect(result.headers['Content-Type']).toBe('image/png');
  });

  it('deve falhar se o arquivo ultrapassar o limite de 5GB', async () => {
    const payload = {
      fileName: 'filme-pesado.mp4',
      fileType: 'video/mp4',
      fileSize: 6 * 1024 * 1024 * 1024, // 6GB
    };

    await expect(generateUploadUrl(payload)).rejects.toThrow(/excede o limite de 5GB/i);
  });

  it('deve falhar se atributos obrigatórios estiverem ausentes', async () => {
    const payload = {
      fileName: '',
      fileType: 'image/png',
      fileSize: 100,
    };

    await expect(generateUploadUrl(payload)).rejects.toThrow(/Nome de arquivo obrigatório/i);
  });
});
