/**
 * Cliente de demonstração: arquivo público estadual (fictício).
 *
 * Existe para provar a tese do produto na prática: mesmo código, mesmo schema,
 * mesma navegação — e nenhum traço do cliente anterior. Se você alternar entre
 * este cliente e outro e reconhecer qualquer superfície do anterior — uma cor,
 * uma fonte, um rótulo, uma capa gerada — o white label falhou.
 *
 * Use na demonstração comercial:  MEMORIA_CLIENT=arquivo-demo npm run dev
 */
import type { MemoriaConfig } from '@/lib/brand/contract';
import { skinOf } from '@/lib/brand/skins';

const skin = skinOf('arquivo-publico');

export const arquivoDemo: MemoriaConfig = {
  institution: {
    name: 'Arquivo Público Estadual',
    shortName: 'Arquivo Público',
    organization: 'Secretaria de Cultura',
    legalName: 'Arquivo Público Estadual',
    tagline: 'Acesso à documentação permanente do Estado.',
    description:
      'Guarda, preserva e dá acesso à documentação de valor permanente produzida pela administração pública estadual, organizada segundo a NOBRADE.',
    url: 'https://arquivo.exemplo.gov.br',
    locale: 'pt-BR',
  },

  skin: skin.id,

  // Identidade clara, sempre. Trocar para 'system' devolve a decisão ao
  // navegador do visitante; 'dark' força o tema escuro.
  appearance: 'light',

  // Mesma estrutura, marca completamente diferente — verde institucional.
  brand: {
    primary: '#0F5132',
    secondary: '#8C6D1F',
    neutralTint: 'cool',
  },

  typography: {
    ...skin.typography,
    stylesheet:
      'https://fonts.googleapis.com/css2?family=Lora:wght@600;700&family=Inter:wght@400;500;600;700&display=swap',
  },

  form: skin.form,
  motion: skin.motion,

  /**
   * Vocabulário da NOBRADE, que é como este setor descreve acervo. A estrutura
   * é a mesma dos outros clientes — Grupo → Coleção → Item, `/g/` e `/c/` —
   * só o rótulo muda. É a diferença entre o arquivista reconhecer o próprio
   * ofício na tela e sentir que recebeu o sistema de uma fundação.
   */
  vocabulary: {
    group: { one: 'Fundo', many: 'Fundos', gender: 'm' },
    collection: { one: 'Série', many: 'Séries', gender: 'f' },
    item: { one: 'Documento', many: 'Documentos', gender: 'm' },
    person: { one: 'Autoridade', many: 'Autoridades', gender: 'f' },
    archive: { one: 'Acervo', many: 'Acervos', gender: 'm' },
  },

  navigation: [
    { label: 'Fundos', href: '/g/fundos' },
    { label: 'Séries Documentais', href: '/g/series' },
    { label: 'Cartografia', href: '/g/cartografia' },
    { label: 'Documentos', href: '/busca?tipo=DOCUMENTO' },
  ],

  home: [
    { type: 'hero', title: 'Arquivo Público Estadual', subtitle: 'Acesso à documentação permanente do Estado.' },
    { type: 'search', placeholder: 'Pesquisar no acervo (fundo, série, notação)…' },
    {
      type: 'intro',
      body:
        'A consulta pública segue a Norma Brasileira de Descrição Arquivística (NOBRADE). Os instrumentos de pesquisa estão organizados por fundo e série documental.',
    },
    { type: 'featured-collections', title: 'Fundos em destaque', limit: 6 },
    { type: 'recent-items', title: 'Documentos recém-descritos', limit: 10 },
  ],


  ai: {
    enabled: true,
    assistantName: 'Assistente de Pesquisa',
    greeting: 'Posso ajudar a localizar fundos, séries e documentos descritos no acervo.',
    scope: 'Documentação permanente custodiada pelo Arquivo Público Estadual.',
    tone: 'Objetivo e impessoal, como um instrumento de pesquisa. Sempre indica a notação do documento.',
  },

  contact: {
    email: 'atendimento@arquivo.exemplo.gov.br',
    phone: '(00) 0000-0000',
    address: 'Praça da República, s/n — Centro',
  },

  features: {
    publicRegistration: false,
    downloads: true,
    semanticSearch: true,
    poweredBy: true,
  },
};
