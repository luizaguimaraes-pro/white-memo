// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Breadcrumbs } from '../breadcrumbs';
import { MediaType } from '@/generated/prisma';

describe('Breadcrumbs Component', () => {
  it('não renderiza nada quando trail está vazia', () => {
    const { container } = render(<Breadcrumbs trail={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renderiza uma trilha simples com links e último item como texto corrente', () => {
    render(
      <Breadcrumbs
        trail={[
          { label: 'Início', href: '/', kind: 'home' },
          { label: 'Congresso', href: '/g/congresso', kind: 'group' },
          { label: 'Painéis', href: '/c/paineis', kind: 'collection' },
          { label: 'Discurso de Abertura', kind: 'item', mediaType: MediaType.VIDEO },
        ]}
      />
    );

    const nav = screen.getByRole('navigation', { name: 'Trilha de navegação' });
    expect(nav).toBeDefined();

    const homeLink = screen.getByRole('link', { name: /Início/i });
    expect(homeLink.getAttribute('href')).toBe('/');

    const groupLink = screen.getByRole('link', { name: /Congresso/i });
    expect(groupLink.getAttribute('href')).toBe('/g/congresso');

    const collectionLink = screen.getByRole('link', { name: /Painéis/i });
    expect(collectionLink.getAttribute('href')).toBe('/c/paineis');

    const currentItem = screen.getByText('Discurso de Abertura');
    expect(currentItem.closest('[aria-current="page"]')).not.toBeNull();
  });

  it('injeta JSON-LD com Schema.org BreadcrumbList', () => {
    const { container } = render(
      <Breadcrumbs
        baseUrl="https://memoria.exemplo.org"
        trail={[
          { label: 'Início', href: '/' },
          { label: 'Coleção Teste', href: '/c/teste' },
          { label: 'Item 1' },
        ]}
      />
    );

    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script).not.toBeNull();
    const parsed = JSON.parse(script?.textContent ?? '{}');
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@type']).toBe('BreadcrumbList');
    expect(parsed.itemListElement.length).toBe(3);
    expect(parsed.itemListElement[0].name).toBe('Início');
    expect(parsed.itemListElement[0].item).toBe('https://memoria.exemplo.org/');
  });

  it('renderiza seletor de coleções alternativas quando o item tem mais de uma coleção', () => {
    render(
      <Breadcrumbs
        itemSlug="documento-raro"
        trail={[
          { label: 'Início', href: '/' },
          { label: 'Coleção Principal', href: '/c/principal', kind: 'collection' },
          { label: 'Documento Raro', kind: 'item' },
        ]}
        alternateCollections={[
          { id: '2', slug: 'secundaria', title: 'Coleção Secundária', groupName: 'Grupo B', groupSlug: 'grupo-b' },
          { id: '3', slug: 'tematica', title: 'Coleção Temática', groupName: null, groupSlug: null },
        ]}
      />
    );

    const triggerBtn = screen.getByRole('button', { name: /mais 2 coleções/i });
    expect(triggerBtn).toBeDefined();

    // Clica no trigger para abrir o popover
    fireEvent.click(triggerBtn);

    expect(screen.getByText(/Também presente em:/i)).toBeDefined();
    expect(screen.getByText('Coleção Secundária')).toBeDefined();
    expect(screen.getByText('Coleção Temática')).toBeDefined();

    const linkSecundaria = screen.getByRole('link', { name: /Coleção Secundária/i });
    expect(linkSecundaria.getAttribute('href')).toBe('/item/documento-raro?c=secundaria&g=grupo-b');
  });

  it('não renderiza botão de coleções alternativas se alternateCollections estiver vazio', () => {
    render(
      <Breadcrumbs
        itemSlug="documento-raro"
        trail={[
          { label: 'Início', href: '/' },
          { label: 'Coleção Única', href: '/c/unica' },
          { label: 'Documento Raro' },
        ]}
        alternateCollections={[]}
      />
    );

    expect(screen.queryByRole('button', { name: /coleç/i })).toBeNull();
  });

  it('renderiza trilha de página personalizável com segmento de página de origem e página atual', () => {
    render(
      <Breadcrumbs
        trail={[
          { label: 'Início', href: '/', kind: 'home' },
          { label: 'Centenário Arraes', href: '/centenario', kind: 'page' },
          { label: 'Programação Oficial', kind: 'page' },
        ]}
      />
    );

    const parentPageLink = screen.getByRole('link', { name: /Centenário Arraes/i });
    expect(parentPageLink.getAttribute('href')).toBe('/centenario');

    const currentPage = screen.getByText('Programação Oficial');
    expect(currentPage.closest('[aria-current="page"]')).not.toBeNull();
  });

  it('usa container responsivo sem teto estreito de 160px no segmento atual para evitar truncamento prematuro no mobile', () => {
    render(
      <Breadcrumbs
        trail={[
          { label: 'Início', href: '/', kind: 'home' },
          { label: 'Congressos', href: '/g/congressos', kind: 'group' },
          { label: 'Congressos Nacionais', kind: 'group' },
        ]}
      />
    );

    const nav = screen.getByRole('navigation', { name: 'Trilha de navegação' });
    expect(nav.className).toContain('min-w-0');
    const current = screen.getByText('Congressos Nacionais').closest('[aria-current="page"]');
    expect(current).not.toBeNull();
    expect(current?.className).not.toContain('max-w-[160px]');
    expect(current?.className).toContain('min-w-0');
  });
});
