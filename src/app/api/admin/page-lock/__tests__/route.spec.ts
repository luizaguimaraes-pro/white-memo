import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Role } from '@/generated/prisma';

const mockGetCurrentUser = vi.fn();
const mockFindUnique = vi.fn();
const mockUpsert = vi.fn();
const mockDelete = vi.fn();

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => mockGetCurrentUser(),
  can: (user: { role: Role } | null, allowed: readonly Role[]) =>
    Boolean(user && allowed.includes(user.role)),
  CAN_EDIT: [Role.ADMIN, Role.CURADOR, Role.COLABORADOR],
}));

vi.mock('@/lib/db', () => ({
  prisma: {
    systemSetting: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      upsert: (...args: unknown[]) => mockUpsert(...args),
      delete: (...args: unknown[]) => mockDelete(...args),
    },
  },
}));

import { POST, DELETE } from '../route';

describe('API /api/admin/page-lock', () => {
  const userA = {
    id: 'user-a',
    email: 'curador.a@acervo.org',
    name: 'Curador A',
    role: Role.CURADOR,
  };

  const userB = {
    id: 'user-b',
    email: 'curador.b@acervo.org',
    name: 'Curador B',
    role: Role.ADMIN,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna 401 quando o usuário não está autenticado', async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const req = new Request('http://localhost:3000/api/admin/page-lock?scope=home', {
      method: 'POST',
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('adquire a trava quando a página está livre', async () => {
    mockGetCurrentUser.mockResolvedValue(userA);
    mockFindUnique.mockResolvedValue(null);
    mockUpsert.mockResolvedValue({});

    const req = new Request('http://localhost:3000/api/admin/page-lock?scope=home', {
      method: 'POST',
    });
    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.locked).toBe(false);
    expect(data.lockedBy).toBe('Curador A (curador.a@acervo.org)');
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { key: 'page_lock:home' },
      }),
    );
  });

  it('informa locked: true quando outro curador detém trava ativa (< 2 min)', async () => {
    mockGetCurrentUser.mockResolvedValue(userB);
    mockFindUnique.mockResolvedValue({
      key: 'page_lock:home',
      value: {
        userId: userA.id,
        userEmail: userA.email,
        userName: 'Curador A (curador.a@acervo.org)',
        lockedAt: new Date().toISOString(),
      },
    });

    const req = new Request('http://localhost:3000/api/admin/page-lock?scope=home', {
      method: 'POST',
    });
    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.locked).toBe(true);
    expect(data.lockedBy).toBe('Curador A (curador.a@acervo.org)');
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it('assume a trava se a trava anterior estiver expirada (> 2 min)', async () => {
    mockGetCurrentUser.mockResolvedValue(userB);
    const expiredDate = new Date(Date.now() - 3 * 60 * 1000).toISOString();
    mockFindUnique.mockResolvedValue({
      key: 'page_lock:pages/historia',
      value: {
        userId: userA.id,
        userEmail: userA.email,
        userName: 'Curador A (curador.a@acervo.org)',
        lockedAt: expiredDate,
      },
    });
    mockUpsert.mockResolvedValue({});

    const req = new Request('http://localhost:3000/api/admin/page-lock?scope=pages/historia', {
      method: 'POST',
    });
    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.locked).toBe(false);
    expect(data.lockedBy).toBe('Curador B (curador.b@acervo.org)');
    expect(mockUpsert).toHaveBeenCalled();
  });

  it('libera a trava via DELETE apenas quando pertence ao usuário atual', async () => {
    mockGetCurrentUser.mockResolvedValue(userA);
    mockFindUnique.mockResolvedValue({
      key: 'page_lock:home',
      value: {
        userId: userA.id,
        userEmail: userA.email,
        userName: 'Curador A (curador.a@acervo.org)',
        lockedAt: new Date().toISOString(),
      },
    });
    mockDelete.mockResolvedValue({});

    const req = new Request('http://localhost:3000/api/admin/page-lock?scope=home', {
      method: 'DELETE',
    });
    const res = await DELETE(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.released).toBe(true);
    expect(mockDelete).toHaveBeenCalledWith({ where: { key: 'page_lock:home' } });
  });
});

