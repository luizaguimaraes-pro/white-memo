'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { logger } from '@/lib/logger';
import {
  issueLicenseSchema,
  createClientSchema,
  publishReleaseSchema,
  type IssueLicenseInput,
  type CreateClientInput,
  type PublishReleaseInput,
} from '@/lib/schemas/license';
import { LicenseFactory } from '@/lib/security/license-factory';
import {
  AuditSecurityInterceptor,
  AuditActionType,
} from '@/lib/security/audit-interceptor';
import { getClientIpFromRequest } from '@/lib/security/request-ip';

export type ActionResult<T = void> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

/**
 * Server Action para emissão e assinatura digital de uma nova licença.
 */
export async function issueLicenseAction(
  rawInput: unknown
): Promise<ActionResult<{ licenseKey: string }>> {
  try {
    const parsed = issueLicenseSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: 'Parâmetros de licenciamento inválidos.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data: IssueLicenseInput = parsed.data;

    // Localiza o cliente no banco
    const client = await db.client.findUnique({
      where: { id: data.clientId },
    });

    if (!client) {
      return { success: false, error: 'Instituição / Cliente não encontrado.' };
    }

    const maxStorageBytes = BigInt(data.maxStorageGb) * BigInt(1024 * 1024 * 1024);
    const validUntilDate = new Date(data.validUntil);

    // Factory pattern para criação e assinatura de alta entropia
    const signedLicense = await LicenseFactory.createSignedLicense({
      clientSlug: client.slug,
      plan: data.plan,
      maxItems: data.maxItems,
      maxStorageBytes,
      allowedDomains: data.allowedDomains,
      features: Object.keys(data.features).filter((k) => (data.features as Record<string, boolean>)[k]),
      validUntil: validUntilDate,
    });

    const license = await db.license.create({
      data: {
        clientId: client.id,
        licenseKey: signedLicense.licenseKey,
        token: signedLicense.signatureBase64,
        plan: data.plan,
        status: 'ACTIVE',
        validFrom: data.validFrom ? new Date(data.validFrom) : new Date(),
        validUntil: validUntilDate,
        gracePeriodDays: data.gracePeriodDays,
        maxItems: data.maxItems,
        maxStorageGb: data.maxStorageGb,
        maxUsers: data.maxUsers,
        features: JSON.stringify(data.features),
        allowedDomains: JSON.stringify(data.allowedDomains),
      },
    });

    const clientIp = await getClientIpFromRequest();

    // Auditoria imutável
    await AuditSecurityInterceptor.record({
      action: AuditActionType.LICENSE_ISSUED,
      entityType: 'License',
      entityId: license.id,
      actor: 'system-admin',
      clientIp: clientIp ?? undefined,
      payload: {
        licenseKey: license.licenseKey,
        clientId: client.id,
        clientSlug: client.slug,
        plan: license.plan,
      },
    });

    revalidatePath('/');
    revalidatePath('/licencas');
    revalidatePath('/clientes');

    return {
      success: true,
      data: { licenseKey: license.licenseKey },
      message: 'Licença digital emitida e assinada com sucesso.',
    };
  } catch (error) {
    logger.error({ error }, 'Falha na emissão de licença');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro interno ao emitir licença.',
    };
  }
}

/**
 * Server Action para cadastrar uma nova instituição/cliente.
 */
export async function createClientAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    const parsed = createClientSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: 'Dados de cadastro da instituição inválidos.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data: CreateClientInput = parsed.data;

    // Verifica unicidade de slug
    const existing = await db.client.findUnique({
      where: { slug: data.slug },
    });

    if (existing) {
      return {
        success: false,
        error: 'Já existe uma instituição com este identificador (slug).',
        fieldErrors: { slug: ['Slug já utilizado.'] },
      };
    }

    const client = await db.client.create({
      data: {
        name: data.name,
        slug: data.slug,
        document: data.document ?? null,
        contactName: data.contactName ?? null,
        contactEmail: data.contactEmail ?? null,
        contactPhone: data.contactPhone ?? null,
        plan: data.plan,
        notes: data.notes ?? null,
        status: 'ACTIVE',
      },
    });

    const clientIp = await getClientIpFromRequest();

    // Auditoria imutável
    await AuditSecurityInterceptor.record({
      action: AuditActionType.CLIENT_CREATED,
      entityType: 'Client',
      entityId: client.id,
      actor: 'system-admin',
      clientIp: clientIp ?? undefined,
      payload: { name: client.name, slug: client.slug, plan: client.plan },
    });

    revalidatePath('/');
    revalidatePath('/clientes');

    return {
      success: true,
      data: { id: client.id, slug: client.slug },
      message: 'Instituição cadastrada com sucesso.',
    };
  } catch (error) {
    logger.error({ error }, 'Falha no cadastro de cliente');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro interno ao cadastrar cliente.',
    };
  }
}

/**
 * Server Action para publicar uma nova release / patch.
 */
export async function publishReleaseAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; version: string }>> {
  try {
    const parsed = publishReleaseSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: 'Dados de publicação da versão inválidos.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data: PublishReleaseInput = parsed.data;

    const release = await db.release.create({
      data: {
        version: data.version.startsWith('v') ? data.version : `v${data.version}`,
        channel: data.channel,
        criticality: data.criticality,
        releaseNotes: data.releaseNotes,
        minDbVersion: data.minDbVersion ?? null,
        downloadUrl: data.downloadUrl ?? null,
        checksumSha256: data.checksumSha256 ?? null,
      },
    });

    const clientIp = await getClientIpFromRequest();

    // Auditoria imutável
    await AuditSecurityInterceptor.record({
      action: AuditActionType.RELEASE_PUBLISHED,
      entityType: 'Release',
      entityId: release.id,
      actor: 'system-admin',
      clientIp: clientIp ?? undefined,
      payload: { version: release.version, channel: release.channel, criticality: release.criticality },
    });

    revalidatePath('/');
    revalidatePath('/releases');

    return {
      success: true,
      data: { id: release.id, version: release.version },
      message: 'Nova versão publicada no canal com sucesso.',
    };
  } catch (error) {
    logger.error({ error }, 'Falha na publicação da release');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro interno ao publicar release.',
    };
  }
}

/**
 * Server Action para revogação de licença.
 */
export async function revokeLicenseAction(
  licenseId: string,
  reason?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const license = await db.license.update({
      where: { id: licenseId },
      data: {
        status: 'REVOKED',
      },
    });

    const clientIp = await getClientIpFromRequest();

    // Auditoria imutável
    await AuditSecurityInterceptor.record({
      action: AuditActionType.LICENSE_REVOKED,
      entityType: 'License',
      entityId: license.id,
      actor: 'system-admin',
      clientIp: clientIp ?? undefined,
      payload: { licenseKey: license.licenseKey, reason: reason ?? 'Revogação manual' },
    });

    revalidatePath('/');
    revalidatePath('/licencas');

    return {
      success: true,
      data: { id: license.id },
      message: 'Licença revogada com sucesso.',
    };
  } catch (error) {
    logger.error({ error }, 'Falha na revogação de licença');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro interno ao revogar licença.',
    };
  }
}
