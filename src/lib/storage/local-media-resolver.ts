import fs from 'node:fs';
import path from 'node:path';

// Cache em memória dos caminhos de arquivos indexados (3.700+ arquivos indexados em < 30ms)
let cachedFileMap: Map<string, string> | null = null;
let lastIndexTime = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hora

const DEFAULT_UPLOAD_DIRS = [
  path.join(process.cwd(), 'public', 'uploads'),
  path.join(process.cwd(), 'uploads'),
];

const UPLOAD_DIRS = process.env.LEGACY_UPLOAD_DIRS
  ? [...process.env.LEGACY_UPLOAD_DIRS.split(':').filter(Boolean), ...DEFAULT_UPLOAD_DIRS]
  : DEFAULT_UPLOAD_DIRS;

function indexDirectory(dir: string, map: Map<string, string>) {
  if (!fs.existsSync(dir)) return;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        indexDirectory(fullPath, map);
      } else if (entry.isFile()) {
        const lowerName = entry.name.toLowerCase();
        if (!map.has(lowerName)) {
          map.set(lowerName, fullPath);
        }
      }
    }
  } catch {
    // Diretórios inacessíveis são ignorados silenciosamente
  }
}

function getIndex(): Map<string, string> {
  const now = Date.now();
  if (cachedFileMap && now - lastIndexTime < CACHE_TTL_MS) {
    return cachedFileMap;
  }

  const map = new Map<string, string>();
  for (const dir of UPLOAD_DIRS) {
    indexDirectory(dir, map);
  }

  cachedFileMap = map;
  lastIndexTime = now;
  return map;
}

/**
 * Resolve o caminho absoluto de qualquer arquivo no disco legado a partir de
 * seu caminho relativo ou nome de arquivo.
 */
export function resolveLocalFile(filePathOrName: string): string | null {
  if (!filePathOrName) return null;

  // Remover query strings ou hashes
  const cleanPath = filePathOrName.split('?')[0].split('#')[0];
  if (cleanPath.includes('..') || cleanPath.includes('\0')) return null;

  // 1. Tentar caminhos diretos nos diretórios base
  for (const base of UPLOAD_DIRS) {
    const candidate = path.join(base, cleanPath);
    if (!candidate.startsWith(base + path.sep)) continue;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }

  // 2. Extrair apenas o nome do arquivo (sem pastas anteriores) e buscar no mapa indexado
  const filename = path.basename(cleanPath).toLowerCase();
  let index = getIndex();
  let found = index.get(filename);
  if ((!found || !fs.existsSync(found)) && Date.now() - lastIndexTime > 5000) {
    cachedFileMap = null;
    index = getIndex();
    found = index.get(filename);
  }
  if (found && fs.existsSync(found)) {
    return found;
  }

  return null;
}
