import { describe, it, expect } from 'vitest';
import { MediaType } from '@/generated/prisma';
import {
  resolveItemBreadcrumbs,
  resolvePageBreadcrumbs,
  generateBreadcrumbJsonLd,
} from '../breadcrumbs';

describe('breadcrumbs resolver', () => {
  const mockItem = {
    slug: 'discurso-historico-1997',
    title: 'Discurso de Abertura do VI Congresso',
    type: MediaType.DOCUMENTO,
    collections: [
      {
        collection: {
          id: 'col-1',
          slug: 'congressos-nacionais',
          title: 'Congressos Nacionais',
          group: {
            id: 'grp-1',
            slug: 'memoria-politica',
            name: 'Memória Política',
          },
        },
      },
      {
        collection: {
          id: 'col-2',
          slug: 'discursos-historicos',
          title: 'Discursos Históricos',
          group: {
            id: 'grp-2',
            slug: 'documentos-fundamentais',
            name: 'Documentos Fundamentais',
          },
        },
      },
    ],
    people: [
      {
        person: {
          id: 'per-1',
          slug: 'personalidade-historica',
          name: 'Personalidade Histórica',
        },
      },
    ],
  };

  it('deve resolver o caminho canônico padrão quando nenhum parâmetro é informado', () => {
    const result = resolveItemBreadcrumbs({ item: mockItem });

    expect(result.trail).toHaveLength(4);
    expect(result.trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(result.trail[1]).toEqual({ label: 'Memória Política', href: '/g/memoria-politica', kind: 'group' });
    expect(result.trail[2]).toEqual({
      label: 'Congressos Nacionais',
      href: '/c/congressos-nacionais?g=memoria-politica',
      kind: 'collection',
    });
    expect(result.trail[3]).toEqual({
      label: 'Discurso de Abertura do VI Congresso',
      kind: 'item',
      mediaType: MediaType.DOCUMENTO,
    });

    // Deve listar a segunda coleção como alternativa
    expect(result.alternateCollections).toHaveLength(1);
    expect(result.alternateCollections[0].slug).toBe('discursos-historicos');
  });

  it('deve priorizar a coleção específica passada via ?c= mantendo o grupo correspondente', () => {
    const result = resolveItemBreadcrumbs({
      item: mockItem,
      searchParams: { c: 'discursos-historicos' },
    });

    expect(result.trail[1]).toEqual({
      label: 'Documentos Fundamentais',
      href: '/g/documentos-fundamentais',
      kind: 'group',
    });
    expect(result.trail[2]).toEqual({
      label: 'Discursos Históricos',
      href: '/c/discursos-historicos?g=documentos-fundamentais',
      kind: 'collection',
    });

    expect(result.alternateCollections).toHaveLength(1);
    expect(result.alternateCollections[0].slug).toBe('congressos-nacionais');
  });

  it('deve priorizar o contexto de personalidade quando ?p= é informado e corresponde a uma pessoa do item', () => {
    const result = resolveItemBreadcrumbs({
      item: mockItem,
      searchParams: { p: 'personalidade-historica' },
      vocabulary: { person: { one: 'Personalidade', many: 'Lideranças Históricas' } },
    });

    expect(result.trail).toHaveLength(4);
    expect(result.trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(result.trail[1]).toEqual({ label: 'Lideranças Históricas', href: '/p', kind: 'person' });
    expect(result.trail[2]).toEqual({ label: 'Personalidade Histórica', href: '/p/personalidade-historica', kind: 'person' });
    expect(result.trail[3].label).toBe('Discurso de Abertura do VI Congresso');

    // Todas as coleções do item ficam disponíveis como alternativas
    expect(result.alternateCollections).toHaveLength(2);
  });

  it('deve incluir o segmento de busca quando ?q= é informado', () => {
    const result = resolveItemBreadcrumbs({
      item: mockItem,
      searchParams: { q: 'arraes 1997' },
    });

    expect(result.trail[1]).toEqual({
      label: 'Busca: "arraes 1997"',
      href: '/busca?q=arraes%201997',
      kind: 'search',
    });
  });

  it('deve lidar graciosamente com itens sem coleções ou pessoas', () => {
    const orphanItem = {
      slug: 'item-isolado',
      title: 'Item Sem Coleção',
      type: MediaType.IMAGEM,
      collections: [],
      people: [],
    };

    const result = resolveItemBreadcrumbs({ item: orphanItem });
    expect(result.trail).toHaveLength(3);
    expect(result.trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(result.trail[1]).toEqual({ label: 'Acervo', href: '/busca', kind: 'custom' });
    expect(result.trail[2].label).toBe('Item Sem Coleção');
    expect(result.alternateCollections).toHaveLength(0);
  });

  it('deve gerar JSON-LD BreadcrumbList estruturado', () => {
    const trail = [
      { label: 'Início', href: '/' },
      { label: 'Memória Política', href: '/g/memoria-politica' },
      { label: 'Congressos Nacionais', href: '/c/congressos-nacionais' },
      { label: 'Discurso' },
    ];

    const jsonLd = generateBreadcrumbJsonLd(trail, 'https://memoria.org.br');
    expect(jsonLd['@context']).toBe('https://schema.org');
    expect(jsonLd['@type']).toBe('BreadcrumbList');
    expect(jsonLd.itemListElement).toHaveLength(4);
    expect(jsonLd.itemListElement[0]).toEqual({
      '@type': 'ListItem',
      position: 1,
      name: 'Início',
      item: 'https://memoria.org.br/',
    });
    expect(jsonLd.itemListElement[3]).toEqual({
      '@type': 'ListItem',
      position: 4,
      name: 'Discurso',
    });
  });
});

describe('resolvePageBreadcrumbs', () => {
  it('deve resolver o caminho canônico padrão (Início > Página) quando nenhum parâmetro é informado', () => {
    const trail = resolvePageBreadcrumbs({
      pageTitle: 'Nossa História',
    });

    expect(trail).toHaveLength(2);
    expect(trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(trail[1]).toEqual({ label: 'Nossa História', kind: 'page' });
  });

  it('deve resolver o caminho contextual de Personalidade quando ?p= e contextData.person são fornecidos', () => {
    const trail = resolvePageBreadcrumbs({
      pageTitle: 'Biografia e Legado',
      searchParams: { p: 'personalidade-historica' },
      contextData: {
        person: { name: 'Personalidade Histórica', slug: 'personalidade-historica' },
      },
      vocabulary: { person: { many: 'Lideranças Históricas' } },
    });

    expect(trail).toHaveLength(4);
    expect(trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(trail[1]).toEqual({ label: 'Lideranças Históricas', href: '/p', kind: 'person' });
    expect(trail[2]).toEqual({ label: 'Personalidade Histórica', href: '/p/personalidade-historica', kind: 'person' });
    expect(trail[3]).toEqual({ label: 'Biografia e Legado', kind: 'page' });
  });

  it('deve resolver o caminho contextual de Coleção vinculada a um Grupo', () => {
    const trail = resolvePageBreadcrumbs({
      pageTitle: 'Documentos do Congresso',
      searchParams: { c: 'congressos-nacionais' },
      contextData: {
        collection: {
          title: 'Congressos Nacionais',
          slug: 'congressos-nacionais',
          group: { name: 'Memória Política', slug: 'memoria-politica' },
        },
      },
    });

    expect(trail).toHaveLength(4);
    expect(trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(trail[1]).toEqual({ label: 'Memória Política', href: '/g/memoria-politica', kind: 'group' });
    expect(trail[2]).toEqual({
      label: 'Congressos Nacionais',
      href: '/c/congressos-nacionais?g=memoria-politica',
      kind: 'collection',
    });
    expect(trail[3]).toEqual({ label: 'Documentos do Congresso', kind: 'page' });
  });

  it('deve resolver o caminho contextual de Coleção isolada (sem grupo)', () => {
    const trail = resolvePageBreadcrumbs({
      pageTitle: 'Linha do Tempo Especial',
      searchParams: { c: 'colecao-especial' },
      contextData: {
        collection: {
          title: 'Coleção Especial',
          slug: 'colecao-especial',
        },
      },
    });

    expect(trail).toHaveLength(3);
    expect(trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(trail[1]).toEqual({
      label: 'Coleção Especial',
      href: '/c/colecao-especial',
      kind: 'collection',
    });
    expect(trail[2]).toEqual({ label: 'Linha do Tempo Especial', kind: 'page' });
  });

  it('deve resolver o caminho contextual de Grupo quando ?g= é informado', () => {
    const trail = resolvePageBreadcrumbs({
      pageTitle: 'Sobre os Congressos',
      searchParams: { g: 'memoria-politica' },
      contextData: {
        group: { name: 'Memória Política', slug: 'memoria-politica' },
      },
    });

    expect(trail).toHaveLength(3);
    expect(trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(trail[1]).toEqual({
      label: 'Memória Política',
      href: '/g/memoria-politica',
      kind: 'group',
    });
    expect(trail[2]).toEqual({ label: 'Sobre os Congressos', kind: 'page' });
  });

  it('deve resolver o caminho contextual de outra página de origem (?from=)', () => {
    const trail = resolvePageBreadcrumbs({
      pageTitle: 'Programação Completa',
      searchParams: { from: 'centenario' },
      contextData: {
        fromPage: { title: 'Centenário Institucional', slug: 'centenario' },
      },
    });

    expect(trail).toHaveLength(3);
    expect(trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(trail[1]).toEqual({
      label: 'Centenário Institucional',
      href: '/centenario',
      kind: 'page',
    });
    expect(trail[2]).toEqual({ label: 'Programação Completa', kind: 'page' });
  });

  it('deve incluir segmento de busca quando ?q= é informado', () => {
    const trail = resolvePageBreadcrumbs({
      pageTitle: 'Resultado Curado',
      searchParams: { q: 'anistia 1979' },
    });

    expect(trail).toHaveLength(3);
    expect(trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(trail[1]).toEqual({
      label: 'Busca: "anistia 1979"',
      href: '/busca?q=anistia%201979',
      kind: 'search',
    });
    expect(trail[2]).toEqual({ label: 'Resultado Curado', kind: 'page' });
  });

  it('deve fazer fallback seguro para caminho canônico se o parâmetro não encontrar entidade correspondente', () => {
    const trail = resolvePageBreadcrumbs({
      pageTitle: 'Página Órfã',
      searchParams: { p: 'slug-inexistente', c: 'colecao-deletada' },
      contextData: {},
    });

    expect(trail).toHaveLength(2);
    expect(trail[0]).toEqual({ label: 'Início', href: '/', kind: 'home' });
    expect(trail[1]).toEqual({ label: 'Página Órfã', kind: 'page' });
  });
});

