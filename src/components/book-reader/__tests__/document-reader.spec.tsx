// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { DocumentReader } from '../document-reader';
import type { PDFPage } from '../pdf-to-images';

const mockPages: PDFPage[] = [
  {
    pageNumber: 1,
    dataUrl: 'blob:http://localhost/page-1',
    thumbUrl: 'blob:http://localhost/thumb-1',
    width: 1000,
    height: 1414,
  },
  {
    pageNumber: 2,
    dataUrl: 'blob:http://localhost/page-2',
    thumbUrl: 'blob:http://localhost/thumb-2',
    width: 1000,
    height: 1414,
  },
  {
    pageNumber: 3,
    dataUrl: 'blob:http://localhost/page-3',
    thumbUrl: 'blob:http://localhost/thumb-3',
    width: 1000,
    height: 1414,
  },
];

describe('DocumentReader (Exibição de uma página por vez)', () => {
  it('exibe estritamente a primeira página ativa por padrão e não todas simultaneamente', () => {
    render(
      <DocumentReader
        pages={mockPages}
        title="Documento Histórico"
        downloadUrl="https://example.com/doc.pdf"
      />
    );

    // Deve exibir a imagem da página 1
    const activeImg = screen.getByAltText('Documento Histórico - Página 1');
    expect(activeImg).toBeDefined();
    expect(activeImg.getAttribute('src')).toBe('blob:http://localhost/page-1');

    // Não deve renderizar a imagem da página 2 no viewport ativo principal (apenas em preload invisível)
    expect(screen.queryByAltText('Documento Histórico - Página 2')).toBeNull();

    // Contador deve exibir 1 / 3
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1);
  });

  it('avança para a próxima página ao clicar no botão Próxima página', () => {
    render(
      <DocumentReader
        pages={mockPages}
        title="Documento Histórico"
      />
    );

    const nextBtn = screen.getByTitle(/Próxima página/i);
    fireEvent.click(nextBtn);

    // Agora deve exibir a página 2
    expect(screen.getByAltText('Documento Histórico - Página 2')).toBeDefined();
    expect(screen.queryByAltText('Documento Histórico - Página 1')).toBeNull();
  });

  it('retrocede para a página anterior ao clicar no botão Página anterior', () => {
    render(
      <DocumentReader
        pages={mockPages}
        title="Documento Histórico"
        initialPage={2}
      />
    );

    expect(screen.getByAltText('Documento Histórico - Página 2')).toBeDefined();

    const prevBtn = screen.getByTitle(/Página anterior/i);
    fireEvent.click(prevBtn);

    expect(screen.getByAltText('Documento Histórico - Página 1')).toBeDefined();
  });

  it('desabilita botão anterior na primeira página e botão próximo na última página', () => {
    const { rerender } = render(
      <DocumentReader
        pages={mockPages}
        title="Documento Histórico"
        initialPage={1}
      />
    );

    const prevBtn = screen.getByTitle(/Página anterior/i);
    expect(prevBtn).toBeDisabled();

    rerender(
      <DocumentReader
        pages={mockPages}
        title="Documento Histórico"
        initialPage={3}
      />
    );

    const nextBtn = screen.getByTitle(/Próxima página/i);
    expect(nextBtn).toBeDisabled();
  });

  it('clampa initialPage maior que totalPages para a última página', () => {
    render(
      <DocumentReader
        pages={mockPages}
        title="Documento Histórico"
        initialPage={204}
      />
    );

    // Documento possui 3 páginas, deve limitar na página 3
    expect(screen.getByAltText('Documento Histórico - Página 3')).toBeDefined();
    const nextBtn = screen.getByTitle(/Próxima página/i);
    expect(nextBtn).toBeDisabled();
  });

  it('controla zoom aumentando, diminuindo e resetando para 100%', () => {
    render(
      <DocumentReader
        pages={mockPages}
        title="Documento Histórico"
      />
    );

    expect(screen.getByText('100%')).toBeDefined();

    const zoomInBtn = screen.getByTitle(/Aumentar zoom/i);
    fireEvent.click(zoomInBtn);
    expect(screen.getByText('120%')).toBeDefined();

    const zoomOutBtn = screen.getByTitle(/Diminuir zoom/i);
    fireEvent.click(zoomOutBtn);
    expect(screen.getByText('100%')).toBeDefined();

    fireEvent.click(zoomInBtn);
    fireEvent.click(zoomInBtn);
    expect(screen.getByText('140%')).toBeDefined();

    const resetBtn = screen.getByText('140%');
    fireEvent.click(resetBtn);
    expect(screen.getByText('100%')).toBeDefined();
  });

  it('navega via teclado com setas esquerda e direita', () => {
    render(
      <DocumentReader
        pages={mockPages}
        title="Documento Histórico"
      />
    );

    expect(screen.getByAltText('Documento Histórico - Página 1')).toBeDefined();

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    });

    expect(screen.getByAltText('Documento Histórico - Página 2')).toBeDefined();

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    });

    expect(screen.getByAltText('Documento Histórico - Página 1')).toBeDefined();
  });

  it('abre gaveta de miniaturas e pula diretamente para a página clicada', () => {
    render(
      <DocumentReader
        pages={mockPages}
        title="Documento Histórico"
      />
    );

    const thumbToggle = screen.getByTitle(/Exibir miniaturas de páginas/i);
    fireEvent.click(thumbToggle);

    // As miniaturas agora devem estar visíveis
    const thumb3 = screen.getByRole('button', { name: /Ir para página 3/i });
    expect(thumb3).toBeDefined();

    fireEvent.click(thumb3);
    expect(screen.getByAltText('Documento Histórico - Página 3')).toBeDefined();
  });

  it('suporta corretamente documentos com 200+ páginas respeitando expectedTotal ou pdfDocument', () => {
    render(
      <DocumentReader
        pages={mockPages}
        expectedTotal={252}
        title="Livro de 252 Páginas"
      />
    );

    // Deve exibir o total de 252 páginas (tanto no cabeçalho quanto no rodapé)
    expect(screen.getAllByText('252').length).toBeGreaterThanOrEqual(1);

    // Permite avançar além das páginas já cacheadas usando o total real
    const nextBtn = screen.getByTitle(/Próxima página/i);
    expect(nextBtn).not.toBeDisabled();
  });

  it('mantém todos os controles de zoom, download e tela cheia acessíveis na barra superior', () => {
    render(
      <DocumentReader
        pages={mockPages}
        title="Ata de Eleição da Diretoria"
        downloadUrl="https://example.com/ata.pdf"
      />
    );

    // Controles essenciais da barra devem estar presentes no DOM
    expect(screen.getByTitle(/Exibir miniaturas de páginas/i)).toBeInTheDocument();
    expect(screen.getByTitle(/Página anterior/i)).toBeInTheDocument();
    expect(screen.getByTitle(/Próxima página/i)).toBeInTheDocument();
    expect(screen.getByTitle(/Diminuir zoom/i)).toBeInTheDocument();
    expect(screen.getByTitle(/Aumentar zoom/i)).toBeInTheDocument();
    expect(screen.getByTitle(/Redefinir zoom/i)).toBeInTheDocument();
    expect(screen.getByTitle(/Baixar documento PDF original/i)).toBeInTheDocument();
    expect(screen.getByTitle(/Tela cheia \(F\)/i)).toBeInTheDocument();
  });

  it('exibe o título no cabeçalho ao alternar para modo tela cheia', () => {
    const { container } = render(
      <DocumentReader
        pages={mockPages}
        title="Ata de Eleição da Diretoria"
      />
    );

    const header = container.querySelector('header[aria-label="Barra de Ferramentas do Documento"]');
    expect(header).toBeInTheDocument();

    // Em modo normal, o título não é renderizado no header para evitar estourar a coluna do desktop
    expect(header?.textContent).not.toContain('Ata de Eleição da Diretoria');

    // Clica no botão de tela cheia
    const fsBtn = screen.getByTitle(/Tela cheia \(F\)/i);
    fireEvent.click(fsBtn);

    // Em tela cheia, o título passa a ser renderizado no header
    expect(header?.textContent).toContain('Ata de Eleição da Diretoria');
  });

  it('não exibe o botão de miniaturas quando o documento possui apenas 1 página', () => {
    const singlePage: PDFPage[] = [mockPages[0]];

    render(
      <DocumentReader
        pages={singlePage}
        title="Documento de Página Única"
      />
    );

    // O botão de miniaturas não deve existir
    expect(screen.queryByTitle(/Exibir miniaturas de páginas/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /Exibir miniaturas/i })).toBeNull();
  });

  it('quando as páginas do documento acabam, a seta lateral vira botão para passar ao próximo documento', () => {
    let switchedNext = false;
    const twoPages: PDFPage[] = [mockPages[0], mockPages[1]];

    render(
      <DocumentReader
        pages={twoPages}
        title="Documento 1"
        onNextDocument={() => {
          switchedNext = true;
        }}
        nextDocumentLabel="Próximo (Doc 2)"
      />
    );

    // Na página 1 de 2, a seta lateral avança para a página 2
    const nextPageBtn = screen.getByRole('button', { name: /Avançar página lateral/i });
    fireEvent.click(nextPageBtn);
    expect(screen.getByAltText('Documento 1 - Página 2')).toBeDefined();
    expect(switchedNext).toBe(false);

    // Na página 2 de 2 (última página), a seta lateral vira "Próximo (Doc 2)" e ao clicar passa para o próximo documento
    const nextDocBtn = screen.getByRole('button', { name: /Próximo \(Doc 2\)/i });
    expect(nextDocBtn).toBeInTheDocument();
    fireEvent.click(nextDocBtn);
    expect(switchedNext).toBe(true);
  });
});
