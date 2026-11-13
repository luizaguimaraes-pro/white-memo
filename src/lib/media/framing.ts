export const MEDIA_FIT_MODE = {
  COVER: 'cover',
  CONTAIN: 'contain',
} as const;

export type MediaFitMode = (typeof MEDIA_FIT_MODE)[keyof typeof MEDIA_FIT_MODE];

export interface MediaFraming {
  cleanUrl: string;
  focalPoint: { x: number; y: number };
  fitMode: MediaFitMode;
  style: {
    objectPosition: string;
    objectFit: MediaFitMode;
  };
}

/** Remove protocolo e host de URLs internas para garantir caminhos relativos seguros. */
export function sanitizeLocalMediaUrl(url?: string | null): string {
  if (!url) return '';
  return url.replace(/^https?:\/\/[^\/]+(\/api\/(media|placeholder|uploads)[^"'\s]*)/i, '$1');
}

/** Decodifica diretivas de enquadramento (focal e fit) da URL. */
export function parseMediaFraming(url?: string | null): MediaFraming {
  const normalizedUrl = sanitizeLocalMediaUrl(url);
  if (!normalizedUrl) {
    return {
      cleanUrl: '',
      focalPoint: { x: 50, y: 50 },
      fitMode: MEDIA_FIT_MODE.COVER,
      style: {
        objectPosition: '50% 50%',
        objectFit: MEDIA_FIT_MODE.COVER,
      },
    };
  }

  const [cleanUrl, queryOrHash] = normalizedUrl.split(/[?#]/);
  const params = new URLSearchParams(queryOrHash || '');

  const focalParam = params.get('focal') || params.get('fp');
  const fitParam = params.get('fit');

  let x = 50;
  let y = 50;

  if (focalParam) {
    const parts = focalParam.split(',').map(Number);
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      x = Math.max(0, Math.min(100, Math.round(parts[0])));
      y = Math.max(0, Math.min(100, Math.round(parts[1])));
    }
  }

  const fitMode: MediaFitMode =
    fitParam === MEDIA_FIT_MODE.CONTAIN ? MEDIA_FIT_MODE.CONTAIN : MEDIA_FIT_MODE.COVER;

  return {
    cleanUrl: cleanUrl || url || '',
    focalPoint: { x, y },
    fitMode,
    style: {
      objectPosition: `${x}% ${y}%`,
      objectFit: fitMode,
    },
  };
}

/** Monta URL com parâmetros de enquadramento (focal e fit). */
export function stringifyMediaFraming(
  rawUrl: string,
  focalPoint?: { x: number; y: number } | null,
  fitMode?: MediaFitMode | null
): string {
  if (!rawUrl) return '';
  const cleanUrl = rawUrl.split(/[?#]/)[0];
  const params = new URLSearchParams();

  if (focalPoint && (focalPoint.x !== 50 || focalPoint.y !== 50)) {
    params.set('focal', `${Math.round(focalPoint.x)},${Math.round(focalPoint.y)}`);
  }

  if (fitMode === MEDIA_FIT_MODE.CONTAIN) {
    params.set('fit', MEDIA_FIT_MODE.CONTAIN);
  }

  const query = params.toString();
  return query ? `${cleanUrl}?${query}` : cleanUrl;
}

/** Serializa parâmetros de enquadramento no formato "x,y:fitMode". */
export function encodeFramingValue(
  focalPoint: { x: number; y: number },
  fitMode: MediaFitMode = MEDIA_FIT_MODE.COVER
): string {
  const x = Math.max(0, Math.min(100, Math.round(focalPoint.x)));
  const y = Math.max(0, Math.min(100, Math.round(focalPoint.y)));
  return `${x},${y}:${fitMode}`;
}

/** Decodifica string compacta "x,y:fitMode" ou URL em valores de enquadramento. */
export function decodeFramingValue(value?: string | null): {
  focalPoint: { x: number; y: number };
  fitMode: MediaFitMode;
} {
  if (!value) {
    return { focalPoint: { x: 50, y: 50 }, fitMode: MEDIA_FIT_MODE.COVER };
  }

  if (value.includes('?') || value.includes('/')) {
    const parsed = parseMediaFraming(value);
    return { focalPoint: parsed.focalPoint, fitMode: parsed.fitMode };
  }

  const [focal, fit] = value.split(':');
  let x = 50;
  let y = 50;

  if (focal) {
    const parts = focal.split(',').map(Number);
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      x = Math.max(0, Math.min(100, Math.round(parts[0])));
      y = Math.max(0, Math.min(100, Math.round(parts[1])));
    }
  }

  const fitMode: MediaFitMode =
    fit === MEDIA_FIT_MODE.CONTAIN ? MEDIA_FIT_MODE.CONTAIN : MEDIA_FIT_MODE.COVER;

  return { focalPoint: { x, y }, fitMode };
}

