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
