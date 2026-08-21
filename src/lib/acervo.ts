import type { MediaType, DatePrecision, PublishStatus } from '@/generated/prisma';

/* Vocabulário do fluxo de curadoria, com o token de estado correspondente. */
export const STATUS_LABEL: Record<PublishStatus, string> = {
  RASCUNHO: 'Incompletos',
  EM_REVISAO: 'Em revisão',
  APROVADO: 'Aprovado',
  PUBLICADO: 'Publicado',
  ARQUIVADO: 'Arquivado',
};

export const STATUS_TOKEN: Record<PublishStatus, string> = {
  RASCUNHO: 'bg-sunken text-ink-2',
  EM_REVISAO: 'bg-warning text-warning-ink',
  APROVADO: 'bg-info text-info-ink',
  PUBLICADO: 'bg-success text-success-ink',
  ARQUIVADO: 'bg-sunken text-ink-muted',
};

/* Vocabulário do produto. Fica no código, não no banco. */
export const MEDIA_LABEL: Record<MediaType, string> = {
  IMAGEM: 'Imagem',
  DOCUMENTO: 'Documento',
  LIVRO: 'Livro',
  VIDEO: 'Vídeo',
  AUDIO: 'Áudio',
};

export const MEDIA_OPTIONS = (Object.keys(MEDIA_LABEL) as MediaType[]).map((value) => ({
  value,
  label: MEDIA_LABEL[value],
}));

export const DATE_PRECISION_LABEL: Record<DatePrecision, string> = {
  DIA: 'Data completa',
  MES: 'Mês e ano',
  ANO: 'Apenas o ano',
  PERIODO: 'Período',
};

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/**
 * Texto de exibição da data, derivado da precisão declarada.
 *
 * Nunca inventa exatidão: um item de 1950 aparece como "1950", não como
 * "1º de janeiro de 1950" — que é o que aconteceria se guardássemos apenas um
 * timestamp e formatássemos por extenso.
 */
export function formatItemDate(
  precision: DatePrecision | null,
  start: Date | null,
  end: Date | null,
): string | null {
  if (!precision || !start) return null;

  const year = start.getUTCFullYear();

  switch (precision) {
    case 'DIA':
      return `${start.getUTCDate()} de ${MONTHS[start.getUTCMonth()]} de ${year}`;
    case 'MES':
      return `${MONTHS[start.getUTCMonth()]} de ${year}`;
    case 'ANO':
      return String(year);
    case 'PERIODO': {
      const endYear = end?.getUTCFullYear();
      // Sem fim informado, o período vira "a partir de" em vez de mentir uma
      // data de encerramento.
      if (!endYear) return `a partir de ${year}`;
      return endYear === year ? String(year) : `${year}–${endYear}`;
    }
  }
}

/** Unidades federativas, para o seletor de localização. */
export const ESTADOS: Array<{ uf: string; nome: string }> = [
  { uf: 'AC', nome: 'Acre' },
  { uf: 'AL', nome: 'Alagoas' },
  { uf: 'AP', nome: 'Amapá' },
  { uf: 'AM', nome: 'Amazonas' },
  { uf: 'BA', nome: 'Bahia' },
  { uf: 'CE', nome: 'Ceará' },
  { uf: 'DF', nome: 'Distrito Federal' },
  { uf: 'ES', nome: 'Espírito Santo' },
  { uf: 'GO', nome: 'Goiás' },
  { uf: 'MA', nome: 'Maranhão' },
  { uf: 'MT', nome: 'Mato Grosso' },
  { uf: 'MS', nome: 'Mato Grosso do Sul' },
  { uf: 'MG', nome: 'Minas Gerais' },
  { uf: 'PA', nome: 'Pará' },
  { uf: 'PB', nome: 'Paraíba' },
  { uf: 'PR', nome: 'Paraná' },
  { uf: 'PE', nome: 'Pernambuco' },
  { uf: 'PI', nome: 'Piauí' },
  { uf: 'RJ', nome: 'Rio de Janeiro' },
  { uf: 'RN', nome: 'Rio Grande do Norte' },
  { uf: 'RS', nome: 'Rio Grande do Sul' },
  { uf: 'RO', nome: 'Rondônia' },
  { uf: 'RR', nome: 'Roraima' },
  { uf: 'SC', nome: 'Santa Catarina' },
  { uf: 'SP', nome: 'São Paulo' },
  { uf: 'SE', nome: 'Sergipe' },
  { uf: 'TO', nome: 'Tocantins' },
];

/** "Recife, PE" · "PE" · null — a cidade sozinha nunca aparece sem o estado. */
export function formatLocation(state: string | null, city: string | null): string | null {
  if (!state) return null;
  return city ? `${city}, ${state}` : state;
}

/**
 * Converte um link de vídeo em URL de incorporação.
 *
 * O curador cola o endereço que vê no navegador; transformar isso em `embed` é
/**
 * Converte URLs de vídeo (YouTube, Vimeo, IPTVMax, etc.) para os respectivos
 * formatos de embed/player seguros ou preserva URLs de incorporação válidas.
 *
 * É importante converter no backend e antes de salvar: quem cadastra cola o link
 * de compartilhamento ou do player, e a normalização para o player é
 * responsabilidade do sistema. Protocolos inseguros ou não-HTTP(S) são rejeitados.
 */
export function toEmbedUrl(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    url = new URL(withProto);
  } catch {
    return null;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '');

  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const id = url.searchParams.get('v');
    if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    if (url.pathname.startsWith('/embed/')) return `https://www.youtube-nocookie.com${url.pathname}${url.search}`;
    if (url.pathname.startsWith('/shorts/')) {
      const id = url.pathname.replace('/shorts/', '').split('/')[0];
      if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    }
    return null;
  }

  if (host === 'youtu.be') {
    const id = url.pathname.slice(1).split('/')[0];
    if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    return null;
  }

  if (host === 'vimeo.com') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    return null;
  }

  if (host === 'iptvmax.com' || host.endsWith('.iptvmax.com')) {
    if (url.pathname.includes('/s/share') || url.pathname.includes('/share')) {
      const newPath = url.pathname.replace(/\/s\/share|\/share/, '/s/embed');
      return `${url.origin}${newPath}${url.search}`;
    }
    return url.toString();
  }

  if (
    host === 'facebook.com' ||
    host === 'web.facebook.com' ||
    host === 'm.facebook.com' ||
    host === 'fb.watch' ||
    host === 'fb.com'
  ) {
    if (url.pathname.includes('/plugins/video.php')) {
      if (!url.searchParams.has('show_text')) {
        url.searchParams.set('show_text', 'false');
      }
      return url.toString();
    }
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(trimmed)}&show_text=false`;
  }

  return url.toString();
}

export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg', '.tif', '.tiff', '.bmp'] as const;

export const NON_IMAGE_EXTENSIONS = [
  '.pdf', '.doc', '.docx', '.odt', '.rtf', '.txt',
  '.xls', '.xlsx', '.csv', '.zip', '.rar', '.7z', '.tar', '.gz',
  '.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac',
  '.mp4', '.mov', '.avi', '.mkv', '.webm',
] as const;

/**
 * Identifica com precisão se o mimeType ou o caminho/nome de arquivo corresponde a uma imagem visual
 * passível de ser utilizada como capa de item/acervo.
 */
export function isImageMedia(mimeType?: string | null, fileNameOrUrl?: string | null): boolean {
  if (mimeType && mimeType.startsWith('image/')) return true;
  if (fileNameOrUrl) {
    const clean = fileNameOrUrl.split(/[?#]/)[0].toLowerCase();
    if (IMAGE_EXTENSIONS.some((ext) => clean.endsWith(ext))) return true;
    if (
      /^https?:\/\//i.test(fileNameOrUrl) &&
      !NON_IMAGE_EXTENSIONS.some((ext) => clean.endsWith(ext))
    ) {
      return true;
    }
  }
  return false;
}

