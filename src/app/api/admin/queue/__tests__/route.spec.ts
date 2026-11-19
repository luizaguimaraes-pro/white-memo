// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Role } from '@/generated/prisma';

const mockGetCurrentUser = vi.fn();

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => mockGetCurrentUser(),
  can: (user: { role: Role } | null, allowed: readonly Role[]) =>
    Boolean(user && allowed.includes(user.role)),
  CAN_EDIT: [Role.ADMIN, Role.CURADOR, Role.COLABORADOR],
}));

vi.mock('@/lib/queue/media-queue', () => ({
  mediaQueue: {
    getDetailedStatus: () => ({ stats: { pending: 0, activeWorkers: 0, completed: 2, failed: 0 } }),
  },
}));

import { GET } from '../route';

describe('API /api/admin/queue Security', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna 401 quando usuário não está autenticado', async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const res = await GET();
    expect(res.status).toBe(401);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('retorna 403 quando usuário possui papel CONSULTA sem permissão de edição', async () => {
    mockGetCurrentUser.mockResolvedValue({ id: 'u1', role: Role.CONSULTA });
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it('retorna 200 com Cache-Control no-store para usuário com papel CAN_EDIT', async () => {
    mockGetCurrentUser.mockResolvedValue({ id: 'u2', role: Role.CURADOR });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });
});
