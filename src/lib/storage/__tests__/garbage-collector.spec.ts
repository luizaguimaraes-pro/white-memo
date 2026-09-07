import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prisma } from '@/lib/db';
import {
  normalizeUrlToKey,
  isProtectedStorageKey,
  collectActiveStorageKeys,
  runStorageCleanup,
} from '../garbage-collector';
import type { S3Client } from '@aws-sdk/client-s3';

vi.mock('@/lib/db', () => ({
  prisma: {
    collection: { findMany: vi.fn() },
    group: { findMany: vi.fn() },
    person: { findMany: vi.fn() },
    personAlbumImage: { findMany: vi.fn() },
    mediaFile: { findMany: vi.fn() },
  },
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe('Garbage Collector Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('normalizeUrlToKey', () => {
    it('normaliza URLs com prefixos /api/media/ e /uploads/', () => {
      expect(normalizeUrlToKey('/api/media/colecoes/foto.jpg')).toBe('colecoes/foto.jpg');
      expect(normalizeUrlToKey('/uploads/grupos/capa.png')).toBe('grupos/capa.png');
      expect(normalizeUrlToKey('uploads/itens/documento.pdf')).toBe('itens/documento.pdf');
      expect(normalizeUrlToKey('/api/media/acervo/foto.jpg?v=2#tag')).toBe('acervo/foto.jpg');
      expect(normalizeUrlToKey(null)).toBeNull();
      expect(normalizeUrlToKey('')).toBeNull();
    });
  });

  describe('isProtectedStorageKey', () => {
    it('protege chaves essenciais de marca, home, logos e site', () => {
      expect(isProtectedStorageKey('marca/brasao.svg')).toBe(true);
      expect(isProtectedStorageKey('home/banner-hero.webp')).toBe(true);
      expect(isProtectedStorageKey('logos/logo-topo.png')).toBe(true);
      expect(isProtectedStorageKey('site/favicon.ico')).toBe(true);
      expect(isProtectedStorageKey('defaults/placeholder.jpg')).toBe(true);
    });

    it('não protege chaves ordinárias de itens ou coleções', () => {
      expect(isProtectedStorageKey('colecoes/123/foto.jpg')).toBe(false);
      expect(isProtectedStorageKey('itens/456/doc.pdf')).toBe(false);
      expect(isProtectedStorageKey('uploads/tmp/teste.jpg')).toBe(false);
    });
  });

  describe('collectActiveStorageKeys', () => {
    it('agrega chaves de coleções, grupos, personalidades e arquivos de mídia gerando thumbnails correspondentes', async () => {
      vi.mocked(prisma.collection.findMany).mockResolvedValueOnce([
        { coverUrl: '/api/media/colecoes/historia.jpg' },
      ] as never);
      vi.mocked(prisma.group.findMany).mockResolvedValueOnce([
        { coverUrl: '/api/media/grupos/documentos.png' },
      ] as never);
      vi.mocked(prisma.person.findMany).mockResolvedValueOnce([
        { coverUrl: '/api/media/personalidades/autor.webp' },
      ] as never);
      vi.mocked(prisma.personAlbumImage.findMany).mockResolvedValueOnce([
        { url: '/api/media/personalidades/foto-album.jpg' },
      ] as never);
      vi.mocked(prisma.mediaFile.findMany).mockResolvedValueOnce([
        {
          url: '/api/media/itens/item-1.jpg',
          thumbnailUrl: '/api/media/itens/thumb_item-1.webp',
        },
      ] as never);

      const keys = await collectActiveStorageKeys();
      expect(keys.has('colecoes/historia.jpg')).toBe(true);
      expect(keys.has('colecoes/thumb_historia.webp')).toBe(true);
      expect(keys.has('grupos/documentos.png')).toBe(true);
      expect(keys.has('personalidades/autor.webp')).toBe(true);
      expect(keys.has('personalidades/foto-album.jpg')).toBe(true);
      expect(keys.has('itens/item-1.jpg')).toBe(true);
      expect(keys.has('itens/thumb_item-1.webp')).toBe(true);
    });
  });

  describe('runStorageCleanup', () => {
    it('preserva arquivos ativos e protegidos, e expurga órfãos e arquivos tmp expirados', async () => {
      vi.mocked(prisma.collection.findMany).mockResolvedValueOnce([
        { coverUrl: '/api/media/colecoes/foto-ativa.jpg' },
      ] as never);
      vi.mocked(prisma.group.findMany).mockResolvedValueOnce([] as never);
      vi.mocked(prisma.person.findMany).mockResolvedValueOnce([] as never);
      vi.mocked(prisma.personAlbumImage.findMany).mockResolvedValueOnce([] as never);
      vi.mocked(prisma.mediaFile.findMany).mockResolvedValueOnce([] as never);

      const mockSend = vi.fn().mockImplementation((command) => {
        // ListObjectsV2Command
        if (command.constructor.name === 'ListObjectsV2Command' || command.input?.Bucket) {
          if (!command.input?.Delete) {
            return Promise.resolve({
              Contents: [
                { Key: 'marca/logo.svg', Size: 5000 },
                { Key: 'colecoes/foto-ativa.jpg', Size: 10000 },
                {
                  Key: 'uploads/tmp/antigo.jpg',
                  Size: 20000,
                  LastModified: new Date(Date.now() - 48 * 60 * 60 * 1000),
                },
                {
                  Key: 'uploads/tmp/recente.jpg',
                  Size: 15000,
                  LastModified: new Date(),
                },
                { Key: 'itens/orfao-antigo.jpg', Size: 30000 },
              ],
            });
          }
        }
        // DeleteObjectsCommand
        return Promise.resolve({ Deleted: [{ Key: 'uploads/tmp/antigo.jpg' }, { Key: 'itens/orfao-antigo.jpg' }] });
      });

      const mockS3 = { send: mockSend } as unknown as S3Client;

      const result = await runStorageCleanup({
        s3Override: mockS3,
        bucketOverride: 'teste-bucket',
        maxAgeHoursTmp: 24,
      });

      expect(result.scannedCount).toBe(5);
      expect(result.preservedCount).toBe(3); // marca/logo.svg, colecoes/foto-ativa.jpg, uploads/tmp/recente.jpg
      expect(result.deletedCount).toBe(2); // uploads/tmp/antigo.jpg e itens/orfao-antigo.jpg
      expect(result.freedBytes).toBe(50000); // 20000 + 30000
      expect(mockSend).toHaveBeenCalledTimes(2); // 1 listagem + 1 deleção em lote
    });

    it('suporta modo dry-run sem disparar comando de deleção', async () => {
      vi.mocked(prisma.collection.findMany).mockResolvedValueOnce([] as never);
      vi.mocked(prisma.group.findMany).mockResolvedValueOnce([] as never);
      vi.mocked(prisma.person.findMany).mockResolvedValueOnce([] as never);
      vi.mocked(prisma.personAlbumImage.findMany).mockResolvedValueOnce([] as never);
      vi.mocked(prisma.mediaFile.findMany).mockResolvedValueOnce([] as never);

      const mockSend = vi.fn().mockResolvedValueOnce({
        Contents: [{ Key: 'itens/orfao.jpg', Size: 45000 }],
      });

      const mockS3 = { send: mockSend } as unknown as S3Client;

      const result = await runStorageCleanup({
        s3Override: mockS3,
        bucketOverride: 'teste-bucket',
        dryRun: true,
      });

      expect(result.deletedCount).toBe(1);
      expect(result.freedBytes).toBe(45000);
      expect(mockSend).toHaveBeenCalledTimes(1); // Somente listagem, nenhuma exclusão
    });
  });
});
