import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getQueueStatus, retryQueueJob, retryAllFailedJobs, clearQueueHistory } from '../actions';

vi.mock('@/lib/auth', () => ({
  requireRole: vi.fn().mockResolvedValue({ id: 'user-1', name: 'Admin', role: 'ADMIN' }),
  CAN_EDIT: ['ADMIN', 'EDITOR'],
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

describe('Admin Filas Actions', () => {
  it('retorna o status da fila quando autorizado', async () => {
    const status = await getQueueStatus();
    expect(status).toHaveProperty('stats');
    expect(status).toHaveProperty('queued');
    expect(status).toHaveProperty('active');
    expect(status).toHaveProperty('history');
  });

  it('limpa o histórico da fila com sucesso', async () => {
    const res = await clearQueueHistory();
    expect(res.success).toBe(true);
  });

  it('tenta reenfileirar job com falha', async () => {
    const res = await retryQueueJob('non-existent-id');
    expect(res.success).toBe(false);
  });

  it('tenta reenfileirar todos os jobs com falha', async () => {
    const res = await retryAllFailedJobs();
    expect(res.count).toBe(0);
  });
});
