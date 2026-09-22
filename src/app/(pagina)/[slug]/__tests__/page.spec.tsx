// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PublishStatus } from '@/generated/prisma';

const notFoundMock = vi.fn();
vi.mock('next/navigation', () => ({
  notFound: () => {
    notFoundMock();
    throw new Error('NEXT_NOT_FOUND');
  },
}));

const pagesMock = vi.hoisted(() => ({
  getPageBySlug: vi.fn(),
}));
vi.mock('@/lib/pages', () => pagesMock);

vi.mock('@/components/site-header', () => ({
  SiteHeader: () => <header data-testid="site-header">Header</header>,
}));

vi.mock('@/components/site-footer', () => ({
  SiteFooter: () => <footer data-testid="site-footer">Footer</footer>,
}));

vi.mock('@/components/home/home-sections', () => ({
  PageSections: ({ sections }: { sections: Array<{ type: string }> }) => (
    <div data-testid="page-sections">
      {sections.map((s, i) => (
        <div key={i} data-testid={`section-${s.type}`}>
          {s.type}
        </div>
      ))}
    </div>
  ),
  HomeSections: ({ sections }: { sections: Array<{ type: string }> }) => (
    <div data-testid="page-sections">{sections.length} seções</div>
  ),
}));

const authMock = vi.hoisted(() => ({
  getCurrentUser: vi.fn().mockResolvedValue(null),
  can: vi.fn().mockReturnValue(false),
  CAN_EDIT: ['ADMIN', 'CURATOR'],
}));
vi.mock('@/lib/auth', () => authMock);

import PublicCustomPage, { generateMetadata } from '../page';
import PaginaLayout from '../layout';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('PublicCustomPage', () => {
  it('chama notFound quando a página não existe no banco', async () => {
    pagesMock.getPageBySlug.mockResolvedValue(null);

    await expect(
      PublicCustomPage({ params: Promise.resolve({ slug: 'nao-existe' }) })
    ).rejects.toThrow('NEXT_NOT_FOUND');

    expect(notFoundMock).toHaveBeenCalled();
  });

  it('chama notFound quando a página existe mas está em RASCUNHO e usuário não é curador', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'em-rascunho',
      title: 'Rascunho',
      status: PublishStatus.RASCUNHO,
      sections: [],
    });
    authMock.getCurrentUser.mockResolvedValue(null);
    authMock.can.mockReturnValue(false);

    await expect(
      PublicCustomPage({ params: Promise.resolve({ slug: 'em-rascunho' }) })
    ).rejects.toThrow('NEXT_NOT_FOUND');

    expect(notFoundMock).toHaveBeenCalled();
  });

  it('renderiza com banner de pré-visualização quando a página está em RASCUNHO mas o usuário é curador', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'em-rascunho',
      title: 'Rascunho Secreto',
      status: PublishStatus.RASCUNHO,
      sections: [{ type: 'rich-text' }],
    });
    authMock.getCurrentUser.mockResolvedValue({ id: 'u1', role: 'ADMIN' });
    authMock.can.mockReturnValue(true);

    const jsx = await PublicCustomPage({ params: Promise.resolve({ slug: 'em-rascunho' }) });
    render(jsx);

    expect(screen.getByRole('status')).toBeDefined();
    expect(screen.getByText(/Pré-visualização/i)).toBeDefined();
    expect(screen.getByTestId('page-sections')).toBeDefined();
  });

  it('renderiza seções quando a página está PUBLICADO', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'historia',
      title: 'História do Instituto',
      status: PublishStatus.PUBLICADO,
      sections: [{ type: 'hero' }, { type: 'rich-text' }],
    });

    const jsx = await PublicCustomPage({ params: Promise.resolve({ slug: 'historia' }) });
    render(jsx);

    expect(screen.getByTestId('page-sections')).toBeDefined();
    expect(screen.getByTestId('section-hero')).toBeDefined();
    expect(screen.getByTestId('section-rich-text')).toBeDefined();
  });

  it('generateMetadata devolve título e descrição da página publicada', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'historia',
      title: 'Nossa História',
      description: 'Conheça nossa trajetória centenária.',
      status: PublishStatus.PUBLICADO,
    });

    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'historia' }) });
    expect(meta.title).toBe('Nossa História');
    expect(meta.description).toBe('Conheça nossa trajetória centenária.');
  });

  it('generateMetadata inclui [Rascunho] se a página for rascunho e o usuário for curador', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'em-rascunho',
      title: 'Minha Página',
      status: PublishStatus.RASCUNHO,
    });
    authMock.getCurrentUser.mockResolvedValue({ id: 'u1', role: 'ADMIN' });
    authMock.can.mockReturnValue(true);

    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'em-rascunho' }) });
    expect(meta.title).toBe('[Rascunho] Minha Página');
  });

  it('generateMetadata devolve objeto vazio se a página for rascunho ou não existir para usuário anônimo', async () => {
    pagesMock.getPageBySlug.mockResolvedValue(null);
    authMock.getCurrentUser.mockResolvedValue(null);
    authMock.can.mockReturnValue(false);
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'invalido' }) });
    expect(meta).toEqual({});
  });
});

describe('PaginaLayout', () => {
  it('exibe SiteHeader e SiteFooter quando hideSiteChrome for false', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'com-chrome',
      hideSiteChrome: false,
    });

    const jsx = await PaginaLayout({
      params: Promise.resolve({ slug: 'com-chrome' }),
      children: <div data-testid="conteudo">Conteúdo</div>,
    });
    render(jsx);

    expect(screen.getByTestId('site-header')).toBeDefined();
    expect(screen.getByTestId('conteudo')).toBeDefined();
    expect(screen.getByTestId('site-footer')).toBeDefined();
  });

  it('oculta SiteHeader e SiteFooter quando hideSiteChrome for true', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'sem-chrome',
      hideSiteChrome: true,
    });

    const jsx = await PaginaLayout({
      params: Promise.resolve({ slug: 'sem-chrome' }),
      children: <div data-testid="conteudo">Conteúdo</div>,
    });
    render(jsx);

    expect(screen.queryByTestId('site-header')).toBeNull();
    expect(screen.getByTestId('conteudo')).toBeDefined();
    expect(screen.queryByTestId('site-footer')).toBeNull();
  });
});
