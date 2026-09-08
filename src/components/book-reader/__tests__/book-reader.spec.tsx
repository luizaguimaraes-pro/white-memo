// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { BookReader } from '../book-reader';
import { BookReaderToolbar } from '../book-reader-toolbar';

describe('BookReaderToolbar', () => {
  it('renderiza números de página e botões de zoom corretamente', () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    const onZoomIn = vi.fn();
    const onZoomOut = vi.fn();

    render(
      <BookReaderToolbar
        currentPage={0}
        totalPages={10}
        zoom={1}
        isFullscreen={false}
        isGridOpen={false}
        onPrev={onPrev}
        onNext={onNext}
        onSeek={vi.fn()}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onToggleFullscreen={vi.fn()}
        onToggleGrid={vi.fn()}
      />
    );

    expect(screen.getByText('1')).toBeDefined();
    expect(screen.getByText('10')).toBeDefined();
    expect(screen.getByText('100%')).toBeDefined();

    const nextBtn = screen.getByTitle(/Próxima página/i);
    fireEvent.click(nextBtn);
    expect(onNext).toHaveBeenCalled();
  });

  it('permite alternar modo de layout entre 1 página e 2 páginas', () => {
    const onToggleLayoutMode = vi.fn();

    render(
      <BookReaderToolbar
        currentPage={0}
        totalPages={10}
        zoom={1}
        layoutMode="single"
        onToggleLayoutMode={onToggleLayoutMode}
        isFullscreen={false}
        isGridOpen={false}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onSeek={vi.fn()}
        onZoomIn={vi.fn()}
        onZoomOut={vi.fn()}
        onToggleFullscreen={vi.fn()}
        onToggleGrid={vi.fn()}
      />
    );

    const toggleBtn = screen.getByTitle(/Mudar para Página Dupla/i);
    fireEvent.click(toggleBtn);
    expect(onToggleLayoutMode).toHaveBeenCalled();
  });

  it('chama onResetZoom ao clicar no indicador de porcentagem', () => {
    const onResetZoom = vi.fn();

    render(
      <BookReaderToolbar
        currentPage={0}
        totalPages={10}
        zoom={1.5}
        onResetZoom={onResetZoom}
        isFullscreen={false}
        isGridOpen={false}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onSeek={vi.fn()}
        onZoomIn={vi.fn()}
        onZoomOut={vi.fn()}
        onToggleFullscreen={vi.fn()}
        onToggleGrid={vi.fn()}
      />
    );

    const zoomBtn = screen.getByText('150%');
    fireEvent.click(zoomBtn);
    expect(onResetZoom).toHaveBeenCalled();
  });
});

describe('BookReader', () => {
  const mockPages = [
    {
      pageNumber: 1,
      dataUrl: 'https://example.com/page1.jpg',
      thumbUrl: 'https://example.com/page1_thumb.jpg',
      width: 1000,
      height: 1414,
    },
    {
      pageNumber: 2,
      dataUrl: 'https://example.com/page2.jpg',
      thumbUrl: 'https://example.com/page2_thumb.jpg',
      width: 1000,
      height: 1414,
    },
    {
      pageNumber: 3,
      dataUrl: 'https://example.com/page3.jpg',
      thumbUrl: 'https://example.com/page3_thumb.jpg',
      width: 1000,
      height: 1414,
    },
  ];

  it('renderiza o leitor de livro com páginas iniciais', () => {
    render(
      <BookReader
        title="Ata Oficial de Reunião"
        initialPages={mockPages}
        defaultLayoutMode="single"
      />
    );

    expect(screen.getByAltText(/Página 1/i)).toBeDefined();
    expect(screen.getByTitle(/Mudar para Página Dupla/i)).toBeDefined();
  });

  it('alterna para modo de página dupla ao clicar no botão de layout', () => {
    render(
      <BookReader
        title="Livro de Memória"
        initialPages={mockPages}
        defaultLayoutMode="single"
      />
    );

    const toggleBtn = screen.getByTitle(/Mudar para Página Dupla/i);
    fireEvent.click(toggleBtn);

    expect(screen.getByTitle(/Mudar para Página Única/i)).toBeDefined();
  });

  it('abre e fecha a grade de miniaturas com o botão de grade', () => {
    render(
      <BookReader
        title="Livro de Memória"
        initialPages={mockPages}
      />
    );

    const gridBtn = screen.getByTitle(/Ver todas as páginas/i);
    fireEvent.click(gridBtn);

    expect(screen.getByText(/Todas as páginas/i)).toBeDefined();
    expect(screen.getByText(/3 no total/i)).toBeDefined();
  });

  it('navega pelas páginas com os botões de avançar e voltar', () => {
    vi.useFakeTimers();

    render(
      <BookReader
        title="Documento Digital"
        initialPages={mockPages}
        defaultLayoutMode="single"
      />
    );

    const nextButtons = screen.getAllByLabelText(/Próxima página/i);
    fireEvent.click(nextButtons[0]);

    // A animação de virar página usa setTimeout — avançar os timers
    act(() => {
      vi.advanceTimersByTime(TURN_MS + 200);
    });

    // O pageLabel no modo single mostra "2 / 3"
    expect(screen.getByText('2 / 3')).toBeDefined();

    vi.useRealTimers();
  });

  it('inicia em modo de página dupla (double) por padrão e exibe a capa', () => {
    render(
      <BookReader
        title="Documento Duplo"
        initialPages={mockPages}
      />
    );

    // No modo double padrão, inicia na capa
    expect(screen.getByText(/1 \/ 3/i)).toBeDefined();
  });

  it('permite avançar da capa e fechar o livro na contracapa', () => {
    vi.useFakeTimers();

    const evenPages = [
      ...mockPages,
      {
        pageNumber: 4,
        dataUrl: 'https://example.com/page4.jpg',
        thumbUrl: 'https://example.com/page4_thumb.jpg',
        width: 1000,
        height: 1414,
      },
    ];

    render(
      <BookReader
        title="Livro de 4 Páginas"
        initialPages={evenPages}
        defaultLayoutMode="double"
      />
    );

    // Spread 0: Capa
    expect(screen.getByText(/1 \/ 4/i)).toBeDefined();

    const nextButtons = screen.getAllByLabelText(/Próxima página/i);

    // Avança para o miolo (Spread 1: páginas 2-3)
    fireEvent.click(nextButtons[0]);
    act(() => {
      vi.advanceTimersByTime(TURN_MS + 200);
    });
    expect(screen.getByText(/2-3 \/ 4/i)).toBeDefined();

    // Avança para a contracapa (Spread 2: página 4)
    fireEvent.click(nextButtons[0]);
    act(() => {
      vi.advanceTimersByTime(TURN_MS + 200);
    });
    expect(screen.getByText(/4 \/ 4/i)).toBeDefined();

    // Volta da contracapa para o miolo
    const prevButtons = screen.getAllByLabelText(/Página anterior/i);
    fireEvent.click(prevButtons[0]);
    act(() => {
      vi.advanceTimersByTime(TURN_MS + 200);
    });
    expect(screen.getByText(/2-3 \/ 4/i)).toBeDefined();

    vi.useRealTimers();
  });

  it('respeita conformidade White-Label usando tokens semânticos sem cores hardcoded', () => {
    const { container } = render(
      <BookReader
        title="Livro White-Label"
        initialPages={mockPages}
      />
    );

    // O container raiz e o palco usam tokens semânticos (bg-sunken)
    const stage = container.querySelector('.book-reader-container > div');
    expect(stage?.className).toContain('bg-sunken');
    expect(stage?.className).not.toContain('bg-[#e4ddd4]');

    // Os botões laterais de navegação usam hover:text-action e não cor de cliente hardcoded
    const navButtons = container.querySelectorAll('button[aria-label="Página anterior"], button[aria-label="Próxima página"]');
    const lateralBtn = Array.from(navButtons).find(btn => btn.className.includes('h-32'));
    expect(lateralBtn?.className).toContain('hover:text-action');
    expect(lateralBtn?.className).not.toContain('text-[#8b0000]');
    expect(lateralBtn?.className).not.toContain('hover:text-[#8b0000]');
  });

  it('renderiza páginas com object-cover e alinhamento à lombada sem espaço branco central durante a folheação', () => {
    vi.useFakeTimers();

    const fourPages = [
      ...mockPages,
      {
        pageNumber: 4,
        dataUrl: 'https://example.com/page4.jpg',
        thumbUrl: 'https://example.com/page4_thumb.jpg',
        width: 1000,
        height: 1414,
      },
    ];

    const { container } = render(
      <BookReader
        title="Livro Spread Alinhamento"
        initialPages={fourPages}
        defaultLayoutMode="double"
      />
    );

    // Navega da capa para o miolo (páginas 2-3)
    const nextButtons = screen.getAllByLabelText(/Próxima página/i);
    fireEvent.click(nextButtons[0]);

    // Enquanto está folheando (antes de terminar a animação):
    // A folha animada 3D deve conter imagens com object-cover (e não object-contain)
    const leafImages = container.querySelectorAll('.book-scene div[style*="preserve-3d"] img');
    leafImages.forEach((img) => {
      expect(img.className).toContain('object-cover');
      expect(img.className).not.toContain('object-contain');
    });

    // Avança o timer para finalizar a animação
    act(() => {
      vi.advanceTimersByTime(TURN_MS + 200);
    });

    // No miolo estático, a página esquerda deve ancorar à direita (lombada)
    // e a página direita deve ancorar à esquerda (lombada), ambas com object-cover
    const spreadImages = container.querySelectorAll('.book-scene img');
    expect(spreadImages.length).toBeGreaterThanOrEqual(2);
    expect(spreadImages[0].className).toContain('object-cover');
    expect(spreadImages[0].className).toContain('object-right');
    expect(spreadImages[1].className).toContain('object-cover');
    expect(spreadImages[1].className).toContain('object-left');

    vi.useRealTimers();
  });

  it('permite alternar a densidade da grade de miniaturas para visualização Grande HD', () => {
    render(
      <BookReader
        title="Livro Grid HD"
        initialPages={mockPages}
      />
    );

    // Abre a grade de miniaturas
    const gridBtn = screen.getByTitle(/Ver todas as páginas/i);
    fireEvent.click(gridBtn);

    // Verifica que os controles de densidade existem
    const btnCompacto = screen.getByRole('button', { name: /Compacto/i });
    const btnMedio = screen.getByRole('button', { name: /Médio/i });
    const btnGrandeHD = screen.getByRole('button', { name: /Grande HD/i });

    expect(btnCompacto).toBeDefined();
    expect(btnMedio).toBeDefined();
    expect(btnGrandeHD).toBeDefined();

    // Clica em Grande HD
    fireEvent.click(btnGrandeHD);
    expect(btnGrandeHD.className).toContain('bg-action');

    // Imagens na grade utilizam alta fidelidade e estilo de renderização
    const gridImages = screen.getAllByRole('img');
    const thumbImg = gridImages.find(img => img.getAttribute('alt')?.includes('Página 1'));
    expect(thumbImg).toBeDefined();
    expect(thumbImg?.getAttribute('src')).toBe(mockPages[0].dataUrl);
  });

  it('não renderiza sombras escuras artificiais de lombada no miolo do livro', () => {
    const { container } = render(
      <BookReader
        title="Livro Limpo Sem Sombra Central"
        initialPages={mockPages}
        defaultLayoutMode="double"
      />
    );

    // O meio do livro não deve conter divisores ou sombras escuras artificiais
    expect(container.querySelector('.book-spine-shadow-right')).toBeNull();
    expect(container.querySelector('.book-spine-shadow-left')).toBeNull();
  });

  it('não renderiza sobreposições escuras de gradiente na folha durante a virada de página', () => {
    vi.useFakeTimers();
    const { container } = render(
      <BookReader
        title="Livro Folha Sem Sombra"
        initialPages={mockPages}
        defaultLayoutMode="double"
      />
    );

    // Dispara avanço e volta de página
    const nextBtn = screen.getByTitle(/Próxima página/i);
    act(() => {
      fireEvent.click(nextBtn);
    });

    // Nenhuma folha deve ter overlay de gradiente com preto/sombra artificial
    const shadowGradients = container.querySelectorAll('.bg-gradient-to-r, .bg-gradient-to-l');
    expect(shadowGradients.length).toBe(0);

    vi.useRealTimers();
  });

  it('clampa initialPage além do total de páginas sem travar ou exibir badge inválido (ex: 204 em livro de 3 páginas)', () => {
    const { unmount } = render(
      <BookReader
        title="Livro com Página Além do Limite"
        initialPages={mockPages}
        initialPage={204}
      />
    );

    // O documento tem apenas 3 páginas. Não deve exibir "204 - 3 / 3" nem travar em loading
    expect(screen.queryByText(/204/i)).toBeNull();
    // No modo double padrão, deve exibir o miolo com as páginas 2 e 3 (2-3 / 3)
    expect(screen.getByText('2-3 / 3')).toBeDefined();
    unmount();

    // No modo single, deve exibir a página 3 individualmente (3 / 3)
    render(
      <BookReader
        title="Livro com Página Além do Limite"
        initialPages={mockPages}
        initialPage={204}
        defaultLayoutMode="single"
      />
    );
    expect(screen.getByText('3 / 3')).toBeDefined();
  });
});

// Constante deve bater com o TURN_MS do componente
const TURN_MS = 650;
