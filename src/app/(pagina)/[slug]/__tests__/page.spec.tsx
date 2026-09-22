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

  it('chama notFound quando a página existe mas está em RASCUNHO', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'em-rascunho',
      title: 'Rascunho',
      status: PublishStatus.RASCUNHO,
      sections: [],
    });

    await expect(
      PublicCustomPage({ params: Promise.resolve({ slug: 'em-rascunho' }) })
    ).rejects.toThrow('NEXT_NOT_FOUND');

    expect(notFoundMock).toHaveBeenCalled();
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

  it('generateMetadata devolve objeto vazio se a página for rascunho ou não existir', async () => {
    pagesMock.getPageBySlug.mockResolvedValue(null);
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
