/**
 * Utilitários para resolução dinâmica de cores de marca (White-Label).
 * Garante que relatórios, planilhas (Excel XML) e exportações em PDF utilizem a
 * cor configurada pelo tenant sem acoplamento a valores estáticos de um cliente específico.
 */

/**
 * Normaliza qualquer formato de cor (hex 3/6 dígitos, rgb/rgba) para o formato
 * hexadecimal canônico #RRGGBB (6 dígitos), exigido pelo padrão XML do Excel (<Interior ss:Color="#RRGGBB"/>).
 */
export function normalizeHexColor(color?: string | null, fallback = '#1E293B'): string {
  if (!color || typeof color !== 'string') return fallback;
  const trimmed = color.trim();

  // Hex de 6 dígitos (#RRGGBB)
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }

  // Hex de 3 dígitos (#RGB) -> #RRGGBB
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  // Formato rgb(r, g, b) ou rgba(r, g, b, a)
  const rgbMatch = trimmed.match(/\d+/g);
  if (rgbMatch && rgbMatch.length >= 3) {
    const r = Math.min(255, Math.max(0, parseInt(rgbMatch[0], 10))).toString(16).padStart(2, '0');
    const g = Math.min(255, Math.max(0, parseInt(rgbMatch[1], 10))).toString(16).padStart(2, '0');
    const b = Math.min(255, Math.max(0, parseInt(rgbMatch[2], 10))).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`.toUpperCase();
  }

  return fallback;
}

/**
 * Resolve a cor primária da marca em runtime:
 * 1. Prioriza a cor explícita informada (vinda do tenant config / banco de dados).
 * 2. Se no ambiente cliente (navegador), inspeciona as variáveis CSS compiladas do tenant (`--t-action-primary-bg` ou `--t-brand-600`).
 * 3. Fallback neutro e elegante (#1E293B - Slate 800), sem amarrar a marca a nenhum cliente específico.
 */
export function resolveBrandColor(explicitColor?: string | null, fallback = '#1E293B'): string {
  if (explicitColor) {
    return normalizeHexColor(explicitColor, fallback);
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try {
      const root = document.documentElement;
      const computed =
        getComputedStyle(root).getPropertyValue('--t-action-primary-bg').trim() ||
        getComputedStyle(root).getPropertyValue('--t-brand-600').trim() ||
        getComputedStyle(root).getPropertyValue('--action').trim();

      if (computed) {
        return normalizeHexColor(computed, fallback);
      }
    } catch {
      // Ignora falhas de getComputedStyle em ambientes de mock/testes
    }
  }

  return fallback;
}
