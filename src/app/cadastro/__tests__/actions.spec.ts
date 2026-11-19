import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: { user: { findUnique: vi.fn(), create: vi.fn() } },
}));
vi.mock('@/lib/db', () => db);

import argon2 from 'argon2';
const auth = vi.hoisted(() => ({
  createSession: vi.fn(),
  audit: vi.fn(),
  hashPassword: vi.fn(async (pwd: string) => argon2.hash(pwd, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2 })),
}));
vi.mock('@/lib/auth', () => auth);

const tenant = vi.hoisted(() => ({ getTenantConfig: vi.fn() }));
vi.mock('@/lib/brand/tenant', () => tenant);

const nav = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock('next/navigation', () => nav);

import { register } from '@/app/cadastro/actions';
import { resetRateLimit } from '@/lib/security/rate-limiter';

function formulario(campos: Record<string, string>) {
  const form = new FormData();
  for (const [chave, valor] of Object.entries(campos)) form.append(chave, valor);
  return form;
}

const VALIDO = {
  nome: 'Pesquisadora',
  email: 'pesquisadora@universidade.br',
  senha: 'SenhaForte!2026',
  confirmar: 'SenhaForte!2026',
};

function ligado(publicRegistration = true) {
  tenant.getTenantConfig.mockResolvedValue({ features: { publicRegistration } });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetRateLimit();
  ligado();
  db.prisma.user.findUnique.mockResolvedValue(null);
  db.prisma.user.create.mockResolvedValue({ id: 'u1' });
});

describe('register — porteiro do recurso', () => {
  it('recusa quando o cadastro público está desligado', async () => {
    ligado(false);
    await expect(register({}, formulario(VALIDO))).resolves.toEqual({
      error: 'O cadastro público não está habilitado.',
    });
    expect(db.prisma.user.create).not.toHaveBeenCalled();
  });

  it('a checagem vem antes da validação — nada é consultado com o recurso desligado', async () => {
    ligado(false);
    await register({}, formulario({}));
    expect(db.prisma.user.findUnique).not.toHaveBeenCalled();
  });
});

describe('register — validação', () => {
  it.each([
    [{ ...VALIDO, nome: 'A' }, /pelo menos 2 caracteres/],
    [{ ...VALIDO, email: 'não-é-email' }, /e-mail válido/],
    [{ ...VALIDO, senha: '123', confirmar: '123' }, /mínimo 8 caracteres/],
    [{ ...VALIDO, confirmar: 'outra-coisa' }, /não coincidem/],
  ])('recusa dados inválidos com mensagem específica', async (campos, esperado) => {
    const estado = await register({}, formulario(campos));
    expect(estado.error).toMatch(esperado);
    expect(db.prisma.user.create).not.toHaveBeenCalled();
  });

  it('formulário vazio não cria conta', async () => {
    const estado = await register({}, formulario({}));
    expect(estado.error).toBeTruthy();
    expect(db.prisma.user.create).not.toHaveBeenCalled();
  });
});

describe('register — criação', () => {
  it('cria a conta com papel de consulta e sessão aberta', async () => {
    await expect(register({}, formulario(VALIDO))).rejects.toThrow('NEXT_REDIRECT');

    const dados = db.prisma.user.create.mock.calls[0][0].data;
    expect(dados).toMatchObject({
      name: 'Pesquisadora',
      email: 'pesquisadora@universidade.br',
      role: 'CONSULTA',
      active: true,
    });
    expect(auth.createSession).toHaveBeenCalledWith('u1', 'CONSULTA');
    expect(nav.redirect).toHaveBeenCalledWith('/');
  });

  it('cadastro público nunca concede papel de edição', async () => {
    await expect(register({}, formulario(VALIDO))).rejects.toThrow();
    expect(db.prisma.user.create.mock.calls[0][0].data.role).toBe('CONSULTA');
  });

  it('normaliza o e-mail antes de gravar', async () => {
    await expect(
      register({}, formulario({ ...VALIDO, email: '  Pesquisadora@Universidade.BR ' })),
    ).rejects.toThrow();
    expect(db.prisma.user.create.mock.calls[0][0].data.email).toBe('pesquisadora@universidade.br');
  });

  it('grava a senha em hash, nunca em claro', async () => {
    await expect(register({}, formulario(VALIDO))).rejects.toThrow();
    const { passwordHash } = db.prisma.user.create.mock.calls[0][0].data;
    expect(passwordHash).not.toBe(VALIDO.senha);
    expect(passwordHash).toMatch(/^\$argon2id\$/);
    await expect(argon2.verify(passwordHash, VALIDO.senha)).resolves.toBe(true);
  });

  it('registra a criação na auditoria', async () => {
    await expect(register({}, formulario(VALIDO))).rejects.toThrow();
    expect(auth.audit).toHaveBeenCalledWith({
      userId: 'u1',
      action: 'REGISTER',
      entity: 'User',
      entityId: 'u1',
    });
  });

  it('e-mail já cadastrado recebe mensagem genérica — não confirma quem tem conta', async () => {
    db.prisma.user.findUnique.mockResolvedValue({ id: 'ja-existe' });
    const estado = await register({}, formulario(VALIDO));
    expect(estado.error).toBe('Não foi possível criar a conta. Verifique os dados e tente novamente.');
    expect(estado.error).not.toContain('já');
    expect(db.prisma.user.create).not.toHaveBeenCalled();
  });
});
