import 'dotenv/config';
import crypto from 'crypto';
import { prisma } from '../src/lib/db';
import { MediaType, PublishStatus, DatePrecision } from '../src/generated/prisma';

const CAPTIONS_LIST = [
  'Composição solene da mesa diretora de abertura com representantes estaduais e municipais',
  'Discurso de boas-vindas proferido pela presidência executiva aos delegados previdenciários',
  'Panorâmica do plenário central reunindo mais de 800 gestores públicos de regimes próprios',
  'Mesa de honra durante a execução do hino nacional brasileiro na abertura do congresso',
  'Debate técnico sobre governança atuarial e mitigação de riscos na previdência pública',
  'Entrega do troféu de boas práticas de gestão previdenciária aos municípios homenageados',
  'Apresentação dos indicadores de solvência e rentabilidade das carteiras de investimentos',
  'Registro dos participantes e congressistas durante o intervalo temático no foyer principal',
  'Solenidade de assinatura do termo de cooperação técnica e intercâmbio de dados cadastrais',
  'Mesa redonda: Desafios da certificação de dirigentes e conselheiros de regimes próprios',
  'Painel temático sobre inovação digital, inteligência artificial e transparência no atendimento',
  'Registro dos conselheiros deliberativos e fiscais presentes na sessão de debates',
  'Palestra magna sobre equilíbrio financeiro de longo prazo ministrada por especialista atuarial',
  'Vista lateral do plenário com auditório lotado durante a apresentação dos dados fiscais',
  'Homenagem póstuma aos pioneiros do associativismo previdenciário brasileiro',
  'Grupo de trabalho dedicado à análise de jurisprudência dos tribunais de contas',
  'Apresentação de case de sucesso na recuperação de créditos e compensação previdenciária',
  'Registro oficial dos delegados da região Norte e Nordeste presentes na conferência',
  'Conferência sobre a transição demográfica e seus impactos nas metas atuariais',
  'Participantes acompanhando a projeção dos relatórios de governança institucional',
  'Equipe técnica responsável pela curadoria, transmissão ao vivo e suporte aos participantes',
  'Registro dos delegados da região Sul e Centro-Oeste durante a sessão matutina',
  'Encerramento do painel de investimentos com sessão de perguntas e respostas da plateia',
  'Reunião técnica paralela das comissões temáticas de direito previdenciário público',
  'Apresentação dos novos manuais e diretrizes operacionais editados pela comissão',
  'Confraternização dos delegados e entrega dos certificados de participação aos palestrantes',
  'Assinatura da ata oficial de deliberações ao final da plenária deliberativa',
  'Mesa de encerramento com agradecimentos institucionais a todos os patrocinadores',
  'Registro panorâmico dos 40 anos de fundação comissionada e marcos históricos',
  'Foto oficial dos presidentes de institutos previdenciários reunidos no palco principal',
  'Estande de atendimento e esclarecimento de dúvidas sobre a plataforma digital',
  'Depoimento gravado para a memória em vídeo da instituição com decano do setor',
  'Sessão solene de premiação dos artigos científicos selecionados pela comissão acadêmica',
  'Debate sobre sustentabilidade ambiental e investimentos socialmente responsáveis (ESG)',
  'Palestrante detalhando os cálculos biométricos e expectativas de sobrevida populacional',
  'Plateia aplaudindo a aprovação unânime da carta de princípios e compromissos públicos',
  'Registro espontâneo dos participantes durante o credenciamento matutino',
  'Momento de integração entre servidores ativos e aposentados homenageados no evento',
  'Exposição de painéis fotográficos resgatando edições anteriores do congresso histórico',
  'Fotografia oficial comemorativa de encerramento de todas as delegações presentes',
];

async function main() {
  console.log('Iniciando criação do acervo com 40 imagens...');

  // 1. Obter imagens reais existentes no banco para reaproveitar URLs válidas de alta resolução
  const sourceFiles = await prisma.mediaFile.findMany({
    take: 60,
    select: { url: true, thumbnailUrl: true },
  });

  if (sourceFiles.length === 0) {
    throw new Error('Nenhuma imagem encontrada no banco para usar como base.');
  }

  // 2. Definir o slug e remover se já existir versão anterior
  const slug = 'album-historico-59-congresso-abipem-40-imagens';
  await prisma.item.deleteMany({
    where: { slug },
  });

  // 3. Obter uma coleção existente para associar
  const collection = await prisma.collection.findFirst();

  // 4. Criar o Item principal
  const item = await prisma.item.create({
    data: {
      slug,
      title: 'Registro Fotográfico Oficial: 59º Congresso Nacional da ABIPEM (40 Imagens Selecionadas)',
      description:
        'Galeria documental e arquivística com 40 registros fotográficos de alta resolução cobrindo as sessões plenárias, debates técnicos e momentos solenes do 59º Congresso Nacional. O acervo dispõe de legendas arquivísticas individuais, registros de datação, enquadramentos focais e metadados de preservação digital.',
      type: MediaType.IMAGEM,
      status: PublishStatus.PUBLICADO,
      publishedAt: new Date(),
      datePrecision: DatePrecision.DIA,
      dateStart: new Date('2024-06-28T00:00:00.000Z'),
      dateEnd: new Date('2024-06-28T23:59:59.000Z'),
      locationState: 'DF',
      locationCity: 'Brasília',
      rights: 'Associação Brasileira de Instituições de Previdência Estaduais e Municipais (ABIPEM). Todos os direitos reservados.',
      searchText: '59 congresso nacional abipem fotografia fotos album acervo historia brasilia previdencia rpps',
      ...(collection
        ? {
            collections: {
              create: {
                collectionId: collection.id,
                position: 0,
              },
            },
          }
        : {}),
    },
  });

  console.log(`Item criado com ID: ${item.id} e slug: ${item.slug}`);

  // 5. Criar os 40 MediaFiles associados ao item
  const mediaFilesData = [];
  for (let i = 0; i < 40; i++) {
    const src = sourceFiles[i % sourceFiles.length];
    const num = (i + 1).toString().padStart(3, '0');
    const size = 2800000 + ((i * 123457) % 2400000); // 2.8 MB a 5.2 MB
    const hash = crypto.createHash('sha256').update(`foto-congresso-${i}-${src.url}`).digest('hex');

    mediaFilesData.push({
      itemId: item.id,
      url: src.url,
      thumbnailUrl: src.thumbnailUrl || src.url,
      fileName: `congresso_abipem_registro_${num}.jpg`,
      originalName: `DSC_59CONG_REGISTRO_${num}.JPG`,
      mimeType: 'image/jpeg',
      sizeBytes: size,
      checksum: hash,
      position: i,
      caption: CAPTIONS_LIST[i] || `Registro fotográfico oficial da plenária (#${num})`,
    });
  }

  await prisma.mediaFile.createMany({
    data: mediaFilesData,
  });

  console.log(`Sucesso! 40 imagens vinculadas ao item ${item.id}`);
  console.log(`Link público: /item/${item.slug}`);
  console.log(`Link de edição no admin: /admin/itens/${item.id}`);
}

main()
  .catch((err) => {
    console.error('Erro ao criar acervo:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
