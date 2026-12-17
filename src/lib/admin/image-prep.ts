/**
 * Preparo de imagem no navegador, antes do envio.
 *
 * Módulo de navegador — usa canvas e `Image`, e só pode ser importado de
 * componentes cliente. É o par de `src/lib/uploads.ts`, que faz o lado do
 * servidor e não conhece nada disto.
 *
 * Existe por dois motivos concretos da mesa do curador:
 *
 * 1. Foto de iPhone chega em HEIC. O `<img>` não exibe, o `ACCEPTED` de
 *    `uploads.ts` não aceita, e o curador só descobre depois de esperar o
 *    envio de 4 MB para receber "formato não aceito". Convertido aqui, o
 *    servidor recebe um JPEG comum e nunca precisa saber que HEIC existe.
 *
 * 2. Digitalização de 40 MP estoura o limite de 25 MB e é recusada inteira.
 *
 * **Política deliberada: só mexe no arquivo quando ele seria recusado.** Um
 * acervo guarda original — reduzir uma digitalização "por precaução" perde
 * informação que não volta. Por isso não há redimensionamento preventivo, e
 * por isso este módulo é usado na capa (imagem de vitrine), não no
 * `FileDrop` dos arquivos do item (que são o acervo em si).
 */

/** HEIC/HEIF. O tipo vem vazio em parte dos navegadores, daí a extensão. */
const HEIC_MIME = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
]);
const HEIC_EXTENSION = /\.(heic|heif)$/i;

/**
 * Acrescentar ao `accept` do campo para que o seletor de arquivos do sistema
 * não esconda os HEIC do curador. O servidor continua sem aceitá-los: quando
 * chegam aqui viram JPEG antes de entrar no formulário.
 */
export const PREPARABLE_ACCEPT = 'image/heic,image/heif,.heic,.heif';

/** Identifica fotos HEIC/HEIF pelo MIME ou pela extensão quando o navegador omite/generaliza o tipo. */
export function isHeicFile(file: { readonly name: string; readonly type: string }): boolean {
  const mime = file.type.toLowerCase();
  if (HEIC_MIME.has(mime)) return true;
  if ((mime === '' || mime === 'application/octet-stream') && HEIC_EXTENSION.test(file.name)) {
    return true;
  }
  return false;
}

/**
 * Formatos que o canvas consegue reencodar sem perder o que o arquivo tem de
 * particular. GIF fica de fora porque o canvas guarda só o primeiro quadro, e
 * SVG porque é vetor — rasterizar para caber num limite é troca ruim.
 */
const REENCODABLE = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

/** PNG pode ter transparência; achatar sobre fundo preto estragaria a arte. */
const OUTPUT_TYPE: Record<string, string> = {
  'image/png': 'image/webp',
  'image/jpeg': 'image/jpeg',
  'image/webp': 'image/webp',
  'image/avif': 'image/jpeg',
};

const OUTPUT_EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export interface PrepareOptions {
  /** Mesmo limite do servidor (`MAX_FILE_BYTES`), recebido por prop. */
  maxBytes: number;
}

export interface PreparedImage {
  /** O arquivo a colocar no formulário. É o original quando nada mudou. */
  file: File;
  /** Null quando nada mudou. Frase curta para mostrar ao curador. */
  note: string | null;
}

/** Falha de preparo. A mensagem é escrita para aparecer na tela. */
export class ImagePrepError extends Error {}

interface Preparer {
  readonly id: string;
  applies(file: File, options: PrepareOptions): boolean;
  run(file: File, options: PrepareOptions): Promise<{ file: File; note: string }>;
}

/* ── Preparadores ─────────────────────────────────────────────────────── */

const heicToJpeg: Preparer = {
  id: 'heic',

  applies: (file) => isHeicFile(file),

  async run(file) {
    // `import()` dinâmico: o heic2any carrega um decodificador de ~2,6 MB e
    // quase nenhum envio é HEIC. No bundle principal, todo curador pagaria o
    // download; aqui só paga quem arrasta uma foto de iPhone.
    const { default: heic2any } = await import('heic2any');

    let converted: Blob | Blob[];
    try {
      converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
    } catch {
      throw new ImagePrepError(
        'Não foi possível converter esta imagem HEIC. Exporte como JPEG e envie de novo.',
      );
    }

    // Um HEIC pode conter sequência de imagens (Live Photo). A primeira é a
    // foto que a pessoa vê na galeria — as demais são o vídeo curto.
    const blob = Array.isArray(converted) ? converted[0] : converted;
    return {
      file: rename(blob, file.name, 'image/jpeg'),
      note: 'HEIC convertido para JPEG.',
    };
  },
};

const shrinkToLimit: Preparer = {
  id: 'canvas',

  applies: (file, { maxBytes }) => REENCODABLE.has(file.type) && file.size > maxBytes,

  async run(file, { maxBytes }) {
    const image = await decode(file);
    const type = OUTPUT_TYPE[file.type] ?? 'image/jpeg';

    try {
      // Primeiro tenta só recomprimir, mantendo a dimensão: uma foto de
      // celular costuma caber baixando a qualidade, sem perder pixel. Só
      // depois começa a encolher, pela metade a cada rodada.
      let scale = 1;
      let quality = 0.85;

      for (let attempt = 0; attempt < 8; attempt++) {
        const blob = await encode(image, scale, type, quality);

        if (blob.size <= maxBytes) {
          const before = formatMb(file.size);
          const after = formatMb(blob.size);
          return {
            file: rename(blob, file.name, type),
            note: `Imagem reduzida de ${before} para ${after} para caber no limite.`,
          };
        }

        if (quality > 0.6) quality -= 0.15;
        else scale *= 0.75;
      }

      throw new ImagePrepError(
        'Esta imagem continua acima do limite mesmo depois de reduzida. Envie uma versão menor.',
      );
    } finally {
      URL.revokeObjectURL(image.src);
    }
  },
};

/**
 * Ordem importa: o HEIC vira JPEG e só então é medido contra o limite — um
 * HEIC de 30 MB precisa passar pelos dois.
 *
 * Acrescentar tratamento novo (TIFF, por exemplo) é somar um preparador a
 * esta lista; nada mais no módulo muda.
 */
const PREPARERS: Preparer[] = [heicToJpeg, shrinkToLimit];

/**
 * Passa o arquivo pelos preparadores que se aplicam a ele.
 *
 * Devolve o próprio arquivo, com `note: null`, quando nenhum se aplica — que
 * é o caminho comum. Lança `ImagePrepError` com mensagem pronta para a tela
 * quando um preparo necessário não deu certo.
 */
export async function prepareImage(file: File, options: PrepareOptions): Promise<PreparedImage> {
  let current = file;
  const notes: string[] = [];

  for (const preparer of PREPARERS) {
    if (!preparer.applies(current, options)) continue;
    const result = await preparer.run(current, options);
    current = result.file;
    notes.push(result.note);
  }

  return { file: current, note: notes.length > 0 ? notes.join(' ') : null };
}

/* ── Auxiliares ───────────────────────────────────────────────────────── */

/**
 * Decodifica via `<img>`, e não via `createImageBitmap`.
 *
 * O elemento aplica a orientação do EXIF sozinho, em todo navegador. Com
 * `createImageBitmap` a opção `imageOrientation` é recente no Safari, e onde
 * falta toda foto vertical de celular entra deitada — sem erro nenhum, o que
 * é o pior tipo de defeito para descobrir depois.
 */
function decode(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;

  return image
    .decode()
    .then(() => image)
    .catch(() => {
      URL.revokeObjectURL(url);
      throw new ImagePrepError('Não foi possível ler esta imagem. O arquivo pode estar corrompido.');
    });
}

function encode(
  image: HTMLImageElement,
  scale: number,
  type: string,
  quality: number,
): Promise<Blob> {
  // `naturalWidth` já vem com a orientação do EXIF aplicada.
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) throw new ImagePrepError('Este navegador não conseguiu processar a imagem.');
  context.drawImage(image, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new ImagePrepError('Este navegador não conseguiu processar a imagem.')),
      type,
      quality,
    );
  });
}

/** Mantém o nome original, troca a extensão pela do formato de saída. */
function rename(blob: Blob, originalName: string, type: string): File {
  const extension = OUTPUT_EXTENSION[type] ?? 'jpg';
  const base = originalName.replace(/\.[^.]+$/, '') || 'imagem';
  return new File([blob], `${base}.${extension}`, { type });
}

function formatMb(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
