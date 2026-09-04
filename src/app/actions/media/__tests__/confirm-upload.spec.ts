import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock da sessão e autorização
const mockCurrentUser = vi.fn();
vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return {
    ...actual,
    getCurrentUser: () => mockCurrentUser(),
  };
});

import { confirmUpload } from '../confirm-upload';

beforeEach(() => {
  vi.clearAllMocks();
  // Usuário padrão com permissão CAN_EDIT
  mockCurrentUser.mockResolvedValue({ id: 'admin-01', role: 'ADMIN' });
});

describe('confirmUpload', () => {
  it('devolve sucesso para a chave informada', async () => {
    await expect(confirmUpload('uploads/tmp/abc-foto.png')).resolves.toEqual({ success: true });
  });

  it('deveria recusar chave fora de uploads/tmp/', async () => {
    await expect(confirmUpload('../../etc/passwd')).rejects.toThrow();
  });

  it('deveria recusar chave vazia', async () => {
    await expect(confirmUpload('')).rejects.toThrow();
  });

  it('deveria recusar path traversal com ..', async () => {
    await expect(confirmUpload('uploads/tmp/../../../etc/shadow')).rejects.toThrow('caminho inválido');
  });

  it('deveria recusar usuário sem permissão', async () => {
    mockCurrentUser.mockResolvedValue({ id: 'leitor-01', role: 'CONSULTA' });
    await expect(confirmUpload('uploads/tmp/abc.png')).rejects.toThrow('permissão');
  });

  it('deveria recusar sessão inválida', async () => {
    mockCurrentUser.mockResolvedValue(null);
    await expect(confirmUpload('uploads/tmp/abc.png')).rejects.toThrow('permissão');
  });
});
