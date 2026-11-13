/**
 * Converte uma string arbitrária em um slug amigável para URLs.
 */
export function slugify(value: string, maxLength = 90): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength);
}

/**
 * Remove tags HTML, resíduos de formatação markdown e decodifica entidades comuns
 * para exibição de texto limpo em resumos, cabeçalhos e cartões.
 */
export function stripHtml(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/<\/(p|div|li|h[1-6]|tr|blockquote)>/gi, ' ')
    .replace(/<(br|hr)\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/\*{1,4}([^*]+)\*{1,4}/g, '$1')
    .replace(/\*{1,4}/g, '')
    .replace(/_{1,2}([^_]+)_{1,2}/g, '$1')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}
