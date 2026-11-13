import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { S3Client, PutObjectCommand, DeleteObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3';

const fsMock = vi.hoisted(() => ({
  mkdir: vi.fn().mockResolvedValue(undefined),
  writeFile: vi.fn().mockResolvedValue(undefined),
  unlink: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('node:fs/promises', () => fsMock);

import {
  MAX_FILE_BYTES,
  ACCEPT_ATTRIBUTE,
  UPLOAD_ROOT,
  mediaTypeOf,
  storeFiles,
  storeDocumentCover,
  deleteStoredFile,
  downloadExternalImage,
} from '@/lib/uploads';
import { logger } from '@/lib/logger';

const s3 = mockClient(S3Client);

/* ── Fabricantes de arquivo ──────────────────────────────────────────── */

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const GIF = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61];
const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d];
const WEBP = [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50];
const HEIC = [0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63];

function file(name: string, type: string, head: number[] = [], padTo = 0): File {
  const bytes = new Uint8Array(Math.max(head.length, padTo));
  bytes.set(head);
  return new File([bytes], name, { type });
}

/** Arquivo grande sem alocar memória de verdade. */
function oversizedFile(name: string, type: string, size: number): File {
  const real = file(name, type, PNG, 32);
  return Object.defineProperty(real, 'size', { value: size, configurable: true });
}

beforeEach(() => {
  s3.reset();
  s3.on(PutObjectCommand).resolves({});
  s3.on(DeleteObjectCommand).resolves({});
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-03-09T10:00:00.000Z'));
});

afterEach(() => vi.useRealTimers());

describe('constantes de upload', () => {
  it('limita o arquivo em 25 MB, igual ao que a interface promete', () => {
    expect(MAX_FILE_BYTES).toBe(25 * 1024 * 1024);
  });

  it('o accept do campo lista exatamente os tipos aceitos', () => {
    const tipos = ACCEPT_ATTRIBUTE.split(',');
    expect(tipos).toContain('image/jpeg');
    expect(tipos).toContain('application/pdf');
    expect(tipos).toContain('video/mp4');
    expect(tipos).toContain('audio/mpeg');
    // HEIC não é aceito pelo servidor — é convertido no navegador antes.
    expect(tipos).not.toContain('image/heic');
    for (const tipo of tipos) expect(mediaTypeOf(tipo)).not.toBeNull();
  });

  it('a raiz local fica dentro de public/uploads', () => {
    expect(UPLOAD_ROOT.endsWith('/public/uploads')).toBe(true);
  });
});

describe('mediaTypeOf', () => {
  it.each([
    ['image/jpeg', 'IMAGEM'],
    ['image/png', 'IMAGEM'],
    ['image/svg+xml', 'IMAGEM'],
    ['image/tiff', 'IMAGEM'],
    ['application/pdf', 'DOCUMENTO'],
    ['application/msword', 'DOCUMENTO'],
    ['text/plain', 'DOCUMENTO'],
    ['video/mp4', 'VIDEO'],
    ['video/quicktime', 'VIDEO'],
    ['audio/mpeg', 'AUDIO'],
    ['audio/mp4', 'AUDIO'],
  ])('mapeia %s para %s', (mime, esperado) => {
    expect(mediaTypeOf(mime)).toBe(esperado);
  });

  it('devolve null para tipo desconhecido, vazio ou HEIC', () => {
    expect(mediaTypeOf('application/x-msdownload')).toBeNull();
    expect(mediaTypeOf('')).toBeNull();
    expect(mediaTypeOf('image/heic')).toBeNull();
  });
});

describe('storeFiles — aceitação', () => {
  it('grava no MinIO e devolve a URL servida pelo proxy', async () => {
    const { stored, rejected } = await storeFiles([file('foto.png', 'image/png', PNG, 64)], 'acervos');

    expect(rejected).toEqual([]);
    expect(stored).toHaveLength(1);
    expect(stored[0].url).toMatch(/^\/api\/media\/acervos\/\d{4}\/\d{2}\/c[a-z0-9]{20,24}\/originals\/foto\.png$/);
    expect(stored[0].fileId).toMatch(/^c[a-z0-9]{20,24}$/);
    expect(stored[0].mediaType).toBe('IMAGEM');
    expect(stored[0].originalName).toBe('foto.png');
    expect(stored[0].mimeType).toBe('image/png');
    expect(stored[0].sizeBytes).toBe(64);
    expect(stored[0].index).toBe(0);
    expect(stored[0].checksum).toMatch(/^[0-9a-f]{64}$/);
  });

  it('organiza por pasta contextual direta', async () => {
    const { stored } = await storeFiles([file('logo.png', 'image/png', PNG, 8)], 'marca');
    expect(stored[0].url).toMatch(/^\/api\/media\/marca\//);
  });

  it('usa "acervos" como pasta padrão', async () => {
    const { stored } = await storeFiles([file('a.png', 'image/png', PNG, 8)]);
    expect(stored[0].url).toContain('/acervos/');
  });

  it('envia metadados de objeto junto do binário', async () => {
    await storeFiles([file('relatório final.pdf', 'application/pdf', PDF, 32)], 'colecoes');

    const chamada = s3.commandCalls(PutObjectCommand)[0].args[0].input;
    expect(chamada.Bucket).toBe('whitememo-local');
    expect(chamada.ContentType).toBe('application/pdf');
    expect(chamada.ContentLength).toBe(32);
    expect(chamada.Metadata!['folder-category']).toBe('colecoes');
    expect(chamada.Metadata!['checksum-sha256']).toMatch(/^[0-9a-f]{64}$/);
    // Nome com espaço e acento precisa sobreviver ao cabeçalho HTTP.
    expect(decodeURIComponent(chamada.Metadata!['original-filename'])).toBe('relatório final.pdf');
    expect(chamada.Metadata!['original-filename']).not.toContain(' ');
    expect(() => new Date(chamada.Metadata!['uploaded-at']).toISOString()).not.toThrow();
  });

  it('gera nome de disco único — dois envios do mesmo arquivo não colidem', async () => {
    const { stored } = await storeFiles([
      file('igual.png', 'image/png', PNG, 16),
      file('igual.png', 'image/png', PNG, 16),
    ]);
    expect(stored[0].url).not.toBe(stored[1].url);
  });

  it('o checksum é do conteúdo — arquivos iguais têm o mesmo, diferentes não', async () => {
    const { stored } = await storeFiles([
      file('a.png', 'image/png', PNG, 16),
      file('b.png', 'image/png', PNG, 16),
      file('c.png', 'image/png', PNG, 32),
    ]);
    expect(stored[0].checksum).toBe(stored[1].checksum);
    expect(stored[0].checksum).not.toBe(stored[2].checksum);
  });

  it('respeita a extensão de cada tipo aceito', async () => {
    const { stored } = await storeFiles([
      file('a.jpeg', 'image/jpeg', JPEG, 16),
      file('b.gif', 'image/gif', GIF, 16),
      file('c.pdf', 'application/pdf', PDF, 16),
      file('d.webp', 'image/webp', WEBP, 16),
      file('e.mp3', 'audio/mpeg', [], 16),
    ]);
    expect(stored.map((s) => s.url.split('.').pop())).toEqual(['jpg', 'gif', 'pdf', 'webp', 'mp3']);
  });

  it('lista vazia devolve nada e não chama o storage', async () => {
    const resultado = await storeFiles([]);
    expect(resultado).toEqual({ stored: [], rejected: [] });
    expect(s3.commandCalls(PutObjectCommand)).toHaveLength(0);
  });

  it('ignora entrada de campo de arquivo vazio, sem contar como recusa', async () => {
    const { stored, rejected } = await storeFiles([
      new File([], '', { type: '' }),
      file('boa.png', 'image/png', PNG, 8),
    ]);
    expect(rejected).toEqual([]);
    expect(stored).toHaveLength(1);
  });
});

describe('storeDocumentCover — capas de documentos', () => {
  it('salva a imagem de capa dentro da subpasta capa/ do documento', async () => {
    const targetFileId = 'cms-pdf-12345';
    const coverImage = file('capa-livro.jpg', 'image/jpeg', JPEG, 32);

    const { stored, rejection } = await storeDocumentCover(coverImage, targetFileId, 'acervos');

    expect(rejection).toBeUndefined();
    expect(stored).not.toBeNull();
    expect(stored!.url).toBe('/api/media/acervos/2026/03/cms-pdf-12345/capa/originals/capa-livro.jpg');
    expect(stored!.fileId).toBe(targetFileId);
  });

  it('recusa arquivo que não é imagem para capa de documento', async () => {
    const targetFileId = 'cms-pdf-12345';
    const invalidCover = file('outro.pdf', 'application/pdf', PDF, 32);

    const { stored, rejection } = await storeDocumentCover(invalidCover, targetFileId, 'acervos');

    expect(stored).toBeNull();
    expect(rejection?.reason).toContain('precisa ser uma imagem');
  });
});

describe('storeFiles — recusas', () => {
  it('recusa formato fora da lista, nomeando o tipo recebido', async () => {
    const { stored, rejected } = await storeFiles([file('vírus.exe', 'application/x-msdownload', [], 16)]);
    expect(stored).toEqual([]);
    expect(rejected).toEqual([{ fileName: 'vírus.exe', reason: 'formato não aceito (application/x-msdownload)' }]);
  });

  it('recusa formato sem tipo declarado', async () => {
    const { rejected } = await storeFiles([file('sem-tipo', '', [], 16)]);
    expect(rejected[0].reason).toBe('formato não aceito (desconhecido)');
  });

  it('recusa acima de 25 MB, informando o tamanho em MB', async () => {
    const { stored, rejected } = await storeFiles([
      oversizedFile('digitalizacao.png', 'image/png', 30 * 1024 * 1024),
    ]);
    expect(stored).toEqual([]);
    expect(rejected[0].reason).toBe('30.0 MB excede o limite de 25 MB');
  });

  it('aceita exatamente no limite', async () => {
    const { rejected } = await storeFiles([oversizedFile('no-limite.png', 'image/png', MAX_FILE_BYTES)]);
    expect(rejected).toEqual([]);
  });

  it('recusa quando o conteúdo não corresponde ao tipo declarado', async () => {
    const { stored, rejected } = await storeFiles([file('mentira.png', 'image/png', JPEG, 32)]);
    expect(stored).toEqual([]);
    expect(rejected[0].reason).toContain('o conteúdo não corresponde a image/png');
    expect(rejected[0].reason).toContain('parece image/jpeg');
  });

  it('reconhece HEIC com extensão trocada e diz o que fazer', async () => {
    const { rejected } = await storeFiles([file('IMG_0001.jpg', 'image/jpeg', HEIC, 32)]);
    expect(rejected[0].reason).toBe(
      'o arquivo é HEIC com extensão trocada — exporte como JPEG antes de enviar',
    );
  });

  it('não confere assinatura de tipo sem assinatura conhecida', async () => {
    // MP4 e texto não estão na tabela de assinaturas: passam sem conferência.
    const { stored, rejected } = await storeFiles([
      file('video.mp4', 'video/mp4', [0, 0, 0, 0], 16),
      file('nota.txt', 'text/plain', [], 16),
    ]);
    expect(rejected).toEqual([]);
    expect(stored).toHaveLength(2);
  });

  it('recusa arquivo SVG contendo scripts ou vetores executáveis (anti-XSS)', async () => {
    const maliciousSvg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
    const bytes = Array.from(Buffer.from(maliciousSvg));
    const { stored, rejected } = await storeFiles([
      file('malicioso.svg', 'image/svg+xml', bytes, bytes.length),
    ]);
    expect(stored).toHaveLength(0);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toContain('proibidos por segurança');
  });

  it('aceita arquivo SVG limpo e válido', async () => {
    const cleanSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="red"/></svg>';
    const bytes = Array.from(Buffer.from(cleanSvg));
    const { stored, rejected } = await storeFiles([
      file('vetor.svg', 'image/svg+xml', bytes, bytes.length),
    ]);
    expect(rejected).toHaveLength(0);
    expect(stored).toHaveLength(1);
  });

  it('nunca grava no storage o que foi recusado', async () => {
    await storeFiles([
      file('vírus.exe', 'application/x-msdownload', [], 16),
      oversizedFile('grande.png', 'image/png', 40 * 1024 * 1024),
      file('mentira.png', 'image/png', JPEG, 32),
    ]);
    expect(s3.commandCalls(PutObjectCommand)).toHaveLength(0);
  });
});

describe('storeFiles — índice do lote', () => {
  it('preserva a posição original mesmo com recusa no meio do lote', async () => {
    const { stored, rejected } = await storeFiles([
      file('capa.png', 'image/png', PNG, 8),
      file('recusado.exe', 'application/x-msdownload', [], 8),
      file('verso.png', 'image/png', PNG, 16),
    ]);

    expect(rejected).toHaveLength(1);
    // É o que impede a legenda "verso da folha" de cair sob a capa.
    expect(stored.map((s) => [s.fileName, s.index])).toEqual([
      ['capa.png', 0],
      ['verso.png', 2],
    ]);
  });

  it('o índice acompanha o lote inteiro, inclusive com vários recusados', async () => {
    const { stored } = await storeFiles([
      file('x.exe', 'application/x-msdownload', [], 8),
      file('y.exe', 'application/x-msdownload', [], 8),
      file('bom.pdf', 'application/pdf', PDF, 8),
    ]);
    expect(stored[0].index).toBe(2);
  });
});

describe('storeFiles — MinIO/S3 indisponível', () => {
  it('rejeita o arquivo quando o bucket S3 falha e não grava no disco local', async () => {
    s3.on(PutObjectCommand).rejects(new Error('ECONNREFUSED'));

    const { stored, rejected } = await storeFiles([file('foto.png', 'image/png', PNG, 32)], 'personalidades');

    expect(stored).toEqual([]);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].fileName).toBe('foto.png');
    expect(rejected[0].reason).toContain('falha ao gravar no bucket de armazenamento');
    expect(fsMock.writeFile).not.toHaveBeenCalled();
  });
});

describe('deleteStoredFile', () => {
  it('remove o objeto do MinIO quando a URL é do proxy', async () => {
    await deleteStoredFile('/api/media/acervos/2026/03/abc.png');
    const chamadas = s3.commandCalls(DeleteObjectCommand);
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0].args[0].input).toEqual({
      Bucket: 'whitememo-local',
      Key: 'acervos/2026/03/abc.png',
    });
  });

  it('remove do disco quando a URL é local legada', async () => {
    await deleteStoredFile('/uploads/acervos/2026/03/abc.png');
    expect(fsMock.unlink).toHaveBeenCalledWith(expect.stringContaining('/public/uploads/acervos/2026/03/abc.png'));
    expect(s3.commandCalls(DeleteObjectCommand)).toHaveLength(0);
  });

  it('não faz nada com URL vazia', async () => {
    await deleteStoredFile('');
    expect(s3.commandCalls(DeleteObjectCommand)).toHaveLength(0);
    expect(fsMock.unlink).not.toHaveBeenCalled();
  });

  it('ignora URL externa — não é nosso para apagar', async () => {
    await deleteStoredFile('https://cdn.exemplo.org/foto.png');
    expect(s3.commandCalls(DeleteObjectCommand)).toHaveLength(0);
    expect(fsMock.unlink).not.toHaveBeenCalled();
  });

  it('falha do storage não derruba a exclusão do registro', async () => {
    s3.on(DeleteObjectCommand).rejects(new Error('NoSuchKey'));
    const aviso = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    await expect(deleteStoredFile('/api/media/acervos/x.png')).resolves.toBeUndefined();
    expect(aviso).toHaveBeenCalled();
    aviso.mockRestore();
  });

  it('remove objeto e derivadas em lote (DeleteObjectsCommand) quando há múltiplas derivadas', async () => {
    await deleteStoredFile('/api/media/acervos/2026/03/c123/originals/foto.jpg');
    const loteChamadas = s3.commandCalls(DeleteObjectsCommand);
    expect(loteChamadas).toHaveLength(1);
    const keys = loteChamadas[0].args[0].input.Delete?.Objects?.map((o) => o.Key);
    expect(keys).toContain('acervos/2026/03/c123/originals/foto.jpg');
    expect(keys).toContain('acervos/2026/03/c123/thumbs/foto.webp');
    expect(keys).toContain('acervos/2026/03/c123/webp/foto.webp');
  });

  it('arquivo local já removido não é erro', async () => {
    fsMock.unlink.mockRejectedValueOnce(new Error('ENOENT'));
    await expect(deleteStoredFile('/uploads/acervos/sumido.png')).resolves.toBeUndefined();
  });
});

describe('downloadExternalImage', () => {
  it('retorna null para URL vazia ou protocolo inválido', async () => {
    expect(await downloadExternalImage('')).toBeNull();
    expect(await downloadExternalImage('ftp://exemplo.com/foto.jpg')).toBeNull();
  });

  it('bloqueia URLs com destino a rede local ou metadados de nuvem via SSRF Guard', async () => {
    const result = await downloadExternalImage('http://169.254.169.254/latest/meta-data');
    expect(result).toBeNull();
  });

  it('baixa imagem com sucesso e converte em File', async () => {
    const fakeBuffer = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'image/jpeg' }),
      arrayBuffer: async () => fakeBuffer.buffer,
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await downloadExternalImage('https://93.184.216.34/imagens/capa.jpg');
    expect(result).not.toBeNull();
    expect(result?.name).toBe('capa.jpg');
    expect(result?.type).toBe('image/jpeg');

    vi.unstubAllGlobals();
  });

  it('retorna null se a resposta não for OK', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await downloadExternalImage('https://exemplo.com/inexistente.jpg');
    expect(result).toBeNull();

    vi.unstubAllGlobals();
  });
});

