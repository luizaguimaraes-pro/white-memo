import { prisma } from '../db';
import { logger } from '../logger';
import { verifyLicenseToken } from '../crypto/license-crypto';
import { getSigningKeys } from './license-service';
import {
  LicenseStatus,
  InstanceStatus,
  ReleaseChannel,
  type HeartbeatPayload,
} from '../schemas/license';

export const DirectiveLicenseStatus = {
  ACTIVE: 'ACTIVE',
  GRACE_PERIOD: 'GRACE_PERIOD',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
  SUSPENDED: 'SUSPENDED',
} as const satisfies Record<string, string>;

export type DirectiveLicenseStatus = (typeof DirectiveLicenseStatus)[keyof typeof DirectiveLicenseStatus];

export const HeartbeatStatus = {
  OK: 'OK',
  DEGRADED: 'DEGRADED',
  REJECTED: 'REJECTED',
} as const satisfies Record<string, string>;

export type HeartbeatStatus = (typeof HeartbeatStatus)[keyof typeof HeartbeatStatus];

export interface HeartbeatDirectives {
  readonly licenseStatus: DirectiveLicenseStatus;
  readonly killswitch: boolean;
  readonly message?: string;
  readonly warnings: string[];
  readonly allowedFeatures: Record<string, boolean>;
  readonly latestVersion: string;
  readonly updateAvailable: boolean;
  readonly nextHeartbeatSeconds: number;
}

export class TelemetryService {
  /**
   * Processa o heartbeat enviado periodicamente por uma instância cliente do White Memo.
   */
  public async processHeartbeat(
    payload: HeartbeatPayload,
    clientIp?: string
  ): Promise<{ status: HeartbeatStatus; directives: HeartbeatDirectives }> {
    const { licenseKey, metrics, appVersion, hostname, instanceFingerprint } = payload;

    const license = await prisma.license.findUnique({
      where: { licenseKey },
      include: { client: true },
    });

    // 1. Licença não encontrada
    if (!license) {
      logger.warn({ licenseKey, hostname }, '[TelemetryService] Heartbeat rejeitado: licença inexistente');
      return {
        status: HeartbeatStatus.REJECTED,
        directives: {
          licenseStatus: DirectiveLicenseStatus.REVOKED,
          killswitch: true,
          message: 'Chave de licença não reconhecida pelo servidor de controle.',
          warnings: ['Licença não encontrada no registro oficial.'],
          allowedFeatures: {},
          latestVersion: '1.0.0',
          updateAvailable: false,
          nextHeartbeatSeconds: 300,
        },
      };
    }

    // 2. Validação criptográfica da licença em vigor
    const { publicKeyPem } = getSigningKeys();
    const verification = verifyLicenseToken(license.token, publicKeyPem, {
      expectedDomain: hostname,
    });

    const warnings: string[] = [];
    let licenseStatus: DirectiveLicenseStatus = DirectiveLicenseStatus.ACTIVE;
    let killswitch = false;

    if (license.status === LicenseStatus.REVOKED) {
      licenseStatus = DirectiveLicenseStatus.REVOKED;
      killswitch = true;
      warnings.push(`Licença revogada: ${license.revocationReason || 'Acesso cancelado'}`);
    } else if (license.status === LicenseStatus.SUSPENDED) {
      licenseStatus = DirectiveLicenseStatus.SUSPENDED;
      killswitch = true;
      warnings.push('Licença temporariamente suspensa');
    } else if (!verification.valid) {
      if (verification.inGracePeriod) {
        licenseStatus = DirectiveLicenseStatus.GRACE_PERIOD;
        warnings.push(`Licença expirou! Operando em tolerância (${verification.daysUntilExpiration} dias restantes)`);
      } else {
        licenseStatus = DirectiveLicenseStatus.EXPIRED;
        killswitch = true;
        warnings.push(verification.error || 'Licença expirada.');
      }
    }

    // 3. Verificação de Cotas Contratadas
    const maxStorageBytes = BigInt(license.maxStorageGb) * BigInt(1024 * 1024 * 1024);
    const storageBytesBigInt = BigInt(metrics.storageBytes);

    if (storageBytesBigInt > maxStorageBytes) {
      const gbUsed = (Number(storageBytesBigInt) / (1024 * 1024 * 1024)).toFixed(1);
      warnings.push(`Cota de armazenamento excedida: ${gbUsed} GB utilizados (limite: ${license.maxStorageGb} GB).`);
    }

    if (metrics.itemCount > license.maxItems) {
      warnings.push(`Cota de itens do acervo excedida: ${metrics.itemCount} itens (limite: ${license.maxItems}).`);
    }

    // 4. Identificação ou Registro da Instância
    const now = new Date();

    let instance = await prisma.instance.findFirst({
      where: instanceFingerprint
        ? { instanceFingerprint }
        : { clientId: license.clientId, hostname: hostname || null },
    });

    if (instance) {
      instance = await prisma.instance.update({
        where: { id: instance.id },
        data: {
          licenseId: license.id,
          appVersion,
          hostname: hostname || instance.hostname,
          ipAddress: clientIp || instance.ipAddress,
          lastHeartbeatAt: now,
          status: killswitch ? InstanceStatus.UNLICENSED : InstanceStatus.ONLINE,
        },
      });
    } else {
      instance = await prisma.instance.create({
        data: {
          clientId: license.clientId,
          licenseId: license.id,
          instanceFingerprint: instanceFingerprint || null,
          hostname: hostname || null,
          ipAddress: clientIp || null,
          appVersion,
          lastHeartbeatAt: now,
          status: killswitch ? InstanceStatus.UNLICENSED : InstanceStatus.ONLINE,
        },
      });
    }

    // 5. Salvar Snapshot Temporal de Telemetria
    await prisma.telemetrySnapshot.create({
      data: {
        instanceId: instance.id,
        appVersion,
        itemCount: metrics.itemCount,
        groupCount: metrics.groupCount,
        collectionCount: metrics.collectionCount,
        storageBytes: storageBytesBigInt,
        userCount: metrics.userCount,
        dbHealthy: metrics.dbHealthy,
        storageHealthy: metrics.storageHealthy,
        ocrJobsPending: metrics.ocrJobsPending,
        systemUptimeSeconds: metrics.systemUptimeSeconds,
        rawPayload: JSON.stringify(metrics),
      },
    });

    // 6. Consultar se há atualização de software disponível
    const latestRelease = await prisma.release.findFirst({
      where: { channel: ReleaseChannel.STABLE },
      orderBy: { publishedAt: 'desc' },
    });

    const latestVersion = latestRelease?.version || appVersion;
    const updateAvailable = Boolean(latestRelease && latestRelease.version !== appVersion);

    // 7. Parse de Features Permitidas
    let allowedFeatures: Record<string, boolean> = {};
    try {
      allowedFeatures = JSON.parse(license.features);
    } catch {
      allowedFeatures = { ocrDeepSearch: true, auditChain: true, customDomain: true };
    }

    logger.info(
      {
        instanceId: instance.id,
        client: license.client.name,
        items: metrics.itemCount,
        licenseStatus,
      },
      '[TelemetryService] Heartbeat processado com sucesso'
    );

    const heartbeatStatus: HeartbeatStatus = killswitch
      ? HeartbeatStatus.REJECTED
      : warnings.length > 0
      ? HeartbeatStatus.DEGRADED
      : HeartbeatStatus.OK;

    return {
      status: heartbeatStatus,
      directives: {
        licenseStatus,
        killswitch,
        message: killswitch ? 'Instância bloqueada ou licença revogada.' : undefined,
        warnings,
        allowedFeatures,
        latestVersion,
        updateAvailable,
        nextHeartbeatSeconds: 900, // 15 minutos padrão
      },
    };
  }
}

export const telemetryService = new TelemetryService();
