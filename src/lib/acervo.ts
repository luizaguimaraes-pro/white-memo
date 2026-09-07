import {
  MediaType,
  DatePrecision,
  PublishStatus,
  ContributionStatus,
} from '@/generated/prisma';

/* Vocabulário do fluxo de curadoria, com o token de estado correspondente. */
export const STATUS_LABEL: Record<PublishStatus, string> = {
  [PublishStatus.RASCUNHO]: 'Incompletos',
  [PublishStatus.EM_REVISAO]: 'Em revisão',
  [PublishStatus.APROVADO]: 'Aprovado',
  [PublishStatus.PUBLICADO]: 'Publicado',
  [PublishStatus.ARQUIVADO]: 'Arquivado',
};

export const STATUS_TOKEN: Record<PublishStatus, string> = {
  [PublishStatus.RASCUNHO]: 'bg-sunken text-ink-2',
  [PublishStatus.EM_REVISAO]: 'bg-warning text-warning-ink',
  [PublishStatus.APROVADO]: 'bg-info text-info-ink',
  [PublishStatus.PUBLICADO]: 'bg-success text-success-ink',
  [PublishStatus.ARQUIVADO]: 'bg-sunken text-ink-muted',
};

/* Vocabulário de moderação de contribuições públicas. */
export const CONTRIBUTION_STATUS_LABEL: Record<ContributionStatus, string> = {
  [ContributionStatus.PENDENTE]: 'Pendente',
  [ContributionStatus.APROVADO]: 'Aprovado',
  [ContributionStatus.REJEITADO]: 'Rejeitado',
};

export const CONTRIBUTION_STATUS_TOKEN: Record<ContributionStatus, string> = {
  [ContributionStatus.PENDENTE]: 'border-warning-ink/30 bg-warning text-warning-ink',
  [ContributionStatus.APROVADO]: 'border-success-ink/30 bg-success text-success-ink',
  [ContributionStatus.REJEITADO]: 'border-danger-ink/30 bg-danger text-danger-ink',
};

/* Vocabulário do produto. Fica no código, não no banco. */
export const MEDIA_LABEL: Record<MediaType, string> = {
  [MediaType.IMAGEM]: 'Imagem',
  [MediaType.DOCUMENTO]: 'Documento',
  [MediaType.LIVRO]: 'Livro',
  [MediaType.VIDEO]: 'Vídeo',
  [MediaType.AUDIO]: 'Áudio',
  [MediaType.MULTIMIDIA]: 'Multimídia',
};

export const MEDIA_OPTIONS = (Object.keys(MEDIA_LABEL) as MediaType[]).map((value) => ({
  value,
  label: MEDIA_LABEL[value],
}));

export const DATE_PRECISION_LABEL: Record<DatePrecision, string> = {
  [DatePrecision.DIA]: 'Data completa',
  [DatePrecision.MES]: 'Mês e ano',
  [DatePrecision.ANO]: 'Apenas o ano',
  [DatePrecision.PERIODO]: 'Período',
};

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
): 'ANO' | 'MES' | 'DIA' {
  if (!start) return 'ANO';

  const isStartJan1 = start.getUTCMonth() === 0 && start.getUTCDate() === 1;
  const isEndDec31 = !end || (end.getUTCMonth() === 11 && end.getUTCDate() === 31);

  if (isStartJan1 && isEndDec31) {
    return 'ANO';
  }

  const isStartFirstOfMonth = start.getUTCDate() === 1;
  const isEndLastOfMonth =
    !end ||
    end.getUTCDate() ===
      new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();

  if (isStartFirstOfMonth && isEndLastOfMonth) {
    return 'MES';
  }

  return 'DIA';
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

  const year = start.getUTCFullYear();

  switch (precision) {
    case DatePrecision.DIA:
      return `${start.getUTCDate()} de ${MONTHS[start.getUTCMonth()]} de ${year}`;
    case DatePrecision.MES:
      return `${MONTHS[start.getUTCMonth()]} de ${year}`;
    case DatePrecision.ANO:
      return String(year);
    case DatePrecision.PERIODO: {
      const granularity = inferPeriodGranularity(start, end);

      if (granularity === 'ANO') {
        const endYear = end?.getUTCFullYear();
        if (!endYear) return `a partir de ${year}`;
        return endYear === year ? String(year) : `${year}–${endYear}`;
      }

      if (granularity === 'MES') {
        const startMonthName = MONTHS[start.getUTCMonth()];
        if (!end) return `a partir de ${startMonthName} de ${year}`;

        const endYear = end.getUTCFullYear();
        const endMonthName = MONTHS[end.getUTCMonth()];

        if (year === endYear) {
          if (start.getUTCMonth() === end.getUTCMonth()) {
            return `${startMonthName} de ${year}`;
          }
          return `${startMonthName} a ${endMonthName} de ${year}`;
        }
        return `${startMonthName} de ${year} a ${endMonthName} de ${endYear}`;
      }

      // Granularidade DIA
      const startDay = start.getUTCDate();
      const startMonthName = MONTHS[start.getUTCMonth()];

      if (!end) return `a partir de ${startDay} de ${startMonthName} de ${year}`;

      const endDay = end.getUTCDate();
      const endMonthName = MONTHS[end.getUTCMonth()];
      const endYear = end.getUTCFullYear();

      if (year === endYear) {
        if (start.getUTCMonth() === end.getUTCMonth()) {
          if (startDay === endDay) {
            return `${startDay} de ${startMonthName} de ${year}`;
          }
          return `${startDay} a ${endDay} de ${startMonthName} de ${year}`;
        }
        return `${startDay} de ${startMonthName} a ${endDay} de ${endMonthName} de ${year}`;
      }

      return `${startDay} de ${startMonthName} de ${year} a ${endDay} de ${endMonthName} de ${endYear}`;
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

/**
 * Rótulos curtos em caixa alta para identificação do tipo de mídia em badges compactos.
 */
export const MEDIA_BADGE_LABEL: Record<MediaType, string> = {
  [MediaType.IMAGEM]: 'IMG',
  [MediaType.DOCUMENTO]: 'DOC',
  [MediaType.LIVRO]: 'LIVRO',
  [MediaType.VIDEO]: 'VÍDEO',
  [MediaType.AUDIO]: 'ÁUDIO',
  [MediaType.MULTIMIDIA]: 'MULTIMÍDIA',
};

/**
 * Rótulos de 3 letras para identificação ultra-compacta em miniaturas (thumbnails).
 */
export const MEDIA_THUMB_BADGE: Record<MediaType, string> = {
  [MediaType.IMAGEM]: 'IMG',
  [MediaType.DOCUMENTO]: 'DOC',
  [MediaType.LIVRO]: 'LIV',
  [MediaType.VIDEO]: 'VID',
  [MediaType.AUDIO]: 'AUD',
  [MediaType.MULTIMIDIA]: 'MIX',
};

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


