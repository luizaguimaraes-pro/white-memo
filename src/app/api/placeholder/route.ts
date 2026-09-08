import { getTenantConfig, getTenantTheme } from '@/lib/brand/tenant';
import { MediaType } from '@/generated/prisma';

/**
 * Capa provisória para itens sem mídia digitalizada.
 *
 * Existe por uma razão prática de implantação: entre assinar o contrato e
 * concluir a digitalização do acervo passam meses, e nesse intervalo o cliente
 * precisa mostrar a plataforma. Um retângulo cinza faz o produto parecer
 * inacabado; uma capa gerada na marca do cliente, não.
 */
// Sem 'force-static': essa diretiva faz o Next descartar a query string, e o
// título chegaria vazio. O cache vem do Cache-Control imutável da resposta,
// que é o mecanismo correto aqui — a mesma URL sempre gera o mesmo SVG.
export const dynamic = 'force-dynamic';

/**
 * Glifo por tipo de mídia, centrado em (200, 132).
 *
 * Formas geométricas simples e contraste alto: no tamanho de miniatura, arte
 * sutil demais lê como cartão vazio — o defeito que essa capa existe para
 * evitar.
 */
const TEXTURE: Record<string, (brand: string, accent: string) => string> = {
  // Documento: a página e suas linhas de texto.
  [MediaType.DOCUMENTO]: (brand, accent) =>
    `<rect x="146" y="74" width="108" height="128" rx="8" fill="${brand}" opacity="0.14"/>
     <rect x="146" y="74" width="108" height="128" rx="8" fill="none" stroke="${brand}" stroke-width="2.5" opacity="0.55"/>
     ${Array.from({ length: 5 }, (_, index) => {
       const width = index === 4 ? 42 : 68 - (index % 2) * 14;
       return `<rect x="166" y="${102 + index * 20}" width="${width}" height="6" rx="3" fill="${index === 0 ? accent : brand}" opacity="${index === 0 ? 0.85 : 0.42}"/>`;
     }).join('')}`,

  // Livro: duas páginas abertas com a lombada ao centro.
  [MediaType.LIVRO]: (brand, accent) =>
    `<path d="M200 90 C176 76 146 74 122 80 L122 190 C146 184 176 186 200 200 Z" fill="${brand}" opacity="0.16"/>
     <path d="M200 90 C224 76 254 74 278 80 L278 190 C254 184 224 186 200 200 Z" fill="${brand}" opacity="0.24"/>
     <path d="M200 90 C176 76 146 74 122 80 L122 190 C146 184 176 186 200 200 C224 186 254 184 278 190 L278 80 C254 74 224 76 200 90 Z"
           fill="none" stroke="${brand}" stroke-width="2.5" stroke-linejoin="round" opacity="0.6"/>
     <line x1="200" y1="90" x2="200" y2="200" stroke="${accent}" stroke-width="3" opacity="0.9"/>`,

  // Imagem: moldura, horizonte e sol — a forma mínima de uma fotografia.
  [MediaType.IMAGEM]: (brand, accent) =>
    `<rect x="122" y="76" width="156" height="118" rx="10" fill="${brand}" opacity="0.12"/>
     <rect x="122" y="76" width="156" height="118" rx="10" fill="none" stroke="${brand}" stroke-width="2.5" opacity="0.55"/>
     <circle cx="242" cy="112" r="16" fill="${accent}" opacity="0.9"/>
     <path d="M122 194 L172 134 L208 174 L232 150 L278 194 Z" fill="${brand}" opacity="0.5"/>`,

  // Vídeo: o triângulo de reprodução.
  [MediaType.VIDEO]: (brand, accent) =>
    `<circle cx="200" cy="134" r="56" fill="${brand}" opacity="0.14"/>
     <circle cx="200" cy="134" r="56" fill="none" stroke="${brand}" stroke-width="2.5" opacity="0.5"/>
     <path d="M184 106 L232 134 L184 162 Z" fill="${accent}" opacity="0.95"/>`,

  // Áudio: forma de onda simétrica.
  [MediaType.AUDIO]: (brand, accent) =>
    Array.from({ length: 15 }, (_, index) => {
      const height = 18 + Math.abs(Math.sin(index * 0.9)) * 88;
      const middle = Math.abs(index - 7) <= 2;
      return `<rect x="${104 + index * 14}" y="${134 - height / 2}" width="7" height="${height}" rx="3.5" fill="${middle ? accent : brand}" opacity="${middle ? 0.9 : 0.45}"/>`;
    }).join(''),
};

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (char) =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char]!,
  );
}

export async function GET(request: Request) {
  const config = await getTenantConfig();
  const theme = await getTenantTheme();
  const params = new URL(request.url).searchParams;
  const title = params.get('t') ?? config.institution.shortName;
  const kind = (params.get('k') ?? MediaType.DOCUMENTO).toUpperCase();

  /*
   * A capa é gerada no servidor, então as cores ficam gravadas no arquivo — e
   * por isso ela precisa acompanhar a aparência da instalação. Sem isto, uma
   * página escura exibia cartões claros: manchas luminosas no meio do acervo.
   *
   * Quando a instalação segue o sistema (`system`), não dá para saber a
   * preferência do visitante na hora de gerar o SVG. A saída é embutir as duas
   * paletas e deixar a escolha para o próprio arquivo, via media query — que
   * funciona mesmo com o SVG referenciado por <img>.
   */
  const appearance = config.appearance ?? 'light';

  const light = {
    top: theme.neutralScale[50],
    bottom: theme.neutralScale[200],
    grid: theme.neutralScale[300],
    brand: theme.brandScale[600],
    accent: theme.brandScale[500],
  };
  const dark = {
    top: theme.neutralScale[900],
    bottom: theme.neutralScale[950],
    grid: theme.neutralScale[800],
    brand: theme.brandScale[400],
    accent: theme.brandScale[300],
  };

  // As formas apontam para variáveis CSS: a paleta troca sem redesenhar o glifo.
  const texture = (TEXTURE[kind] ?? TEXTURE[MediaType.DOCUMENTO])('var(--c-brand)', 'var(--c-accent)');

  const palette = (p: typeof light) =>
    `--c-top:${p.top};--c-bottom:${p.bottom};--c-grid:${p.grid};--c-brand:${p.brand};--c-accent:${p.accent};`;

  const style =
    `svg{${palette(appearance === 'dark' ? dark : light)}}` +
    (appearance === 'system'
      ? `@media (prefers-color-scheme:dark){svg{${palette(dark)}}}`
      : '');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300" role="img" aria-label="${escapeXml(title)}">
  <style>${style}</style>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0%" stop-color="var(--c-top)"/>
      <stop offset="100%" stop-color="var(--c-bottom)"/>
    </linearGradient>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M20 0H0V20" fill="none" stroke="var(--c-grid)" stroke-width="1" opacity="0.55"/>
    </pattern>
  </defs>
  <rect width="400" height="300" fill="url(#bg)"/>
  <rect width="400" height="300" fill="url(#grid)"/>
  <!-- Os glifos são desenhados em torno de y=134; sem o rótulo de texto embaixo,
       este deslocamento recentra a forma na altura total da capa. -->
  <g transform="translate(0, 16)">${texture}</g>
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
