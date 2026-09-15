import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.join(__dirname, '../.env'), override: true });

import prisma from '../src/lib/db';
import type { MemoriaConfig } from '../src/lib/brand/contract';

const PROEMPRESA_CONFIG: MemoriaConfig = {
  institution: {
    name: 'Centro de Memória & Acervo Histórico',
    shortName: 'Centro de Memória Pró-Empresa',
    organization: 'Pró-Empresa Tecnologia',
    legalName: 'Pró-Empresa Tecnologia & Inovação Ltda.',
    tagline: 'Preservando a trajetória da engenharia de software e transformação digital.',
    description:
      'Acervo institucional, projetos de inovação, publicações técnicas e memória corporativa da Pró-Empresa Tecnologia.',
    url: 'http://localhost:3001',
    locale: 'pt-BR',
  },

  skin: 'institucional-moderno',
  appearance: 'light',

  brand: {
    primary: '#0F172A',
    secondary: '#2563EB',
    neutralTint: 'cool',
    headerStyle: 'clean',
  },

  typography: {
    display: 'Inter',
    displayKind: 'sans',
    body: 'Inter',
    bodyKind: 'sans',
    scale: 'default',
    baseSize: 16,
    stylesheet:
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
  },

  form: {
    radius: 'soft',
    density: 'comfortable',
    elevation: 'flat',
    borderWeight: 'hairline',
  },

  motion: 'subtle',

  navigation: [
    { label: 'História & Trajetória', href: '/g/historia-e-trajetoria' },
    { label: 'Publicações & Projetos', href: '/g/publicacoes-e-projetos' },
  ],

  home: [
    {
      type: 'hero',
      title: 'Centro de Memória & Acervo Histórico',
      subtitle: 'Preservando a trajetória da engenharia de software e transformação digital.',
    },
    { type: 'search', placeholder: 'Pesquise por projetos, documentos, marcos ou anos…' },
    {
      type: 'intro',
      title: 'Memória Corporativa & Inovação',
      body: 'Registros históricos de evolução tecnológica, produtos e marcos que constroem a história da Pró-Empresa.',
    },
    { type: 'featured-collections', title: 'Destaques do Acervo', limit: 6 },
    { type: 'recent-items', title: 'Adicionados Recentemente', limit: 8 },
  ],

  ai: {
    enabled: false,
    assistantName: 'Assistente Pró-Empresa',
    greeting: 'Olá! Posso ajudar você a navegar pela história e documentos da Pró-Empresa.',
    scope: 'Acervo institucional da Pró-Empresa.',
    tone: 'Formal, corporativo e prestativo.',
  },

  contact: {
    email: 'contato@proempresa.com.br',
    phone: '(61) 3040-5000',
    website: 'https://www.proempresa.com.br/',
  },

  features: {
    publicRegistration: false,
    downloads: true,
    semanticSearch: false,
    poweredBy: true,
  },
};

async function main() {
  console.log('🏛️  Configurando identidade institucional da Pró-Empresa (tenant_config)...');

  await prisma.systemSetting.upsert({
    where: { key: 'tenant_config' },
    update: { value: PROEMPRESA_CONFIG as any },
    create: { key: 'tenant_config', value: PROEMPRESA_CONFIG as any },
  });

  console.log('✅ tenant_config da Pró-Empresa salvo com sucesso no banco de dados!');
}

main()
  .catch((e) => {
    console.error('Erro ao configurar tenant:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
