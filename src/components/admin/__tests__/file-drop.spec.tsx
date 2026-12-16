// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FileDrop, UPLOAD_CATEGORY_SPEC } from '../file-drop';
import { toast } from 'sonner';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    loading: vi.fn(() => 'loading-id'),
    dismiss: vi.fn(),
  },
}));

vi.mock('@/lib/admin/image-prep', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/admin/image-prep')>();
  return {
    ...actual,
    prepareImage: vi.fn(async (file: File) => ({
      file: new File(['jpeg-bytes'], file.name.replace(/\.(heic|heif)$/i, '.jpg'), {
        type: 'image/jpeg',
      }),
      note: 'HEIC convertido para JPEG.',
    })),
  };
});

vi.mock('@/hooks/use-body-scroll-lock', () => ({
  useBodyScrollLock: () => {},
}));

vi.mock('@/app/actions/media/get-pending-staged-uploads', () => ({
  getPendingStagedUploads: vi.fn().mockResolvedValue([]),
  deleteStagedUpload: vi.fn().mockResolvedValue(undefined),
}));

describe('FileDrop Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (!global.URL.createObjectURL) {
      global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    }
  });

  it('renderiza o dropzone profissional com cards de especificações e barra de segurança', () => {
    render(
      <FileDrop
        name="arquivos"
        maxBytes={25 * 1024 * 1024}
        hasExistingFiles={false}
      />
    );

    // Título e instruções
    expect(screen.getByText('Arraste os arquivos ou escolha do computador')).toBeDefined();
    expect(screen.getByText('Selecionar do computador')).toBeDefined();

    // 4 Cards de formatos suportados
    expect(screen.getByText('Documentos')).toBeDefined();
    expect(screen.getByText('PDF, DOCX, TXT')).toBeDefined();

    expect(screen.getByText('Fotografias')).toBeDefined();
    expect(screen.getByText('JPG, PNG, WEBP, HEIC')).toBeDefined();

    expect(screen.getByText('Gravações')).toBeDefined();
    expect(screen.getByText('MP3, WAV, OGG')).toBeDefined();

    expect(screen.getByText('Vídeos')).toBeDefined();
    expect(screen.getByText('MP4, MOV, MKV')).toBeDefined();
    expect(screen.getByText('Até 50 GB')).toBeDefined();

    // Container queries e grid responsivo
    const docCard = screen.getByText('Documentos').closest('div');
    expect(docCard).toBeDefined();

    // Barra de Segurança e Validação
    expect(
      screen.getByText(/Proteção ativa contra arquivos executáveis e scripts/i)
    ).toBeDefined();
    expect(
      screen.getByText(/Uploads resilientes em partes \(Multipart S3\)/i)
    ).toBeDefined();
  });

  it('exporta o enum UPLOAD_CATEGORY_SPEC com todas as 4 categorias mapeadas de forma tipada', () => {
    expect(UPLOAD_CATEGORY_SPEC.DOCUMENTOS).toBe('DOCUMENTOS');
    expect(UPLOAD_CATEGORY_SPEC.FOTOGRAFIAS).toBe('FOTOGRAFIAS');
    expect(UPLOAD_CATEGORY_SPEC.GRAVACOES).toBe('GRAVACOES');
    expect(UPLOAD_CATEGORY_SPEC.VIDEOS).toBe('VIDEOS');
  });

  it('suporta acessibilidade por teclado disparando o clique no input via Enter e Espaço', () => {
    render(
      <FileDrop
        name="arquivos"
        maxBytes={25 * 1024 * 1024}
      />
    );

    const dropzone = screen.getByRole('button', {
      name: /Área de envio de arquivos/i,
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const clickSpy = vi.spyOn(fileInput, 'click');

    fireEvent.keyDown(dropzone, { key: 'Enter' });
    expect(clickSpy).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(dropzone, { key: ' ' });
    expect(clickSpy).toHaveBeenCalledTimes(2);
  });

  it('valida e rejeita arquivo executável perigoso com notificação toast de erro', () => {
    render(
      <FileDrop
        name="arquivos"
        maxBytes={25 * 1024 * 1024}
      />
    );

    const dropzone = screen.getByRole('button', {
      name: /Área de envio de arquivos/i,
    });

    const evilFile = new File(['echo evil'], 'malware.exe', { type: 'application/x-msdownload' });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [evilFile],
      },
    });

    expect(toast.error).toHaveBeenCalledWith(
      expect.stringMatching(/não são permitidos por segurança/i),
      expect.anything()
    );
  });

  it('valida e aceita arquivo de documento legítimo notificando sucesso', () => {
    render(
      <FileDrop
        name="arquivos"
        maxBytes={25 * 1024 * 1024}
      />
    );

    const dropzone = screen.getByRole('button', {
      name: /Área de envio de arquivos/i,
    });

    const validPdf = new File(['%PDF-1.5 conteúdo legítimo'], 'ata-reuniao.pdf', {
      type: 'application/pdf',
    });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [validPdf],
      },
    });

    expect(toast.success).toHaveBeenCalledWith(
      expect.stringMatching(/1 arquivo anexado com sucesso/i)
    );
  });

  it('rejeita arquivo com tamanho 0 bytes informando o usuário', () => {
    render(
      <FileDrop
        name="arquivos"
        maxBytes={25 * 1024 * 1024}
      />
    );

    const dropzone = screen.getByRole('button', {
      name: /Área de envio de arquivos/i,
    });

    const emptyFile = new File([], 'vazio.pdf', { type: 'application/pdf' });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [emptyFile],
      },
    });

    expect(toast.error).toHaveBeenCalledWith(
      expect.stringMatching(/está vazio \(0 bytes\)/i),
      expect.anything()
    );
  });

  it('não dispara toast de arquivo duplicado ao digitar a legenda de uma foto anexada', () => {
    render(
      <FileDrop
        name="arquivos"
        captionName="legendas"
        maxBytes={25 * 1024 * 1024}
      />
    );

    const dropzone = screen.getByRole('button', {
      name: /Área de envio de arquivos/i,
    });

    const photo = new File(['conteudo-imagem'], 'foto-evento.jpg', {
      type: 'image/jpeg',
    });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [photo],
      },
    });

    expect(toast.success).toHaveBeenCalledTimes(1);
    vi.clearAllMocks();

    const captionInput = screen.getByLabelText('Legenda de foto-evento.jpg');
    fireEvent.change(captionInput, { target: { value: 'A' } });
    fireEvent.change(captionInput, { target: { value: 'Abertura' } });
    fireEvent.change(captionInput, { target: { value: 'Abertura oficial do evento' } });

    expect(toast.info).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('exibe mais de 12 arquivos anexados em lista contínua com barra de rolagem e sem paginação', () => {
    render(
      <FileDrop
        name="arquivos"
        captionName="legendas"
        maxBytes={25 * 1024 * 1024}
      />
    );

    const dropzone = screen.getByRole('button', {
      name: /Área de envio de arquivos/i,
    });

    const files = Array.from({ length: 18 }, (_, i) =>
      new File([`conteudo-${i + 1}`], `foto-${i + 1}.jpg`, { type: 'image/jpeg' })
    );

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files,
      },
    });

    expect(screen.getByText('foto-1.jpg')).toBeDefined();
    expect(screen.getByText('foto-18.jpg')).toBeDefined();
    expect(screen.queryByRole('button', { name: /ir para a página 2/i })).toBeNull();

    const scrollList = screen.getByTestId('file-drop-scroll');
    expect(scrollList.className).toContain('overflow-y-auto');
  });

  it('aceita imagem .HEIC, converte para JPEG e inclui .heic no atributo accept', async () => {
    render(
      <FileDrop
        name="arquivos"
        accept="image/jpeg,image/png,image/webp"
        maxBytes={25 * 1024 * 1024}
      />
    );

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput.accept).toContain('.heic');
    expect(fileInput.accept).toContain('image/heic');

    const dropzone = screen.getByRole('button', {
      name: /Área de envio de arquivos/i,
    });

    const heicPhoto = new File(['heic-raw-bytes'], 'IMG_9999.HEIC', {
      type: 'image/heic',
    });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [heicPhoto],
      },
    });

    await waitFor(() => {
      expect(screen.getByText('IMG_9999.jpg')).toBeDefined();
    });
    expect(toast.error).not.toHaveBeenCalled();
  });
});
