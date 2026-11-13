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

const dbMock = vi.hoisted(() => ({
  prisma: {
    person: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
    collection: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
    group: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
  },
}));
vi.mock('@/lib/db', () => dbMock);

vi.mock('@/lib/brand/tenant', () => ({
  getTenantConfig: vi.fn().mockResolvedValue({
    institution: { name: 'Acervo Histórico', url: 'https://memoria.exemplo.org' },
  }),
  getTenantVocabulary: vi.fn().mockResolvedValue({
    person: { one: 'Personalidade', many: 'Personalidades' },
    collection: { one: 'Coleção', many: 'Coleções' },
    archive: { one: 'Acervo', many: 'Acervo' },
    group: { one: 'Grupo', many: 'Grupos' },
  }),
}));

import PublicCustomPage, { generateMetadata } from '../page';
import PaginaLayout from '../layout';

beforeEach(() => {
  vi.clearAllMocks();
  dbMock.prisma.person.findUnique.mockResolvedValue(null);
  dbMock.prisma.collection.findUnique.mockResolvedValue(null);
  dbMock.prisma.group.findUnique.mockResolvedValue(null);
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

  it('renderiza breadcrumbs canônico por padrão quando hideSiteChrome é false', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'historia',
      title: 'História do Instituto',
      status: PublishStatus.PUBLICADO,
      hideSiteChrome: false,
      sections: [],
    });

    const jsx = await PublicCustomPage({
      params: Promise.resolve({ slug: 'historia' }),
    });
    render(jsx);

    const nav = screen.getByRole('navigation', { name: 'Trilha de navegação' });
    expect(nav).toBeDefined();
    expect(screen.getByRole('link', { name: /Início/i })).toBeDefined();
    expect(screen.getByText('História do Instituto')).toBeDefined();
  });

  it('renderiza breadcrumbs contextual de personalidade quando ?p= é informado', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'memorial',
      title: 'Memorial do Líder',
      status: PublishStatus.PUBLICADO,
      hideSiteChrome: false,
      sections: [],
    });
    dbMock.prisma.person.findUnique.mockResolvedValue({
      name: 'Personalidade Histórica',
      slug: 'personalidade-historica',
    });

    const jsx = await PublicCustomPage({
      params: Promise.resolve({ slug: 'memorial' }),
      searchParams: Promise.resolve({ p: 'personalidade-historica' }),
    });
    render(jsx);

    expect(screen.getByRole('link', { name: /Personalidades/i })).toBeDefined();
    const personLink = screen.getByRole('link', { name: /Personalidade Histórica/i });
    expect(personLink.getAttribute('href')).toBe('/p/personalidade-historica');
    expect(screen.getByText('Memorial do Líder')).toBeDefined();
  });

  it('renderiza breadcrumbs contextual de coleção com grupo quando ?c= é informado', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'documentos',
      title: 'Documentos Históricos',
      status: PublishStatus.PUBLICADO,
      hideSiteChrome: false,
      sections: [],
    });
    dbMock.prisma.collection.findUnique.mockResolvedValue({
      title: 'Congressos Nacionais',
      slug: 'congressos-nacionais',
      group: {
        name: 'Memória Política',
        slug: 'memoria-politica',
      },
    });

    const jsx = await PublicCustomPage({
      params: Promise.resolve({ slug: 'documentos' }),
      searchParams: Promise.resolve({ c: 'congressos-nacionais' }),
    });
    render(jsx);

    const groupLink = screen.getByRole('link', { name: /Memória Política/i });
    expect(groupLink.getAttribute('href')).toBe('/g/memoria-politica');

    const colLink = screen.getByRole('link', { name: /Congressos Nacionais/i });
    expect(colLink.getAttribute('href')).toBe('/c/congressos-nacionais?g=memoria-politica');

    expect(screen.getByText('Documentos Históricos')).toBeDefined();
  });

  it('renderiza breadcrumbs contextual de outra página de origem (?from=)', async () => {
    pagesMock.getPageBySlug.mockImplementation(async (slug: string) => {
      if (slug === 'origem') {
        return {
          id: 'p-origem',
          slug: 'origem',
          title: 'Página de Origem',
          status: PublishStatus.PUBLICADO,
          hideSiteChrome: false,
          sections: [],
        };
      }
      return {
        id: 'p-destino',
        slug: 'destino',
        title: 'Página Destino',
        status: PublishStatus.PUBLICADO,
        hideSiteChrome: false,
        sections: [],
      };
    });

    const jsx = await PublicCustomPage({
      params: Promise.resolve({ slug: 'destino' }),
      searchParams: Promise.resolve({ from: 'origem' }),
    });
    render(jsx);

    const fromLink = screen.getByRole('link', { name: /Página de Origem/i });
    expect(fromLink.getAttribute('href')).toBe('/origem');
    expect(screen.getByText('Página Destino')).toBeDefined();
  });

  it('renderiza breadcrumbs contextual de busca (?q=)', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'resultado',
      title: 'Página Encontrada',
      status: PublishStatus.PUBLICADO,
      hideSiteChrome: false,
      sections: [],
    });

    const jsx = await PublicCustomPage({
      params: Promise.resolve({ slug: 'resultado' }),
      searchParams: Promise.resolve({ q: 'liberdade' }),
    });
    render(jsx);

    const searchLink = screen.getByRole('link', { name: /Busca: "liberdade"/i });
    expect(searchLink.getAttribute('href')).toBe('/busca?q=liberdade');
    expect(screen.getByText('Página Encontrada')).toBeDefined();
  });

  it('não renderiza breadcrumbs quando hideSiteChrome é true', async () => {
    pagesMock.getPageBySlug.mockResolvedValue({
      id: '1',
      slug: 'landing',
      title: 'Landing Page Sem Chrome',
      status: PublishStatus.PUBLICADO,
      hideSiteChrome: true,
      sections: [{ type: 'hero' }],
    });

    const jsx = await PublicCustomPage({
      params: Promise.resolve({ slug: 'landing' }),
    });
    render(jsx);

    expect(screen.queryByRole('navigation', { name: 'Trilha de navegação' })).toBeNull();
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
