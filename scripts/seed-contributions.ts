import { prisma } from '../src/lib/db';
import { ContributionStatus } from '../src/generated/prisma';

interface SampleContribution {
  content: string;
  authorName?: string;
  authorEmail?: string;
  useAdminUser?: boolean;
  status: ContributionStatus;
  daysAgo: number;
}

const SAMPLE_CONTRIBUTIONS: SampleContribution[] = [
  {
    content: "Identifiquei meu avô, Dr. Carlos Eduardo Silveira, no centro da segunda fileira deste congresso. Ele foi delegado regional da previdência entre 1968 e 1974 e participou ativamente da comissão de redação dos estatutos.",
    authorName: "Dra. Mariana Silveira Guimarães",
    authorEmail: "mariana.guimaraes@usp.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 1,
  },
  {
    content: "Gostaria de informar que a data no cabeçalho desta portaria está com uma imprecisão: a sessão extraordinária de posse ocorreu em 15 de março de 1973, e não em maio, conforme registrado no Diário Oficial da época.",
    authorName: "Prof. Hélio Bicudo de Castro",
    authorEmail: "h.bicudo@historia.ufrj.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 2,
  },
  {
    content: "Foto histórica emocionante! Estive presente nesta plenária de encerramento do 59º Congresso. Lembro-me claramente do discurso proferido sobre a modernização dos regimes próprios de previdência social.",
    authorName: "Eng. Roberto Vianna Mendes",
    authorEmail: "roberto.vianna@previdencia.gov.br",
    status: ContributionStatus.APROVADO,
    daysAgo: 3,
  },
  {
    content: "Este projeto da ponte metálica foi executado pela Companhia Construtora Nacional. O engenheiro-chefe responsável era Arthur Alvim, conforme os arquivos do Clube de Engenharia do Rio de Janeiro.",
    authorName: "Beatriz Vasconcelos",
    authorEmail: "beatriz.arq@patrimonio.org.br",
    status: ContributionStatus.APROVADO,
    daysAgo: 4,
  },
  {
    content: "Esta imagem retrata a comitiva oficial recebendo a delegação mineira no saguão principal do Palácio dos Congressos. Meu pai guardava uma cópia impressa idêntica a esta no acervo pessoal da família.",
    useAdminUser: true,
    status: ContributionStatus.APROVADO,
    daysAgo: 5,
  },
  {
    content: "Sugiro verificar o nome do homenageado na placa comemorativa da página 3 do documento. A grafia correta na certidão de nascimento é com 'ph' (Josephino) e não com 'f'.",
    authorName: "Luiz Fernando Albuquerque",
    authorEmail: "luiz.albuquerque@genealogia.org.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 5,
  },
  {
    content: "Excelente digitalização! Tenho em meu poder documentos complementares relativos aos anexos financeiros desta conferência e gostaria de doar cópias digitalizadas para o acervo institucional.",
    authorName: "Tânia Mara Rezende",
    authorEmail: "tania.rezende@memoriaviva.org",
    status: ContributionStatus.PENDENTE,
    daysAgo: 6,
  },
  {
    content: "Relato de teste contendo apenas caracteres aleatórios sem contexto documental histórico relevante para a curadoria.",
    authorName: "Anônimo de Teste",
    authorEmail: "spam@teste.com",
    status: ContributionStatus.REJEITADO,
    daysAgo: 7,
  },
  {
    content: "Na legenda desta fotografia, a pessoa à esquerda de óculos escuros é a professora Clarice Ramos, então diretora do Instituto de Previdência de Porto Alegre, e não Maria da Glória como consta.",
    authorName: "Dr. Paulo Afonso Dornelles",
    authorEmail: "paulo.dornelles@ufrgs.br",
    status: ContributionStatus.APROVADO,
    daysAgo: 8,
  },
  {
    content: "Esta correspondência de 1923 faz referência direta ao Decreto Estadual nº 1.452 que regulamentou as pensões civis no primeiro governo republicano. Documento raríssimo e fundamental!",
    useAdminUser: true,
    status: ContributionStatus.APROVADO,
    daysAgo: 9,
  },
  {
    content: "Gostaria de saber se o arquivo em alta resolução deste mapa cadastral pode ser consultado presencialmente para fins de pesquisa de doutorado em arquitetura e urbanismo.",
    authorName: "Camila Fontes de Andrade",
    authorEmail: "camila.andrade@fau.usp.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 10,
  },
  {
    content: "A comissão julgadora deste certame foi presidida pelo desembargador Otávio Kelly. Há registro detalhado da ata final nos anais da Academia Brasileira de Letras Jurídicas.",
    authorName: "Sérgio Buarque de Hollanda Filho",
    authorEmail: "sergio.hollanda@direito.puc-rio.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 11,
  },
  {
    content: "Mensagem promocional sem ligação com o acervo.",
    authorName: "Divulgação Comercial",
    authorEmail: "contato@marketingdigital.net",
    status: ContributionStatus.REJEITADO,
    daysAgo: 12,
  },
  {
    content: "Reconheço esta sala de reuniões: era a antiga sede do conselho deliberativo no Edifício Barão de Mauá. A mesa de jacarandá ao centro foi posteriormente transferida para a biblioteca central.",
    authorName: "Tereza Cristina Guimarães",
    authorEmail: "terezac.guimaraes@globo.com",
    status: ContributionStatus.APROVADO,
    daysAgo: 13,
  },
  {
    content: "O microfone utilizado nesta gravação de áudio é um modelo Shure 55 Unidyne, muito popular nas transmissões de rádio da década de 1950. Parabéns pela restauração impecável do áudio!",
    authorName: "Marcos Vinicius de Souza",
    authorEmail: "mvinicius.audio@restaurasom.com.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 14,
  },
  {
    content: "Tenho o livro original com dedicatória manuscrita do autor para o então prefeito da capital. Posso enviar fotos em alta definição dos autógrafos e dedicatórias para enriquecer a página do item.",
    authorName: "Cláudio Manoel da Costa",
    authorEmail: "cmcosta@bibliografia.org.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 15,
  },
  {
    content: "Correção toponímica: a praça visível ao fundo da fotografia chamava-se Praça da Harmonia até 1932, quando foi rebatizada para Praça Barão de Tefé.",
    authorName: "Profª. Alzira Alves de Abreu",
    authorEmail: "alzira.abreu@fgv.br",
    status: ContributionStatus.APROVADO,
    daysAgo: 16,
  },
  {
    content: "Comentário duplicado sem acréscimo de conteúdo relevante.",
    authorName: "Usuário Desconhecido",
    authorEmail: "teste@teste.com",
    status: ContributionStatus.REJEITADO,
    daysAgo: 17,
  },
  {
    content: "Participei da comissão organizadora deste encontro em 2018. Todos os anais técnicos foram compilados em um volume especial de 400 páginas distribuído aos congressistas.",
    authorName: "Renata Cordeiro de Vasconcellos",
    authorEmail: "renata.cordeiro@prev.gov.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 18,
  },
  {
    content: "A assinatura visível no canto inferior direito do fólio pertence ao tabelião Francisco Peixoto de Lacerda Werneck, segundo Barão de Pati do Alferes. Importante certificar no catálogo.",
    useAdminUser: true,
    status: ContributionStatus.APROVADO,
    daysAgo: 19,
  },
  {
    content: "Este registro audiovisual captura a inauguração da primeira agência regional com atendimento informatizado. Marco pioneiro para a administração pública previdenciária da região.",
    authorName: "Antônio Carlos Magalhães Neto",
    authorEmail: "acm.neto@consultoria.com.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 20,
  },
  {
    content: "O edifício fotografado nesta série sofreu uma grande reforma estrutural em 1982, perdendo os ornamentos neoclássicos da platibanda superior que aparecem intactos nesta imagem.",
    authorName: "Juliana Meirelles de Aguiar",
    authorEmail: "juliana.meirelles@iphan.gov.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 21,
  },
  {
    content: "Gostaria de parabenizar toda a equipe do Centro de Memória pela iniciativa de digitalizar este acervo tão rico e colocar à disposição da sociedade civil e de pesquisadores.",
    authorName: "Francisco de Assis Chateaubriand",
    authorEmail: "f.chateaubriand@imprensa.com.br",
    status: ContributionStatus.APROVADO,
    daysAgo: 22,
  },
  {
    content: "Gostaria de relatar que o servidor fotografado à direita nesta mesa redonda é Osvaldo Cruz Filho, renomado sanitarista que atuou como consultor especial da diretoria de saúde ocupacional.",
    authorName: "Helena Prado Silveira",
    authorEmail: "helena.silveira@fiocruz.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 23,
  },
  {
    content: "A numeração de tombo indicada na ficha técnica difere da inscrição física a lápis visível no verso da gravura original (Tombo Antigo nº 3.421/B).",
    authorName: "Gustavo Adolfo Capanema",
    authorEmail: "gustavo.capanema@cultura.gov.br",
    status: ContributionStatus.PENDENTE,
    daysAgo: 24,
  },
];

async function main() {
  console.log('--- Iniciando geração de contribuições de teste ---');

  const items = await prisma.item.findMany({
    select: { id: true, title: true },
    take: 10,
    orderBy: { createdAt: 'desc' },
  });

  if (items.length === 0) {
    throw new Error('Nenhum item encontrado no banco de dados para vincular as contribuições.');
  }

  const admin = await prisma.user.findFirst({
    where: { email: 'admin@memo.local' },
    select: { id: true, name: true, email: true },
  });

  console.log(`Encontrados ${items.length} itens no acervo para associação.`);
  console.log(`Usuário Admin: ${admin ? `${admin.name} (${admin.id})` : 'Não encontrado'}`);

  let createdCount = 0;
  const now = new Date();

  for (let i = 0; i < SAMPLE_CONTRIBUTIONS.length; i++) {
    const sample = SAMPLE_CONTRIBUTIONS[i];
    const targetItem = items[i % items.length];

    const createdAt = new Date(now.getTime() - sample.daysAgo * 24 * 60 * 60 * 1000 - (i * 37 * 60 * 1000));

    await prisma.contribution.create({
      data: {
        itemId: targetItem.id,
        content: sample.content,
        status: sample.status,
        userId: sample.useAdminUser && admin ? admin.id : null,
        authorName: sample.useAdminUser && admin ? null : sample.authorName,
        authorEmail: sample.useAdminUser && admin ? null : sample.authorEmail,
        createdAt,
        updatedAt: createdAt,
      },
    });

    createdCount++;
  }

  const totalNow = await prisma.contribution.count();
  console.log(`Sucesso! ${createdCount} contribuições de teste foram criadas.`);
  console.log(`Total de contribuições no banco de dados agora: ${totalNow}`);
}

main()
  .catch((err) => {
    console.error('Erro ao gerar contribuições:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
