import { describe, it, expect, vi, beforeEach } from 'vitest';

const auth = vi.hoisted(() => ({
  createSession: vi.fn(),
  destroySession: vi.fn(),
  verifyCredentials: vi.fn(),
  authenticateWithBruteForceProtection: vi.fn(),
  audit: vi.fn(),
}));
vi.mock('@/lib/auth', () => auth);

const cache = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock('next/cache', () => cache);

const nav = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock('next/navigation', () => nav);

import { login, logout } from '@/app/entrar/actions';
import { resetRateLimit } from '@/lib/security/rate-limiter';

function formulario(campos: Record<string, string>) {
  const form = new FormData();
  for (const [chave, valor] of Object.entries(campos)) form.append(chave, valor);
  return form;
}

/** Onde a action levou o navegador. */
function destino(): string {
  const chamada = nav.redirect.mock.calls.at(-1);
  return chamada ? String(chamada[0]) : '';
}

beforeEach(() => {
  vi.clearAllMocks();
  resetRateLimit();
  auth.verifyCredentials.mockResolvedValue(null);
  auth.authenticateWithBruteForceProtection.mockResolvedValue({
    success: false,
    error: 'E-mail ou senha incorretos.',
  });
});

describe('login — validação', () => {
  it('exige formatação correta dos dados antes de consultar o banco', async () => {
    await expect(login({}, formulario({}))).resolves.toEqual({ error: 'Formato de dados inválido.' });
    expect(auth.authenticateWithBruteForceProtection).not.toHaveBeenCalled();
  });

  it('senha em branco não passa', async () => {
    await expect(login({}, formulario({ email: 'a@b.org', senha: '' }))).resolves.toEqual({
      error: 'Campo obrigatório.',
    });
  });
});

describe('login — credenciais', () => {
  it('não distingue e-mail inexistente de senha errada', async () => {
    auth.authenticateWithBruteForceProtection.mockResolvedValue({
      success: false,
      error: 'E-mail ou senha incorretos.',
    });
    const estado = await login({}, formulario({ email: 'ninguem@x.org', senha: 'errada' }));
    // Distinguir entregaria a lista de usuários da instituição.
    expect(estado).toEqual({ error: 'E-mail ou senha incorretos.' });
    expect(auth.createSession).not.toHaveBeenCalled();
  });

  it('credencial recusada não gera registro de auditoria de login', async () => {
    await login({}, formulario({ email: 'a@b.org', senha: 'errada' }));
    expect(auth.audit).not.toHaveBeenCalled();
  });

  it('credencial correta abre sessão e registra o login', async () => {
    auth.authenticateWithBruteForceProtection.mockResolvedValue({
      success: true,
      user: { id: 'u1', role: 'CURADOR' },
    });
    await expect(login({}, formulario({ email: 'a@b.org', senha: 'certa' }))).rejects.toThrow('NEXT_REDIRECT');
    expect(auth.createSession).toHaveBeenCalledWith('u1', 'CURADOR');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/', 'layout');
    expect(auth.audit).toHaveBeenCalledWith({
      userId: 'u1',
      action: 'LOGIN',
      entity: 'User',
      entityId: 'u1',
      after: expect.any(Object),
    });
  });
});

describe('login — destino', () => {
  it('leva a equipe ao painel', async () => {
    auth.authenticateWithBruteForceProtection.mockResolvedValue({
      success: true,
      user: { id: 'u1', role: 'CURADOR' },
    });
    await expect(login({}, formulario({ email: 'a@b.org', senha: 'x' }))).rejects.toThrow();
    expect(destino()).toBe('/admin');
  });

  it('leva quem é só consulta à home, não ao painel', async () => {
    auth.authenticateWithBruteForceProtection.mockResolvedValue({
      success: true,
      user: { id: 'u9', role: 'CONSULTA' },
    });
    await expect(login({}, formulario({ email: 'a@b.org', senha: 'x' }))).rejects.toThrow();
    expect(destino()).toBe('/');
  });

  it('preserva o destino pedido pelo login interrompido', async () => {
    auth.authenticateWithBruteForceProtection.mockResolvedValue({
      success: true,
      user: { id: 'u1', role: 'ADMIN' },
    });
    await expect(
      login({}, formulario({ email: 'a@b.org', senha: 'x', proximo: '/admin/itens/123' })),
    ).rejects.toThrow();
    expect(destino()).toBe('/admin/itens/123');
  });

  it('recusa destino absoluto externo', async () => {
    auth.authenticateWithBruteForceProtection.mockResolvedValue({
      success: true,
      user: { id: 'u1', role: 'ADMIN' },
    });
    await expect(
      login({}, formulario({ email: 'a@b.org', senha: 'x', proximo: 'https://phishing.example/login' })),
    ).rejects.toThrow();
    expect(destino()).toBe('/admin');
  });

  it('recusa destino protocolo-relativo', async () => {
    auth.authenticateWithBruteForceProtection.mockResolvedValue({
      success: true,
      user: { id: 'u1', role: 'ADMIN' },
    });
    await expect(
      login({}, formulario({ email: 'a@b.org', senha: 'x', proximo: '//phishing.example' })),
    ).rejects.toThrow();
    expect(destino()).toBe('/admin');
  });

  /*
   * Defesa contra Open Redirect:
   * A guarda testa `startsWith('//')`, e previne a barra invertida, visto que o navegador
   * normaliza `\` para `/` no componente de autoridade, onde `Location:
   * /\phishing.example` seria seguido como `//phishing.example`.
   */
  it('barra invertida não atravessa a guarda de destino externo', async () => {
    auth.authenticateWithBruteForceProtection.mockResolvedValue({
      success: true,
      user: { id: 'u1', role: 'ADMIN' },
    });
    await expect(
      login({}, formulario({ email: 'a@b.org', senha: 'x', proximo: '/\\phishing.example' })),
    ).rejects.toThrow();
    expect(destino()).toBe('/admin');
  });

  it('destino "/admin" explícito não impede quem é consulta de ir para a home', async () => {
    auth.authenticateWithBruteForceProtection.mockResolvedValue({
      success: true,
      user: { id: 'u9', role: 'CONSULTA' },
    });
    await expect(
      login({}, formulario({ email: 'a@b.org', senha: 'x', proximo: '/admin' })),
    ).rejects.toThrow();
    expect(destino()).toBe('/');
  });
});

describe('logout', () => {
  it('apaga a sessão e volta para a home', async () => {
    await expect(logout()).rejects.toThrow('NEXT_REDIRECT');
    expect(auth.destroySession).toHaveBeenCalled();
    expect(cache.revalidatePath).toHaveBeenCalledWith('/', 'layout');
    expect(destino()).toBe('/');
  });
});
