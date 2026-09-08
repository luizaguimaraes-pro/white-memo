import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('server-only', () => ({}));

const mockVerifySmtp = vi.fn();
vi.mock('@/lib/email/dispatcher', () => ({
  verifySmtpConnectionAndSendTest: (...args: unknown[]) => mockVerifySmtp(...args),
}));

const mockCheckDns = vi.fn();
vi.mock('@/lib/email/dns-verifier', () => ({
  checkDomainDnsHealth: (...args: unknown[]) => mockCheckDns(...args),
}));

const mockAudit = vi.fn().mockResolvedValue({ id: 'audit_1' });
vi.mock('@/lib/auth', () => ({
  audit: (...args: unknown[]) => mockAudit(...args),
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

import {
  EmailTaskQueue,
  EmailTaskType,
  EmailTaskStatus,
} from '../email-task-queue';

describe('EmailTaskQueue', () => {
  let queue: EmailTaskQueue;

  beforeEach(() => {
    vi.clearAllMocks();
    queue = new EmailTaskQueue();
  });

  it('deve enfileirar tarefa de teste de e-mail e retornar status QUEUED imediatamente', () => {
    const job = queue.enqueue(EmailTaskType.TEST_EMAIL, {
      recipientEmail: 'teste@dominio.com',
      adminId: 'admin_1',
    });

    expect(job.id).toBeDefined();
    expect(job.type).toBe(EmailTaskType.TEST_EMAIL);
    expect(job.status).toBe(EmailTaskStatus.QUEUED);
    expect(job.attempts).toBe(0);

    const queried = queue.getJob(job.id);
    expect(queried).not.toBeNull();
    expect(queried?.id).toBe(job.id);
  });

  it('deve processar tarefa TEST_EMAIL com sucesso e registrar auditoria', async () => {
    mockVerifySmtp.mockResolvedValue({
      success: true,
      message: 'Servidor validado e e-mail entregue com sucesso.',
      details: { host: 'smtp.teste.com', port: 587 },
    });

    const job = queue.enqueue(EmailTaskType.TEST_EMAIL, {
      recipientEmail: 'admin@dominio.com',
      adminId: 'admin_1',
    });

    await queue.processNext();

    const completedJob = queue.getJob(job.id);
    expect(completedJob).not.toBeNull();
    expect(completedJob?.status).toBe(EmailTaskStatus.COMPLETED);
    expect(completedJob?.result).toEqual({
      message: 'Servidor validado e e-mail entregue com sucesso.',
      details: { host: 'smtp.teste.com', port: 587 },
    });
    expect(mockAudit).toHaveBeenCalledTimes(1);
  });

  it('deve marcar status como FAILED quando o teste de SMTP retornar erro', async () => {
    mockVerifySmtp.mockResolvedValue({
      success: false,
      message: 'Falha de autenticação (535)',
    });

    const job = queue.enqueue(EmailTaskType.TEST_EMAIL, {
      recipientEmail: 'admin@dominio.com',
      adminId: 'admin_1',
    });

    await queue.processNext();

    const failedJob = queue.getJob(job.id);
    expect(failedJob?.status).toBe(EmailTaskStatus.FAILED);
    expect(failedJob?.error).toBe('Falha de autenticação (535)');
  });

  it('deve processar tarefa VERIFY_DNS com sucesso e disponibilizar os registros', async () => {
    const mockHealthResult = {
      domain: 'instituicao.gov.br',
      isHealthy: true,
      records: [
        {
          recordType: 'SPF' as const,
          status: 'VERIFIED' as const,
          title: 'Registro SPF',
          description: 'Válido',
          currentValue: 'v=spf1 include:_spf.google.com ~all',
          recommendedValue: 'v=spf1 include:_spf.google.com ~all',
        },
      ],
      guides: [],
    };

    mockCheckDns.mockResolvedValue(mockHealthResult);

    const job = queue.enqueue(EmailTaskType.VERIFY_DNS, {
      domainOrEmail: 'instituicao.gov.br',
    });

    await queue.processNext();

    const completed = queue.getJob(job.id);
    expect(completed?.status).toBe(EmailTaskStatus.COMPLETED);
    expect(completed?.result).toEqual(mockHealthResult);
  });

  it('deve capturar exceções não tratadas e marcar o job como FAILED', async () => {
    mockCheckDns.mockRejectedValue(new Error('DNS Timeout após 5000ms'));

    const job = queue.enqueue(EmailTaskType.VERIFY_DNS, {
      domainOrEmail: 'invalido.com',
    });

    await queue.processNext();

    const failed = queue.getJob(job.id);
    expect(failed?.status).toBe(EmailTaskStatus.FAILED);
    expect(failed?.error).toContain('DNS Timeout após 5000ms');
  });

  it('deve retornar null para tarefas inexistentes', () => {
    expect(queue.getJob('id_inexistente')).toBeNull();
  });
});
