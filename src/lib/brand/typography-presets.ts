import type { TypographyConfig, TypeScale } from './contract';

export interface FontPairingPreset {
  id: string;
  name: string;
  category: 'Moderno' | 'Editorial' | 'Clássico' | 'Acadêmico' | 'Contemporâneo' | 'Corporativo';
  description: string;
  display: string;
  displayKind: 'sans' | 'serif';
  body: string;
  bodyKind: 'sans' | 'serif';
  scale: TypeScale;
  baseSize: 15 | 16 | 17;
  stylesheet: string;
  sampleBadge: string;
}

export const FONT_PAIRINGS: FontPairingPreset[] = [
  {
    id: 'moderno-tech',
    name: 'Moderno Digital',
    category: 'Moderno',
    description: 'Neutra, nítida e com máxima legibilidade em telas. Padrão de referência para produtos digitais de alta tecnologia.',
    display: 'Inter',
    displayKind: 'sans',
    body: 'Inter',
    bodyKind: 'sans',
    scale: 'default',
    baseSize: 16,
    stylesheet: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
    sampleBadge: 'SANS + SANS',
  },
  {
    id: 'editorial-historico',
    name: 'Editorial Histórico',
    category: 'Editorial',
    description: 'Imponente e clássica para títulos com acabamento refinado. Perfeita para fundações, centros de memória e biografias.',
    display: 'Playfair Display',
    displayKind: 'serif',
    body: 'Inter',
    bodyKind: 'sans',
    scale: 'editorial',
    baseSize: 17,
    stylesheet: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,400&display=swap',
    sampleBadge: 'SERIF + SANS',
  },
  {
    id: 'arquivo-publico',
    name: 'Arquivo & Memória Viva',
    category: 'Clássico',
    description: 'Serifada com calor e tradição literária, remetendo a livros, publicações e atas históricas com clareza contemporânea.',
    display: 'Lora',
    displayKind: 'serif',
    body: 'Inter',
    bodyKind: 'sans',
    scale: 'compact',
    baseSize: 15,
    stylesheet: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lora:ital,wght@0,500;0,600;0,700;1,400&display=swap',
    sampleBadge: 'LITERÁRIA',
  },
  {
    id: 'acervo-academico',
    name: 'Acervo Acadêmico & Jurídico',
    category: 'Acadêmico',
    description: 'Criada para publicações científicas, teses e pareceres. Sobriedade formal com excelente conforto visual.',
    display: 'Source Serif 4',
    displayKind: 'serif',
    body: 'Inter',
    bodyKind: 'sans',
    scale: 'default',
    baseSize: 16,
    stylesheet: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,600;0,8..60,700;1,8..60,400&display=swap',
    sampleBadge: 'HUMANISTA',
  },
  {
    id: 'museu-contemporaneo',
    name: 'Museu de Vanguarda & Design',
    category: 'Contemporâneo',
    description: 'Geometria marcante com personalidade expressiva e estética arrojada para museus de arte e projetos culturais.',
    display: 'Space Grotesk',
    displayKind: 'sans',
    body: 'Space Grotesk',
    bodyKind: 'sans',
    scale: 'editorial',
    baseSize: 16,
    stylesheet: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&display=swap',
    sampleBadge: 'GROTESCA',
  },
  {
    id: 'solene-monumental',
    name: 'Solene & Monumental',
    category: 'Clássico',
    description: 'Inspirada em inscrições romanas e edifícios históricos. Nobreza para tribunais, conselhos e entidades centenárias.',
    display: 'Cinzel',
    displayKind: 'serif',
    body: 'Inter',
    bodyKind: 'sans',
    scale: 'editorial',
    baseSize: 16,
    stylesheet: 'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap',
    sampleBadge: 'MONUMENTAL',
  },
  {
    id: 'corporativo-dinamico',
    name: 'Corporativo Dinâmico',
    category: 'Corporativo',
    description: 'Geométrica contemporânea com alta autoridade e frescor corporativo para memoriais de empresas e federações.',
    display: 'Plus Jakarta Sans',
    displayKind: 'sans',
    body: 'Inter',
    bodyKind: 'sans',
    scale: 'default',
    baseSize: 16,
    stylesheet: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap',
    sampleBadge: 'GEOMÉTRICA',
  },
  {
    id: 'humanista-editorial',
    name: 'Humanista Robusta',
    category: 'Editorial',
    description: 'Serifas sólidas e proporções abertas desenhadas para leitura densa e imersiva de relatos e documentos longos.',
    display: 'Merriweather',
    displayKind: 'serif',
    body: 'Inter',
    bodyKind: 'sans',
    scale: 'default',
    baseSize: 16,
    stylesheet: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Merriweather:ital,wght@0,400;0,700;1,300&display=swap',
    sampleBadge: 'LEITURA LONGA',
  },
];

export function findMatchingPairing(config?: Partial<TypographyConfig>): FontPairingPreset | undefined {
  if (!config) return undefined;
  return FONT_PAIRINGS.find(
    (p) => p.display === config.display && p.body === config.body
  );
}
