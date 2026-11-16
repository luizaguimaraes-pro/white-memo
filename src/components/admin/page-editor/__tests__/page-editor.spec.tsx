// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('next/link', () => ({
  default: ({ children, ...props }: React.ComponentProps<'a'>) => <a {...props}>{children}</a>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/admin/paginas/1',
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(() => 'toast-id'),
  },
}));

import { PageEditor } from '../page-editor';
import { PropertiesSidebar } from '../properties-sidebar';
import { FALLBACK_CONFIG } from '@/lib/brand/fallback';
import { SKINS } from '@/lib/brand/skins';
import type { PageSection } from '@/lib/brand/contract';

describe('PropertiesSidebar', () => {
  const mockSection = {
    uid: 'sec-1',
    type: 'rich-text' as const,
    id: 'sobre-nos',
    title: 'Sobre Nós',
    body: 'Texto descritivo',
  };

  it('renderiza o cabeçalho e campos do bloco', () => {
    render(
      <PropertiesSidebar
        section={mockSection}
        onChange={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Propriedades do Bloco')).toBeInTheDocument();
    expect(screen.getByDisplayValue('sobre-nos')).toBeInTheDocument();
  });

  it('chama onDuplicate quando o botão de duplicar é clicado', () => {
    const onDuplicate = vi.fn();
    render(
      <PropertiesSidebar
        section={mockSection}
        onChange={vi.fn()}
        onClose={vi.fn()}
        onDuplicate={onDuplicate}
      />
    );

    // Header duplicate button has aria-label="Duplicar bloco"
    const headerDuplicateBtn = screen.getByRole('button', { name: 'Duplicar bloco' });
    fireEvent.click(headerDuplicateBtn);
    expect(onDuplicate).toHaveBeenCalledTimes(1);

    // Footer duplicate button has title="Duplicar este bloco"
    const footerDuplicateBtn = screen.getByTitle('Duplicar este bloco');
    fireEvent.click(footerDuplicateBtn);
    expect(onDuplicate).toHaveBeenCalledTimes(2);
  });

  it('chama onDelete quando o botão de remover é clicado', () => {
    const onDelete = vi.fn();
    render(
      <PropertiesSidebar
        section={mockSection}
        onChange={vi.fn()}
        onClose={vi.fn()}
        onDelete={onDelete}
      />
    );

    const headerDeleteBtn = screen.getByRole('button', { name: 'Remover bloco' });
    fireEvent.click(headerDeleteBtn);
    expect(onDelete).toHaveBeenCalledTimes(1);

    const footerDeleteBtn = screen.getByTitle('Excluir este bloco');
    fireEvent.click(footerDeleteBtn);
    expect(onDelete).toHaveBeenCalledTimes(2);
  });

  it('chama onClose ao clicar em fechar ou concluir', () => {
    const onClose = vi.fn();
    render(
      <PropertiesSidebar
        section={mockSection}
        onChange={vi.fn()}
        onClose={onClose}
      />
    );

    const closeBtn = screen.getByRole('button', { name: 'Fechar painel de propriedades' });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    const finishBtn = screen.getByRole('button', { name: 'Concluir' });
    fireEvent.click(finishBtn);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('PageEditor — Visual Builder', () => {
  const initialSections: PageSection[] = [
    {
      type: 'rich-text',
      id: 'bloco-apresentacao',
      title: 'Apresentação Institucional',
      body: 'Texto da apresentação',
    },
    {
      type: 'timeline',
      id: 'marcos-historicos',
      title: 'Marcos Históricos',
      order: 'asc',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza o editor com blocos e seletores de viewport', () => {
    render(
      <PageEditor
        initialSections={initialSections}
        config={FALLBACK_CONFIG}
        skin={SKINS['institucional-moderno']}
        onSave={vi.fn()}
        previewUrl="/preview"
        mediaScope="page"
        palette="page"
        title="Editor de Teste"
      />
    );

    expect(screen.getByText('Editor de Teste')).toBeInTheDocument();
    expect(screen.getByTitle('Modo Desktop (1440px)')).toBeInTheDocument();
    expect(screen.getByTitle('Modo Tablet (768px)')).toBeInTheDocument();
    expect(screen.getByTitle('Modo Celular (390px)')).toBeInTheDocument();
  });

  it('alterna o modo de visualização entre Desktop, Tablet e Celular', () => {
    render(
      <PageEditor
        initialSections={initialSections}
        config={FALLBACK_CONFIG}
        skin={SKINS['institucional-moderno']}
        onSave={vi.fn()}
        previewUrl="/preview"
        mediaScope="page"
        palette="page"
      />
    );

    // Inicialmente Desktop: sem banner de simulação
    expect(screen.queryByText(/Prévia responsiva:/)).not.toBeInTheDocument();

    // Troca para Tablet
    const tabletBtn = screen.getByTitle('Modo Tablet (768px)');
    fireEvent.click(tabletBtn);

    expect(screen.getByText(/Prévia responsiva:/)).toBeInTheDocument();
    expect(screen.getByText('Tablet (768px)')).toBeInTheDocument();

    // Troca para Celular
    const mobileBtn = screen.getByTitle('Modo Celular (390px)');
    fireEvent.click(mobileBtn);

    expect(screen.getByText('Celular (390px)')).toBeInTheDocument();

    // Clica em "Voltar para Desktop"
    const backToDesktopBtn = screen.getByRole('button', { name: 'Voltar para Desktop' });
    fireEvent.click(backToDesktopBtn);

    expect(screen.queryByText(/Prévia responsiva:/)).not.toBeInTheDocument();
  });

  it('duplica uma seção a partir do botão flutuante da seção', () => {
    render(
      <PageEditor
        initialSections={initialSections}
        config={FALLBACK_CONFIG}
        skin={SKINS['institucional-moderno']}
        onSave={vi.fn()}
        previewUrl="/preview"
        mediaScope="page"
        palette="page"
      />
    );

    // Botões de duplicar nas seções
    const duplicateButtons = screen.getAllByTitle('Duplicar bloco');
    expect(duplicateButtons.length).toBeGreaterThanOrEqual(2);

    // Clica no primeiro botão de duplicar (bloco Apresentação)
    fireEvent.click(duplicateButtons[0]);

    // O painel de propriedades deve abrir para a nova cópia
    expect(screen.getByText('Propriedades do Bloco')).toBeInTheDocument();
    // O ID da âncora deve ter o sufixo -copia
    expect(screen.getByDisplayValue('bloco-apresentacao-copia')).toBeInTheDocument();
  });

  it('duplica o bloco ativo diretamente pelo painel de propriedades', () => {
    render(
      <PageEditor
        initialSections={initialSections}
        config={FALLBACK_CONFIG}
        skin={SKINS['institucional-moderno']}
        onSave={vi.fn()}
        previewUrl="/preview"
        mediaScope="page"
        palette="page"
      />
    );

    // Abre a edição do primeiro bloco
    const editButtons = screen.getAllByTitle('Editar propriedades');
    fireEvent.click(editButtons[0]);

    // Painel de propriedades aberto
    expect(screen.getByText('Propriedades do Bloco')).toBeInTheDocument();

    // Duplica pelo botão do painel
    const duplicateBtn = screen.getByTitle('Duplicar este bloco');
    fireEvent.click(duplicateBtn);

    // Agora o bloco ativo tem o ID ajustado
    expect(screen.getByDisplayValue('bloco-apresentacao-copia')).toBeInTheDocument();
  });

  it('permite alternar orientação, escala e moldura no modo responsivo', () => {
    render(
      <PageEditor
        initialSections={initialSections}
        config={FALLBACK_CONFIG}
        skin={SKINS['institucional-moderno']}
        onSave={vi.fn()}
        previewUrl="/preview"
        mediaScope="page"
        palette="page"
      />
    );

    // Entra no modo celular
    fireEvent.click(screen.getByTitle('Modo Celular (390px)'));
    expect(screen.getByText('(390 × 844px)')).toBeInTheDocument();

    // Alterna orientação para Paisagem
    const rotateBtn = screen.getByTitle('Girar orientação (Retrato / Paisagem)');
    fireEvent.click(rotateBtn);
    expect(screen.getByText('(844 × 390px)')).toBeInTheDocument();

    // Alterna moldura para Sem Moldura
    const frameBtn = screen.getByTitle('Alternar entre moldura de hardware Apple e viewport plano');
    fireEvent.click(frameBtn);
    expect(screen.getByText('Sem Moldura')).toBeInTheDocument();

    // Alterna escala
    const scale75Btn = screen.getByTitle('Escala 75%');
    fireEvent.click(scale75Btn);
    expect(scale75Btn).toHaveClass('font-bold');
  });

  it('exibe banner de Somente Leitura e bloqueia o botão de salvar quando outro curador está editando a página', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        locked: true,
        lockedBy: 'Curadora Maria (maria@acervo.org)',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <PageEditor
        initialSections={initialSections}
        config={FALLBACK_CONFIG}
        skin={SKINS['institucional-moderno']}
        onSave={vi.fn()}
        previewUrl="/preview"
        mediaScope="pages/sobre"
        palette="page"
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Esta página está em modo Somente Leitura.')).toBeInTheDocument();
      expect(screen.getByText('Curadora Maria (maria@acervo.org)')).toBeInTheDocument();
    });

    const saveBtn = screen.getByRole('button', { name: /Somente leitura/i });
    expect(saveBtn).toBeDisabled();

    vi.unstubAllGlobals();
  });
});

