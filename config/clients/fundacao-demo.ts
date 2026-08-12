/**
 * Cliente de demonstração: fundação de memória (fictício).
 *
 * Este é o cliente padrão do repositório e existe só para a plataforma ter o
 * que mostrar em desenvolvimento e em apresentação comercial. Nenhuma
 * instituição real é representada aqui — todos os nomes usam "Exemplo" e
 * domínios reservados de propósito.
 *
 * Ao implantar para um cliente de verdade, copie este arquivo, renomeie e
 * registre em `config/index.ts`. Não edite este — ele é a referência do que a
 * configuração precisa cobrir.
 */
import type { MemoriaConfig } from '@/lib/brand/contract';
import { skinOf } from '@/lib/brand/skins';

const skin = skinOf('museu-contemporaneo');

export const fundacaoDemo: MemoriaConfig = {
  institution: {
    name: 'Centro de Memória Institucional',
    shortName: 'Centro de Memória',
    organization: 'Fundação Exemplo',
    legalName: 'Fundação Exemplo',
    tagline: 'Documentos, imagens e registros que preservam a trajetória da instituição.',
    description:
      'O Centro de Memória Institucional reúne documentos, fotografias, publicações e registros audiovisuais que contam a história da instituição e das pessoas que a construíram. Organizado para facilitar o acesso público e a pesquisa.',
    url: 'https://memoria.exemplo.org.br',
    locale: 'pt-BR',
  },

  skin: skin.id,

  // Identidade clara, sempre. Trocar para 'system' devolve a decisão ao
  // navegador do visitante; 'dark' força o tema escuro.
  appearance: 'light',

  brand: {
    primary: '#6366F1', // Indigo vibrante
    secondary: '#EC4899', // Pink neon
    // Neutros com uma pitada de azul: cinza puro ao lado de azul saturado
    // parece sujo, e o branco frio é o que dá a sensação de superfície limpa.
    neutralTint: 'cool',
  },

  typography: {
    ...skin.typography,
    stylesheet:
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
  },

  form: { ...skin.form, radius: 'round', elevation: 'layered' },
  motion: skin.motion,

  // Taxonomia — aponta para grupos e coleções do banco, nunca para rotas fixas.
  navigation: [
    { label: 'Acervo Histórico', href: '/g/acervo-historico' },
    {
      label: 'Assembleias',
      href: '/g/assembleias',
      children: [
        { label: 'Assembleias Gerais', href: '/g/assembleias' },
        { label: 'Atas e deliberações', href: '/c/atas-e-deliberacoes' },
      ],
    },
    { label: 'Publicações', href: '/g/publicacoes' },
    { label: 'Personalidades', href: '/g/personalidades' },
    { label: 'Vídeos', href: '/busca?tipo=VIDEO' },
  ],

  home: [
    {
      type: 'hero',
      title: 'Centro de Memória',
      subtitle: 'Documentos, imagens e registros que preservam a trajetória da instituição.',
    },
    {
      type: 'intro',
      body:
        'Este acervo reúne fontes primárias sobre a fundação, as assembleias e as publicações da instituição, além de registros audiovisuais e verbetes biográficos das pessoas que participaram de sua história.',
    },
    { type: 'search', placeholder: 'Buscar no acervo…' },
    { type: 'featured-collections', title: 'Destaques', limit: 6 },
    { type: 'group-showcase', title: 'Assembleias Gerais', groupSlug: 'assembleias', limit: 6 },
    { type: 'recent-items', title: 'Adicionados recentemente', limit: 8 },
  ],


  ai: {
    enabled: true,
    assistantName: 'Assistente do Acervo',
    greeting: 'Olá. Posso ajudar a encontrar documentos, imagens e registros do acervo.',
    scope:
      'Acervo do Centro de Memória Institucional: história da fundação, assembleias, publicações e personalidades.',
    tone: 'Formal, preciso e cordial. Sempre cita as fontes do acervo utilizadas.',
  },

  contact: {
    email: 'contato@exemplo.org.br',
    phone: '(00) 0000-0000',
  },

  features: {
    publicRegistration: true,
    downloads: true,
    semanticSearch: true,
    poweredBy: true,
  },
};
