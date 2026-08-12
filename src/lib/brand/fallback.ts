/**
 * Configuração de fallback — o que roda numa instalação nova.
 *
 * É o conteúdo que antes vivia em `config/clients/template.ts`, agora
 * embutido no binário. Garante que o sistema sobe mesmo com o banco vazio
 * (primeira execução do container On-Premise).
 *
 * Quando o administrador preenche a tela de Aparência, a configuração
 * gravada no banco (`tenant_config`) passa a vencer — e este módulo nunca
 * mais é consultado até que a chave seja apagada.
 */
import type { MemoriaConfig } from './contract';
import { skinOf } from './skins';

const skin = skinOf('institucional-moderno');

export const FALLBACK_CONFIG: MemoriaConfig = {
  institution: {
    name: 'Centro de Memória',
    shortName: 'Centro de Memória',
    organization: 'Instituição',
    legalName: 'Instituição',
    tagline: 'Documentos, imagens e registros que preservam nossa trajetória.',
    description:
      'Acervo histórico da instituição: documentos, fotografias, publicações e registros audiovisuais organizados para acesso público e pesquisa.',
    url: 'https://memoria.exemplo.org.br',
    locale: 'pt-BR',
  },

  skin: skin.id,
  appearance: 'light',

  brand: {
    primary: '#2563EB',
    neutralTint: 'cool',
  },

  typography: {
    ...skin.typography,
    stylesheet:
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
  },

  form: skin.form,
  motion: skin.motion,

  navigation: [
    { label: 'Acervo', href: '/g/acervo' },
    { label: 'Personalidades', href: '/g/personalidades' },
  ],

  home: [
    {
      type: 'hero',
      title: 'Centro de Memória',
      subtitle: 'Documentos, imagens e registros que preservam nossa trajetória.',
    },
    { type: 'search', placeholder: 'Pesquise por títulos, datas, locais…' },
    {
      type: 'intro',
      body:
        'Este acervo reúne fontes primárias sobre a história da instituição. Organizado para facilitar o acesso público e a pesquisa.',
    },
    { type: 'featured-collections', title: 'Destaques', limit: 6 },
    { type: 'recent-items', title: 'Adicionados recentemente', limit: 8 },
  ],

  ai: {
    enabled: false,
    assistantName: 'Assistente do Acervo',
    greeting: 'Olá. Posso ajudar a encontrar documentos, imagens e registros do acervo.',
    scope: 'Acervo do Centro de Memória.',
    tone: 'Formal, preciso e cordial.',
  },

  contact: {
    email: 'contato@exemplo.org.br',
  },

  features: {
    publicRegistration: false,
    downloads: true,
    semanticSearch: false,
    poweredBy: true,
  },
};
