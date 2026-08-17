/**
 * Sanitiza o caminho de redirecionamento para prevenir vulnerabilidades de Open Redirect.
 * Permite somente caminhos relativos internos seguros, rejeitando domínios externos,
 * URLs relativas a protocolo ('//') e tentativas de bypass com barra invertida ('\').
 */
export function sanitizeRedirectUrl(target: string | undefined | null, fallback = '/'): string {
  if (!target) return fallback;
  const trimmed = target.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed;
  }
  return fallback;
}
