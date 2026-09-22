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
    expect(urls).toContain('https://memoria.exemplo.org/p');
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
    expect(urls).toContain('https://memoria.exemplo.org/p');
    expect(urls.length).toBe(3);
  });
});
