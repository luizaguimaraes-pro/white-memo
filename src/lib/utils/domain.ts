/**
 * Sanitiza e extrai o domínio a partir de um endereço de e-mail ou URL informada.
 * Função pura e isenta de dependências de Node.js (segura para Client Components e Server Components).
 */
export function extractDomain(input: string): string {
  if (!input) return '';
  const trimmed = input.trim().toLowerCase();
  if (trimmed.includes('@')) {
    const parts = trimmed.split('@');
    return parts[parts.length - 1].trim();
  }
  return trimmed.replace(/^https?:\/\//, '').split('/')[0].split(':')[0].trim();
}
