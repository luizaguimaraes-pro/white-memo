// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MediaCaptionDialog } from '../media-caption-dialog';

vi.mock('@/hooks/use-body-scroll-lock', () => ({
  useBodyScrollLock: () => {},
  lockBodyScroll: () => {},
  unlockBodyScroll: () => {},
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe('MediaCaptionDialog Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const baseProps = {
    isOpen: true,
    onClose: vi.fn(),
    onSave: vi.fn(),
    fileName: 'ABIPEM-Portaria-1407.pdf',
    originalName: 'Portaria Original 1407/2023.pdf',
    url: 'https://exemplo.gov.br/arquivos/ABIPEM-Portaria-1407.pdf',
    thumbnailUrl: 'https://exemplo.gov.br/thumbs/ABIPEM-Portaria-1407.webp',
    mimeType: 'application/pdf',
    sizeBytes: 4823449,
    checksum: '114009d6f83ab45c21',
    initialCaption: 'Frente do documento',
  };

  it('renderiza o cabeçalho, especificações técnicas e miniatura do arquivo', () => {
    render(<MediaCaptionDialog {...baseProps} />);

    expect(screen.getByText('Definir Legenda do Documento')).toBeDefined();
    expect(screen.getAllByText(/Portaria Original 1407\/2023\.pdf/i).length).toBeGreaterThan(0);
    expect(screen.getByText('4.6 MB')).toBeDefined();
    expect(screen.getByText('114009d6f83ab45c21')).toBeDefined();
    expect(screen.getByDisplayValue('Frente do documento')).toBeDefined();
  });

  it('permite editar a legenda diretamente pelo textarea e atualiza o contador', () => {
    render(<MediaCaptionDialog {...baseProps} />);

    const textarea = screen.getByRole('textbox', { name: /Texto da Legenda \/ Descrição Visual/i }) as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Verso da folha 3 com carimbos e notas.' } });

    expect(textarea.value).toBe('Verso da folha 3 com carimbos e notas.');
    expect(screen.getByText(/38 \/ 500/i)).toBeDefined();
  });

  it('insere sugestões arquivísticas rápidas ao clicar nos chips', () => {
    render(<MediaCaptionDialog {...baseProps} initialCaption="" />);

    const chip = screen.getByRole('button', { name: /\+ Frente do documento/i });
    fireEvent.click(chip);

    const textarea = screen.getByRole('textbox', { name: /Texto da Legenda \/ Descrição Visual/i }) as HTMLTextAreaElement;
    expect(textarea.value).toBe('Frente do documento original');
  });

  it('permite limpar a legenda através do botão de limpeza', () => {
    render(<MediaCaptionDialog {...baseProps} />);

    const clearBtn = screen.getByRole('button', { name: /Limpar/i });
    fireEvent.click(clearBtn);

    const textarea = screen.getByRole('textbox', { name: /Texto da Legenda \/ Descrição Visual/i }) as HTMLTextAreaElement;
    expect(textarea.value).toBe('');
  });

  it('chama onSave e fecha o modal ao clicar em Aplicar Legenda', () => {
    const handleSave = vi.fn();
    const handleClose = vi.fn();

    render(
      <MediaCaptionDialog
        {...baseProps}
        onSave={handleSave}
        onClose={handleClose}
      />
    );

    const applyBtn = screen.getByRole('button', { name: /Aplicar Legenda/i });
    fireEvent.click(applyBtn);

    expect(handleSave).toHaveBeenCalledWith('Frente do documento');
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('chama onClose ao clicar em Cancelar ou pressionar Escape', () => {
    const handleClose = vi.fn();

    render(
      <MediaCaptionDialog
        {...baseProps}
        onClose={handleClose}
      />
    );

    const cancelBtn = screen.getByRole('button', { name: /Cancelar/i });
    fireEvent.click(cancelBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(2);
  });

  it('amplia a imagem em um popup interno ao clicar em Ampliar sem abrir nova aba', () => {
    const handleClose = vi.fn();
    render(
      <MediaCaptionDialog
        {...baseProps}
        mimeType="image/jpeg"
        url="https://exemplo.gov.br/arquivos/foto.jpg"
        thumbnailUrl="https://exemplo.gov.br/thumbs/foto.webp"
        onClose={handleClose}
      />
    );

    const enlargeBtn = screen.getByTitle('Ampliar imagem em popup');
    fireEvent.click(enlargeBtn);

    const previewDialog = screen.getByRole('dialog', { name: /Visualização ampliada da imagem/i });
    expect(previewDialog).toBeDefined();

    // Escape fecha apenas o popup da imagem, mantendo o modal de legenda aberto
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /Visualização ampliada da imagem/i })).toBeNull();
    expect(handleClose).not.toHaveBeenCalled();
  });
});
