/**
 * Seed de conteúdo, escopado pelo cliente ativo (MEMORIA_CLIENT).
 *
 * Uma instalação atende um cliente e tem o próprio banco. Semear os dois
 * acervos juntos faria a home de um exibir as coleções do outro — exatamente
 * o vazamento de marca que o produto existe para impedir. Então o seed limpa o
 * acervo e recria apenas a taxonomia do cliente selecionado, reproduzindo em
 * desenvolvimento a mesma separação que existe em produção.
 *
 *   MEMORIA_CLIENT=fundacao-demo npm run db:seed
 *   MEMORIA_CLIENT=arquivo-demo  npm run db:seed
 */
import 'dotenv/config';
import argon2 from 'argon2';
import { PrismaClient, MediaType, PublishStatus, Role, DatePrecision } from '../src/generated/prisma';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

/*
 * O seed não grava capa nem arquivo de mídia.
 *
 * Isso não é economia: é o estado real de uma implantação recém-entregue. Entre
 * assinar o contrato e concluir a digitalização passam meses, e a plataforma
 * precisa estar apresentável nesse intervalo. A arte de capa é gerada na
 * renderização, a partir do tema — gravá-la no banco congelaria a marca antiga
 * dentro dos dados e um rebranding obrigaria a reescrever o acervo inteiro.
 */

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

interface ItemSeed {
  slug: string;
  title: string;
  description: string;
  type: MediaType;
  datePrecision?: DatePrecision;
  dateStart?: string;
  dateEnd?: string;
  rights?: string;
  locationState?: string;
  locationCity?: string;
  people?: string[];
  event?: string;
}

interface CollectionSeed {
  slug: string;
  title: string;
  eyebrow?: string;
  description: string;
  featured?: boolean;
  referenceDate?: string;
  items: ItemSeed[];
}

interface GroupSeed {
  slug: string;
  name: string;
  description: string;
  eyebrow?: string;
  featured?: boolean;
  collections: CollectionSeed[];
}

// ─── Cliente: Fundação Exemplo (demonstração) ────────────────────────────
//
// Conteúdo fictício, criado apenas para a plataforma ter acervo em
// desenvolvimento e em apresentação comercial. Nenhuma instituição real é
// representada. Ao implantar, substitua pelo acervo do cliente.

const fundacaoGroups: GroupSeed[] = [
  {
    slug: 'assembleias',
    name: 'Assembleias Gerais',
    eyebrow: 'INSTÂNCIA',
    featured: true,
    description:
      'Atas, resoluções, teses e registros fotográficos das assembleias gerais da instituição.',
    collections: [
      {
        slug: 'assembleia-geral-2022',
        title: 'XV Assembleia Geral — Revisão Estatutária',
        eyebrow: 'INSTÂNCIA',
        featured: true,
        referenceDate: '2022-04-28',
        description:
          'Reuniu representantes de todas as regionais em grupos temáticos sobre governança, sustentabilidade financeira, programas sociais e transparência. Também elegeu o conselho deliberativo e a diretoria executiva.',
        items: [
          {
            slug: 'assembleia-2022-caderno-de-teses',
            title: 'Caderno de teses da XV Assembleia',
            description: 'Compilação das teses submetidas aos grupos temáticos.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.MES,
            dateStart: '2022-04-28',
          },
          {
            slug: 'assembleia-2022-abertura',
            title: 'Sessão de abertura da XV Assembleia',
            description: 'Registro fotográfico da mesa de abertura.',
            type: MediaType.IMAGEM,
            datePrecision: DatePrecision.DIA,
            dateStart: '2022-04-28',
            rights: 'Uso permitido com atribuição à instituição.',
            locationState: 'DF',
            locationCity: 'Brasília',
            event: 'XV Assembleia Geral',
            people: ['Maria Andrade', 'Joaquim Ferreira'],
          },
          {
            slug: 'assembleia-2022-resolucao-final',
            title: 'Resolução final da revisão estatutária',
            description: 'Texto aprovado ao final dos trabalhos, consolidando as contribuições temáticas.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.DIA,
            dateStart: '2022-04-30',
          },
        ],
      },
      {
        slug: 'assembleia-geral-2018',
        title: 'XIV Assembleia Geral',
        eyebrow: 'INSTÂNCIA',
        referenceDate: '2018-03-01',
        description: 'Encontro de março de 2018, com balanço de gestão e debate sobre novos programas.',
        items: [
          {
            slug: 'assembleia-2018-registro-audiovisual',
            title: 'Registro audiovisual da XIV Assembleia',
            description: 'Compilado das sessões plenárias e homenagens.',
            type: MediaType.VIDEO,
            datePrecision: DatePrecision.MES,
            dateStart: '2018-03-02',
          },
          {
            slug: 'assembleia-2018-homenagens',
            title: 'Homenagens da XIV Assembleia',
            description: 'Fotografias da sessão de homenagens a pesquisadores e colaboradores.',
            type: MediaType.IMAGEM,
            datePrecision: DatePrecision.PERIODO,
            dateStart: '2018-03-01',
            dateEnd: '2018-03-03',
          },
        ],
      },
      {
        slug: 'atas-e-deliberacoes',
        title: 'Atas e deliberações',
        eyebrow: 'INSTÂNCIA',
        referenceDate: '2014-06-29',
        description: 'Série de atas das assembleias ordinárias e extraordinárias.',
        items: [
          {
            slug: 'ata-assembleia-2014',
            title: 'Ata da XIII Assembleia Geral',
            description: 'Registro oficial dos trabalhos e deliberações.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.DIA,
            dateStart: '2014-06-29',
          },
          {
            slug: 'resolucoes-assembleia-2011',
            title: 'Resoluções da XII Assembleia Geral',
            description: 'Deliberações voltadas ao fortalecimento da estrutura administrativa.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.MES,
            dateStart: '2011-12-03',
          },
        ],
      },
    ],
  },
  {
    slug: 'acervo-historico',
    name: 'Acervo Histórico',
    eyebrow: 'ACERVO HISTÓRICO',
    featured: true,
    description: 'Fontes primárias sobre a fundação e os primeiros anos da instituição.',
    collections: [
      {
        slug: 'fundacao-da-instituicao',
        title: 'Fundação da instituição',
        eyebrow: 'COLEÇÃO HISTÓRICA',
        featured: true,
        referenceDate: '1947-08-06',
        description:
          'Reúne as fontes primárias sobre a origem da instituição: estatuto de fundação, atas das primeiras reuniões e registros do grupo de trabalho que antecedeu a criação formal.',
        items: [
          {
            slug: 'manifesto-de-intencoes',
            title: 'Manifesto de intenções',
            description: 'Documento de princípios do grupo que antecedeu a fundação.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.ANO,
            dateStart: '1945-01-01',
          },
          {
            slug: 'ata-de-fundacao',
            title: 'Ata de fundação',
            description: 'Registro da assembleia de fundação da instituição.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.DIA,
            dateStart: '1947-08-06',
          },
          {
            slug: 'primeiro-estatuto',
            title: 'Primeiro estatuto',
            description: 'Texto estatutário inicial, com as finalidades e a estrutura de governança.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.ANO,
            dateStart: '1947-01-01',
          },
          {
            slug: 'registro-fotografico-fundacao',
            title: 'Registro fotográfico da assembleia de fundação',
            description: 'Imagem da assembleia realizada em 1947.',
            type: MediaType.IMAGEM,
            datePrecision: DatePrecision.ANO,
            dateStart: '1947-01-01',
          },
        ],
      },
      {
        slug: 'programa-de-modernizacao',
        title: 'Programa de modernização',
        eyebrow: 'PROCESSO INSTITUCIONAL',
        referenceDate: '2021-01-01',
        description: 'Documentos do processo de atualização programática e reestruturação interna.',
        items: [
          {
            slug: 'modernizacao-documento-base',
            title: 'Documento-base do programa de modernização',
            description: 'Texto submetido às instâncias para consulta e emenda.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.ANO,
            dateStart: '2021-01-01',
          },
          {
            slug: 'modernizacao-seminario-audio',
            title: 'Seminário preparatório — registro em áudio',
            description: 'Debate sobre governança e sustentabilidade financeira.',
            type: MediaType.AUDIO,
            datePrecision: DatePrecision.ANO,
            dateStart: '2021-01-01',
          },
        ],
      },
    ],
  },
  {
    slug: 'publicacoes',
    name: 'Publicações',
    eyebrow: 'PUBLICAÇÃO',
    featured: true,
    description: 'Livros, cadernos de pesquisa e periódicos editados pela instituição.',
    collections: [
      {
        slug: 'cadernos-de-pesquisa',
        title: 'Cadernos de pesquisa',
        eyebrow: 'PUBLICAÇÃO',
        featured: true,
        description: 'Série periódica com resultados de pesquisas apoiadas pela instituição.',
        items: [
          {
            slug: 'caderno-de-pesquisa-01',
            title: 'Caderno de pesquisa nº 1',
            description: 'Primeiro volume da série, com quatro artigos e uma resenha.',
            type: MediaType.LIVRO,
            locationState: 'SP',
            locationCity: 'São Paulo',
            datePrecision: DatePrecision.ANO,
            dateStart: '2015-01-01',
          },
          {
            slug: 'caderno-de-pesquisa-02',
            title: 'Caderno de pesquisa nº 2',
            description: 'Volume dedicado a estudos sobre memória institucional.',
            type: MediaType.LIVRO,
            datePrecision: DatePrecision.ANO,
            dateStart: '2017-01-01',
          },
        ],
      },
    ],
  },
  {
    slug: 'personalidades',
    name: 'Personalidades',
    eyebrow: 'BIOGRAFIAS',
    description: 'Trajetórias de pessoas que participaram da história da instituição.',
    collections: [
      {
        slug: 'verbetes-biograficos',
        title: 'Verbetes biográficos',
        eyebrow: 'BIOGRAFIAS',
        description: 'Fichas biográficas com fontes documentais associadas.',
        items: [
          {
            slug: 'verbete-primeiro-presidente',
            title: 'Verbete biográfico — primeiro presidente',
            description: 'Trajetória e produção intelectual do primeiro presidente da instituição.',
            type: MediaType.DOCUMENTO,
            people: ['Maria Andrade'],
            datePrecision: DatePrecision.PERIODO,
            dateStart: '1880-01-01',
            dateEnd: '1964-12-31',
          },
          {
            slug: 'galeria-de-presidentes',
            title: 'Galeria de presidentes',
            description: 'Retratos oficiais em ordem cronológica de mandato.',
            type: MediaType.IMAGEM,
            datePrecision: DatePrecision.PERIODO,
            dateStart: '1947-01-01',
            dateEnd: '2022-12-31',
          },
        ],
      },
    ],
  },
];


// ─── Cliente: Arquivo Público Estadual (demonstração) ────────────────────

const arquivoGroups: GroupSeed[] = [
  {
    slug: 'fundos',
    name: 'Fundos Documentais',
    eyebrow: 'FUNDO',
    featured: true,
    description: 'Conjuntos documentais organizados por entidade produtora, conforme a NOBRADE.',
    collections: [
      {
        slug: 'fundo-secretaria-de-obras',
        title: 'Fundo Secretaria de Obras Públicas',
        eyebrow: 'FUNDO',
        featured: true,
        referenceDate: '1892-01-01',
        description:
          'Documentação produzida pela Secretaria de Obras Públicas entre 1892 e 1974: projetos, plantas, memoriais descritivos e correspondência administrativa relativos a obras viárias, edificações públicas e saneamento.',
        items: [
          {
            slug: 'projeto-ponte-metalica-1911',
            title: 'Projeto da ponte metálica sobre o rio — 1911',
            description: 'Prancha técnica com memorial descritivo anexo.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.ANO,
            dateStart: '1911-01-01',
          },
          {
            slug: 'correspondencia-administrativa-1923',
            title: 'Correspondência administrativa — 1923',
            description: 'Ofícios expedidos pela diretoria técnica.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.ANO,
            dateStart: '1923-01-01',
          },
        ],
      },
      {
        slug: 'fundo-junta-comercial',
        title: 'Fundo Junta Comercial',
        eyebrow: 'FUNDO',
        referenceDate: '1905-01-01',
        description: 'Registros de firmas e sociedades comerciais do início do século XX.',
        items: [
          {
            slug: 'livro-registro-firmas-1905',
            title: 'Livro de registro de firmas — 1905',
            description: 'Livro encadernado com 240 folhas, digitalizado integralmente.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.ANO,
            dateStart: '1905-01-01',
          },
        ],
      },
    ],
  },
  {
    slug: 'cartografia',
    name: 'Cartografia',
    eyebrow: 'COLEÇÃO',
    featured: true,
    description: 'Plantas, mapas e cartas topográficas sob custódia do arquivo.',
    collections: [
      {
        slug: 'plantas-urbanas',
        title: 'Plantas urbanas',
        eyebrow: 'COLEÇÃO',
        featured: true,
        description: 'Levantamentos cadastrais e plantas de expansão urbana.',
        items: [
          {
            slug: 'planta-cadastral-1938',
            title: 'Planta cadastral da capital — 1938',
            description: 'Levantamento em quatro folhas, escala 1:5.000.',
            type: MediaType.IMAGEM,
            datePrecision: DatePrecision.ANO,
            dateStart: '1938-01-01',
          },
        ],
      },
    ],
  },
  {
    slug: 'series',
    name: 'Séries Documentais',
    eyebrow: 'SÉRIE',
    description: 'Sequências documentais organizadas por função administrativa.',
    collections: [
      {
        slug: 'serie-atos-normativos',
        title: 'Série Atos Normativos',
        eyebrow: 'SÉRIE',
        description: 'Decretos, portarias e resoluções publicadas no diário oficial.',
        items: [
          {
            slug: 'decretos-1950-1959',
            title: 'Decretos estaduais — 1950 a 1959',
            description: 'Compilação decenal com índice onomástico.',
            type: MediaType.DOCUMENTO,
            datePrecision: DatePrecision.PERIODO,
            dateStart: '1950-01-01',
            dateEnd: '1959-12-31',
          },
        ],
      },
    ],
  },
];

async function seedGroups(groups: GroupSeed[]) {
  for (const [groupIndex, group] of groups.entries()) {
    const createdGroup = await prisma.group.upsert({
      where: { slug: group.slug },
      update: {},
      create: {
        slug: group.slug,
        name: group.name,
        description: group.description,
        eyebrow: group.eyebrow,
        featured: group.featured ?? false,
        position: groupIndex,
      },
    });

    for (const [collectionIndex, collection] of group.collections.entries()) {
      const createdCollection = await prisma.collection.upsert({
        where: { slug: collection.slug },
        update: {},
        create: {
          slug: collection.slug,
          title: collection.title,
          description: collection.description,
          eyebrow: collection.eyebrow,
          featured: collection.featured ?? false,
          position: collectionIndex,
          referenceDate: collection.referenceDate ? new Date(collection.referenceDate) : null,
          status: PublishStatus.PUBLICADO,
          publishedAt: new Date(),
          groupId: createdGroup.id,
        },
      });

      for (const [itemIndex, item] of collection.items.entries()) {
        const event = item.event
          ? await prisma.event.upsert({
              where: { slug: slugify(item.event) },
              update: {},
              create: { slug: slugify(item.event), name: item.event },
            })
          : null;

        const created = await prisma.item.upsert({
          where: { slug: item.slug },
          update: {},
          create: {
            slug: item.slug,
            title: item.title,
            description: item.description,
            type: item.type,
            datePrecision: item.datePrecision ?? null,
            dateStart: item.dateStart ? new Date(item.dateStart) : null,
            dateEnd: item.dateEnd ? new Date(item.dateEnd) : null,
            rights: item.rights,
            locationState: item.locationState,
            locationCity: item.locationCity,
            eventId: event?.id ?? null,
            status: PublishStatus.PUBLICADO,
            publishedAt: new Date(),
            searchText: [...(item.people ?? []), item.event, item.locationCity, item.locationState]
              .filter(Boolean)
              .join(' '),
          },
        });

        await prisma.collectionOnItem.upsert({
          where: { itemId_collectionId: { itemId: created.id, collectionId: createdCollection.id } },
          update: {},
          create: { itemId: created.id, collectionId: createdCollection.id, position: itemIndex },
        });

        for (const name of item.people ?? []) {
          const person = await prisma.person.upsert({
            where: { slug: slugify(name) },
            update: {},
            create: { slug: slugify(name), name },
          });
          await prisma.personOnItem.upsert({
            where: { itemId_personId: { itemId: created.id, personId: person.id } },
            update: {},
            create: { itemId: created.id, personId: person.id },
          });
        }

      }
    }
  }
}

const DATASETS: Record<string, GroupSeed[]> = {
  'fundacao-demo': fundacaoGroups,
  'arquivo-demo': arquivoGroups,
};

async function main() {
  const client = process.env.MEMORIA_CLIENT?.trim() || 'fundacao-demo';
  const dataset = DATASETS[client];
  if (!dataset) {
    throw new Error(
      `MEMORIA_CLIENT="${client}" não tem conjunto de dados. Disponíveis: ${Object.keys(DATASETS).join(', ')}.`,
    );
  }

  // Limpa apenas o acervo — usuários e auditoria sobrevivem ao reseed.
  await prisma.mediaFile.deleteMany();
  await prisma.tagOnItem.deleteMany();
  await prisma.personOnItem.deleteMany();
  await prisma.collectionOnItem.deleteMany();
  await prisma.item.deleteMany();
  await prisma.person.deleteMany();
  await prisma.event.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.group.deleteMany();

  await seedGroups(dataset);

  await prisma.user.upsert({
    where: { email: 'admin@memo.local' },
    update: {},
    create: {
      email: 'admin@memo.local',
      name: 'Administrador',
      passwordHash: await argon2.hash('memo-admin', {
        type: argon2.argon2id,
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 1,
      }),
      role: Role.ADMIN,
    },
  });

  const [groups, collections, items] = await Promise.all([
    prisma.group.count(),
    prisma.collection.count(),
    prisma.item.count(),
  ]);
  console.log(`Seed concluído para "${client}": ${groups} grupos, ${collections} coleções, ${items} itens.`);
  console.log('Acesso de curadoria: admin@memo.local / memo-admin');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
