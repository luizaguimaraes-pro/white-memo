import {
  MediaType,
  DatePrecision,
  PublishStatus,
  ContributionStatus,
  CollectionKind,
  Role,
} from '@/generated/prisma';
import {
  DATE_PERIOD_TYPE,
  DATE_PERIOD_TYPES,
  type DatePeriodType,
  DATE_PERIOD_TYPE_LABELS,
} from '@/lib/schemas/item';

export {
  MediaType,
  DatePrecision,
  PublishStatus,
  ContributionStatus,
  CollectionKind,
  Role,
  DATE_PERIOD_TYPE,
  DATE_PERIOD_TYPES,
  type DatePeriodType,
  DATE_PERIOD_TYPE_LABELS,
};

/* Type Guards (Predicados de Tipo) para validação e narrowing seguro em runtime */
export function isDatePrecision(value: unknown): value is DatePrecision {
  return typeof value === 'string' && Object.values(DatePrecision).includes(value as DatePrecision);
}

export function isMediaType(value: unknown): value is MediaType {
  return typeof value === 'string' && Object.values(MediaType).includes(value as MediaType);
}

export function isPublishStatus(value: unknown): value is PublishStatus {
  return typeof value === 'string' && Object.values(PublishStatus).includes(value as PublishStatus);
}

export function isCollectionKind(value: unknown): value is CollectionKind {
  return typeof value === 'string' && Object.values(CollectionKind).includes(value as CollectionKind);
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && Object.values(Role).includes(value as Role);
}

export function isContributionStatus(value: unknown): value is ContributionStatus {
  return typeof value === 'string' && Object.values(ContributionStatus).includes(value as ContributionStatus);
}

/* Vocabulário do fluxo de curadoria, com o token de estado correspondente. */
export const STATUS_LABEL = {
  [PublishStatus.RASCUNHO]: 'Rascunho',
  [PublishStatus.EM_REVISAO]: 'Em revisão',
  [PublishStatus.APROVADO]: 'Aprovado',
  [PublishStatus.PUBLICADO]: 'Publicado',
  [PublishStatus.ARQUIVADO]: 'Arquivado',
} as const satisfies Record<PublishStatus, string>;

export const STATUS_TOKEN = {
  [PublishStatus.RASCUNHO]: 'bg-sunken text-ink-2',
  [PublishStatus.EM_REVISAO]: 'bg-warning text-warning-ink',
  [PublishStatus.APROVADO]: 'bg-info text-info-ink',
  [PublishStatus.PUBLICADO]: 'bg-success text-success-ink',
  [PublishStatus.ARQUIVADO]: 'bg-sunken text-ink-muted',
} as const satisfies Record<PublishStatus, string>;

/* Vocabulário de moderação de contribuições públicas. */
export const CONTRIBUTION_STATUS_LABEL = {
  [ContributionStatus.PENDENTE]: 'Pendente',
  [ContributionStatus.APROVADO]: 'Aprovado',
  [ContributionStatus.REJEITADO]: 'Rejeitado',
} as const satisfies Record<ContributionStatus, string>;

export const CONTRIBUTION_STATUS_TOKEN = {
  [ContributionStatus.PENDENTE]: 'border-warning-ink/30 bg-warning text-warning-ink',
  [ContributionStatus.APROVADO]: 'border-success-ink/30 bg-success text-success-ink',
  [ContributionStatus.REJEITADO]: 'border-danger-ink/30 bg-danger text-danger-ink',
} as const satisfies Record<ContributionStatus, string>;

/* Vocabulário do produto. Fica no código, não no banco. */
export const MEDIA_LABEL = {
  [MediaType.IMAGEM]: 'Imagem',
  [MediaType.DOCUMENTO]: 'Documento',
  [MediaType.LIVRO]: 'Livro',
  [MediaType.VIDEO]: 'Vídeo',
  [MediaType.AUDIO]: 'Áudio',
  [MediaType.MULTIMIDIA]: 'Multimídia',
} as const satisfies Record<MediaType, string>;

export const MEDIA_OPTIONS = (Object.values(MediaType) as MediaType[]).map((value) => ({
  value,
  label: MEDIA_LABEL[value],
}));

export const DATE_PRECISION_LABEL = {
  [DatePrecision.DIA]: 'Data completa',
  [DatePrecision.MES]: 'Mês e ano',
  [DatePrecision.ANO]: 'Apenas o ano',
  [DatePrecision.PERIODO]: 'Período',
} as const satisfies Record<DatePrecision, string>;

export const DATE_PRECISION_OPTIONS = (Object.values(DatePrecision) as DatePrecision[]).map((value) => ({
  value,
  label: DATE_PRECISION_LABEL[value],
}));

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/**
 * Deduza a granularidade de um período salvo (ANO, MES ou DIA) a partir de dateStart e dateEnd.
 */
export function inferPeriodGranularity(
  start: Date | null,
  end: Date | null,
): DatePeriodType {
  if (!start) return DATE_PERIOD_TYPE.ANO;

  const isStartJan1 = start.getUTCMonth() === 0 && start.getUTCDate() === 1;
  const isEndDec31 = !end || (end.getUTCMonth() === 11 && end.getUTCDate() === 31);

  if (isStartJan1 && isEndDec31) {
    return DATE_PERIOD_TYPE.ANO;
  }

  const isStartFirstOfMonth = start.getUTCDate() === 1;
  const isEndLastOfMonth =
    !end ||
    end.getUTCDate() ===
      new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();

  if (isStartFirstOfMonth && isEndLastOfMonth) {
    return DATE_PERIOD_TYPE.MES;
  }

  return DATE_PERIOD_TYPE.DIA;
}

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

  // Ajuste de timezone: se UTC hours >= 20, foi gravado a partir de meia-noite em fuso horário negativo (ex: Brasília UTC-3/UTC-2)
  const adjStart = start.getUTCHours() >= 20 ? new Date(start.getTime() + 4 * 3600 * 1000) : start;
  const adjEnd = end && end.getUTCHours() >= 20 ? new Date(end.getTime() + 4 * 3600 * 1000) : end;

  const year = adjStart.getUTCFullYear();

  switch (precision) {
    case DatePrecision.DIA:
      return `${adjStart.getUTCDate()} de ${MONTHS[adjStart.getUTCMonth()]} de ${year}`;
    case DatePrecision.MES:
      return `${MONTHS[adjStart.getUTCMonth()]} de ${year}`;
    case DatePrecision.ANO:
      return String(year);
    case DatePrecision.PERIODO: {
      const granularity = inferPeriodGranularity(adjStart, adjEnd);

      if (granularity === DATE_PERIOD_TYPE.ANO) {
        const endYear = adjEnd?.getUTCFullYear();
        if (!endYear) return `a partir de ${year}`;
        return endYear === year ? String(year) : `${year}–${endYear}`;
      }

      if (granularity === DATE_PERIOD_TYPE.MES) {
        const startMonthName = MONTHS[adjStart.getUTCMonth()];
        if (!adjEnd) return `a partir de ${startMonthName} de ${year}`;

        const endYear = adjEnd.getUTCFullYear();
        const endMonthName = MONTHS[adjEnd.getUTCMonth()];

        if (year === endYear) {
          if (adjStart.getUTCMonth() === adjEnd.getUTCMonth()) {
            return `${startMonthName} de ${year}`;
          }
          return `${startMonthName} a ${endMonthName} de ${year}`;
        }
        return `${startMonthName} de ${year} a ${endMonthName} de ${endYear}`;
      }

      // Granularidade DIA (formato dd/MM/yyyy a dd/MM/yyyy idêntico ao V1)
      const startDay = String(adjStart.getUTCDate()).padStart(2, '0');
      const startMonth = String(adjStart.getUTCMonth() + 1).padStart(2, '0');

      if (!adjEnd) return `a partir de ${startDay}/${startMonth}/${year}`;

      const endDay = String(adjEnd.getUTCDate()).padStart(2, '0');
      const endMonth = String(adjEnd.getUTCMonth() + 1).padStart(2, '0');
      const endYear = adjEnd.getUTCFullYear();

      if (startDay === endDay && startMonth === endMonth && year === endYear) {
        return `${startDay}/${startMonth}/${year}`;
      }

      return `${startDay}/${startMonth}/${year} a ${endDay}/${endMonth}/${endYear}`;
    }
  }
}

/** Unidades federativas do Brasil, para o seletor de localização. */
export const ESTADOS = [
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
] as const;

export type BrazilianUF = (typeof ESTADOS)[number]['uf'];

export const BRAZILIAN_UFS = ESTADOS.map((e) => e.uf) as readonly BrazilianUF[];

export function isBrazilianUF(val: string): val is BrazilianUF {
  return (BRAZILIAN_UFS as readonly string[]).includes(val);
}

/** Lista de sugestões de países comuns para preenchimento rápido de localização internacional. */
export const PAISES_COMUNS = [
  'Brasil',
  'Argentina',
  'Uruguai',
  'Paraguai',
  'Chile',
  'Peru',
  'Colômbia',
  'Bolívia',
  'Equador',
  'Venezuela',
  'Cuba',
  'México',
  'Estados Unidos',
  'Canadá',
  'Portugal',
  'Espanha',
  'França',
  'Itália',
  'Alemanha',
  'Reino Unido',
  'Rússia',
  'China',
  'Japão',
  'Índia',
  'África do Sul',
  'Angola',
  'Moçambique',
  'Cabo Verde',
] as const;

export function isBrazilCountry(country?: string | null): boolean {
  const clean = country?.trim();
  if (!clean) return false;
  return clean.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === 'brasil';
}

/**
 * Formata a localização combinando cidade, estado/província e país (todos opcionais).
 * - Para Brasil (ou país omitido): "Brasília, DF" · "DF" · "Brasília" · "Brasil"
 * - Para outros países: "Pequim, China" · "China" · "Nova York, NY, Estados Unidos"
 */
export function formatLocation(
  state: string | null | undefined,
  city: string | null | undefined,
  country?: string | null,
): string | null {
  const cleanCity = city?.trim() || null;
  const cleanState = state?.trim() || null;
  const cleanCountry = country?.trim() || null;

  if (!cleanCountry || isBrazilCountry(cleanCountry)) {
    if (cleanCity && cleanState) return `${cleanCity}, ${cleanState}`;
    if (cleanCity) return cleanCity;
    if (cleanState) return cleanState;
    return cleanCountry;
  }

  const parts = [cleanCity, cleanState, cleanCountry].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : null;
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

  let urlString = trimmed;
  if (!/^https?:\/\//i.test(urlString)) {
    if (
      /^(www\.)?(youtube\.com|youtu\.be|vimeo\.com|iptvmax\.com|facebook\.com|fb\.watch)/i.test(
        urlString,
      )
    ) {
      urlString = `https://${urlString}`;
    } else {
      return null;
    }
  }

  let url: URL;
  try {
    url = new URL(urlString);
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

  if (
    host === 'player.vimeo.com' ||
    host === 'youtube-nocookie.com' ||
    url.pathname.includes('/embed') ||
    url.pathname.includes('/player') ||
    /\.(mp4|webm|mov|m4v|ogv)$/i.test(url.pathname)
  ) {
    return url.toString();
  }

  return null;
}

export const VIDEO_PLATFORMS = ['youtube', 'vimeo', 'iptvmax', 'facebook', 'generic'] as const;
export type VideoPlatform = (typeof VIDEO_PLATFORMS)[number];

export const VIDEO_PLATFORM_LABELS = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  iptvmax: 'IPTVMax',
  facebook: 'Facebook',
  generic: 'Vídeo Externo',
} as const satisfies Record<VideoPlatform, string>;

export const EXTERNAL_VIDEO_MIME = {
  YOUTUBE: 'video/youtube',
  VIMEO: 'video/vimeo',
  IPTVMAX: 'video/iptvmax',
  FACEBOOK: 'video/facebook',
  GENERIC: 'video/mp4',
} as const satisfies Record<string, string>;

export type ExternalVideoMime = (typeof EXTERNAL_VIDEO_MIME)[keyof typeof EXTERNAL_VIDEO_MIME];

export interface DetectedVideoPlatform {
  readonly platform: VideoPlatform;
  readonly label: string;
  readonly embedUrl: string;
}

/**
 * Extrai o ID do vídeo de uma URL do YouTube.
 */
export function getYoutubeVideoId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = url.searchParams.get('v');
      if (v) return v;
      if (url.pathname.startsWith('/embed/')) return url.pathname.replace('/embed/', '').split('/')[0] || null;
      if (url.pathname.startsWith('/shorts/')) return url.pathname.replace('/shorts/', '').split('/')[0] || null;
    }
    if (host === 'youtu.be') {
      return url.pathname.slice(1).split('/')[0] || null;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Retorna a URL da miniatura padrão de alta qualidade do YouTube.
 */
export function getYoutubeThumbnail(raw: string | null | undefined): string | null {
  const id = getYoutubeVideoId(raw);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

/**
 * Extrai o ID do vídeo de uma URL do Vimeo.
 */
export function getVimeoVideoId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      const id = parts.find((p) => /^\d+$/.test(p));
      return id || null;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Detecta a plataforma e formato de um link de vídeo fornecido para o item.
 */
export function detectVideoPlatform(raw: string | null | undefined): DetectedVideoPlatform | null {
  if (!raw) return null;
  const embed = toEmbedUrl(raw);
  if (!embed) return null;

  const lower = raw.toLowerCase();
  let platform: VideoPlatform = 'generic';

  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    platform = 'youtube';
  } else if (lower.includes('vimeo.com')) {
    platform = 'vimeo';
  } else if (lower.includes('iptvmax.com')) {
    platform = 'iptvmax';
  } else if (lower.includes('facebook.com') || lower.includes('fb.watch')) {
    platform = 'facebook';
  }

  return {
    platform,
    label: VIDEO_PLATFORM_LABELS[platform],
    embedUrl: embed,
  };
}

/**
 * Verifica se uma string de URL corresponde a um vídeo externo suportado.
 */
export function isExternalVideoUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  return detectVideoPlatform(raw) !== null;
}

/**
 * Verifica se uma URL aponta diretamente para um arquivo ou stream de vídeo nativo
 * (ex.: `.mp4`, `.webm`, `.m3u8`), diferenciando uploads diretos de players em iframe.
 */
export function isDirectVideoUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  const clean = trimmed.split(/[?#]/)[0]?.toLowerCase() ?? '';
  if (/\.(mp4|webm|ogg|ogv|mov|m4v|m3u8|avi|mkv)$/i.test(clean)) {
    return true;
  }
  return false;
}

/**
 * Gera chaves normalizadas de correspondência para URLs/IDs de vídeo (YouTube, Vimeo,
 * IPTVMax, embeds e arquivos diretos), evitando falhas de vínculo entre formatos diferentes.
 */
export function getVideoLookupKeys(raw: string | null | undefined): string[] {
  if (!raw) return [];
  let candidate = raw.trim();
  if (!candidate) return [];

  if (candidate.includes('<iframe') && candidate.includes('src=')) {
    const match = candidate.match(/src=["'](.*?)["']/);
    if (match?.[1]) candidate = match[1].trim();
  }

  const keys = new Set<string>([candidate]);
  const embed = toEmbedUrl(candidate);
  if (embed) keys.add(embed);

  const ytId = getYoutubeVideoId(candidate) ?? (embed ? getYoutubeVideoId(embed) : null);
  if (ytId) keys.add(`yt:${ytId}`);

  const vimeoId = getVimeoVideoId(candidate) ?? (embed ? getVimeoVideoId(embed) : null);
  if (vimeoId) keys.add(`vimeo:${vimeoId}`);

  return Array.from(keys);
}

/**
 * Detecta o mimeType apropriado para uma URL de vídeo externo.
 */
export function detectVideoMimeType(raw: string | null | undefined): string {
  const detected = detectVideoPlatform(raw);
  if (!detected) return EXTERNAL_VIDEO_MIME.GENERIC;
  switch (detected.platform) {
    case 'youtube':
      return EXTERNAL_VIDEO_MIME.YOUTUBE;
    case 'vimeo':
      return EXTERNAL_VIDEO_MIME.VIMEO;
    case 'iptvmax':
      return EXTERNAL_VIDEO_MIME.IPTVMAX;
    case 'facebook':
      return EXTERNAL_VIDEO_MIME.FACEBOOK;
    default:
      return EXTERNAL_VIDEO_MIME.GENERIC;
  }
}

export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif', '.gif', '.svg', '.tif', '.tiff', '.bmp'] as const;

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
  if (fileNameOrUrl) {
    if (isExternalVideoUrl(fileNameOrUrl)) return false;
    const clean = fileNameOrUrl.split(/[?#]/)[0].toLowerCase();
    if (IMAGE_EXTENSIONS.some((ext) => clean.endsWith(ext))) return true;
    if (mimeType && mimeType.startsWith('image/')) return true;
    if (mimeType && mimeType.startsWith('video/')) return false;
    if (
      /^https?:\/\//i.test(fileNameOrUrl) &&
      !NON_IMAGE_EXTENSIONS.some((ext) => clean.endsWith(ext))
    ) {
      return true;
    }
  } else if (mimeType && mimeType.startsWith('image/')) {
    return true;
  }
  return false;
}

const TECHNICAL_ASSET_FILENAME_RE =
  /^(asset-\d+|img_\d+|dsc_?\d+|[0-9a-f]{8}-[0-9a-f]{4}-)/i;

/**
 * Identifica nomes técnicos gerados automaticamente pelo storage/upload
 * (ex.: `asset-1773769320993-441154385.jpg`) que não devem ser expostos na UI pública.
 */
export function isTechnicalFileName(fileName?: string | null): boolean {
  if (!fileName) return true;
  const trimmed = fileName.trim();
  if (!trimmed) return true;
  return TECHNICAL_ASSET_FILENAME_RE.test(trimmed);
}

/**
 * Resolve o rótulo público legível de um arquivo de item sem expor nomes técnicos (`asset-...`).
 */
export function resolvePublicFileLabel(
  file: {
    readonly caption?: string | null;
    readonly originalName?: string | null;
    readonly fileName?: string | null;
  },
  index: number,
): string {
  const caption = file.caption?.trim();
  if (caption) return caption;

  const original = file.originalName?.trim();
  if (original && !isTechnicalFileName(original)) return original;

  const fileName = file.fileName?.trim();
  if (fileName && !isTechnicalFileName(fileName)) return fileName;

  return `Arquivo ${index + 1}`;
}

/**
 * Rótulos curtos em caixa alta para identificação do tipo de mídia em badges compactos.
 */
export const MEDIA_BADGE_LABEL = {
  [MediaType.IMAGEM]: 'IMG',
  [MediaType.DOCUMENTO]: 'DOC',
  [MediaType.LIVRO]: 'LIVRO',
  [MediaType.VIDEO]: 'VÍDEO',
  [MediaType.AUDIO]: 'ÁUDIO',
  [MediaType.MULTIMIDIA]: 'MULTIMÍDIA',
} as const satisfies Record<MediaType, string>;

/**
 * Rótulos de 3 letras para identificação ultra-compacta em miniaturas (thumbnails).
 */
export const MEDIA_THUMB_BADGE = {
  [MediaType.IMAGEM]: 'IMG',
  [MediaType.DOCUMENTO]: 'DOC',
  [MediaType.LIVRO]: 'LIV',
  [MediaType.VIDEO]: 'VID',
  [MediaType.AUDIO]: 'AUD',
  [MediaType.MULTIMIDIA]: 'MIX',
} as const satisfies Record<MediaType, string>;

/**
 * Resolve o enum MediaType a partir de mimeType e do nome ou URL do arquivo.
 */
export function resolveMediaType(
  mimeType?: string | null,
  fileNameOrUrl?: string | null,
  fallback: MediaType = MediaType.DOCUMENTO,
): MediaType {
  const clean = (fileNameOrUrl ?? '').split(/[?#]/)[0].toLowerCase();
  const mime = (mimeType ?? '').toLowerCase();

  if (isImageMedia(mimeType, fileNameOrUrl)) {
    return MediaType.IMAGEM;
  }
  if (
    mime.startsWith('video/') ||
    isExternalVideoUrl(fileNameOrUrl) ||
    /\.(mp4|webm|mov|avi|mkv|m4v|mpg|mpeg|ogv)$/i.test(clean)
  ) {
    return MediaType.VIDEO;
  }
  if (
    mime.startsWith('audio/') ||
    /\.(mp3|wav|ogg|aac|flac|m4a)$/i.test(clean)
  ) {
    return MediaType.AUDIO;
  }
  return fallback;
}

/**
 * Retorna o rótulo de formato para badges (ex: 'PDF' para PDFs ou o rótulo do enum MediaType).
 */
export function getMediaBadgeLabel(
  mimeType?: string | null,
  fileNameOrUrl?: string | null,
): string {
  const clean = (fileNameOrUrl ?? '').split(/[?#]/)[0].toLowerCase();
  const mime = (mimeType ?? '').toLowerCase();

  if (mime.includes('pdf') || clean.endsWith('.pdf')) {
    return 'PDF';
  }
  const type = resolveMediaType(mimeType, fileNameOrUrl);
  return MEDIA_BADGE_LABEL[type] ?? 'DOC';
}

/**
 * Retorna o rótulo ultra-curto (ex: 'PDF', 'VID', 'AUD', 'DOC') para miniaturas de mídia.
 */
export function getMediaThumbBadge(
  mimeType?: string | null,
  fileNameOrUrl?: string | null,
): string {
  const clean = (fileNameOrUrl ?? '').split(/[?#]/)[0].toLowerCase();
  const mime = (mimeType ?? '').toLowerCase();

  if (mime.includes('pdf') || clean.endsWith('.pdf')) {
    return 'PDF';
  }
  const type = resolveMediaType(mimeType, fileNameOrUrl);
  return MEDIA_THUMB_BADGE[type] ?? 'DOC';
}

/**
 * Informações estruturadas sobre a composição de mídias de um acervo.
 */
export interface MediaCompositionInfo {
  total: number;
  isMixed: boolean;
  counts: {
    images: number;
    documents: number;
    videos: number;
    audios: number;
  };
  typesPresent: MediaType[];
  summaryText: string;
}

/**
 * Analisa uma lista de arquivos e computa sua distribuição entre os tipos de mídia.
 */
export function getMediaComposition(
  files: Array<{ mimeType?: string | null; fileName?: string | null; url?: string | null }>,
): MediaCompositionInfo {
  let images = 0;
  let documents = 0;
  let videos = 0;
  let audios = 0;

  for (const f of files) {
    const resolved = resolveMediaType(f.mimeType, f.fileName || f.url);
    if (resolved === MediaType.IMAGEM) images++;
    else if (resolved === MediaType.VIDEO) videos++;
    else if (resolved === MediaType.AUDIO) audios++;
    else documents++;
  }

  const typesPresent: MediaType[] = [];
  const parts: string[] = [];

  if (documents > 0) {
    typesPresent.push(MediaType.DOCUMENTO);
    parts.push(`${documents} ${documents === 1 ? 'documento' : 'documentos'}`);
  }
  if (images > 0) {
    typesPresent.push(MediaType.IMAGEM);
    parts.push(`${images} ${images === 1 ? 'imagem' : 'imagens'}`);
  }
  if (videos > 0) {
    typesPresent.push(MediaType.VIDEO);
    parts.push(`${videos} ${videos === 1 ? 'vídeo' : 'vídeos'}`);
  }
  if (audios > 0) {
    typesPresent.push(MediaType.AUDIO);
    parts.push(`${audios} ${audios === 1 ? 'áudio' : 'áudios'}`);
  }

  const isMixed = typesPresent.length > 1;

  return {
    total: files.length,
    isMixed,
    counts: { images, documents, videos, audios },
    typesPresent,
    summaryText: parts.join(', '),
  };
}

/**
 * Determina o rótulo composto para a etiqueta de mídia de um item.
 * Quando o acervo possui documentos e imagens/vídeos/áudios (ex: 1 documento e várias fotos),
 * a etiqueta reflete todos os tipos presentes (ex: 'Documento / Imagem').
 */
export function getCompositeMediaLabel(
  baseType: MediaType,
  files?: ReadonlyArray<{
    mimeType?: string | null;
    fileName?: string | null;
    originalName?: string | null;
    caption?: string | null;
    url?: string | null;
  }> | null,
): string {
  const contentFiles = (files ?? []).filter((f) => !isDedicatedItemCoverFile(f));
  if (contentFiles.length === 0) {
    return MEDIA_LABEL[baseType] || 'Documento';
  }

  const types = new Set<MediaType>();

  if (baseType && baseType !== MediaType.MULTIMIDIA) {
    types.add(baseType);
  }

  let docCount = 0;
  let imgCount = 0;
  let vidCount = 0;
  let audCount = 0;

  for (const f of contentFiles) {
    const resolved = resolveMediaType(f.mimeType, f.fileName || f.url);
    if (resolved === MediaType.IMAGEM) imgCount++;
    else if (resolved === MediaType.DOCUMENTO) docCount++;
    else if (resolved === MediaType.VIDEO) vidCount++;
    else if (resolved === MediaType.AUDIO) audCount++;
  }

  if (docCount > 0) types.add(MediaType.DOCUMENTO);
  if (vidCount > 0) types.add(MediaType.VIDEO);
  if (audCount > 0) types.add(MediaType.AUDIO);

  // Se houver mais de 1 imagem, ou se houver imagem junto com documento/vídeo/áudio,
  // ou se o tipo base for IMAGEM:
  if (
    imgCount > 1 ||
    (imgCount === 1 && (docCount > 0 || vidCount > 0 || audCount > 0 || baseType === MediaType.IMAGEM))
  ) {
    types.add(MediaType.IMAGEM);
  }

  if (types.size === 0) {
    return MEDIA_LABEL[baseType] || 'Documento';
  }

  if (types.size === 1) {
    const single = Array.from(types)[0];
    return MEDIA_LABEL[single] || MEDIA_LABEL[baseType];
  }

  // Ordem canônica do acervo (Livro > Documento > Imagem > Vídeo > Áudio)
  const canonicalOrder: MediaType[] = [
    MediaType.LIVRO,
    MediaType.DOCUMENTO,
    MediaType.IMAGEM,
    MediaType.VIDEO,
    MediaType.AUDIO,
  ];

  const sorted = Array.from(types).sort((a, b) => {
    const idxA = canonicalOrder.indexOf(a);
    const idxB = canonicalOrder.indexOf(b);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

  return sorted.map((t) => MEDIA_LABEL[t]).join(' / ');
}

export const ITEM_CUSTOM_COVER_CAPTION = '$$custom_cover$$' as const;

/**
 * Identifica se um registro MediaFile representa exclusivamente a capa dedicada
 * do item (enviada por upload de capa ou URL externa), e não um anexo comum da galeria.
 */
export function isDedicatedItemCoverFile(file: {
  readonly fileName?: string | null;
  readonly originalName?: string | null;
  readonly caption?: string | null;
}): boolean {
  if (
    file.caption === ITEM_CUSTOM_COVER_CAPTION ||
    file.fileName === ITEM_CUSTOM_COVER_CAPTION ||
    file.originalName === ITEM_CUSTOM_COVER_CAPTION
  ) {
    return true;
  }
  if (file.fileName?.startsWith('cover-')) {
    return true;
  }
  if (file.caption === 'Capa' && file.originalName === 'Capa da Imagem') {
    return true;
  }
  return false;
}

/**
 * Resolve o registro MediaFile que atua como capa dedicada do item.
 *
 * 1. Prioriza capa dedicada explícita (`$$custom_cover$$`, `cover-*` ou legado `Capa`/`Capa da Imagem`).
 * 2. Para vídeos incorporados legados (`embedUrl` preenchido) cadastrados antes da marcação
 *    `$$custom_cover$$`, reconhece a imagem armazenada na posição inicial como capa do vídeo.
 */
export function resolveDedicatedItemCoverFile<
  T extends {
    readonly id?: string;
    readonly url?: string | null;
    readonly thumbnailUrl?: string | null;
    readonly mimeType?: string | null;
    readonly fileName?: string | null;
    readonly originalName?: string | null;
    readonly caption?: string | null;
  },
>(
  item:
    | {
        readonly embedUrl?: string | null;
        readonly files?: readonly T[] | null;
      }
    | null
    | undefined,
): T | null {
  if (!item) return null;
  const files = item.files ?? [];
  if (files.length === 0) return null;

  const explicit = files.find((f) => isDedicatedItemCoverFile(f));
  if (explicit) return explicit;

  const hasEmbed = Boolean(item.embedUrl && item.embedUrl.trim());
  if (!hasEmbed) return null;

  const first = files[0];
  if (!first) return null;

  const firstIsImage =
    isImageMedia(first.mimeType, first.fileName || first.url) ||
    Boolean(
      first.thumbnailUrl &&
        isImageMedia(undefined, first.thumbnailUrl) &&
        resolveMediaType(first.mimeType, first.fileName || first.url) !== MediaType.DOCUMENTO,
    );
  if (!firstIsImage) return null;

  // Vídeo incorporado com um único arquivo de imagem: é a capa legada do vídeo
  if (files.length === 1) {
    return first;
  }

  // Vídeo incorporado com múltiplos anexos onde o 1º é imagem sem legenda (capa legada)
  if (!first.caption?.trim()) {
    const hasAutoYoutubeThumb = Boolean(getYoutubeThumbnail(item.embedUrl));
    const othersLookLikeAttachments = files
      .slice(1)
      .some((f) => Boolean(f.caption?.trim()) || !isImageMedia(f.mimeType, f.fileName || f.url));
    if (!hasAutoYoutubeThumb || othersLookLikeAttachments) {
      return first;
    }
  }

  return null;
}

/**
 * Retorna apenas os arquivos de conteúdo do item, excluindo capas dedicadas
 * (tanto explícitas quanto capas legadas de vídeos incorporados).
 */
export function filterNonDedicatedCoverFiles<
  T extends {
    readonly id?: string;
    readonly url?: string | null;
    readonly thumbnailUrl?: string | null;
    readonly mimeType?: string | null;
    readonly fileName?: string | null;
    readonly originalName?: string | null;
    readonly caption?: string | null;
  },
>(
  item:
    | {
        readonly embedUrl?: string | null;
        readonly files?: readonly T[] | null;
      }
    | null
    | undefined,
): T[] {
  const files = item?.files ?? [];
  if (files.length === 0) return [];
  const dedicated = resolveDedicatedItemCoverFile(item);
  return files.filter((f) => {
    if (isDedicatedItemCoverFile(f)) return false;
    if (dedicated && (dedicated === f || (dedicated.id && f.id && dedicated.id === f.id))) {
      return false;
    }
    return true;
  });
}

/**
 * Determina a melhor URL de capa para um item a partir de sua lista de arquivos.
 * Prioriza miniaturas (thumbnailUrl) e arquivos de imagem direta, evitando URLs
 * de PDF ou documentos brutos que quebram tags <img>.
 */
export function getItemCoverUrl(
  item: {
    embedUrl?: string | null;
    files?: Array<{
      url?: string | null;
      thumbnailUrl?: string | null;
      mimeType?: string | null;
      fileName?: string | null;
      originalName?: string | null;
      caption?: string | null;
    }> | null;
  } | null | undefined
): string | undefined {
  if (!item) return undefined;
  const files = item.files ?? [];

  // 0. Capa dedicada explícita ou capa legada de vídeo incorporado tem prioridade máxima
  const dedicatedCover = resolveDedicatedItemCoverFile(item);
  if (dedicatedCover) {
    if (dedicatedCover.thumbnailUrl && dedicatedCover.thumbnailUrl.trim()) {
      return dedicatedCover.thumbnailUrl;
    }
    if (dedicatedCover.url && dedicatedCover.url.trim()) {
      return dedicatedCover.url;
    }
  }

  // Se a mídia principal do item é um vídeo externo (embedUrl) e não há capa dedicada,
  // usa apenas a miniatura automática do próprio vídeo (ex.: YouTube), sem roubar fotos anexas extras.
  if (item.embedUrl && item.embedUrl.trim()) {
    return getYoutubeThumbnail(item.embedUrl) ?? undefined;
  }

  if (files.length === 0) return undefined;

  // Se o 1º arquivo do item for um vídeo sem capa dedicada (thumbnailUrl), não rouba fotos secundárias
  const first = files[0];
  if (first && resolveMediaType(first.mimeType, first.fileName || first.url) === MediaType.VIDEO) {
    if (first.thumbnailUrl && first.thumbnailUrl.trim()) {
      return first.thumbnailUrl;
    }
    return getYoutubeThumbnail(first.url) ?? undefined;
  }

  // 1. Arquivo com thumbnailUrl válido que seja imagem
  for (const f of files) {
    if (f.thumbnailUrl && isImageMedia(undefined, f.thumbnailUrl)) {
      return f.thumbnailUrl;
    }
  }

  // 2. Arquivo que seja imagem direta
  for (const f of files) {
    if (f.url && isImageMedia(f.mimeType, f.fileName || f.url)) {
      return f.url;
    }
  }

  // 3. Qualquer thumbnailUrl preenchido
  for (const f of files) {
    if (f.thumbnailUrl && f.thumbnailUrl.trim()) {
      return f.thumbnailUrl;
    }
  }

  // 4. Se o primeiro arquivo for imagem direta
  if (first?.url && isImageMedia(first.mimeType, first.fileName || first.url)) {
    return first.url;
  }

  return undefined;
}


