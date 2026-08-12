/**
 * TEMPLATE DE CLIENTE — copie este arquivo para abrir uma implantação.
 *
 *   cp config/clients/template.ts config/clients/meu-cliente.ts
 *   # renomeie a constante exportada e registre em config/index.ts
 *   MEMORIA_CLIENT=meu-cliente npm run dev
 *
 * O que é customizável aqui: identidade (marca, tipografia, forma), navegação
 * e A HOME INTEIRA — ordem, composição e conteúdo das seções.
 *
 * O que NÃO se customiza por cliente, de propósito: as páginas de coleção
 * (`/c/[slug]`), grupo (`/g/[slug]`), item (`/item/[slug]`) e busca. Elas
 * seguem o padrão do produto para todos, e é isso que permite corrigir e
 * evoluir o acervo uma vez só, para toda a base instalada. O que muda nelas é
 * o tema — que já vem daqui — e o conteúdo, que vem do banco.
 *
 * Regra que sustenta o white label: nomes de coleções e grupos citados abaixo
 * são SLUGS DO BANCO deste cliente. Se o slug não existir, a seção some em
 * silêncio em vez de quebrar a home — então cadastre a taxonomia antes de
 * apontar para ela.
 */
import type { MemoriaConfig } from '@/lib/brand/contract';
import { skinOf } from '@/lib/brand/skins';

/**
 * A skin decide estrutura, não só cor: cabeçalho em faixa institucional,
 * hero de banner, cartões em grade. Troque por 'arquivo-publico',
 * 'museu-contemporaneo', 'institucional-moderno', 'acervo-academico' ou
 * 'memoria-empresarial' — cada uma reorganiza o layout.
 */
const skin = skinOf('fundacao-memoria');

export const template: MemoriaConfig = {
  institution: {
    name: 'Centro de Memória',
    shortName: 'Centro de Memória',
    organization: 'Instituição Exemplo',
    legalName: 'Instituição Exemplo',
    tagline: 'Documentos, imagens e registros que preservam nossa trajetória.',
    description:
      'Acervo histórico da instituição: documentos, fotografias, publicações e registros audiovisuais organizados para acesso público e pesquisa.',
    url: 'https://memoria.exemplo.org.br',
    locale: 'pt-BR',
  },

  skin: skin.id,

  // Identidade aprovada no claro deve aparecer no claro. 'system' devolve a
  // decisão ao navegador do visitante; 'dark' força o tema escuro.
  appearance: 'light',

  brand: {
    // Única cor obrigatória. A escala 50–950, os estados de hover e os
    // contrastes são derivados daqui — não informe tons à mão.
    primary: '#B3121F',
    neutralTint: 'warm',
    // Sem logo, o sistema compõe um lockup tipográfico com a fonte e a cor do
    // cliente. Nenhuma implantação começa com espaço vazio.
    // logo: { header: { src: '/logo.png', alt: 'Instituição Exemplo', width: 200, height: 50 } },
  },

  typography: {
    ...skin.typography,
    stylesheet:
      'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap',
  },

  form: skin.form,
  motion: skin.motion,

  /**
   * Como a instituição chama as próprias coisas — no site e no painel da
   * curadoria. Opcional: sem esta seção vale o padrão (Grupo, Coleção, Item,
   * Personalidade, Acervo), que serve a fundação e centro de memória.
   *
   * Sobrescreva quando o cliente tiver vocabulário próprio. Arquivo público
   * costuma usar Fundo e Série (ver `arquivo-demo.ts`); museu, Exposição e
   * Obra. Só o rótulo muda — rota, tabela e modelo continuam os mesmos.
   *
   * O `gender` é obrigatório porque o sistema monta frases: sem ele, um
   * cliente que troca "Coleção" por "Fundo" lê "Fundo salva" ao gravar.
   *
   *   vocabulary: {
   *     group:      { one: 'Fundo',     many: 'Fundos',     gender: 'm' },
   *     collection: { one: 'Série',     many: 'Séries',     gender: 'f' },
   *     item:       { one: 'Documento', many: 'Documentos', gender: 'm' },
   *   },
   */

  /**
   * Navegação. Aponta para taxonomia do banco (`/g/`, `/c/`), para a busca
   * filtrada ou para uma âncora da home (`#videos` — ver `id` nas seções).
   */
  navigation: [
    { label: 'Galeria', href: '/g/galeria' },
    {
      label: 'Eventos',
      href: '/g/eventos',
      children: [
        { label: 'Encontros nacionais', href: '/g/eventos' },
        { label: 'Assembleias', href: '/c/assembleias' },
      ],
    },
    {
      label: 'História',
      href: '/g/historia',
      children: [
        { label: 'Fundação', href: '/c/fundacao' },
        { label: 'Personalidades', href: '/g/personalidades' },
      ],
    },
    { label: 'Vídeos', href: '/#videos' },
    { label: 'Publicações', href: '/g/publicacoes' },
  ],

  /**
   * ─── A HOME ────────────────────────────────────────────────────────────
   *
   * Lista ordenada de seções: a ordem do array é a ordem da página. Remova,
   * duplique e reordene à vontade — cada entrada é independente.
   *
   * Campos comuns a qualquer seção:
   *   id     — vira âncora (#id) para a navegação apontar
   *   tone   — 'muted' põe a faixa sobre a superfície rebaixada do tema
   *   align  — 'center' centraliza o cabeçalho da seção
   */
  home: [
    /* Banner institucional: a peça que a comunicação troca por campanha.
       Fica na configuração porque não é acervo — é divulgação com data para
       sair. Sem `image` válida, remova a seção. */
    // {
    //   type: 'banner',
    //   image: { src: '/banner-home.png', alt: 'Campanha institucional', width: 1920, height: 480 },
    //   href: '/c/campanha-atual',
    // },

    /* Texto de abertura — quem é a instituição e o que o visitante encontra. */
    {
      type: 'intro',
      body:
        'Este Centro de Memória reúne registros históricos, imagens, vídeos e publicações que contam a trajetória da instituição e das pessoas que a construíram. Organizado para facilitar o acesso público e a pesquisa.',
    },

    /* Busca em destaque. Num arquivo público, suba esta seção para o topo. */
    { type: 'search', placeholder: 'Pesquise por títulos, datas, locais…' },

    /* Destaques com destino livre: cada cartão pode levar a um grupo, a uma
       coleção, a uma busca filtrada ou a um site externo. É a seção que abre
       o acervo para quem chega sem saber o que procurar. */
    {
      type: 'highlights',
      id: 'destaques',
      title: 'Destaques',
      align: 'center',
      columns: 4,
      cards: [
        {
          title: 'Galeria de presidentes',
          description: 'Registro cronológico das lideranças da instituição.',
          href: '/g/galeria',
          // image: { src: '/destaques/galeria.jpg', alt: '' },
        },
        {
          title: 'Encontros nacionais',
          description: 'Documentos, resoluções e imagens dos encontros.',
          href: '/g/eventos',
        },
        {
          title: 'História',
          description: 'Fundação, marcos e documentos constitutivos.',
          href: '/g/historia',
        },
        {
          title: 'Personalidades',
          description: 'Verbetes biográficos de quem construiu esta história.',
          href: '/g/personalidades',
        },
      ],
    },

    /* Vitrine de um grupo em carrossel. `display: 'grid'` volta à grade. */
    {
      type: 'group-showcase',
      id: 'eventos',
      tone: 'muted',
      align: 'center',
      title: 'Encontros Nacionais',
      description:
        'Imagens, resoluções e diretrizes aprovadas nos encontros desde a fundação.',
      groupSlug: 'eventos',
      display: 'carousel',
      limit: 12,
    },

    /* Abertura de um bloco temático: só título. As seções seguintes o compõem. */
    { type: 'section-title', id: 'videos', title: 'Vídeos', align: 'center' },

    {
      type: 'rich-text',
      body:
        'A seção de vídeos reúne o acervo audiovisual da instituição: campanhas, programas, pronunciamentos, documentários e registros comemorativos.',
    },

    /* Uma faixa por coleção do grupo, com os itens em carrossel. É a forma de
       apresentar acervo audiovisual sem obrigar o visitante a abrir uma
       página por coleção. Repita o bloco por grupo temático. */
    {
      type: 'collection-rows',
      id: 'campanhas',
      title: 'Campanhas',
      groupSlug: 'campanhas',
      limit: 4,
      itemsPerRow: 12,
      more: { label: 'Ver todas as campanhas', href: '/g/campanhas' },
    },
    {
      type: 'collection-rows',
      id: 'programas',
      tone: 'muted',
      title: 'Programas',
      groupSlug: 'programas',
      limit: 4,
      itemsPerRow: 12,
      more: { label: 'Ver todos os programas', href: '/g/programas' },
    },

    /* Prova de vida do acervo: mostra que a curadoria segue publicando. */
    { type: 'recent-items', title: 'Adicionados recentemente', limit: 8 },
  ],

  ai: {
    enabled: false,
    assistantName: 'Assistente do Acervo',
    greeting: 'Olá. Posso ajudar a encontrar documentos, imagens e registros do acervo.',
    scope: 'Acervo do Centro de Memória: história, eventos, publicações e personalidades.',
    tone: 'Formal, preciso e cordial. Sempre cita as fontes do acervo utilizadas.',
  },

  contact: {
    email: 'contato@exemplo.org.br',
    phone: '(00) 0000-0000',
    social: [
      { label: 'Instagram', href: 'https://instagram.com/exemplo' },
      { label: 'YouTube', href: 'https://youtube.com/@exemplo' },
    ],
  },

  features: {
    publicRegistration: false,
    downloads: true,
    semanticSearch: false,
    /** Rodapé "Desenvolvido por" — removível conforme contrato. */
    poweredBy: true,
  },
};
