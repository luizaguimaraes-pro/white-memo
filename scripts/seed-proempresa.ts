import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.join(__dirname, '../.env'), override: true });

import prisma from '../src/lib/db';
import { MediaType, PublishStatus, DatePrecision } from '../src/generated/prisma';

async function main() {
  console.log('🌱 Semeando acervo institucional da Pró-Empresa...');

  // Criar ou obter usuário administrador
  let admin = await prisma.user.findFirst({ where: { email: 'admin@whitememo.local' } });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: 'admin@whitememo.local',
        name: 'Administrador Pró-Empresa',
        role: 'ADMIN',
        active: true,
        passwordHash: '$2b$10$abcdefghijklmnopqrstuv1234567890abcdefghijklmnopqrstuv',
      },
    });
  }

  // Grupos
  const g1 = await prisma.group.upsert({
    where: { slug: 'historia-e-trajetoria' },
    update: {},
    create: {
      name: 'História & Trajetória',
      slug: 'historia-e-trajetoria',
      description: 'Marcos de fundação, crescimento, cultura corporativa e evolução das sedes da Pró-Empresa.',
      eyebrow: 'MEMÓRIA CORPORATIVA',
      position: 1,
    },
  });

  const g2 = await prisma.group.upsert({
    where: { slug: 'publicacoes-e-projetos' },
    update: {},
    create: {
      name: 'Publicações & Projetos',
      slug: 'publicacoes-e-projetos',
      description: 'Whitepapers, artigos de engenharia de software, patentes e registros de projetos emblemáticos.',
      eyebrow: 'TECNOLOGIA & INOVAÇÃO',
      position: 2,
    },
  });

  // Coleções
  const c1 = await prisma.collection.upsert({
    where: { slug: 'marcos-historicos' },
    update: {},
    create: {
      title: 'Marcos Históricos da Empresa',
      slug: 'marcos-historicos',
      description: 'Documentos e fotografias dos momentos que definiram a história e os grandes contratos da Pró-Empresa.',
      eyebrow: 'FUNDAÇÃO & EXPANSÃO',
      groupId: g1.id,
      position: 1,
    },
  });

  const c2 = await prisma.collection.upsert({
    where: { slug: 'whitepapers-e-arquitetura' },
    update: {},
    create: {
      title: 'Whitepapers de Arquitetura & Inovação',
      slug: 'whitepapers-e-arquitetura',
      description: 'Artigos técnicos e especificações arquiteturais desenvolvidas pelo time de engenharia da Pró-Empresa.',
      eyebrow: 'PUBLICAÇÕES TÉCNICAS',
      groupId: g2.id,
      position: 1,
    },
  });

  // Itens
  await prisma.item.upsert({
    where: { slug: 'certidao-fundacao-proempresa' },
    update: {},
    create: {
      title: 'Ata de Fundação e Registro Societário da Pró-Empresa',
      slug: 'certidao-fundacao-proempresa',
      description: 'Documento constitutivo oficial marcando o início das operações de consultoria e tecnologia.',
      type: MediaType.DOCUMENTO,
      datePrecision: DatePrecision.ANO,
      dateStart: new Date(2011, 0, 1),
      status: PublishStatus.PUBLICADO,
      publishedAt: new Date(),
      collections: {
        create: {
          collectionId: c1.id,
          position: 1,
        },
      },
    },
  });

  await prisma.item.upsert({
    where: { slug: 'whitepaper-arquitetura-whitememo-2026' },
    update: {},
    create: {
      title: 'Whitepaper: Arquitetura Desacoplada e On-Premise do White Memo (2026)',
      slug: 'whitepaper-arquitetura-whitememo-2026',
      description: 'Especificação técnica do sistema de gestão de acervos digitais de alta segurança e conformidade arquivística.',
      type: MediaType.DOCUMENTO,
      datePrecision: DatePrecision.ANO,
      dateStart: new Date(2026, 0, 1),
      status: PublishStatus.PUBLICADO,
      publishedAt: new Date(),
      collections: {
        create: {
          collectionId: c2.id,
          position: 1,
        },
      },
    },
  });

  console.log('✅ Acervo da Pró-Empresa semeado com sucesso!');
}

main()
  .catch((e) => {
    console.error('Erro ao semear acervo da Pró-Empresa:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
