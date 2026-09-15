import { prisma } from '../db';
import { logger } from '../logger';
import {
  ReleaseChannel,
  ControlAuditAction,
  type PublishReleaseInput,
} from '../schemas/license';

export class ReleaseService {
  /**
   * Publica uma nova release de software do White Memo no catálogo do Control Plane.
   */
  public async publishRelease(input: PublishReleaseInput, operatorEmail?: string) {
    const release = await prisma.release.upsert({
      where: { version: input.version },
      update: {
        channel: input.channel,
        criticality: input.criticality,
        releaseNotes: input.releaseNotes,
        minDbVersion: input.minDbVersion || null,
        downloadUrl: input.downloadUrl || null,
        checksumSha256: input.checksumSha256 || null,
      },
      create: {
        version: input.version,
        channel: input.channel,
        criticality: input.criticality,
        releaseNotes: input.releaseNotes,
        minDbVersion: input.minDbVersion || null,
        downloadUrl: input.downloadUrl || null,
        checksumSha256: input.checksumSha256 || null,
      },
    });

    await prisma.controlAuditLog.create({
      data: {
        action: ControlAuditAction.RELEASE_PUBLISHED,
        operatorEmail: operatorEmail || 'system',
        entityType: 'Release',
        entityId: release.id,
        details: JSON.stringify({ version: release.version, channel: release.channel }),
      },
    });

    logger.info({ version: release.version, channel: release.channel }, '[ReleaseService] Release publicada');
    return release;
  }

  /**
   * Verifica se há atualizações disponíveis para a versão e canal informados.
   */
  public async checkRelease(
    currentVersion: string,
    channel: ReleaseChannel = ReleaseChannel.STABLE
  ) {
    const latest = await prisma.release.findFirst({
      where: { channel },
      orderBy: { publishedAt: 'desc' },
    });

    if (!latest) {
      return {
        updateAvailable: false,
        currentVersion,
        latestVersion: currentVersion,
      };
    }

    const isDifferent = latest.version !== currentVersion;

    return {
      updateAvailable: isDifferent,
      currentVersion,
      latestVersion: latest.version,
      release: isDifferent ? latest : undefined,
    };
  }
}

export const releaseService = new ReleaseService();
