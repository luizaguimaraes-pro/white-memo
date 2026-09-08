// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExternalMediaDialog } from '../external-media-dialog';
import { toast } from 'sonner';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('@/hooks/use-body-scroll-lock', () => ({
  useBodyScrollLock: () => {},
}));

describe('ExternalMediaDialog Component', () => {
  const mockOnClose = vi.fn();
  const mockOnSave = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('não renderiza conteúdo quando isOpen for false', () => {
    const { container } = render(
      <ExternalMediaDialog
        isOpen={false}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renderiza o formulário do modal quando aberto com acessibilidade', () => {
    render(
      <ExternalMediaDialog
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Adicionar Vídeo ou Transmissão')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/informe a url do vídeo ou transmissão/i)).toBeInTheDocument();
  });

  it('detecta YouTube e extrai miniatura HQ automaticamente', () => {
    render(
      <ExternalMediaDialog
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    const urlInput = screen.getByPlaceholderText(/informe a url do vídeo ou transmissão/i);
    fireEvent.change(urlInput, { target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' } });

    expect(screen.getByText('YouTube')).toBeInTheDocument();
    expect(screen.getByText('Capa Automática (HQ)')).toBeInTheDocument();
  });

  it('permite preencher legenda e salvar mídia externa com sucesso', () => {
    render(
      <ExternalMediaDialog
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    const urlInput = screen.getByPlaceholderText(/informe a url do vídeo ou transmissão/i);
    fireEvent.change(urlInput, { target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' } });

    const captionInput = screen.getByPlaceholderText(/informe o título ou legenda explicativa do vídeo/i);
    fireEvent.change(captionInput, { target: { value: 'Vídeo institucional histórico' } });

    const submitBtn = screen.getByRole('button', { name: /Adicionar Vídeo/i });
    expect(submitBtn).toBeEnabled();
    fireEvent.click(submitBtn);

    expect(mockOnSave).toHaveBeenCalledWith({
      id: undefined,
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      caption: 'Vídeo institucional histórico',
      thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      mimeType: 'video/youtube',
    });
    expect(toast.success).toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('permite fechar o modal através do botão de fechar', () => {
    render(
      <ExternalMediaDialog
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    const closeBtn = screen.getByLabelText('Fechar modal');
    fireEvent.click(closeBtn);
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('não renderiza tag <form> internamente para evitar erro de hidratação por aninhamento no HTML', () => {
    render(
      <ExternalMediaDialog
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    expect(screen.getByRole('dialog').querySelector('form')).toBeNull();
  });

  it('permite submeter ao pressionar Enter dentro de um campo de input', () => {
    render(
      <ExternalMediaDialog
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    const urlInput = screen.getByPlaceholderText(/informe a url do vídeo ou transmissão/i);
    fireEvent.change(urlInput, { target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' } });
    fireEvent.keyDown(urlInput, { key: 'Enter', code: 'Enter' });

    expect(mockOnSave).toHaveBeenCalledWith({
      id: undefined,
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      caption: null,
      thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      mimeType: 'video/youtube',
    });
    expect(toast.success).toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalled();
  });
});
