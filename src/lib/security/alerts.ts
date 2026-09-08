import 'server-only';
import { createHmac } from 'node:crypto';
import { logger } from '@/lib/logger';

export const SECURITY_ALERT_TYPE = {
  SESSION_HIJACK_ATTEMPT: 'SESSION_HIJACK_ATTEMPT',
  BRUTE_FORCE_LOCKOUT: 'BRUTE_FORCE_LOCKOUT',
  AUDIT_CHAIN_CORRUPTED: 'AUDIT_CHAIN_CORRUPTED',
  MALICIOUS_UPLOAD_BLOCKED: 'MALICIOUS_UPLOAD_BLOCKED',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  EMERGENCY_LOCKDOWN_TRIGGERED: 'EMERGENCY_LOCKDOWN_TRIGGERED',
} as const;

export type SecurityAlertType = (typeof SECURITY_ALERT_TYPE)[keyof typeof SECURITY_ALERT_TYPE];
export const SECURITY_ALERT_TYPES = Object.values(SECURITY_ALERT_TYPE);

export const SECURITY_SEVERITY = {
  CRITICAL: 'CRITICAL',
  HIGH: 'HIGH',
  WARNING: 'WARNING',
  INFO: 'INFO',
} as const;

export type SecurityAlertSeverity = (typeof SECURITY_SEVERITY)[keyof typeof SECURITY_SEVERITY];
export const SECURITY_SEVERITIES = Object.values(SECURITY_SEVERITY);

export interface SecurityAlertPayload {
  readonly type: SecurityAlertType;
  readonly severity: SecurityAlertSeverity;
  readonly message: string;
  readonly timestamp?: string;
  readonly userId?: string | null;
  readonly ip?: string | null;
  readonly details?: Record<string, unknown>;
}

export function getSecurityAlertWebhookUrl(): string | undefined {
  const url = process.env.SECURITY_ALERT_WEBHOOK_URL?.trim();
  return url && url.length > 0 ? url : undefined;
}

/** Assina o payload do alerta via HMAC-SHA256 usando AUTH_SECRET. */
export function signAlertPayload(payloadJson: string): string {
  const secret = process.env.AUTH_SECRET || 'fallback-secret-for-alert-signature';
  return createHmac('sha256', secret).update(payloadJson, 'utf8').digest('hex');
}

/** Despacha alerta para SIEM/webhook externo de forma assíncrona (fire-and-forget). */
export async function dispatchSecurityAlert(alert: SecurityAlertPayload): Promise<boolean> {
  const webhookUrl = getSecurityAlertWebhookUrl();

  const logPayload = {
    alertType: alert.type,
    severity: alert.severity,
    alertUserId: alert.userId,
    alertIp: alert.ip,
    alertDetails: alert.details,
    context: 'SecurityAlertSystem',
  };

  if (alert.severity === SECURITY_SEVERITY.CRITICAL || alert.severity === SECURITY_SEVERITY.HIGH) {
    logger.error(logPayload, `🚨 [ALERTA DE SEGURANÇA NSA/SIEM] ${alert.message}`);
  } else {
    logger.warn(logPayload, `⚠️ [ALERTA DE SEGURANÇA NSA/SIEM] ${alert.message}`);
  }

  if (!webhookUrl) {
    return false;
  }

  const enrichedPayload = {
    ...alert,
    timestamp: alert.timestamp ?? new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    clientId: process.env.CLIENT_ID || 'white-memo',
  };

  const bodyJson = JSON.stringify(enrichedPayload);
  const signature = signAlertPayload(bodyJson);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Security-Signature-SHA256': signature,
        'X-Security-Alert-Type': alert.type,
        'X-Security-Alert-Severity': alert.severity,
      },
      body: bodyJson,
      signal: controller.signal,
    });

    clearTimeout(timeout);
    return response.ok;
  } catch (error) {
    logger.warn({ error, context: 'dispatchSecurityAlert' }, 'Falha ao despachar alerta de segurança via webhook externo.');
    return false;
  }
}
