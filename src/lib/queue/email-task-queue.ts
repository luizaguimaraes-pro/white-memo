import 'server-only';
import { randomUUID } from 'node:crypto';
import { logger } from '@/lib/logger';
import {
  verifySmtpConnectionAndSendTest,
  sendPasswordResetEmail,
  sendAccountConfirmationEmail,
} from '@/lib/email/dispatcher';
import { checkDomainDnsHealth, type DomainHealthResult } from '@/lib/email/dns-verifier';
import { audit } from '@/lib/auth';
import { AuditAction, AuditEntity, EMAIL_CONFIG_KEY } from '@/lib/constants';

export * from './email-task-contracts';
import {
  EmailTaskType,
  EmailTaskStatus,
  type TestEmailTaskData,
  type VerifyDnsTaskData,
  type PasswordResetTaskData,
  type AccountConfirmationTaskData,
  type EmailTaskJob,
  type SafeEmailTaskJob,
  type EmailQueueDetailedStatus,
} from './email-task-contracts';

export class EmailTaskQueue {
  private queue: EmailTaskJob[] = [];
  private activeJobs = new Map<string, EmailTaskJob>();
  private history: EmailTaskJob[] = [];
  private maxHistorySize = 100;
  private concurrencyLimit = 2;
  private completedCount = 0;
  private failedCount = 0;

  /**
   * Enfileira uma tarefa de e-mail ou diagnóstico DNS para processamento assíncrono.
   */
  public enqueue<TData, TResult>(
    type: EmailTaskType,
    data: TData,
    options?: { maxAttempts?: number }
  ): EmailTaskJob<TData, TResult> {
    const defaultMax =
      type === EmailTaskType.TEST_EMAIL || type === EmailTaskType.VERIFY_DNS ? 1 : 3;
    const maxAttempts = options?.maxAttempts ?? defaultMax;

    const job: EmailTaskJob<TData, TResult> = {
      id: randomUUID(),
      type,
      status: EmailTaskStatus.QUEUED,
      data,
      attempts: 0,
      maxAttempts,
      createdAt: new Date(),
    };

    this.queue.push(job as unknown as EmailTaskJob);
    logger.info(
      {
        jobId: job.id,
        type: job.type,
        pendingCount: this.queue.length,
        maxAttempts: job.maxAttempts,
      },
      '[EmailTaskQueue] Tarefa enfileirada para processamento em segundo plano'
    );

    // Agenda o ciclo do worker sem bloquear o ciclo de resposta atual
    setImmediate(() => {
      void this.processNext();
    });

    return job;
  }

  /**
   * Processa a próxima tarefa disponível respeitando o limite de concorrência.
   */
  public async processNext(): Promise<void> {
    if (this.activeJobs.size >= this.concurrencyLimit || this.queue.length === 0) {
      return;
    }

    const job = this.queue.shift();
    if (!job) return;

    job.status = EmailTaskStatus.PROCESSING;
    job.attempts++;
    job.startedAt = new Date();
    this.activeJobs.set(job.id, job);

    const startTime = performance.now();

    try {
      logger.info(
        { jobId: job.id, type: job.type, attempt: job.attempts },
        '[EmailTaskQueue] Iniciando processamento do job'
      );

      switch (job.type) {
        case EmailTaskType.TEST_EMAIL: {
          const payload = job.data as TestEmailTaskData;
          const testResult = await verifySmtpConnectionAndSendTest({
            recipientEmail: payload.recipientEmail,
          });

          if (!testResult.success) {
            job.status = EmailTaskStatus.FAILED;
            job.error = testResult.message;
          } else {
            if (payload.adminId) {
              try {
                await audit({
                  userId: payload.adminId,
                  action: AuditAction.EMAIL_TESTE_ENVIADO,
                  entity: AuditEntity.SystemSetting,
                  entityId: EMAIL_CONFIG_KEY,
                  after: {
                    recipientEmail: payload.recipientEmail,
                    queuedJobId: job.id,
                    timestamp: new Date().toISOString(),
                  },
                });
              } catch (auditErr) {
                logger.warn({ auditErr, jobId: job.id }, '[EmailTaskQueue] Falha não impeditiva ao registrar auditoria');
              }
            }

            job.status = EmailTaskStatus.COMPLETED;
            job.result = {
              message: testResult.message,
              details: testResult.details,
            };
            this.completedCount++;
          }
          break;
        }

        case EmailTaskType.VERIFY_DNS: {
          const payload = job.data as VerifyDnsTaskData;
          const health = await checkDomainDnsHealth(payload.domainOrEmail);
          job.status = EmailTaskStatus.COMPLETED;
          job.result = health;
          this.completedCount++;
          break;
        }

        case EmailTaskType.PASSWORD_RESET: {
          const payload = job.data as PasswordResetTaskData;
          const result = await sendPasswordResetEmail({
            to: payload.to,
            name: payload.name,
            resetUrl: payload.resetUrl,
          });

          if (payload.userId) {
            try {
              await audit({
                userId: payload.userId,
                action: AuditAction.RECUPERACAO_SENHA_SOLICITADA,
                entity: AuditEntity.User,
                entityId: payload.userId,
                after: {
                  to: payload.to,
                  queuedJobId: job.id,
                  sent: result.sent,
                  timestamp: new Date().toISOString(),
                },
              });
            } catch (auditErr) {
              logger.warn({ auditErr, jobId: job.id }, '[EmailTaskQueue] Falha não impeditiva ao registrar auditoria de redefinição');
            }
          }

          if (result.error) {
            job.status = EmailTaskStatus.FAILED;
            job.error = result.error;
          } else {
            job.status = EmailTaskStatus.COMPLETED;
            job.result = result;
            this.completedCount++;
          }
          break;
        }

        case EmailTaskType.ACCOUNT_CONFIRMATION: {
          const payload = job.data as AccountConfirmationTaskData;
          const result = await sendAccountConfirmationEmail({
            to: payload.to,
            name: payload.name,
            confirmUrl: payload.confirmUrl,
            isInvite: payload.isInvite,
          });

          if (result.error) {
            job.status = EmailTaskStatus.FAILED;
            job.error = result.error;
          } else {
            job.status = EmailTaskStatus.COMPLETED;
            job.result = result;
            this.completedCount++;
          }
          break;
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error({ err: message, jobId: job.id, type: job.type }, '[EmailTaskQueue] Erro inesperado ao processar job');
      job.status = EmailTaskStatus.FAILED;
      job.error = message;
    } finally {
      this.activeJobs.delete(job.id);

      const isFailed = job.status === EmailTaskStatus.FAILED;
      const shouldRetry = isFailed && job.attempts < job.maxAttempts;

      if (shouldRetry) {
        const backoffDelay = Math.min(1000 * Math.pow(2, job.attempts - 1), 8000);
        logger.warn(
          {
            jobId: job.id,
            type: job.type,
            attempt: job.attempts,
            maxAttempts: job.maxAttempts,
            retryInMs: backoffDelay,
          },
          '[EmailTaskQueue] Falha temporária no processamento. Agendando retry com backoff exponencial'
        );
        job.status = EmailTaskStatus.QUEUED;
        setTimeout(() => {
          this.queue.push(job);
          void this.processNext();
        }, backoffDelay);
      } else {
        if (isFailed) {
          this.failedCount++;
        }
        job.completedAt = new Date();
        job.durationMs = Math.round(performance.now() - startTime);
        this.history.unshift(job);

        if (this.history.length > this.maxHistorySize) {
          this.history.pop();
        }
      }

      // Processa a próxima tarefa caso haja pendências na fila
      void this.processNext();
    }
  }

  /**
   * Consulta o estado atual de um job por identificador único.
   */
  public getJob(id: string): SafeEmailTaskJob | null {
    const raw =
      this.activeJobs.get(id) ||
      this.queue.find((j) => j.id === id) ||
      this.history.find((j) => j.id === id);

    if (!raw) return null;

    return {
      id: raw.id,
      type: raw.type,
      status: raw.status,
      result: raw.result,
      error: raw.error,
      createdAt: raw.createdAt.toISOString(),
      startedAt: raw.startedAt ? raw.startedAt.toISOString() : undefined,
      completedAt: raw.completedAt ? raw.completedAt.toISOString() : undefined,
      durationMs: raw.durationMs,
    };
  }

  /**
   * Retorna estatísticas detalhadas de saúde da fila.
   */
  public getDetailedStatus(): EmailQueueDetailedStatus {
    const mapJob = (j: EmailTaskJob): SafeEmailTaskJob => ({
      id: j.id,
      type: j.type,
      status: j.status,
      result: j.result,
      error: j.error,
      createdAt: j.createdAt.toISOString(),
      startedAt: j.startedAt ? j.startedAt.toISOString() : undefined,
      completedAt: j.completedAt ? j.completedAt.toISOString() : undefined,
      durationMs: j.durationMs,
    });

    return {
      stats: {
        pending: this.queue.length,
        activeWorkers: this.activeJobs.size,
        concurrencyLimit: this.concurrencyLimit,
        completed: this.completedCount,
        failed: this.failedCount,
      },
      active: Array.from(this.activeJobs.values()).map(mapJob),
      queued: this.queue.map(mapJob),
    };
  }

  /**
   * Limpa o histórico de execuções (útil para suíte de testes).
   */
  public clear(): void {
    this.queue = [];
    this.activeJobs.clear();
    this.history = [];
    this.completedCount = 0;
    this.failedCount = 0;
  }
}

const globalForEmailQueue = globalThis as unknown as { emailTaskQueue?: EmailTaskQueue };

export const emailTaskQueue = globalForEmailQueue.emailTaskQueue ?? new EmailTaskQueue();

if (process.env.NODE_ENV !== 'production') {
  globalForEmailQueue.emailTaskQueue = emailTaskQueue;
}
