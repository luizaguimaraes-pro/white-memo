import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockCurrentUser = vi.fn();
vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return {
    ...actual,
    getCurrentUser: () => mockCurrentUser(),
  };
});

const mockS3Send = vi.fn();
vi.mock('@/lib/storage/s3-client', () => ({
  s3Client: {
    send: (...args: unknown[]) => mockS3Send(...args),
  },
  BUCKET_NAME: 'test-bucket',
}));

import { getPendingStagedUploads, deleteStagedUpload } from '../get-pending-staged-uploads';

beforeEach(() => {
  vi.clearAllMocks();
  mockCurrentUser.mockResolvedValue({ id: 'admin-01', role: 'ADMIN' });
});

describe('getPendingStagedUploads', () => {
  it('retorna lista de arquivos temporários do storage para usuário autorizado', async () => {
    mockS3Send.mockResolvedValue({
      Contents: [
        {
          Key: 'uploads/tmp/cmtn6d9ej00d0f841e785e1-video_teste.mp4',
          Size: 104857600,
          LastModified: new Date(),
        },
      ],
    });

    const result = await getPendingStagedUploads();
    expect(result).toHaveLength(1);
    expect(result[0].fileKey).toBe('uploads/tmp/cmtn6d9ej00d0f841e785e1-video_teste.mp4');
    expect(result[0].fileName).toBe('video_teste.mp4');
    expect(result[0].fileSize).toBe(104857600);
    expect(result[0].fileType).toBe('video/mp4');
  });

  it('retorna array vazio quando usuário não tem permissão CAN_EDIT', async () => {
    mockCurrentUser.mockResolvedValue({ id: 'leitor-01', role: 'CONSULTA' });
    const result = await getPendingStagedUploads();
    expect(result).toEqual([]);
    expect(mockS3Send).not.toHaveBeenCalled();
  });

  it('ignora o próprio prefixo de pasta e arquivos mais velhos que 24h', async () => {
    const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
    mockS3Send.mockResolvedValue({
      Contents: [
        { Key: 'uploads/tmp/' },
        { Key: 'uploads/tmp/velho-arquivo.mp4', LastModified: twoDaysAgo },
      ],
    });

    const result = await getPendingStagedUploads();
    expect(result).toEqual([]);
  });
});

describe('deleteStagedUpload', () => {
  it('remove arquivo temporário do S3 quando autorizado', async () => {
    mockS3Send.mockResolvedValue({});
    const result = await deleteStagedUpload('uploads/tmp/abc-video.mp4');
    expect(result).toEqual({ success: true });
    expect(mockS3Send).toHaveBeenCalled();
  });

  it('rejeita chaves fora de uploads/tmp/', async () => {
    await expect(deleteStagedUpload('acervos/foto.jpg')).rejects.toThrow('Chave inválida');
  });

  it('rejeita se usuário não tiver permissão', async () => {
    mockCurrentUser.mockResolvedValue({ id: 'leitor-01', role: 'CONSULTA' });
    await expect(deleteStagedUpload('uploads/tmp/abc.mp4')).rejects.toThrow('Não autorizado');
  });
});
