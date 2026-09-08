import type { DomainHealthResult } from '@/lib/email/types';

export enum EmailTaskType {
  TEST_EMAIL = 'TEST_EMAIL',
  VERIFY_DNS = 'VERIFY_DNS',
}

export enum EmailTaskStatus {
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export const EMAIL_TASK_TYPE = EmailTaskType;
export const EMAIL_TASK_STATUS = EmailTaskStatus;

export interface TestEmailTaskData {
  readonly recipientEmail: string;
  readonly adminId: string;
}

export interface VerifyDnsTaskData {
  readonly domainOrEmail: string;
}

export interface TestEmailTaskResult {
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

export type VerifyDnsTaskResult = DomainHealthResult;

export interface EmailTaskJob<TData = unknown, TResult = unknown> {
  readonly id: string;
  readonly type: EmailTaskType;
  status: EmailTaskStatus;
  readonly data: TData;
  result?: TResult;
  error?: string;
  attempts: number;
  maxAttempts: number;
  readonly createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  durationMs?: number;
}

export interface SafeEmailTaskJob {
  readonly id: string;
  readonly type: EmailTaskType;
  readonly status: EmailTaskStatus;
  readonly result?: unknown;
  readonly error?: string;
  readonly createdAt: string;
  readonly startedAt?: string;
  readonly completedAt?: string;
  readonly durationMs?: number;
}

export interface EmailQueueDetailedStatus {
  readonly stats: {
    readonly pending: number;
    readonly activeWorkers: number;
    readonly concurrencyLimit: number;
    readonly completed: number;
    readonly failed: number;
  };
  readonly active: readonly SafeEmailTaskJob[];
  readonly queued: readonly SafeEmailTaskJob[];
}
