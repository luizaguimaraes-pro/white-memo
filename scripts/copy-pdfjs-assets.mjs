import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const copyDir = (srcRel, destRel) => {
  const src = path.join(rootDir, srcRel);
  const dest = path.join(rootDir, destRel);
  if (fs.existsSync(src)) {
    fs.mkdirSync(dest, { recursive: true });
    fs.cpSync(src, dest, { recursive: true });
    console.log(`[pdfjs-assets] Copiado: ${srcRel} -> ${destRel}`);
  } else {
    console.warn(`[pdfjs-assets] Diretório fonte não encontrado: ${srcRel}`);
  }
};

copyDir('node_modules/pdfjs-dist/cmaps', 'public/cmaps');
copyDir('node_modules/pdfjs-dist/standard_fonts', 'public/standard_fonts');
