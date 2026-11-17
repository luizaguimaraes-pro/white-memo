import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: {
    group: { findMany: vi.fn() },
    collection: { findMany: vi.fn() },
    person: { findMany: vi.fn() },
    item: { findMany: vi.fn() },
    page: { findMany: vi.fn() },
  },
}));

vi.mock('@/lib/db', () => ({ ...db }));
vi.mock('@/lib/brand/tenant', () => ({
  getTenantConfig: vi.fn().mockResolvedValue({
    institution: { url: 'https://memoria.exemplo.org' },
  }),
}));

import sitemap from '@/app/sitemap';
import { PublishStatus } from '@/generated/prisma';

describe('sitemap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('inclui rotas estáticas e páginas personalizadas publicadas', async () => {
    const updatedAt = new Date('2026-09-20T12:00:00Z');

    db.prisma.group.findMany.mockResolvedValue([
      { slug: 'historia-institucional', updatedAt },
    ]);
    db.prisma.collection.findMany.mockResolvedValue([
      { slug: 'cartazes', updatedAt },
    ]);
    db.prisma.person.findMany.mockResolvedValue([
      { slug: 'maria-da-silva', updatedAt },
    ]);
    db.prisma.item.findMany.mockResolvedValue([
      { slug: 'discurso-posse', updatedAt },
    ]);
    db.prisma.page.findMany.mockResolvedValue([
      { slug: 'sobre-nos', updatedAt },
      { slug: 'contato', updatedAt },
    ]);

    const routes = await sitemap();

    expect(db.prisma.page.findMany).toHaveBeenCalledWith({
      where: { status: PublishStatus.PUBLICADO },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });

    const urls = routes.map((r) => r.url);
    expect(urls).toContain('https://memoria.exemplo.org');
    expect(urls).toContain('https://memoria.exemplo.org/busca');
    expect(urls).toContain('https://memoria.exemplo.org/personalidades');
    expect(urls).toContain('https://memoria.exemplo.org/gallery');
    expect(urls).toContain('https://memoria.exemplo.org/linha-do-tempo');
    expect(urls).not.toContain('https://memoria.exemplo.org/p');
    expect(urls).toContain('https://memoria.exemplo.org/sobre-nos');
    expect(urls).toContain('https://memoria.exemplo.org/contato');
    expect(urls).toContain('https://memoria.exemplo.org/g/historia-institucional');
    expect(urls).toContain('https://memoria.exemplo.org/c/cartazes');
    expect(urls).toContain('https://memoria.exemplo.org/p/maria-da-silva');
    expect(urls).toContain('https://memoria.exemplo.org/item/discurso-posse');
  });

  it('retorna rotas estáticas caso ocorra erro no banco', async () => {
    db.prisma.page.findMany.mockRejectedValue(new Error('DB connection failed'));

    const routes = await sitemap();

    const urls = routes.map((r) => r.url);
    expect(urls).toContain('https://memoria.exemplo.org');
    expect(urls).toContain('https://memoria.exemplo.org/busca');
    expect(urls).toContain('https://memoria.exemplo.org/personalidades');
    expect(urls).toContain('https://memoria.exemplo.org/gallery');
    expect(urls).toContain('https://memoria.exemplo.org/linha-do-tempo');
    expect(urls.length).toBe(5);
  });

  it('inclui imagens e vídeos nas rotas de itens, coleções e personalidades', async () => {
    const updatedAt = new Date('2026-09-20T12:00:00Z');

    db.prisma.group.findMany.mockResolvedValue([]);
    db.prisma.page.findMany.mockResolvedValue([]);
    db.prisma.collection.findMany.mockResolvedValue([
      { slug: 'colecao-fotos', updatedAt, coverUrl: '/uploads/colecao.jpg' },
    ]);
    db.prisma.person.findMany.mockResolvedValue([
      {
        slug: 'pesquisador',
        updatedAt,
        coverUrl: '/uploads/pesquisador.jpg',
        albumImages: [{ url: '/uploads/foto-album-1.jpg' }],
      },
    ]);
    db.prisma.item.findMany.mockResolvedValue([
      {
        slug: 'foto-historica',
        updatedAt,
        title: 'Foto Histórica',
        description: 'Descrição da foto',
        type: 'IMAGEM',
        files: [
          {
            url: '/uploads/foto-hd.jpg',
            thumbnailUrl: '/uploads/foto-thumb.jpg',
            mimeType: 'image/jpeg',
            fileName: 'foto.jpg',
          },
        ],
      },
      {
        slug: 'video-entrevista',
        updatedAt,
        title: 'Entrevista Exclusiva',
        description: 'Vídeo da entrevista',
        type: 'VIDEO',
        embedUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        files: [],
      },
    ]);

    const routes = await sitemap();

    const collectionRoute = routes.find((r) => r.url.endsWith('/c/colecao-fotos'));
    expect(collectionRoute?.images).toContain('https://memoria.exemplo.org/uploads/colecao.jpg');

    const personRoute = routes.find((r) => r.url.endsWith('/p/pesquisador'));
    expect(personRoute?.images).toContain('https://memoria.exemplo.org/uploads/pesquisador.jpg');
    expect(personRoute?.images).toContain('https://memoria.exemplo.org/uploads/foto-album-1.jpg');

    const itemImageRoute = routes.find((r) => r.url.endsWith('/item/foto-historica'));
    expect(itemImageRoute?.images).toContain('https://memoria.exemplo.org/uploads/foto-thumb.jpg');

    const itemVideoRoute = routes.find((r) => r.url.endsWith('/item/video-entrevista'));
    expect(itemVideoRoute?.videos).toBeDefined();
    expect(itemVideoRoute?.videos?.[0].title).toBe('Entrevista Exclusiva');
    expect(itemVideoRoute?.videos?.[0].player_loc).toContain('youtube-nocookie.com/embed');
  });
});
