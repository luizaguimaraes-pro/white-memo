/**
 * Normalizes a string for fuzzy comparison:
 * - Removes accents (NFD normalization)
 * - Converts to lowercase
 * - Collapses multiple spaces
 */
export function normalize(str: string): string {
  if (!str) return '';
  return str
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Checks if a token matches the target text.
 * For 1-character tokens (like roman numerals 'I', 'V', or single letters),
 * it strictly requires a word boundary so it won't match letters inside other words.
 */
function tokenMatches(target: string, token: string): boolean {
  if (token.length <= 1) {
    const regex = new RegExp(`(^|[^a-z0-9])${escapeRegex(token)}([^a-z0-9]|$)`, 'i');
    return regex.test(target);
  }
  return target.includes(token);
}

/**
 * Fuzzy match: checks if all query tokens appear in the target string.
 */
export function fuzzyMatch(target: string | null | undefined, query: string): boolean {
  if (!query || !query.trim()) return true;
  const normalizedTarget = normalize(target || '');
  const tokens = normalize(query).split(' ').filter(Boolean);
  return tokens.every((token) => tokenMatches(normalizedTarget, token));
}

/**
 * Fuzzy match across multiple fields combined.
 * Returns true if ALL query tokens are found across any of the provided fields.
 */
export function fuzzyMatchFields(
  fields: (string | null | undefined)[],
  query: string,
): boolean {
  if (!query || !query.trim()) return true;
  const combined = fields.map((f) => normalize(f || '')).join(' ');
  const tokens = normalize(query).split(' ').filter(Boolean);
  return tokens.every((token) => tokenMatches(combined, token));
}

/**
 * Computes a relevance score between a target string and the user query:
 * - 1000: Exact match
 * - 800: Target starts with the exact query
 * - 600: Target contains the full query phrase
 * - 300: All tokens present as separate words
 * - 100: Fallback
 */
export function getRelevanceScore(target: string | null | undefined, query: string): number {
  if (!query || !query.trim()) return 0;
  const normTarget = normalize(target || '');
  const normQuery = normalize(query);

  if (normTarget === normQuery) return 1000;
  if (normTarget.startsWith(normQuery)) return 800;
  if (normTarget.includes(normQuery)) return 600;
  return 100;
}

/**
 * Sorts an array of items by relevance to the query.
 * Exact phrase matches and prefix matches bubble to the top.
 */
export function sortByRelevance<T>(
  items: T[],
  query: string,
  getField: (item: T) => string | null | undefined,
): T[] {
  if (!query || !query.trim()) return items;
  return [...items].sort((a, b) => {
    const scoreA = getRelevanceScore(getField(a), query);
    const scoreB = getRelevanceScore(getField(b), query);
    return scoreB - scoreA;
  });
}

