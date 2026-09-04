/**
 * Utilitários para enquadramento e ponto focal de mídias e capas.
 *
 * Permite ao curador/administrador escolher a área de foco visual
 * (ex: rosto de uma pessoa, cabeçalho de um documento, centro de um mapa)
 * e o modo de ajuste (cover vs contain), garantindo que a renderização
 * em qualquer proporção (4:3, 16:9, 1:1) nunca corte o detalhe essencial.
 */

export interface MediaFraming {
  cleanUrl: string;
  focalPoint: { x: number; y: number }; // 0 a 100%
  fitMode: 'cover' | 'contain';
  style: {
    objectPosition: string;
    objectFit: 'cover' | 'contain';
  };
}

/**
 * Se uma URL interna (/api/media/ ou /api/placeholder) contiver um prefixo
 * de domínio absoluto (ex: http://localhost:3000/api/media/... ou http://192.168.x.x:3000/api/media/...),
 * remove o protocolo e o host para transformá-la em caminho relativo seguro (/api/media/...).
 */
export function sanitizeLocalMediaUrl(url?: string | null): string {
  if (!url) return '';
  return url.replace(/^https?:\/\/[^\/]+(\/api\/(media|placeholder)[^"'\s]*)/i, '$1');
}

/**
 * Decodifica as diretivas de enquadramento da URL.
 */
export function parseMediaFraming(url?: string | null): MediaFraming {
  const normalizedUrl = sanitizeLocalMediaUrl(url);
  if (!normalizedUrl) {
    return {
      cleanUrl: '',
      focalPoint: { x: 50, y: 50 },
      fitMode: 'cover',
      style: {
        objectPosition: '50% 50%',
        objectFit: 'cover',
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

  const fitMode = fitParam === 'contain' ? 'contain' : 'cover';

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

/**
 * Monta a URL parametrizada com as diretivas de enquadramento.
 */
export function stringifyMediaFraming(
  rawUrl: string,
  focalPoint?: { x: number; y: number } | null,
  fitMode?: 'cover' | 'contain' | null
): string {
  if (!rawUrl) return '';
  const cleanUrl = rawUrl.split(/[?#]/)[0];
  const params = new URLSearchParams();

  if (focalPoint && (focalPoint.x !== 50 || focalPoint.y !== 50)) {
    params.set('focal', `${Math.round(focalPoint.x)},${Math.round(focalPoint.y)}`);
  }

  if (fitMode === 'contain') {
    params.set('fit', 'contain');
  }

  const query = params.toString();
  return query ? `${cleanUrl}?${query}` : cleanUrl;
}

/**
 * Serializa os parâmetros de enquadramento em uma string compacta "x,y:fitMode".
 */
export function encodeFramingValue(
  focalPoint: { x: number; y: number },
  fitMode: 'cover' | 'contain' = 'cover'
): string {
  const x = Math.max(0, Math.min(100, Math.round(focalPoint.x)));
  const y = Math.max(0, Math.min(100, Math.round(focalPoint.y)));
  return `${x},${y}:${fitMode}`;
}

/**
 * Decodifica uma string compacta "x,y:fitMode" ou URL em valores de enquadramento.
 */
export function decodeFramingValue(value?: string | null): {
  focalPoint: { x: number; y: number };
  fitMode: 'cover' | 'contain';
} {
  if (!value) {
    return { focalPoint: { x: 50, y: 50 }, fitMode: 'cover' };
  }

  // Caso seja uma URL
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

  const fitMode: 'cover' | 'contain' = fit === 'contain' ? 'contain' : 'cover';

  return { focalPoint: { x, y }, fitMode };
}

