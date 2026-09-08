import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  dispatchSecurityAlert,
  signAlertPayload,
  getSecurityAlertWebhookUrl,
  SECURITY_ALERT_TYPE,
  SECURITY_SEVERITY,
} from '../alerts';

describe('Security Alerts & SIEM Integration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('retorna undefined quando SECURITY_ALERT_WEBHOOK_URL não está configurada', () => {
    delete process.env.SECURITY_ALERT_WEBHOOK_URL;
    expect(getSecurityAlertWebhookUrl()).toBeUndefined();
  });

  it('retorna a URL válida quando configurada', () => {
    process.env.SECURITY_ALERT_WEBHOOK_URL = 'https://siem.seguranca.gov.br/webhook';
    expect(getSecurityAlertWebhookUrl()).toBe('https://siem.seguranca.gov.br/webhook');
  });

  it('calcula a assinatura HMAC-SHA256 do payload determinístico', () => {
    process.env.AUTH_SECRET = 'chavesecreta-super-forte-com-32-chars-min';
    const sig1 = signAlertPayload('{"test":123}');
    const sig2 = signAlertPayload('{"test":123}');
    const sig3 = signAlertPayload('{"test":456}');

    expect(sig1).toBe(sig2);
    expect(sig1).not.toBe(sig3);
    expect(sig1).toMatch(/^[0-9a-f]{64}$/);
  });

  it('despacha alerta com cabeçalhos de segurança adequados quando webhook configurado', async () => {
    process.env.SECURITY_ALERT_WEBHOOK_URL = 'https://siem.seguranca.gov.br/webhook';
    process.env.AUTH_SECRET = 'chavesecreta-super-forte-com-32-chars-min';

    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);

    const sent = await dispatchSecurityAlert({
      type: SECURITY_ALERT_TYPE.SESSION_HIJACK_ATTEMPT,
      severity: SECURITY_SEVERITY.HIGH,
      message: 'Tentativa de sequestro de sessão detectada.',
      userId: 'user-xyz',
      ip: '192.168.1.100',
    });

    expect(sent).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://siem.seguranca.gov.br/webhook');
    expect(init.method).toBe('POST');
    expect(init.headers['X-Security-Alert-Type']).toBe(SECURITY_ALERT_TYPE.SESSION_HIJACK_ATTEMPT);
    expect(init.headers['X-Security-Alert-Severity']).toBe(SECURITY_SEVERITY.HIGH);
    expect(init.headers['X-Security-Signature-SHA256']).toBeDefined();
  });

  it('não lança exceção quando o webhook externo falha ou dá timeout', async () => {
    process.env.SECURITY_ALERT_WEBHOOK_URL = 'https://siem.seguranca.gov.br/webhook';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network connection timeout')));

    const sent = await dispatchSecurityAlert({
      type: SECURITY_ALERT_TYPE.BRUTE_FORCE_LOCKOUT,
      severity: SECURITY_SEVERITY.WARNING,
      message: 'Bloqueio de conta por tentativas repetidas.',
    });

    expect(sent).toBe(false);
  });
});
