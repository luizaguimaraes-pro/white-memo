import { describe, it, expect, vi, beforeEach } from 'vitest';

const auth = vi.hoisted(() => ({
  createSession: vi.fn(),
  destroySession: vi.fn(),
  verifyCredentials: vi.fn(),
  audit: vi.fn(),
}));
vi.mock('@/lib/auth', () => auth);

const nav = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock('next/navigation', () => nav);

import { login, logout } from '@/app/entrar/actions';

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
  auth.verifyCredentials.mockResolvedValue(null);
});

describe('login — validação', () => {
  it('exige e-mail e senha antes de consultar o banco', async () => {
    await expect(login({}, formulario({}))).resolves.toEqual({ error: 'Informe e-mail e senha.' });
    expect(auth.verifyCredentials).not.toHaveBeenCalled();
  });

  it('senha em branco não passa', async () => {
    await expect(login({}, formulario({ email: 'a@b.org', senha: '' }))).resolves.toEqual({
      error: 'Informe e-mail e senha.',
    });
  });
});

describe('login — credenciais', () => {
  it('não distingue e-mail inexistente de senha errada', async () => {
    auth.verifyCredentials.mockResolvedValue(null);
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
    auth.verifyCredentials.mockResolvedValue({ id: 'u1', role: 'CURADOR' });
    await expect(login({}, formulario({ email: 'a@b.org', senha: 'certa' }))).rejects.toThrow('NEXT_REDIRECT');
    expect(auth.createSession).toHaveBeenCalledWith('u1');
    expect(auth.audit).toHaveBeenCalledWith({
      userId: 'u1',
      action: 'LOGIN',
      entity: 'User',
      entityId: 'u1',
    });
  });
});

describe('login — destino', () => {
  it('leva a equipe ao painel', async () => {
    auth.verifyCredentials.mockResolvedValue({ id: 'u1', role: 'CURADOR' });
    await expect(login({}, formulario({ email: 'a@b.org', senha: 'x' }))).rejects.toThrow();
    expect(destino()).toBe('/admin');
  });

  it('leva quem é só consulta à home, não ao painel', async () => {
    auth.verifyCredentials.mockResolvedValue({ id: 'u9', role: 'CONSULTA' });
    await expect(login({}, formulario({ email: 'a@b.org', senha: 'x' }))).rejects.toThrow();
    expect(destino()).toBe('/');
  });

  it('preserva o destino pedido pelo login interrompido', async () => {
    auth.verifyCredentials.mockResolvedValue({ id: 'u1', role: 'ADMIN' });
    await expect(
      login({}, formulario({ email: 'a@b.org', senha: 'x', proximo: '/admin/itens/123' })),
    ).rejects.toThrow();
    expect(destino()).toBe('/admin/itens/123');
  });

  it('recusa destino absoluto externo', async () => {
    auth.verifyCredentials.mockResolvedValue({ id: 'u1', role: 'ADMIN' });
    await expect(
      login({}, formulario({ email: 'a@b.org', senha: 'x', proximo: 'https://phishing.example/login' })),
    ).rejects.toThrow();
    expect(destino()).toBe('/admin');
  });

  it('recusa destino protocolo-relativo', async () => {
    auth.verifyCredentials.mockResolvedValue({ id: 'u1', role: 'ADMIN' });
    await expect(
      login({}, formulario({ email: 'a@b.org', senha: 'x', proximo: '//phishing.example' })),
    ).rejects.toThrow();
    expect(destino()).toBe('/admin');
  });

  /*
   * DEFEITO CONHECIDO — ver o relatório da suíte.
   *
   * A guarda testa `startsWith('//')`, e a barra invertida passa. Navegador
   * normaliza `\` para `/` no componente de autoridade, então `Location:
   * /\phishing.example` é seguido como `//phishing.example` — redirecionamento
   * aberto a partir da tela de login, que é onde ele vale mais para um
   * atacante.
   */
  it.fails('DEFEITO: barra invertida atravessa a guarda de destino externo', async () => {
    auth.verifyCredentials.mockResolvedValue({ id: 'u1', role: 'ADMIN' });
    await expect(
      login({}, formulario({ email: 'a@b.org', senha: 'x', proximo: '/\\phishing.example' })),
    ).rejects.toThrow();
    expect(destino()).toBe('/admin');
  });

  it('destino "/admin" explícito não impede quem é consulta de ir para a home', async () => {
    auth.verifyCredentials.mockResolvedValue({ id: 'u9', role: 'CONSULTA' });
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
    expect(destino()).toBe('/');
  });
});
