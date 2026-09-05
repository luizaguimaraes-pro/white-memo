/**
 * Script de Ingestão e Registro de Acervos da ABIPEM
 * Biblioteca Digital (Livros e Manuais) e Certidões / Documentos Institucionais
 */

import { createHash, randomUUID } from 'node:crypto';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import prisma from '../src/lib/db';
import { s3Client, BUCKET_NAME } from '../src/lib/storage/s3-client';
import {
  StorageFolder,
  MediaVariant,
  S3MetadataKey,
} from '../src/lib/storage/contracts';
import { buildStorageKey } from '../src/lib/storage/path-builder';
import sharp from 'sharp';
import { MediaType, PublishStatus, DatePrecision } from '../src/generated/prisma';

interface IngestionItem {
  title: string;
  slug: string;
  description: string;
  type: MediaType;
  pdfUrl: string;
  coverUrl?: string; // Se omitido, extrai a 1ª página do PDF via pdftoppm
  year: number;
  collectionSlug: string;
}

interface IngestionCollection {
  title: string;
  slug: string;
  description: string;
  eyebrow: string;
  groupSlug: string;
  position: number;
}

interface IngestionGroup {
  name: string;
  slug: string;
  description: string;
  eyebrow: string;
  position: number;
}

const GROUPS: IngestionGroup[] = [
  {
    name: 'Biblioteca e Publicações Técnicas',
    slug: 'biblioteca-e-publicacoes-tecnicas',
    description:
      'Acervo bibliográfico e editorial da ABIPEM: série de Regimes Próprios - Aspectos Relevantes, portarias da SPREV e manuais de governança e previdência.',
    eyebrow: 'BIBLIOTECA DIGITAL',
    position: 2,
  },
  {
    name: 'Institucional e Certidões',
    slug: 'institucional-e-certidoes',
    description:
      'Documentos constitutivos, declarações de exclusividade, atas e certidões de regularidade fiscal, trabalhista e cadastral da ABIPEM.',
    eyebrow: 'GOVERNANÇA',
    position: 3,
  },
];

const COLLECTIONS: IngestionCollection[] = [
  {
    title: 'REGIMES PRÓPRIOS - Aspectos Relevantes',
    slug: 'regimes-proprios-aspectos-relevantes',
    description:
      'Série editorial histórica e contemporânea reunindo artigos de referência nacional, análises atuariais, contábeis e jurídicas para o aprimoramento dos RPPS.',
    eyebrow: 'SÉRIE EDITORIAL',
    groupSlug: 'biblioteca-e-publicacoes-tecnicas',
    position: 1,
  },
  {
    title: 'Portarias SPREV e Normas',
    slug: 'portarias-sprev-e-normas',
    description:
      'Consolidação das normas federais para os Regimes Próprios de Previdência Social, resoluções e orientações técnicas do Ministério da Previdência.',
    eyebrow: 'LEGISLAÇÃO E NORMAS',
    groupSlug: 'biblioteca-e-publicacoes-tecnicas',
    position: 2,
  },
  {
    title: 'Estudos e Manuais Previdenciários',
    slug: 'estudos-e-manuais-previdenciarios',
    description:
      'Guias de gestão de recursos, migração de regime complementar, código de conduta ética, obras de longevidade e coletâneas científicas premiadas.',
    eyebrow: 'MANUAIS E ESTUDOS',
    groupSlug: 'biblioteca-e-publicacoes-tecnicas',
    position: 3,
  },
  {
    title: 'Certidões e Regularidade',
    slug: 'certidoes-e-regularidade',
    description:
      'Certidões negativas, certificados de regularidade de débitos, declarações de exclusividade para eventos nacionais e registros da instituição.',
    eyebrow: 'CERTIDÕES E ATAS',
    groupSlug: 'institucional-e-certidoes',
    position: 1,
  },
];

const ITEMS: IngestionItem[] = [
  // ─── Coleção: REGIMES PRÓPRIOS - Aspectos Relevantes ────────────────────
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 19 (2025)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-19-2025',
    description:
      'Volume 19 da consagrada série de artigos técnicos, jurídicos e contábeis voltados para o aprimoramento contínuo dos Regimes Próprios de Previdência Social.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2025/04/REGIMES_PROPRIOS_ASPECTOS_RELEVANTES_VOLUME.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2025/04/Screenshot-29-04.png',
    year: 2025,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 18 (2024)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-18-2024',
    description:
      'Volume 18 da coletânea de estudos e artigos especializados em previdência pública e gestão de regimes próprios.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2024/07/REGIMES-PROPRIOS-aspectos-relevantes-vol.18o2024.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2024/07/download.png',
    year: 2024,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 17 (2023)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-17-2023',
    description:
      'Volume 17 trazendo debates aprofundados sobre sustentabilidade atuarial, investimentos e governança dos RPPS.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2023/06/REGIMES-PROPRIOS-Aspectos-Relevantes-Vol.-17-2023.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2023/06/CAPA_REGIMES-PROPRIOS-Aspectos-Relevantes-Vol.-17-2023-1.png',
    year: 2023,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 16 (2022)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-16-2022',
    description:
      'Volume 16 com foco em reformas previdenciárias subnacionais e aplicação prática das diretrizes constitucionais.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/06/Regimes-Proprios-16o-volume.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/06/Sem-titulo-1_Prancheta-1.png',
    year: 2022,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 15 (2021)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-15-2021',
    description:
      'Volume 15 dedicado aos impactos regulatórios e transformações na governança dos regimes próprios.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2021/09/LIVRO-REGIMES-PROPRIOS-15.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2021/09/regimes-proprios.jpg',
    year: 2021,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 14 (2020)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-14-2020',
    description:
      'Volume 14 analisando a implementação da Emenda Constitucional nº 103/2019 e a nova arquitetura previdenciária.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2021/02/000000_APEPREM_LIVRO_REGIMES_PROPRIOS_ED_14.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2021/02/14.jpg',
    year: 2020,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 13 (2019)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-13-2019',
    description:
      'Volume 13 com análises temáticas multidisciplinares sobre o regime de previdência dos servidores públicos.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2019/08/Regimes-Pr%C3%B3prios-13%C2%BA-volume.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2019/08/Capa.png',
    year: 2019,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 12 (2018)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-12-2018',
    description:
      'Volume 12 reunindo contribuições técnicas sobre conformidade legal, perícia médica e contabilidade de RPPS.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/APEPREM_LIVRO_MIOLO12.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa____12.png',
    year: 2018,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 11 (2017)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-11-2017',
    description:
      'Volume 11 da série com artigos especializados em responsabilidade fiscal e gestão de passivos previdenciários.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/APEPREM_LIVRO_MIOLO11.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa11.png',
    year: 2017,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 10 (2016)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-10-2016',
    description:
      'Edição celebrando a décima publicação da coletânea de estudos de Regimes Próprios.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/APEPREM_LIVRO_MIOLO10.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa10.png',
    year: 2016,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 9 (2015)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-9-2015',
    description:
      'Volume 9 abordando aspectos relevantes do equilíbrio financeiro e atuarial dos regimes previdenciários.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/APEPREM_LIVRO_MIOLO9.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa09-1.png',
    year: 2015,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Edição Especial (2015)',
    slug: 'regimes-proprios-aspectos-relevantes-edicao-especial-2015',
    description:
      'Edição Especial com temas selecionados de alto impacto para conselheiros, gestores e servidores públicos.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/APEPREM_LIVRO_MIOLO9_Especial.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/CapaEdicaoEspecial-1.png',
    year: 2015,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 7 (2013)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-7-2013',
    description:
      'Volume 7 com análises doutrinárias e diretrizes de investimentos para fundos previdenciários.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/APEPREM_LIVRO_MIOLO_7.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa07.png',
    year: 2013,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 6 (2012)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-6-2012',
    description:
      'Volume 6 da série de publicações institucionais da ABIPEM e entidades parceiras.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/APEPREM_LIVRO_MIOLO_6.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa06.png',
    year: 2012,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 5 (2011)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-5-2011',
    description:
      'Volume 5 com estudos históricos sobre a consolidação da previdência pública estadual e municipal no Brasil.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Regimes-Pr%C3%B3prios-Aspectos-Relevantes-Volume-5.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa05-1.png',
    year: 2011,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 4 (2010)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-4-2010',
    description:
      'Volume 4 reunindo experiências bem-sucedidas de gestão previdenciária e transparência pública.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Regimes-Pr%C3%B3prios-Aspectos-Relevantes-Volume-4.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa04.png',
    year: 2010,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 3 (2009)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-3-2009',
    description:
      'Volume 3 com artigos sobre sustentabilidade e regimes de capitalização nos entes federados.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Regimes-Pr%C3%B3prios-Aspectos-Relevantes-Volume-3.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa03.png',
    year: 2009,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 2 (2008)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-2-2008',
    description:
      'Volume 2 dando continuidade ao projeto editorial pioneiro de disseminação de conhecimento técnico para os RPPS.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Regimes-Pr%C3%B3prios-Aspectos-Relevantes-Volume-2.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa02.png',
    year: 2008,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },
  {
    title: 'REGIMES PRÓPRIOS Aspectos Relevantes Vol. 1 (2007)',
    slug: 'regimes-proprios-aspectos-relevantes-vol-1-2007',
    description:
      'Volume inaugural histórico (2007) que deu início à mais duradoura e respeitada série técnica sobre previdência própria no país.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Regimes-Pr%C3%B3prios-Aspectos-Relevantes-Volume-1.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa01.png',
    year: 2007,
    collectionSlug: 'regimes-proprios-aspectos-relevantes',
  },

  // ─── Coleção: Portarias SPREV e Normas ──────────────────────────────────
  {
    title: 'CONSOLIDAÇÃO DAS NORMAS DOS REGIMES PRÓPRIOS – Portaria nº 1.467/2022',
    slug: 'consolidacao-normas-rpps-portaria-1467-2022',
    description:
      'Edição consolidada da Portaria MTP nº 1.467, de 2 de junho de 2022, marco regulatório fundamental dos Regimes Próprios de Previdência Social.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/06/ABIPEM-Portaria-com-capa.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/06/ABIPEM-Portaria-com-capa-pdf-1.jpg',
    year: 2022,
    collectionSlug: 'portarias-sprev-e-normas',
  },
  {
    title: 'Programa de Regularidade Previdenciária dos Regimes Próprios de Previdência Social',
    slug: 'programa-regularidade-previdenciaria-rpps-resumo',
    description:
      'Resumo informativo e diretrizes sobre o Programa de Regularidade Previdenciária, critérios de conformidade e emissão de CRP.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2025/12/ABIPEM-Resumo-Informativo-31102025-1_251201_161619.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2025/12/ABIPEM-Resumo-Informativo-31102025-1_251201_161619-pdf-1.jpg',
    year: 2025,
    collectionSlug: 'portarias-sprev-e-normas',
  },

  // ─── Coleção: Estudos e Manuais Previdenciários ─────────────────────────
  {
    title: 'LONGEVIDADE: conquistas e desafios',
    slug: 'longevidade-conquistas-e-desafios',
    description:
      'Obra que analisa o envelhecimento populacional, preparação para os 100 anos de vida e os reflexos socioeconômicos e atuariais na previdência pública.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2024/09/VOCE-ESTA-PREPARADO-PARA-VIVER-100-ANOS.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2024/09/download.png',
    year: 2024,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },
  {
    title: 'Guia – Migração Para Regime de Previdência Complementar (2023)',
    slug: 'guia-migracao-regime-previdencia-complementar-2023',
    description:
      'Orientações práticas, jurídicas e cálculos comparativos para servidores e gestores no processo de migração para o RPC.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2023/11/Guia-Migracao-Para-Regime-Complementar_2023.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2023/11/capa.jpg',
    year: 2023,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },
  {
    title: 'Código de Ética e Padrões de Conduta na Gestão dos RPPS',
    slug: 'codigo-de-etica-padroes-conduta-gestao-rpps',
    description:
      'Manual de conduta ética, integridade corporativa e governança no âmbito das unidades gestoras de regimes próprios.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/11/ARTIGO-NO-LIVRO.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/11/001-livro.png',
    year: 2022,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },
  {
    title: 'PREVIDÊNCIA E REFORMA EM DEBATE: Estudos Multidisciplinares sob a Perspectiva do Regime Próprio',
    slug: 'previdencia-e-reforma-em-debate-estudos-multidisciplinares',
    description:
      'Livro completo reunindo análises multidisciplinares sobre direito previdenciário, atuária e economia nos regimes próprios.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2025/07/LIVRO-COMPLETO.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2025/07/Captura-de-tela-2025-07-14-102336.png',
    year: 2025,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },
  {
    title: 'PREVIDÊNCIA E REFORMA EM DEBATE: Estudos sobre RPPS no Contexto da EC nº 103/2019',
    slug: 'previdencia-reforma-debate-rpps-ec-103-2019',
    description:
      'Volume acadêmico detalhado avaliando as mudanças trazidas pela Emenda Constitucional 103 na estrutura dos entes subnacionais.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2025/03/2025-02-14_PREVIDENCIA_E_REFORMA_EM_DEBATE.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2025/03/Captura-de-tela-2025-03-18-154122.png',
    year: 2025,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },
  {
    title: 'Guia Prático para Gestores de Recursos de RPPS',
    slug: 'guia-pratico-gestores-de-recursos-rpps',
    description:
      'Guia essencial para comitês e conselhos de investimentos de RPPS: gestão de liquidez, alocação estratégica e risco de mercado.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2024/12/Guia-Pratico-para-Gestores-de-Recursos-de-RPPS.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2024/12/Captura-de-tela-2024-12-09-170509.png',
    year: 2024,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },
  {
    title: 'Instrumentos de Governança, Reformas e Sustentabilidade dos RPPS Subnacionais',
    slug: 'instrumentos-governanca-reformas-sustentabilidade-rpps',
    description:
      'Obra pioneira publicada em parceria com a APEPREM tratando de mecanismos práticos de governança e sustentabilidade.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2024/11/APEPREM_INSTRUMENTOS_DE_GOVERNANCA_01.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2024/11/APEPREM_INSTRUMENTOS_DE_GOVERNANCA_BX_compressed-2-pdf-1.jpg',
    year: 2024,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },
  {
    title: 'IX CNPP Trabalhos Vencedores 2022',
    slug: 'ix-cnpp-trabalhos-vencedores-2022',
    description:
      'Trabalhos acadêmicos e monografias premiadas no IX Congresso Nacional de Previdência Própria.',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/06/IX-CNPP_Trabalhos-vencedores_2022_FINAL-1.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/06/IX-CNPP_Trabalhos-vencedores_2022_FINAL-1-pdf-1.jpg',
    year: 2022,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },
  {
    title: 'Contabilidade Aplicada aos Regimes Próprios de Previdência Social',
    slug: 'contabilidade-aplicada-aos-rpps',
    description:
      'Manual técnico de contabilidade aplicada ao setor público previdenciário (NBC TSP, plano de contas e demonstrações contábeis).',
    type: MediaType.LIVRO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/00003288.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/ESTUDOS_contabilidade.png',
    year: 2018,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },
  {
    title: 'Medidas Provisórias Nº 664 e Nº 665 — Perguntas e Respostas',
    slug: 'mps-664-665-perguntas-e-respostas',
    description:
      'Cartilha informativa orientando os regimes próprios sobre os efeitos e regulamentação das medidas provisórias.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/cartilha_pergresp_web3.pdf',
    coverUrl: 'https://www.abipem.org.br/wp-content/uploads/2018/11/Capa_MPs664_665_Pergustas_e_RespostasM.png',
    year: 2018,
    collectionSlug: 'estudos-e-manuais-previdenciarios',
  },

  // ─── Coleção: Certidões e Regularidade (Todos DOCUMENTO) ────────────────
  {
    title: 'Declaração de Exclusividade — 14º Congresso Brasileiro de Conselheiros de RPPS',
    slug: 'declaracao-exclusividade-14-congresso-conselheiros-rpps',
    description:
      'Atestado de exclusividade comprovando a legitimidade e organização pela ABIPEM do 14º Congresso Brasileiro de Conselheiros de RPPS.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2026/08/Declaracao-de-Exclusividade-14o-Congresso-Brasileiro-de-Conselheiros-de-RPPS.pdf',
    year: 2026,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Declaração de Exclusividade — 4º Congresso Brasileiro de Mulheres de RPPS',
    slug: 'declaracao-exclusividade-4-congresso-mulheres-rpps',
    description:
      'Atestado formal de exclusividade para o 4º Congresso Brasileiro de Mulheres de RPPS promovido pela ABIPEM.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2025/07/Declaracao-de-Exclusividade-4o-Congresso-Brasileiro-de-Mulheres-de-RPPS.pdf',
    year: 2025,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Declaração Negativa de Doação Eleitoral',
    slug: 'declaracao-negativa-doacao-eleitoral-abipem',
    description:
      'Declaração oficial da ABIPEM atestando a não realização de doações com finalidades político-eleitorais, conforme legislação aplicável.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2023/01/Declaracao-Negativa-Doacao-Eleitoral-1.pdf',
    year: 2023,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Certidão Negativa de Débitos Relativos aos Tributos Federais e à Dívida Ativa da União',
    slug: 'certidao-negativa-debitos-tributos-federais-uniao',
    description:
      'Certidão conjunta expedida pela Receita Federal do Brasil e Procuradoria-Geral da Fazenda Nacional comprovando a regularidade fiscal da ABIPEM.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/Certidao-29184280000117.pdf',
    year: 2022,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Certificado de Regularidade do FGTS (CRF)',
    slug: 'certificado-regularidade-fgts-crf-abipem',
    description:
      'Certificado de Regularidade do FGTS emitido pela Caixa Econômica Federal em nome da Associação Brasileira de Instituições de Previdência.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/Consulta-Regularidade-do-Empregador-Setembro.pdf',
    year: 2022,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Certidão Negativa de Débitos Trabalhistas (CNDT)',
    slug: 'certidao-negativa-debitos-trabalhistas-cndt-abipem',
    description:
      'Certidão emitida pela Justiça do Trabalho atestando que a ABIPEM não consta como devedora no Banco Nacional de Devedores Trabalhistas.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/Certidao-negativa-de-debitos-trabalhistas-abril.pdf',
    year: 2022,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Certidão Negativa de Débitos do Distrito Federal',
    slug: 'certidao-negativa-debitos-distrito-federal',
    description:
      'Certidão de regularidade perante a Secretaria de Estado de Fazenda do Governo do Distrito Federal.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/Portal-de-Servicos-da-Receita-Secretaria-de-Fazenda-do-Distrito-Federal-2.pdf',
    year: 2022,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Certidão Negativa de Distribuição — Ações Cíveis',
    slug: 'certidao-negativa-distribuicao-acoes-civeis',
    description:
      'Certidão dos distribuidores forenses do Tribunal de Justiça atestando a inexistência de feitos cíveis em andamento.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/certidao-9.pdf',
    year: 2022,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Declaração de Inexistência de Empregado Menor (Lei nº 14.133)',
    slug: 'declaracao-inexistencia-empregado-menor-lei-14133',
    description:
      'Declaração firmada em cumprimento ao inciso XXXIII do art. 7º da Constituição Federal e normas gerais de licitação e contratação pública.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/Declaracao-de-Inexistencia-de-Empregado-Menor-14133-3-23-1.pdf',
    year: 2022,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Estatuto Social da ABIPEM',
    slug: 'estatuto-social-da-abipem',
    description:
      'Texto integral consolidado do Estatuto Social da Associação Brasileira de Instituições de Previdência Estaduais e Municipais.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/Doc-Abipem-4-Estatuto.pdf',
    year: 2022,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Ata de Eleição da Diretoria (Gestão 2024–2026)',
    slug: 'ata-eleicao-diretoria-abipem-2024-2026',
    description:
      'Ata da Assembleia Geral Ordinária contendo a posse formal dos membros eleitos para a Diretoria Executiva e Conselhos da ABIPEM.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/Ata-Eleicao-Diretoria-2024-2026_.pdf',
    year: 2024,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Declaração de Idoneidade',
    slug: 'declaracao-de-idoneidade-abipem',
    description:
      'Declaração formal atestando a plena capacidade jurídica, idoneidade moral e regularidade institucional da associação.',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/DECLARACAO-DE-IDONEIDADE-3-39.pdf',
    year: 2022,
    collectionSlug: 'certidoes-e-regularidade',
  },
  {
    title: 'Comprovante de Inscrição e Situação Cadastral (Cartão CNPJ)',
    slug: 'comprovante-inscricao-situacao-cadastral-cnpj-abipem',
    description:
      'Comprovante de inscrição e de situação cadastral na Receita Federal do Brasil (CNPJ: 29.184.280/0001-17).',
    type: MediaType.DOCUMENTO,
    pdfUrl: 'https://www.abipem.org.br/wp-content/uploads/2022/05/Cartao-CNPJ-ABIPEM.pdf',
    year: 2022,
    collectionSlug: 'certidoes-e-regularidade',
  },
];

async function downloadBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      Accept: '*/*',
    },
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) {
    throw new Error(`Falha ao baixar arquivo de ${url}: HTTP ${res.status}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function uploadToS3(
  bytes: Buffer,
  objectKey: string,
  contentType: string,
  originalName: string,
  variant: MediaVariant,
  mediaType: string,
) {
  const checksum = createHash('sha256').update(bytes).digest('hex');
  await s3Client.send(
    new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: objectKey,
      Body: bytes,
      ContentType: contentType,
      ContentLength: bytes.length,
      Metadata: {
        [S3MetadataKey.ORIGINAL_FILENAME]: encodeURIComponent(originalName),
        [S3MetadataKey.FOLDER_CATEGORY]: StorageFolder.ACERVOS,
        [S3MetadataKey.CHECKSUM_SHA256]: checksum,
        [S3MetadataKey.MEDIA_TYPE]: mediaType,
        [S3MetadataKey.VARIANT]: variant,
        [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
      },
    }),
  );
  return { checksum, url: `/api/media/${objectKey}` };
}

async function main() {
  console.log('🚀 Iniciando ingestão profissional dos acervos da ABIPEM...');

  const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
  const adminUserId = adminUser?.id;

  // 1. Criar ou atualizar Grupos
  const groupMap = new Map<string, string>();
  for (const g of GROUPS) {
    const group = await prisma.group.upsert({
      where: { slug: g.slug },
      create: {
        name: g.name,
        slug: g.slug,
        description: g.description,
        eyebrow: g.eyebrow,
        position: g.position,
        featured: true,
      },
      update: {
        name: g.name,
        description: g.description,
        eyebrow: g.eyebrow,
        position: g.position,
      },
    });
    groupMap.set(g.slug, group.id);
    console.log(`📁 Grupo configurado: ${g.name} (${group.id})`);
  }

  // 2. Criar ou atualizar Coleções
  const collectionMap = new Map<string, string>();
  for (const c of COLLECTIONS) {
    const groupId = groupMap.get(c.groupSlug);
    if (!groupId) continue;

    const collection = await prisma.collection.upsert({
      where: { slug: c.slug },
      create: {
        title: c.title,
        slug: c.slug,
        description: c.description,
        eyebrow: c.eyebrow,
        position: c.position,
        featured: true,
        groupId,
        status: PublishStatus.PUBLICADO,
      },
      update: {
        title: c.title,
        description: c.description,
        eyebrow: c.eyebrow,
        position: c.position,
        groupId,
      },
    });
    collectionMap.set(c.slug, collection.id);
    console.log(`📚 Coleção configurada: ${c.title} (${collection.id})`);
  }

  // 3. Processar Itens
  const tmpDir = path.join('/tmp', `abipem_ingest_${Date.now()}`);
  fs.mkdirSync(tmpDir, { recursive: true });

  const firstCovers = new Map<string, string>();

  for (let idx = 0; idx < ITEMS.length; idx++) {
    const itemData = ITEMS[idx];
    console.log(`\n[${idx + 1}/${ITEMS.length}] Processando: "${itemData.title}"...`);

    const collectionId = collectionMap.get(itemData.collectionSlug);
    if (!collectionId) {
      console.error(`Coleção não encontrada para o slug: ${itemData.collectionSlug}`);
      continue;
    }

    // Baixar o PDF
    console.log(`  ⬇️  Baixando PDF de: ${itemData.pdfUrl}`);
    let pdfBytes: Buffer;
    try {
      pdfBytes = await downloadBuffer(itemData.pdfUrl);
    } catch (err: unknown) {
      console.error(`  ❌ Erro ao baixar PDF: ${(err as Error).message}`);
      continue;
    }

    const fileId = randomUUID();
    const pdfFilename = decodeURIComponent(itemData.pdfUrl.split('/').pop() || 'documento.pdf');
    const pdfStorageKey = buildStorageKey(StorageFolder.ACERVOS, {
      fileId,
      originalName: pdfFilename,
      ext: 'pdf',
      variant: MediaVariant.MASTER,
    });

    console.log(`  ☁️  Enviando PDF para MinIO/S3: ${pdfStorageKey}`);
    const { checksum: pdfChecksum, url: pdfUrl } = await uploadToS3(
      pdfBytes,
      pdfStorageKey,
      'application/pdf',
      pdfFilename,
      MediaVariant.MASTER,
      'DOCUMENTO',
    );

    // Obter ou gerar a imagem da Capa
    let coverBytes: Buffer | null = null;
    let coverFilename = 'capa.png';
    let coverMime = 'image/png';

    if (itemData.coverUrl) {
      console.log(`  🖼️  Baixando capa oficial de: ${itemData.coverUrl}`);
      try {
        coverBytes = await downloadBuffer(itemData.coverUrl);
        const urlExt = itemData.coverUrl.split('.').pop()?.toLowerCase();
        if (urlExt === 'jpg' || urlExt === 'jpeg') coverMime = 'image/jpeg';
        else if (urlExt === 'webp') coverMime = 'image/webp';
        coverFilename = decodeURIComponent(itemData.coverUrl.split('/').pop() || 'capa.png');
      } catch (err: unknown) {
        console.warn(`  ⚠️ Falha ao baixar capa oficial (${(err as Error).message}), extraindo página 1 do PDF...`);
      }
    }

    if (!coverBytes) {
      console.log(`  📄 Extraindo página 1 do PDF como imagem de capa em alta resolução (pdftoppm)...`);
      const tempPdfPath = path.join(tmpDir, `${fileId}.pdf`);
      const tempCoverPrefix = path.join(tmpDir, `${fileId}_cover`);
      fs.writeFileSync(tempPdfPath, pdfBytes);

      try {
        execSync(`pdftoppm -png -f 1 -l 1 -r 150 "${tempPdfPath}" "${tempCoverPrefix}"`);
        const generatedPng = `${tempCoverPrefix}-1.png`;
        if (fs.existsSync(generatedPng)) {
          coverBytes = fs.readFileSync(generatedPng);
          coverFilename = `${pdfFilename.replace(/\.[^.]+$/, '')}-capa.png`;
          coverMime = 'image/png';
        }
      } catch (ppmErr) {
        console.error('  ❌ Falha no pdftoppm:', ppmErr);
      } finally {
        // Limpar temporários
        if (fs.existsSync(tempPdfPath)) fs.unlinkSync(tempPdfPath);
        const genPng = `${tempCoverPrefix}-1.png`;
        if (fs.existsSync(genPng)) fs.unlinkSync(genPng);
      }
    }

    let coverUrl: string | undefined = undefined;
    if (coverBytes) {
      const coverExt = coverMime === 'image/jpeg' ? 'jpg' : 'png';
      const coverStorageKey = buildStorageKey(StorageFolder.ACERVOS, {
        fileId,
        originalName: coverFilename,
        ext: coverExt,
        variant: MediaVariant.DOC_COVER,
      });

      console.log(`  ☁️  Enviando Capa para MinIO/S3: ${coverStorageKey}`);
      const uploadedCover = await uploadToS3(
        coverBytes,
        coverStorageKey,
        coverMime,
        coverFilename,
        MediaVariant.DOC_COVER,
        'IMAGEM',
      );

      // Gerar thumbnail WebP derivado via sharp
      try {
        const thumbBytes = await sharp(coverBytes)
          .resize(400, 560, { fit: 'cover', position: 'center' })
          .webp({ quality: 85 })
          .toBuffer();
        const thumbKey = coverStorageKey
          .replace('/originals/', '/thumbs/')
          .replace(/\.[^.]+$/, '.webp');
        await uploadToS3(
          thumbBytes,
          thumbKey,
          'image/webp',
          coverFilename.replace(/\.[^.]+$/, '.webp'),
          MediaVariant.THUMBNAIL,
          'IMAGEM',
        );
        coverUrl = `/api/media/${thumbKey}`;
      } catch {
        coverUrl = uploadedCover.url;
      }
    }

    // Salvar ou atualizar Item no Prisma
    const existingItem = await prisma.item.findUnique({
      where: { slug: itemData.slug },
      include: { files: true },
    });

    const itemDateStart = new Date(itemData.year, 0, 1);

    let savedItem;
    if (existingItem) {
      console.log(`  🔄 Atualizando Item existente: ${existingItem.id}`);
      savedItem = await prisma.item.update({
        where: { id: existingItem.id },
        data: {
          title: itemData.title,
          description: itemData.description,
          type: itemData.type,
          datePrecision: DatePrecision.ANO,
          dateStart: itemDateStart,
          status: PublishStatus.PUBLICADO,
          publishedAt: existingItem.publishedAt || new Date(),
        },
      });

      // Atualizar ou criar MediaFile
      if (existingItem.files.length > 0) {
        await prisma.mediaFile.update({
          where: { id: existingItem.files[0].id },
          data: {
            url: pdfUrl,
            fileName: pdfFilename,
            originalName: pdfFilename,
            mimeType: 'application/pdf',
            sizeBytes: pdfBytes.length,
            checksum: pdfChecksum,
            thumbnailUrl: coverUrl,
          },
        });
      } else {
        await prisma.mediaFile.create({
          data: {
            itemId: savedItem.id,
            url: pdfUrl,
            fileName: pdfFilename,
            originalName: pdfFilename,
            mimeType: 'application/pdf',
            sizeBytes: pdfBytes.length,
            checksum: pdfChecksum,
            position: 0,
            thumbnailUrl: coverUrl,
          },
        });
      }
    } else {
      console.log(`  ✨ Criando novo Item no banco: ${itemData.slug}`);
      savedItem = await prisma.item.create({
        data: {
          title: itemData.title,
          slug: itemData.slug,
          description: itemData.description,
          type: itemData.type,
          datePrecision: DatePrecision.ANO,
          dateStart: itemDateStart,
          status: PublishStatus.PUBLICADO,
          publishedAt: new Date(),
          collections: {
            create: {
              collectionId,
              position: idx,
            },
          },
          files: {
            create: {
              url: pdfUrl,
              fileName: pdfFilename,
              originalName: pdfFilename,
              mimeType: 'application/pdf',
              sizeBytes: pdfBytes.length,
              checksum: pdfChecksum,
              position: 0,
              thumbnailUrl: coverUrl,
            },
          },
        },
      });

      // Registro de Auditoria Imutável
      await prisma.auditLog.create({
        data: {
          userId: adminUserId,
          action: 'INGEST_ABIPEM',
          entity: 'Item',
          entityId: savedItem.id,
          before: undefined,
          after: {
            title: savedItem.title,
            slug: savedItem.slug,
            type: savedItem.type,
            collectionId,
          },
        },
      });
    }

    // Vincular à coleção caso não esteja
    const existingLink = await prisma.collectionOnItem.findUnique({
      where: {
        itemId_collectionId: {
          itemId: savedItem.id,
          collectionId,
        },
      },
    });
    if (!existingLink) {
      await prisma.collectionOnItem.create({
        data: {
          itemId: savedItem.id,
          collectionId,
          position: idx,
        },
      });
    }

    // Guardar a primeira capa de cada coleção para atualizar a imagem de capa da Coleção
    if (coverUrl && !firstCovers.has(itemData.collectionSlug)) {
      firstCovers.set(itemData.collectionSlug, coverUrl);
    }

    console.log(`  ✅ Item "${savedItem.title}" persistido com sucesso!`);
  }

  // 4. Atualizar capas das coleções com as imagens dos primeiros livros/documentos
  for (const [colSlug, coverUrl] of firstCovers.entries()) {
    console.log(`🖼️ Atualizando capa da coleção ${colSlug}...`);
    await prisma.collection.update({
      where: { slug: colSlug },
      data: { coverUrl },
    });
  }

  // Atualizar capa dos Grupos
  const biblioCover = firstCovers.get('regimes-proprios-aspectos-relevantes');
  if (biblioCover) {
    await prisma.group.update({
      where: { slug: 'biblioteca-e-publicacoes-tecnicas' },
      data: { coverUrl: biblioCover },
    });
  }

  const certCover = firstCovers.get('certidoes-e-regularidade');
  if (certCover) {
    await prisma.group.update({
      where: { slug: 'institucional-e-certidoes' },
      data: { coverUrl: certCover },
    });
  }

  // Limpar diretório temporário
  if (fs.existsSync(tmpDir)) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('\n🎉 Ingestão de acervos da ABIPEM concluída com êxito total!');
}

main()
  .catch((e) => {
    console.error('Fatal error na ingestão:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
