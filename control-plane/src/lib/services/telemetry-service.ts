import { prisma } from '../db';
import { logger } from '../logger';
import { verifyLicenseToken } from '../crypto/license-crypto';
import { getSigningKeys } from './license-service';
import type { HeartbeatPayload } from '../schemas/license';

export interface HeartbeatDirectives {
  readonly licenseStatus: 'ACTIVE' | 'GRACE_PERIOD' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED';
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
  ): Promise<{ status: 'OK' | 'DEGRADED' | 'REJECTED'; directives: HeartbeatDirectives }> {
    const { licenseKey, metrics, appVersion, hostname, instanceFingerprint } = payload;

    const license = await prisma.license.findUnique({
      where: { licenseKey },
      include: { client: true },
    });

    // 1. Licença não encontrada
    if (!license) {
      logger.warn({ licenseKey, hostname }, '[TelemetryService] Heartbeat rejeitado: licença inexistente');
      return {
        status: 'REJECTED',
        directives: {
          licenseStatus: 'REVOKED',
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
    let licenseStatus: 'ACTIVE' | 'GRACE_PERIOD' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED' = 'ACTIVE';
    let killswitch = false;

    if (license.status === 'REVOKED') {
      licenseStatus = 'REVOKED';
      killswitch = true;
      warnings.push(`Licença revogada: ${license.revocationReason || 'Acesso cancelado'}`);
    } else if (license.status === 'SUSPENDED') {
      licenseStatus = 'SUSPENDED';
      killswitch = true;
      warnings.push('Licença temporariamente suspensa');
    } else if (!verification.valid) {
      if (verification.inGracePeriod) {
        licenseStatus = 'GRACE_PERIOD';
        warnings.push(`Licença expirou! Operando em tolerância (${verification.daysUntilExpiration} dias restantes)`);
      } else {
        licenseStatus = 'EXPIRED';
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
    const instanceWhere = instanceFingerprint
      ? { instanceFingerprint }
      : { id: `inst_${license.clientId}_${hostname || 'default'}` };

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
          status: killswitch ? 'UNLICENSED' : 'ONLINE',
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
          status: killswitch ? 'UNLICENSED' : 'ONLINE',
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
      where: { channel: 'STABLE' },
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

    return {
      status: killswitch ? 'REJECTED' : warnings.length > 0 ? 'DEGRADED' : 'OK',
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
