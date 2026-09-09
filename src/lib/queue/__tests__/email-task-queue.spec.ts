import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('server-only', () => ({}));

const mockVerifySmtp = vi.fn();
const mockSendReset = vi.fn();
const mockSendConfirmation = vi.fn();
vi.mock('@/lib/email/dispatcher', () => ({
  verifySmtpConnectionAndSendTest: (...args: unknown[]) => mockVerifySmtp(...args),
  sendPasswordResetEmail: (...args: unknown[]) => mockSendReset(...args),
  sendAccountConfirmationEmail: (...args: unknown[]) => mockSendConfirmation(...args),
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

  it('deve processar tarefa PASSWORD_RESET e registrar auditoria quando userId informado', async () => {
    mockSendReset.mockResolvedValue({
      sent: true,
      url: 'http://localhost:3000/redefinir-senha?token=xyz',
    });

    const job = queue.enqueue(EmailTaskType.PASSWORD_RESET, {
      to: 'usuario@instituicao.gov.br',
      name: 'Nome do Usuário',
      resetUrl: '/redefinir-senha?token=xyz',
      userId: 'user_123',
    });

    await queue.processNext();

    const completed = queue.getJob(job.id);
    expect(completed?.status).toBe(EmailTaskStatus.COMPLETED);
    expect(mockSendReset).toHaveBeenCalledWith({
      to: 'usuario@instituicao.gov.br',
      name: 'Nome do Usuário',
      resetUrl: '/redefinir-senha?token=xyz',
    });
    expect(mockAudit).toHaveBeenCalledTimes(1);
  });

  it('deve processar tarefa ACCOUNT_CONFIRMATION com sucesso', async () => {
    mockSendConfirmation.mockResolvedValue({
      sent: true,
      url: 'http://localhost:3000/confirmar-conta?token=abc',
    });

    const job = queue.enqueue(EmailTaskType.ACCOUNT_CONFIRMATION, {
      to: 'novo@instituicao.gov.br',
      name: 'Novo Membro',
      confirmUrl: '/confirmar-conta?token=abc',
      isInvite: true,
    });

    await queue.processNext();

    const completed = queue.getJob(job.id);
    expect(completed?.status).toBe(EmailTaskStatus.COMPLETED);
    expect(mockSendConfirmation).toHaveBeenCalledWith({
      to: 'novo@instituicao.gov.br',
      name: 'Novo Membro',
      confirmUrl: '/confirmar-conta?token=abc',
      isInvite: true,
    });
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

  it('deve agendar retry quando a tentativa falhar e attempts < maxAttempts', async () => {
    vi.useFakeTimers();

    mockSendReset.mockResolvedValueOnce({
      sent: false,
      url: '/redefinir-senha?token=retry',
      error: 'Conexão SMTP temporariamente recusada',
    });

    const job = queue.enqueue(
      EmailTaskType.PASSWORD_RESET,
      {
        to: 'retry@instituicao.gov.br',
        name: 'Retry User',
        resetUrl: '/redefinir-senha?token=retry',
      },
      { maxAttempts: 2 }
    );

    expect(job.maxAttempts).toBe(2);

    // Primeira tentativa falha
    await queue.processNext();

    // Como attempts (1) < maxAttempts (2), o job deve ser requeued para retry
    expect(job.status).toBe(EmailTaskStatus.QUEUED);
    expect(job.attempts).toBe(1);

    vi.useRealTimers();
  });
});
