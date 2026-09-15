import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.join(__dirname, '../.env'), override: true });

import { prisma } from '../src/lib/db';
import { licenseService } from '../src/lib/services/license-service';
import { releaseService } from '../src/lib/services/release-service';
import { LicensePlan, ReleaseChannel, ReleaseCriticality, ClientStatus, InstanceStatus } from '../src/lib/schemas/license';

async function seed() {
  console.log('🌱 Semeando banco de dados do Control Plane...');

  // 1. Criar ou atualizar Cliente inicial
  const client = await prisma.client.upsert({
    where: { slug: 'instituto-memoria' },
    update: {},
    create: {
      name: 'Instituto de Memória & Patrimônio Histórico',
      slug: 'instituto-memoria',
      document: '12.345.678/0001-90',
      contactName: 'Diretoria de Tecnologia & Acervo',
      contactEmail: 'tecnologia@institutomemoria.org.br',
      contactPhone: '(11) 3456-7890',
      plan: LicensePlan.PRO,
      status: ClientStatus.ACTIVE,
    },
  });

  console.log(`✓ Cliente criado/verificado: ${client.name} (${client.slug})`);

  // 2. Criar ou verificar Licença Ed25519
  const existingLicense = await prisma.license.findFirst({
    where: { clientId: client.id },
  });

  const license =
    existingLicense ??
    (
      await licenseService.issueLicense(
        {
          clientId: client.id,
          plan: LicensePlan.PRO,
          validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString(), // 1 ano
          gracePeriodDays: 15,
          maxItems: 50000,
          maxStorageGb: 100,
          maxUsers: 20,
          features: {
            ocrDeepSearch: true,
            auditChain: true,
            customDomain: true,
            voiceReading: true,
            apiAccess: true,
          },
          allowedDomains: ['localhost', 'institutomemoria.org.br', '*'],
        },
        'engenharia@proempresa.com.br'
      )
    ).license;

  console.log(`✓ Licença Ed25519 configurada: ${license.licenseKey}`);

  // 3. Registrar Release Inicial no Catálogo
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

  // 4. Instância Simulada Online
  const instance = await prisma.instance.upsert({
    where: { id: `inst_${client.id}_demo` },
    update: {
      lastHeartbeatAt: new Date(),
      status: InstanceStatus.ONLINE,
    },
    create: {
      id: `inst_${client.id}_demo`,
      clientId: client.id,
      licenseId: license.id,
      hostname: 'memoria.instituto.org.br',
      ipAddress: '177.136.240.12',
      appVersion: '1.5.0',
      lastHeartbeatAt: new Date(),
      status: InstanceStatus.ONLINE,
    },
  });

  await prisma.telemetrySnapshot.create({
    data: {
      instanceId: instance.id,
      appVersion: '1.5.0',
      itemCount: 1420,
      groupCount: 4,
      collectionCount: 18,
      storageBytes: BigInt(4500) * BigInt(1024 * 1024), // ~4.5 GB
      userCount: 6,
      dbHealthy: true,
      storageHealthy: true,
      ocrJobsPending: 0,
      systemUptimeSeconds: 86400,
    },
  });

  console.log('✓ Instância e telemetria inicial configuradas.');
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
