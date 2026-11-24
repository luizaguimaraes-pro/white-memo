const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const SENTINEL_ORIGIN = 'https://memo.invalid';

/**
 * Sanitiza o caminho de redirecionamento para prevenir vulnerabilidades de Open Redirect.
 * Permite somente caminhos relativos internos seguros, rejeitando domínios externos,
 * URLs relativas a protocolo ('//'), barras invertidas ('\') e caracteres de controle
 * que navegadores normalizam (ex.: '/\t/evil.com').
 */
export function sanitizeRedirectUrl(target: string | undefined | null, fallback = '/'): string {
  if (!target) return fallback;
  const trimmed = target.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    CONTROL_CHAR_RE.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, SENTINEL_ORIGIN);
    if (parsed.origin !== SENTINEL_ORIGIN) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
