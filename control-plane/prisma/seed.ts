import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.join(__dirname, '../.env'), override: true });

import { prisma } from '../src/lib/db';
import { licenseService } from '../src/lib/services/license-service';
import { releaseService } from '../src/lib/services/release-service';
import { LicensePlan, ReleaseChannel, ReleaseCriticality, ClientStatus, InstanceStatus } from '../src/lib/schemas/license';

interface SeedClientConfig {
  readonly slug: string;
  readonly name: string;
  readonly document: string;
  readonly contactName: string;
  readonly contactEmail: string;
  readonly contactPhone: string;
  readonly plan: LicensePlan;
  readonly notes: string;
  readonly maxItems: number;
  readonly maxStorageGb: number;
  readonly maxUsers: number;
  readonly allowedDomains: readonly string[];
  readonly hostname: string;
  readonly ipAddress: string;
  readonly metrics: {
    readonly itemCount: number;
    readonly groupCount: number;
    readonly collectionCount: number;
    readonly storageMb: number;
    readonly userCount: number;
  };
}

const SEED_CLIENTS: readonly SeedClientConfig[] = [
  {
    slug: 'abipem',
    name: 'ABIPEM - Associação Brasileira de Instituições de Previdência',
    document: '00.589.658/0001-44',
    contactName: 'Secretaria Executiva & Acervo Previdenciário',
    contactEmail: 'contato@abipem.org.br',
    contactPhone: '(61) 3321-7000',
    plan: LicensePlan.GOV,
    notes: 'Contrato nº 2026/01 - Centro de Memória Histórica da Previdência Pública Brasileira.',
    maxItems: 150000,
    maxStorageGb: 500,
    maxUsers: 50,
    allowedDomains: ['abipem.org.br', 'memoria.abipem.org.br', 'localhost', '*'],
    hostname: 'memoria.abipem.org.br',
    ipAddress: '189.120.45.10',
    metrics: {
      itemCount: 8420,
      groupCount: 12,
      collectionCount: 34,
      storageMb: 14500,
      userCount: 15,
    },
  },
  {
    slug: 'proempresa',
    name: 'Pró-Empresa Tecnologia & Inovação',
    document: '14.285.912/0001-30',
    contactName: 'Engenharia de Software & Plataforma',
    contactEmail: 'contato@proempresa.com.br',
    contactPhone: '(61) 3040-5000',
    plan: LicensePlan.ENTERPRISE,
    notes: 'Instância Corporativa Central / Hub Institucional Pró-Empresa.',
    maxItems: 500000,
    maxStorageGb: 1000,
    maxUsers: 100,
    allowedDomains: ['proempresa.com.br', 'memoria.proempresa.com.br', 'localhost', '*'],
    hostname: 'memoria.proempresa.com.br',
    ipAddress: '177.136.240.12',
    metrics: {
      itemCount: 25100,
      groupCount: 28,
      collectionCount: 72,
      storageMb: 48000,
      userCount: 35,
    },
  },
  {
    slug: 'instituto-memoria',
    name: 'Instituto de Memória & Patrimônio Histórico',
    document: '12.345.678/0001-90',
    contactName: 'Diretoria de Tecnologia & Acervo',
    contactEmail: 'tecnologia@institutomemoria.org.br',
    contactPhone: '(11) 3456-7890',
    plan: LicensePlan.PRO,
    notes: 'Acervo Cultural e Histórico Municipal.',
    maxItems: 50000,
    maxStorageGb: 100,
    maxUsers: 20,
    allowedDomains: ['institutomemoria.org.br', 'localhost', '*'],
    hostname: 'memoria.instituto.org.br',
    ipAddress: '187.55.120.88',
    metrics: {
      itemCount: 1420,
      groupCount: 4,
      collectionCount: 18,
      storageMb: 4500,
      userCount: 6,
    },
  },
];

async function seed() {
  console.log('🌱 Semeando banco de dados do Control Plane com casos ABIPEM e Pró-Empresa...');

  // 1. Cadastrar Releases no Catálogo
  await releaseService.publishRelease(
    {
      version: '1.5.0',
      channel: ReleaseChannel.STABLE,
      criticality: ReleaseCriticality.RECOMMENDED,
      releaseNotes: '• Motor criptográfico Ed25519 integrado\n• Monitoramento contínuo de telemetria e integridade\n• Otimizações de pipeline OCR e busca semântica em lote',
      downloadUrl: 'https://registry.proempresa.com.br/releases/white-memo-v1.5.0.tar.gz',
    },
    'releases@proempresa.com.br'
  );

  console.log('✓ Release v1.5.0 cadastrada no canal STABLE.');

  // 2. Provisionar Clientes, Licenças e Instâncias
  for (const clientConfig of SEED_CLIENTS) {
    const client = await prisma.client.upsert({
      where: { slug: clientConfig.slug },
      update: {
        name: clientConfig.name,
        document: clientConfig.document,
        contactName: clientConfig.contactName,
        contactEmail: clientConfig.contactEmail,
        contactPhone: clientConfig.contactPhone,
        plan: clientConfig.plan,
        notes: clientConfig.notes,
        status: ClientStatus.ACTIVE,
      },
      create: {
        name: clientConfig.name,
        slug: clientConfig.slug,
        document: clientConfig.document,
        contactName: clientConfig.contactName,
        contactEmail: clientConfig.contactEmail,
        contactPhone: clientConfig.contactPhone,
        plan: clientConfig.plan,
        status: ClientStatus.ACTIVE,
        notes: clientConfig.notes,
      },
    });

    console.log(`✓ Cliente: ${client.name} (${client.slug})`);

    // Limpa licenças anteriores com chaves efêmeras e emite licença canônica assinada
    await prisma.license.deleteMany({
      where: { clientId: client.id },
    });

    const issued = await licenseService.issueLicense(
      {
        clientId: client.id,
        plan: clientConfig.plan,
        validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString(),
        gracePeriodDays: 30,
        maxItems: clientConfig.maxItems,
        maxStorageGb: clientConfig.maxStorageGb,
        maxUsers: clientConfig.maxUsers,
        features: {
          ocrDeepSearch: true,
          auditChain: true,
          customDomain: true,
          voiceReading: true,
          apiAccess: true,
        },
        allowedDomains: [...clientConfig.allowedDomains],
      },
      'engenharia@proempresa.com.br'
    );
    const license = issued.license;

    console.log(`  └─ Licença Ed25519: ${license.licenseKey} [${license.plan}]`);

    const instanceId = `inst_${client.slug}_production`;
    const instance = await prisma.instance.upsert({
      where: { id: instanceId },
      update: {
        lastHeartbeatAt: new Date(),
        status: InstanceStatus.ONLINE,
        hostname: clientConfig.hostname,
        ipAddress: clientConfig.ipAddress,
        appVersion: '1.5.0',
        licenseId: license.id,
      },
      create: {
        id: instanceId,
        clientId: client.id,
        licenseId: license.id,
        hostname: clientConfig.hostname,
        ipAddress: clientConfig.ipAddress,
        appVersion: '1.5.0',
        lastHeartbeatAt: new Date(),
        status: InstanceStatus.ONLINE,
      },
    });

    await prisma.telemetrySnapshot.create({
      data: {
        instanceId: instance.id,
        appVersion: '1.5.0',
        itemCount: clientConfig.metrics.itemCount,
        groupCount: clientConfig.metrics.groupCount,
        collectionCount: clientConfig.metrics.collectionCount,
        storageBytes: BigInt(clientConfig.metrics.storageMb) * BigInt(1024 * 1024),
        userCount: clientConfig.metrics.userCount,
        dbHealthy: true,
        storageHealthy: true,
        ocrJobsPending: 0,
        systemUptimeSeconds: 86400 * 7,
      },
    });

    console.log(`  └─ Instância Online: ${instance.hostname} (${clientConfig.metrics.itemCount.toLocaleString('pt-BR')} itens)`);
  }

  console.log('🎉 Seed do Control Plane concluído com sucesso!');
}

seed()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
