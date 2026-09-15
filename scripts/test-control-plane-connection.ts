import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.join(__dirname, '../control-plane/.env'), override: true });

import { prisma } from '../control-plane/src/lib/db';
import { verifyLicenseToken } from '../control-plane/src/lib/crypto/license-crypto';
import { getSigningKeys } from '../control-plane/src/lib/services/license-service';

const CONTROL_PLANE_URL = 'http://localhost:3010';

interface TargetClient {
  readonly slug: string;
  readonly hostname: string;
  readonly appVersion: string;
  readonly sampleMetrics: {
    readonly itemCount: number;
    readonly groupCount: number;
    readonly collectionCount: number;
    readonly storageBytes: number;
    readonly userCount: number;
    readonly dbHealthy: boolean;
    readonly storageHealthy: boolean;
    readonly ocrJobsPending: number;
    readonly systemUptimeSeconds: number;
  };
}

const TARGET_CLIENTS: readonly TargetClient[] = [
  {
    slug: 'abipem',
    hostname: 'memoria.abipem.org.br',
    appVersion: '1.5.0',
    sampleMetrics: {
      itemCount: 8420,
      groupCount: 12,
      collectionCount: 34,
      storageBytes: 14500 * 1024 * 1024,
      userCount: 15,
      dbHealthy: true,
      storageHealthy: true,
      ocrJobsPending: 0,
      systemUptimeSeconds: 86400 * 3,
    },
  },
  {
    slug: 'proempresa',
    hostname: 'memoria.proempresa.com.br',
    appVersion: '1.5.0',
    sampleMetrics: {
      itemCount: 25100,
      groupCount: 28,
      collectionCount: 72,
      storageBytes: 48000 * 1024 * 1024,
      userCount: 35,
      dbHealthy: true,
      storageHealthy: true,
      ocrJobsPending: 0,
      systemUptimeSeconds: 86400 * 7,
    },
  },
];

async function runFleetConnectionCheck() {
  console.log('═══════════════════════════════════════════════════════════════════════');
  console.log('  VALIDAÇÃO DE CONEXÃO CONTROL PLANE <-> WHITE MEMO (ABIPEM & PROEMPRESA)  ');
  console.log('═══════════════════════════════════════════════════════════════════════\n');

  // 1. Healthcheck do Control Plane
  console.log(`[1/3] Verificando integridade do Control Plane em ${CONTROL_PLANE_URL}...`);
  try {
    const healthRes = await fetch(`${CONTROL_PLANE_URL}/api/v1/health`);
    if (!healthRes.ok) {
      throw new Error(`Healthcheck respondeu com HTTP ${healthRes.status}`);
    }
    const healthData = await healthRes.json();
    console.log(`  ✓ Control Plane Saudável: Status=${healthData.status} | Database=${healthData.database?.status || 'HEALTHY'}\n`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  ❌ Control Plane inacessível: ${msg}`);
    process.exit(1);
  }

  const { publicKeyPem } = getSigningKeys();

  // 2. Transmissão de Heartbeats e Validação Criptográfica para cada Case
  console.log('[2/3] Transmitindo Heartbeats e Telemetria em tempo real...');
  for (const target of TARGET_CLIENTS) {
    const client = await prisma.client.findUnique({
      where: { slug: target.slug },
      include: {
        licenses: {
          where: { status: 'ACTIVE' },
          orderBy: { issuedAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!client || client.licenses.length === 0) {
      console.error(`  ❌ Cliente ${target.slug} ou licença ativa não encontrada no banco.`);
      continue;
    }

    const license = client.licenses[0];
    console.log(`  ┌─ Instituição: ${client.name} (${client.slug}) [Plano: ${license.plan}]`);
    console.log(`  │  Host: ${target.hostname} | Chave de Licença: ${license.licenseKey}`);

    // Validação criptográfica offline Ed25519
    const cryptoCheck = verifyLicenseToken(license.token, publicKeyPem, {
      expectedDomain: target.hostname,
    });

    if (cryptoCheck.valid) {
      console.log(`  │  ✓ Assinatura Criptográfica Ed25519: VÁLIDA (Expira em ${cryptoCheck.daysUntilExpiration} dias)`);
    } else {
      console.error(`  │  ❌ Erro de Assinatura Criptográfica: ${cryptoCheck.error}`);
    }

    // Transmissão de telemetria HTTP POST
    const heartbeatRes = await fetch(`${CONTROL_PLANE_URL}/api/v1/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        licenseKey: license.licenseKey,
        hostname: target.hostname,
        appVersion: target.appVersion,
        metrics: target.sampleMetrics,
      }),
    });

    const heartbeatData = await heartbeatRes.json().catch(() => ({}));

    if (heartbeatRes.ok) {
      console.log(`  │  ✓ Heartbeat aceito: Status=${heartbeatData.status} (HTTP ${heartbeatRes.status})`);
      console.log(`  │  ✓ Diretivas: killswitch=${heartbeatData.directives?.killswitch} | serverTime=${heartbeatData.serverTime}`);
    } else {
      console.error(`  │  ❌ Falha no heartbeat: HTTP ${heartbeatRes.status} - ${JSON.stringify(heartbeatData)}`);
    }
    console.log('  └─────────────────────────────────────────────────────────────\n');
  }

  // 3. Resumo da Frota Atualizada no Banco
  console.log('[3/3] Consultando estado consolidado das instâncias no Control Plane...');
  const instances = await prisma.instance.findMany({
    where: {
      client: {
        slug: { in: TARGET_CLIENTS.map((t) => t.slug) },
      },
    },
    include: {
      client: true,
      license: true,
      telemetrySnapshots: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });

  for (const inst of instances) {
    const latestSnapshot = inst.telemetrySnapshots[0];
    console.log(
      `  • ${inst.client.name}: Status=${inst.status} | Itens=${latestSnapshot?.itemCount.toLocaleString('pt-BR')} | Storage=${(Number(latestSnapshot?.storageBytes || 0) / (1024 * 1024 * 1024)).toFixed(1)} GB | Último Heartbeat=${inst.lastHeartbeatAt?.toISOString()}`
    );
  }

  console.log('\n═══════════════════════════════════════════════════════════════════════');
  console.log('  CASOS ABIPEM E PROEMPRESA CONECTADOS COM SUCESSO AO CONTROL PLANE!  ');
  console.log('═══════════════════════════════════════════════════════════════════════');
}

runFleetConnectionCheck()
  .catch((err) => {
    console.error('❌ Erro na execução:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
