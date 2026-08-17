// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const heic = vi.hoisted(() => ({ converter: vi.fn() }));
vi.mock('heic2any', () => ({ default: heic.converter }));

import { prepareImage, ImagePrepError, PREPARABLE_ACCEPT } from '@/lib/admin/image-prep';

const MB = 1024 * 1024;
const LIMITE = 25 * MB;

/** Arquivo com tamanho declarado, sem alocar memória de verdade. */
function arquivo(nome: string, tipo: string, tamanho = 1024): File {
  const real = new File([new Uint8Array([0])], nome, { type: tipo });
  return Object.defineProperty(real, 'size', { value: tamanho, configurable: true });
}

/** Blob com tamanho declarado, para as contas do módulo. */
function blob(tamanho: number, tipo: string): Blob {
  const real = new Blob([new Uint8Array([0])], { type: tipo });
  return Object.defineProperty(real, 'size', { value: tamanho, configurable: true });
}

/**
 * Blob com bytes de verdade. Necessário quando o que importa é o tamanho do
 * `File` remontado depois — o construtor de `File` mede o conteúdo, e não a
 * propriedade `size` sobrescrita.
 */
function blobReal(bytes: number, tipo: string): Blob {
  return new Blob([new Uint8Array(bytes)], { type: tipo });
}

/* ── Dublês do navegador ─────────────────────────────────────────────── */

let decodeFalha = false;
let semContexto = false;
let toBlobDevolveNulo = false;
/** Tamanho do reencode, em função da rodada. */
let tamanhoCodificado: (scale: number, quality: number) => number;
const desenhados: Array<{ width: number; height: number }> = [];

/*
 * O jsdom não implementa `decode`, `naturalWidth` nem o canvas 2D. As
 * propriedades são instaladas no protótipo e removidas depois — `vi.spyOn` não
 * serve para o que não existe.
 */
function instalarDublesDoNavegador() {
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    value: async () => {
      if (decodeFalha) throw new Error('arquivo corrompido');
    },
  });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', {
    configurable: true,
    get: () => 6000,
  });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', {
    configurable: true,
    get: () => 4000,
  });
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value(this: HTMLCanvasElement) {
      if (semContexto) return null;
      return {
        drawImage: () => desenhados.push({ width: this.width, height: this.height }),
      } as unknown as CanvasRenderingContext2D;
    },
  });
  Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
    configurable: true,
    value(this: HTMLCanvasElement, callback: BlobCallback, tipo?: string, quality?: number) {
      if (toBlobDevolveNulo) return callback(null);
      const escala = this.width / 6000;
      callback(blob(tamanhoCodificado(escala, quality ?? 1), tipo ?? 'image/jpeg'));
    },
  });
}

function removerDublesDoNavegador() {
  for (const [alvo, nomes] of [
    [HTMLImageElement.prototype, ['decode', 'naturalWidth', 'naturalHeight']],
    [HTMLCanvasElement.prototype, ['getContext', 'toBlob']],
  ] as const) {
    for (const nome of nomes) Reflect.deleteProperty(alvo, nome);
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  decodeFalha = false;
  semContexto = false;
  toBlobDevolveNulo = false;
  desenhados.length = 0;
  tamanhoCodificado = (scale, quality) => Math.round(40 * MB * scale * scale * quality);

  URL.createObjectURL = vi.fn(() => 'blob:memo/1');
  URL.revokeObjectURL = vi.fn();

  instalarDublesDoNavegador();
});

afterEach(() => {
  removerDublesDoNavegador();
  vi.restoreAllMocks();
});

/* ══ Política ═════════════════════════════════════════════════════════ */

describe('PREPARABLE_ACCEPT', () => {
  it('inclui HEIC por tipo e por extensão — o seletor do sistema esconderia os arquivos', () => {
    expect(PREPARABLE_ACCEPT).toContain('image/heic');
    expect(PREPARABLE_ACCEPT).toContain('image/heif');
    expect(PREPARABLE_ACCEPT).toContain('.heic');
    expect(PREPARABLE_ACCEPT).toContain('.heif');
  });
});

describe('prepareImage — política de não mexer no original', () => {
  it('devolve o próprio arquivo quando nada precisa ser feito', async () => {
    const original = arquivo('digitalizacao.jpg', 'image/jpeg', 3 * MB);
    const resultado = await prepareImage(original, { maxBytes: LIMITE });

    expect(resultado.file).toBe(original);
    expect(resultado.note).toBeNull();
  });

  it('não redimensiona por precaução — acervo guarda original', async () => {
    const original = arquivo('digitalizacao.png', 'image/png', 24 * MB);
    const resultado = await prepareImage(original, { maxBytes: LIMITE });

    expect(resultado.file).toBe(original);
    expect(desenhados).toHaveLength(0);
  });

  it('exatamente no limite passa intacto', async () => {
    const original = arquivo('no-limite.jpg', 'image/jpeg', LIMITE);
    expect((await prepareImage(original, { maxBytes: LIMITE })).file).toBe(original);
  });

  it('formato sem reencode seguro atravessa mesmo acima do limite', async () => {
    // GIF perderia a animação; SVG é vetor e rasterizar é troca ruim.
    for (const [nome, tipo] of [['animado.gif', 'image/gif'], ['mapa.svg', 'image/svg+xml']]) {
      const original = arquivo(nome, tipo, 40 * MB);
      const resultado = await prepareImage(original, { maxBytes: LIMITE });
      expect(resultado.file, tipo).toBe(original);
    }
  });

  it('arquivo que não é imagem atravessa sem preparo', async () => {
    const original = arquivo('ata.pdf', 'application/pdf', 40 * MB);
    expect((await prepareImage(original, { maxBytes: LIMITE })).file).toBe(original);
  });
});

/* ══ HEIC ═════════════════════════════════════════════════════════════ */

describe('prepareImage — HEIC', () => {
  beforeEach(() => {
    heic.converter.mockResolvedValue(blob(2 * MB, 'image/jpeg'));
  });

  it('converte para JPEG e explica o que aconteceu', async () => {
    const resultado = await prepareImage(arquivo('IMG_0001.heic', 'image/heic', 4 * MB), {
      maxBytes: LIMITE,
    });

    expect(resultado.file.type).toBe('image/jpeg');
    expect(resultado.file.name).toBe('IMG_0001.jpg');
    expect(resultado.note).toBe('HEIC convertido para JPEG.');
  });

  it('reconhece pelo tipo, em qualquer caixa, e todas as variantes', async () => {
    for (const tipo of ['image/heic', 'IMAGE/HEIF', 'image/heic-sequence', 'image/heif-sequence']) {
      heic.converter.mockClear();
      await prepareImage(arquivo('foto.heic', tipo, MB), { maxBytes: LIMITE });
      expect(heic.converter, tipo).toHaveBeenCalled();
    }
  });

  it('reconhece pela extensão quando o navegador não declara o tipo', async () => {
    await prepareImage(arquivo('IMG_0002.HEIF', '', MB), { maxBytes: LIMITE });
    expect(heic.converter).toHaveBeenCalled();
  });

  it('extensão HEIC com tipo declarado de outra coisa não dispara a conversão', async () => {
    await prepareImage(arquivo('foto.heic', 'image/jpeg', MB), { maxBytes: LIMITE });
    expect(heic.converter).not.toHaveBeenCalled();
  });

  it('de uma Live Photo, fica com o primeiro quadro — a foto que a pessoa vê', async () => {
    // Os demais quadros são o vídeo curto que acompanha a foto.
    heic.converter.mockResolvedValue([blobReal(11, 'image/jpeg'), blobReal(97, 'image/jpeg')]);
    const resultado = await prepareImage(arquivo('live.heic', 'image/heic', 5 * MB), { maxBytes: LIMITE });
    expect(resultado.file.size).toBe(11);
  });

  it('pede JPEG com qualidade alta ao conversor', async () => {
    await prepareImage(arquivo('foto.heic', 'image/heic', MB), { maxBytes: LIMITE });
    expect(heic.converter).toHaveBeenCalledWith(
      expect.objectContaining({ toType: 'image/jpeg', quality: 0.9 }),
    );
  });

  it('falha de conversão vira mensagem pronta para a tela', async () => {
    heic.converter.mockRejectedValue(new Error('decodificador falhou'));
    await expect(prepareImage(arquivo('foto.heic', 'image/heic', MB), { maxBytes: LIMITE })).rejects.toThrow(
      ImagePrepError,
    );
    await expect(prepareImage(arquivo('foto.heic', 'image/heic', MB), { maxBytes: LIMITE })).rejects.toThrow(
      /Exporte como JPEG/,
    );
  });

  it('nome sem extensão nenhuma ainda recebe a do formato de saída', async () => {
    const resultado = await prepareImage(arquivo('semextensao', 'image/heic', MB), { maxBytes: LIMITE });
    expect(resultado.file.name).toBe('semextensao.jpg');
  });
});

/* ══ Redução ao limite ════════════════════════════════════════════════ */

describe('prepareImage — redução ao limite', () => {
  it('recomprime mantendo a dimensão quando isso já resolve', async () => {
    tamanhoCodificado = (scale, quality) => (quality <= 0.7 ? 10 * MB : 40 * MB) * scale * scale;

    const resultado = await prepareImage(arquivo('foto.jpg', 'image/jpeg', 40 * MB), { maxBytes: LIMITE });

    expect(resultado.file.size).toBeLessThanOrEqual(LIMITE);
    // Nenhuma rodada encolheu a imagem.
    expect(desenhados.every((d) => d.width === 6000)).toBe(true);
  });

  it('só encolhe depois de esgotar a qualidade', async () => {
    tamanhoCodificado = (scale) => Math.round(40 * MB * scale * scale);
    await prepareImage(arquivo('foto.jpg', 'image/jpeg', 40 * MB), { maxBytes: LIMITE });

    const larguras = desenhados.map((d) => d.width);
    expect(larguras.slice(0, 3)).toEqual([6000, 6000, 6000]);
    expect(larguras.at(-1)).toBeLessThan(6000);
  });

  it('explica ao curador o antes e o depois', async () => {
    tamanhoCodificado = () => 12 * MB;
    const resultado = await prepareImage(arquivo('foto.jpg', 'image/jpeg', 40 * MB), { maxBytes: LIMITE });
    expect(resultado.note).toBe('Imagem reduzida de 40.0 MB para 12.0 MB para caber no limite.');
  });

  it.each([
    ['foto.jpg', 'image/jpeg', 'image/jpeg', 'jpg'],
    ['arte.png', 'image/png', 'image/webp', 'webp'],
    ['foto.webp', 'image/webp', 'image/webp', 'webp'],
    ['foto.avif', 'image/avif', 'image/jpeg', 'jpg'],
  ])('%s sai como %s', async (nome, entrada, saida, extensao) => {
    tamanhoCodificado = () => 10 * MB;
    const resultado = await prepareImage(arquivo(nome, entrada, 40 * MB), { maxBytes: LIMITE });
    expect(resultado.file.type).toBe(saida);
    expect(resultado.file.name.endsWith(`.${extensao}`)).toBe(true);
  });

  it('PNG vira WebP, e não JPEG — achatar transparência estragaria a arte', async () => {
    tamanhoCodificado = () => 10 * MB;
    const resultado = await prepareImage(arquivo('arte.png', 'image/png', 40 * MB), { maxBytes: LIMITE });
    expect(resultado.file.type).toBe('image/webp');
  });

  it('desiste depois de oito rodadas com mensagem acionável', async () => {
    tamanhoCodificado = () => 99 * MB;
    await expect(prepareImage(arquivo('gigante.jpg', 'image/jpeg', 99 * MB), { maxBytes: LIMITE })).rejects.toThrow(
      /Envie uma versão menor/,
    );
    expect(desenhados).toHaveLength(8);
  });

  it('libera a URL temporária mesmo quando desiste', async () => {
    tamanhoCodificado = () => 99 * MB;
    await expect(prepareImage(arquivo('g.jpg', 'image/jpeg', 99 * MB), { maxBytes: LIMITE })).rejects.toThrow();
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it('nunca chega a dimensão zero', async () => {
    tamanhoCodificado = () => 99 * MB;
    await expect(prepareImage(arquivo('g.jpg', 'image/jpeg', 99 * MB), { maxBytes: LIMITE })).rejects.toThrow();
    for (const desenho of desenhados) {
      expect(desenho.width).toBeGreaterThanOrEqual(1);
      expect(desenho.height).toBeGreaterThanOrEqual(1);
    }
  });

  it('imagem ilegível vira mensagem de arquivo corrompido', async () => {
    decodeFalha = true;
    await expect(prepareImage(arquivo('quebrada.jpg', 'image/jpeg', 40 * MB), { maxBytes: LIMITE })).rejects.toThrow(
      /pode estar corrompido/,
    );
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it('navegador sem contexto 2D é reportado, não ignorado', async () => {
    semContexto = true;
    await expect(prepareImage(arquivo('foto.jpg', 'image/jpeg', 40 * MB), { maxBytes: LIMITE })).rejects.toThrow(
      /não conseguiu processar a imagem/,
    );
  });

  it('reencode que devolve nada também é reportado', async () => {
    toBlobDevolveNulo = true;
    await expect(prepareImage(arquivo('foto.jpg', 'image/jpeg', 40 * MB), { maxBytes: LIMITE })).rejects.toThrow(
      /não conseguiu processar a imagem/,
    );
  });

  it('decodifica pelo elemento <img>, que aplica a orientação do EXIF sozinho', async () => {
    tamanhoCodificado = () => 10 * MB;
    await prepareImage(arquivo('retrato.jpg', 'image/jpeg', 40 * MB), { maxBytes: LIMITE });
    // `createImageBitmap` deitaria toda foto vertical de celular sem erro nenhum.
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(desenhados[0].height).toBe(4000);
  });
});

/* ══ Encadeamento ═════════════════════════════════════════════════════ */

describe('prepareImage — ordem dos preparadores', () => {
  it('HEIC pesado passa pelos dois e junta as duas notas', async () => {
    // Limite em bytes: o que importa é o encadeamento, não a grandeza.
    const limite = 20;
    heic.converter.mockResolvedValue(blobReal(60, 'image/jpeg'));
    tamanhoCodificado = () => 8;

    const resultado = await prepareImage(arquivo('IMG.heic', 'image/heic', 30 * MB), { maxBytes: limite });

    expect(resultado.note).toContain('HEIC convertido para JPEG.');
    expect(resultado.note).toContain('Imagem reduzida');
    expect(resultado.file.type).toBe('image/jpeg');
    expect(desenhados.length).toBeGreaterThan(0);
  });

  it('HEIC leve passa só pelo primeiro', async () => {
    heic.converter.mockResolvedValue(blob(2 * MB, 'image/jpeg'));
    const resultado = await prepareImage(arquivo('IMG.heic', 'image/heic', 4 * MB), { maxBytes: LIMITE });
    expect(resultado.note).toBe('HEIC convertido para JPEG.');
    expect(desenhados).toHaveLength(0);
  });
});
