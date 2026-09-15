import 'server-only';
import { db } from '@/lib/db';
import { logger } from '@/lib/logger';

export enum AuditActionType {
  CLIENT_CREATED = 'CLIENT_CREATED',
  CLIENT_UPDATED = 'CLIENT_UPDATED',
  LICENSE_ISSUED = 'LICENSE_ISSUED',
  LICENSE_REVOKED = 'LICENSE_REVOKED',
  RELEASE_PUBLISHED = 'RELEASE_PUBLISHED',
  TELEMETRY_RECORDED = 'TELEMETRY_RECORDED',
  SECURITY_CHALLENGE = 'SECURITY_CHALLENGE',
}

export interface AuditRecordParams {
  readonly action: AuditActionType;
  readonly entityType: string;
  readonly entityId: string;
  readonly actor: string;
  readonly payload?: Record<string, unknown>;
  readonly clientIp?: string;
}

/**
 * GoF Proxy / Interceptor Pattern: Garante a imutabilidade e persistência de trilhas
 * de auditoria forense para todas as operações críticas do Control Plane.
 */
export class AuditSecurityInterceptor {
  /**
   * Grava um registro imutável de auditoria no banco de dados com isolamento e tolerância a falhas.
   */
  public static async record(params: AuditRecordParams): Promise<void> {
    try {
      await db.controlAuditLog.create({
        data: {
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          operatorEmail: params.actor,
          details: params.payload ? JSON.stringify(params.payload) : null,
          ipAddress: params.clientIp || '127.0.0.1',
        },
      });

      logger.info(
        {
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          actor: params.actor,
        },
        'Registro de auditoria gravado com sucesso'
      );
    } catch (error) {
      // Falha de auditoria é logada criticamente mas não derruba a transação se já commitada
      logger.error(
        { error, params },
        'ALERTA CRÍTICO: Falha ao registrar log de auditoria no banco de dados'
      );
    }
  }

  /**
   * Envolve uma operação com interceptação de auditoria automática.
   */
  public static async executeWithAudit<T>(
    params: Omit<AuditRecordParams, 'entityId' | 'payload'>,
    operation: () => Promise<{ result: T; entityId: string; payload?: Record<string, unknown> }>
  ): Promise<T> {
    const { result, entityId, payload } = await operation();

    await this.record({
      ...params,
      entityId,
      payload,
    });

    return result;
  }
}
