import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// O presigner real faria assinatura de rede; aqui só interessa o que foi assinado.
vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: vi.fn().mockResolvedValue('https://fake-s3-url.com/signed-url'),
}));

// ID fixo para a chave gerada ser previsível.
vi.mock('@/lib/storage/path-builder', async () => {
  const actual = await vi.importActual<typeof import('@/lib/storage/path-builder')>('@/lib/storage/path-builder');
  return {
    ...actual,
    generateStorageId: () => '123e4567-e89b-12d3-a456-426614174000',
  };
});

// Mock da sessão e autorização (por padrão usuário autenticado com permissão CAN_EDIT)
const mockCurrentUser = vi.fn();
vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return {
    ...actual,
    getCurrentUser: () => mockCurrentUser(),
  };
});

import { generateUploadUrl } from '../generate-upload-url';

const UUID = '123e4567-e89b-12d3-a456-426614174000';
const assinar = vi.mocked(getSignedUrl);

const payload = (patch: Record<string, unknown> = {}) => ({
  fileName: 'imagem de teste.png',
  fileType: 'image/png',
  fileSize: 2 * 1024 * 1024,
  ...patch,
}) as Parameters<typeof generateUploadUrl>[0];

/** O comando S3 que foi enviado para assinatura. */
function comandoAssinado() {
  return assinar.mock.calls.at(-1)![1] as InstanceType<typeof PutObjectCommand>;
}

beforeEach(() => {
  vi.clearAllMocks();
  assinar.mockResolvedValue('https://fake-s3-url.com/signed-url');
  mockCurrentUser.mockResolvedValue({ id: 'u1', role: 'CURADOR', active: true });
});

describe('generateUploadUrl — caminho feliz', () => {
  it('devolve a URL assinada, a chave e o cabeçalho exigido pelo S3', async () => {
    const resultado = await generateUploadUrl(payload());

    expect(resultado.success).toBe(true);
    expect(resultado.presignedUrl).toBe('https://fake-s3-url.com/signed-url');
    expect(resultado.fileKey).toBe(`uploads/tmp/${UUID}-imagem_de_teste.png`);
    // O S3 exige que o Content-Type do envio bata com o assinado.
    expect(resultado.headers['Content-Type']).toBe('image/png');
  });

  it('guarda em uploads/tmp/ — é o que permite a rotina limpar envio abandonado', async () => {
    const { fileKey } = await generateUploadUrl(payload());
    expect(fileKey.startsWith('uploads/tmp/')).toBe(true);
  });

  it('assina o PutObject com bucket, tipo e tamanho declarados', async () => {
    await generateUploadUrl(payload({ fileType: 'video/mp4', fileSize: 1234 }));

    const comando = comandoAssinado();
    expect(comando).toBeInstanceOf(PutObjectCommand);
    expect(comando.input).toMatchObject({
      Bucket: 'whitememo-local',
      ContentType: 'video/mp4',
      ContentLength: 1234,
    });
  });

  it('a assinatura expira em dez minutos', async () => {
    await generateUploadUrl(payload());
    expect(assinar.mock.calls[0][2]).toEqual({ expiresIn: 600 });
  });

  it('a chave assinada é a mesma devolvida ao cliente', async () => {
    const { fileKey } = await generateUploadUrl(payload());
    expect(comandoAssinado().input.Key).toBe(fileKey);
  });
});

describe('generateUploadUrl — saneamento do nome', () => {
  it('troca espaço por sublinhado', async () => {
    const { fileKey } = await generateUploadUrl(payload({ fileName: 'foto do acervo.png' }));
    expect(fileKey).toBe(`uploads/tmp/${UUID}-foto_do_acervo.png`);
  });

  it('neutraliza acento e cedilha, que quebram cabeçalho HTTP', async () => {
    const { fileKey } = await generateUploadUrl(payload({ fileName: 'sessão.pdf' }));
    expect(fileKey).toBe(`uploads/tmp/${UUID}-sess_o.pdf`);
  });

  it('neutraliza barra e ponto-ponto — nome de arquivo não escapa da pasta', async () => {
    const { fileKey } = await generateUploadUrl(payload({ fileName: '../../etc/passwd' }));
    expect(fileKey.startsWith('uploads/tmp/')).toBe(true);
    expect(fileKey).not.toContain('/etc/');
    expect(fileKey.split('/')).toHaveLength(3);
  });

  it('preserva ponto, hífen e sublinhado — a extensão sobrevive', async () => {
    const { fileKey } = await generateUploadUrl(payload({ fileName: 'ata-1964_v2.final.pdf' }));
    expect(fileKey.endsWith('ata-1964_v2.final.pdf')).toBe(true);
  });

  it('o UUID separa dois envios do mesmo nome', async () => {
    const { fileKey } = await generateUploadUrl(payload({ fileName: 'igual.png' }));
    expect(fileKey).toContain(UUID);
  });
});

describe('generateUploadUrl — validação', () => {
  it('recusa nome de arquivo vazio', async () => {
    await expect(generateUploadUrl(payload({ fileName: '' }))).rejects.toThrow(/Nome de arquivo obrigatório/i);
    expect(assinar).not.toHaveBeenCalled();
  });

  it('recusa tipo MIME vazio', async () => {
    await expect(generateUploadUrl(payload({ fileType: '' }))).rejects.toThrow(/Tipo MIME obrigatório/i);
  });

  it('recusa acima da cota de 50 GB', async () => {
    await expect(generateUploadUrl(payload({ fileSize: 51 * 1024 * 1024 * 1024 }))).rejects.toThrow(
      /excede o limite de 50 GB/i,
    );
    expect(assinar).not.toHaveBeenCalled();
  });

  it('aceita exatamente no limite de 50 GB', async () => {
    await expect(generateUploadUrl(payload({ fileSize: 50 * 1024 * 1024 * 1024 }))).resolves.toMatchObject({
      success: true,
    });
  });

  it('recusa tamanho que não é número', async () => {
    await expect(
      generateUploadUrl(payload({ fileSize: 'muito grande' as unknown as number })),
    ).rejects.toThrow(/Validação falhou/i);
  });

  it('recusa payload inteiramente ausente', async () => {
    await expect(
      generateUploadUrl(undefined as unknown as Parameters<typeof generateUploadUrl>[0]),
    ).rejects.toThrow(/Validação falhou/i);
  });
});

describe('generateUploadUrl — falha do storage', () => {
  it('não vaza detalhe do S3 na mensagem devolvida', async () => {
    assinar.mockRejectedValue(new Error('AccessDenied: bucket whitememo-prod, conta 9911'));

    const result = generateUploadUrl(payload());
    await expect(result).rejects.toThrow('Falha interna ao gerar rota de upload seguro.');
    // Garante que a mensagem opaca não contém o detalhe interno do S3
    await expect(result).rejects.not.toThrow(/AccessDenied/);
  });
});

describe('generateUploadUrl — segurança e permissões resolvidas', () => {
  it('exige sessão com permissão de edição/administração', async () => {
    mockCurrentUser.mockResolvedValueOnce(null);
    await expect(generateUploadUrl(payload())).rejects.toThrow(/permiss|autoriza|sessão/i);
    expect(assinar).not.toHaveBeenCalled();
  });

  it('recusa tipo MIME executável ou fora da whitelist', async () => {
    await expect(
      generateUploadUrl(payload({ fileName: 'a.exe', fileType: 'application/x-msdownload' })),
    ).rejects.toThrow(/Tipo MIME não permitido/i);
    expect(assinar).not.toHaveBeenCalled();
  });
});
