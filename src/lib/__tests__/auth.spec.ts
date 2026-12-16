import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));
vi.mock('@/lib/db', () => db);

const jar = vi.hoisted(() => {
  const store = new Map<string, string>();
  return {
    store,
    set: vi.fn((name: string, value: string) => store.set(name, value)),
    get: vi.fn((name: string) => (store.has(name) ? { name, value: store.get(name) } : undefined)),
    delete: vi.fn((name: string) => store.delete(name)),
  };
});
vi.mock('next/headers', () => ({ cookies: async () => jar }));

const nav = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock('next/navigation', () => nav);

import argon2 from 'argon2';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import {
  CAN_EDIT,
  CAN_PUBLISH,
  CAN_MANAGE_USERS,
  ROLE_LABEL,
  can,
  createSession,
  destroySession,
  getCurrentUser,
  requireUser,
  requireRole,
  verifyCredentials,
  hashPassword,
  audit,
} from '@/lib/auth';
import { Role, type User } from '@/generated/prisma';

const SEGREDO = new TextEncoder().encode(process.env.AUTH_SECRET!);

function usuario(patch: Partial<User> = {}): User {
  return {
    id: 'u1',
    email: 'curador@instituicao.org',
    name: 'Curador',
    passwordHash: '',
    role: Role.CURADOR,
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...patch,
  } as User;
}

async function tokenValido(sub: string, expiresIn = '8h') {
  return new SignJWT({ sub })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(SEGREDO);
}

beforeEach(() => {
  vi.clearAllMocks();
  jar.store.clear();
});

describe('presets de permissão', () => {
  const PAPEIS: Role[] = [Role.ADMIN, Role.CURADOR, Role.REVISOR, Role.COLABORADOR, Role.CONSULTA];

  it('rotula todos os papéis do schema', () => {
    for (const papel of PAPEIS) expect(ROLE_LABEL[papel]).toBeTruthy();
  });

  it('quem edita não é necessariamente quem publica', () => {
    expect(CAN_EDIT).toContain(Role.COLABORADOR);
    expect(CAN_PUBLISH).not.toContain(Role.COLABORADOR);
    expect(CAN_PUBLISH).toContain(Role.REVISOR);
    expect(CAN_EDIT).not.toContain(Role.REVISOR);
  });

  it('CONSULTA não edita, não publica e não gerencia usuários', () => {
    for (const preset of [CAN_EDIT, CAN_PUBLISH, CAN_MANAGE_USERS]) {
      expect(preset).not.toContain('CONSULTA');
    }
  });

  it('ADMIN está em todos os presets', () => {
    for (const preset of [CAN_EDIT, CAN_PUBLISH, CAN_MANAGE_USERS]) {
      expect(preset).toContain('ADMIN');
    }
  });

  it('só ADMIN gerencia usuários', () => {
    expect(CAN_MANAGE_USERS).toEqual(['ADMIN']);
  });
});

describe('can', () => {
  it('visitante nunca pode', () => {
    expect(can(null, CAN_EDIT)).toBe(false);
    expect(can(null, [])).toBe(false);
  });

  it('confere o papel contra a lista', () => {
    expect(can({ role: Role.CURADOR }, CAN_EDIT)).toBe(true);
    expect(can({ role: Role.CONSULTA }, CAN_EDIT)).toBe(false);
    expect(can({ role: Role.REVISOR }, CAN_PUBLISH)).toBe(true);
    expect(can({ role: Role.COLABORADOR }, CAN_PUBLISH)).toBe(false);
  });

  it('lista vazia não autoriza ninguém', () => {
    expect(can({ role: Role.ADMIN }, [])).toBe(false);
  });
});

describe('createSession / destroySession', () => {
  it('grava um cookie httpOnly, sameSite lax, com validade de oito horas', async () => {
    await createSession('u1');
    const [nome, , opcoes] = jar.set.mock.calls[0] as unknown as [string, string, Record<string, unknown>];
    expect(nome).toBe('memo_session');
    expect(opcoes).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 8 });
  });

  it('grava um token que o próprio módulo consegue reler', async () => {
    await createSession('u1');
    db.prisma.user.findUnique.mockResolvedValue(usuario());
    await getCurrentUser();
    expect(db.prisma.user.findUnique).toHaveBeenCalledWith({ where: { id: 'u1' } });
  });

  it('não marca secure fora de produção — o cookie tem de valer em http local', async () => {
    await createSession('u1');
    expect((jar.set.mock.calls[0] as unknown as unknown[])[2]).toMatchObject({ secure: false });
  });

  it('destroy apaga o cookie de sessão', async () => {
    await destroySession();
    expect(jar.delete).toHaveBeenCalledWith('memo_session');
  });
});

describe('getCurrentUser', () => {
  it('sem cookie, é visitante', async () => {
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(db.prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('com token válido, devolve o usuário do banco', async () => {
    jar.store.set('memo_session', await tokenValido('u1'));
    db.prisma.user.findUnique.mockResolvedValue(usuario());
    await expect(getCurrentUser()).resolves.toMatchObject({ id: 'u1', role: Role.CURADOR });
  });

  it('relê o papel do banco a cada requisição — rebaixar tem efeito imediato', async () => {
    jar.store.set('memo_session', await tokenValido('u1'));
    db.prisma.user.findUnique.mockResolvedValue(usuario({ role: Role.CONSULTA }));
    const usuarioAtual = await getCurrentUser();
    expect(usuarioAtual!.role).toBe(Role.CONSULTA);
    expect(can(usuarioAtual, CAN_EDIT)).toBe(false);
  });

  it('usuário desativado deixa de ter sessão na hora', async () => {
    jar.store.set('memo_session', await tokenValido('u1'));
    db.prisma.user.findUnique.mockResolvedValue(usuario({ active: false }));
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('usuário apagado é tratado como visitante', async () => {
    jar.store.set('memo_session', await tokenValido('u1'));
    db.prisma.user.findUnique.mockResolvedValue(null);
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('token adulterado é tratado como visitante, sem lançar', async () => {
    jar.store.set('memo_session', 'não.é.token');
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(db.prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('token assinado com outro segredo é recusado', async () => {
    const forjado = await new SignJWT({ sub: 'u1' })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('8h')
      .sign(new TextEncoder().encode('outro-segredo-de-32-caracteres!!'));
    jar.store.set('memo_session', forjado);
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('token expirado é recusado', async () => {
    jar.store.set('memo_session', await tokenValido('u1', '0s'));
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('token sem sujeito é recusado', async () => {
    const semSub = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('8h').sign(SEGREDO);
    jar.store.set('memo_session', semSub);
    await expect(getCurrentUser()).resolves.toBeNull();
  });
});

describe('requireUser / requireRole', () => {
  it('sem sessão, manda ao login preservando o destino', async () => {
    await expect(requireUser('/admin/itens/123')).rejects.toThrow('NEXT_REDIRECT');
    expect(nav.redirect).toHaveBeenCalledWith('/entrar?proximo=%2Fadmin%2Fitens%2F123');
  });

  it('com sessão, devolve o usuário', async () => {
    jar.store.set('memo_session', await tokenValido('u1'));
    db.prisma.user.findUnique.mockResolvedValue(usuario());
    await expect(requireUser()).resolves.toMatchObject({ id: 'u1' });
    expect(nav.redirect).not.toHaveBeenCalled();
  });

  it('papel sem acesso ao admin vai para a home com aviso de permissão', async () => {
    jar.store.set('memo_session', await tokenValido('u1'));
    db.prisma.user.findUnique.mockResolvedValue(usuario({ role: Role.CONSULTA }));
    await expect(requireRole(CAN_EDIT)).rejects.toThrow('NEXT_REDIRECT');
    expect(nav.redirect).toHaveBeenCalledWith('/?erro=permissao');
  });

  it('papel com acesso ao admin mas sem permissão específica vai para o painel com aviso', async () => {
    jar.store.set('memo_session', await tokenValido('u1'));
    db.prisma.user.findUnique.mockResolvedValue(usuario({ role: Role.COLABORADOR }));
    await expect(requireRole(CAN_PUBLISH)).rejects.toThrow('NEXT_REDIRECT');
    expect(nav.redirect).toHaveBeenCalledWith('/admin?erro=permissao');
  });

  it('papel suficiente passa', async () => {
    jar.store.set('memo_session', await tokenValido('u1'));
    db.prisma.user.findUnique.mockResolvedValue(usuario({ role: Role.ADMIN }));
    await expect(requireRole(CAN_PUBLISH)).resolves.toMatchObject({ role: Role.ADMIN });
  });
});

describe('hashPassword & verifyCredentials (Argon2id)', () => {
  const senha = 'senha-do-curador';
  let argon2Hash: string;

  beforeEach(async () => {
    argon2Hash = await hashPassword(senha);
    db.prisma.user.update.mockResolvedValue({});
  });

  it('gera hash no formato Argon2id ($argon2id$)', async () => {
    expect(argon2Hash).toMatch(/^\$argon2id\$/);
  });

  it('aceita a senha certa de um usuário ativo com hash Argon2id', async () => {
    db.prisma.user.findUnique.mockResolvedValue(usuario({ passwordHash: argon2Hash }));
    await expect(verifyCredentials('curador@instituicao.org', senha)).resolves.toMatchObject({ id: 'u1' });
  });

  it('recusa a senha errada', async () => {
    db.prisma.user.findUnique.mockResolvedValue(usuario({ passwordHash: argon2Hash }));
    await expect(verifyCredentials('curador@instituicao.org', 'outra')).resolves.toBeNull();
  });

  it('recusa usuário desativado mesmo com a senha certa', async () => {
    db.prisma.user.findUnique.mockResolvedValue(usuario({ passwordHash: argon2Hash, active: false }));
    await expect(verifyCredentials('curador@instituicao.org', senha)).resolves.toBeNull();
  });

  it('suporta hashes legados bcrypt e faz upgrade automático transparente para Argon2id no banco', async () => {
    const legacyBcryptHash = await bcrypt.hash(senha, 4);
    db.prisma.user.findUnique.mockResolvedValue(usuario({ id: 'u1', passwordHash: legacyBcryptHash }));

    const user = await verifyCredentials('curador@instituicao.org', senha);
    expect(user).toMatchObject({ id: 'u1' });

    // Verifica que disparou o update de rehash no banco
    expect(db.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'u1' },
        data: expect.objectContaining({
          passwordHash: expect.stringMatching(/^\$argon2id\$/),
        }),
      }),
    );
  });

  it('normaliza o e-mail antes de consultar — maiúscula e espaço não são conta nova', async () => {
    db.prisma.user.findUnique.mockResolvedValue(null);
    await verifyCredentials('  Curador@Instituicao.ORG ', senha);
    expect(db.prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'curador@instituicao.org' },
    });
  });

  it('compara mesmo sem usuário — responder rápido entregaria quais e-mails existem (timing attack protection)', async () => {
    const verifySpy = vi.spyOn(argon2, 'verify');
    db.prisma.user.findUnique.mockResolvedValue(null);
    await expect(verifyCredentials('ninguem@exemplo.org', senha)).resolves.toBeNull();
    expect(verifySpy).toHaveBeenCalled();
    verifySpy.mockRestore();
  });

  it('usuário sem hash gravado não entra com senha vazia', async () => {
    db.prisma.user.findUnique.mockResolvedValue(usuario({ passwordHash: null as unknown as string }));
    await expect(verifyCredentials('curador@instituicao.org', '')).resolves.toBeNull();
  });
});

describe('audit', () => {
  it('registra quem, o quê, em qual entidade e o valor anterior', async () => {
    db.prisma.auditLog.create.mockResolvedValue({});
    await audit({
      userId: 'u1',
      action: 'ITEM_ATUALIZADO',
      entity: 'Item',
      entityId: 'i1',
      before: { title: 'antes' },
      after: { title: 'depois' },
    });
    expect(db.prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        userId: 'u1',
        action: 'ITEM_ATUALIZADO',
        entity: 'Item',
        entityId: 'i1',
        before: { title: 'antes' },
        after: { title: 'depois' },
      },
    });
  });

  it('aceita ação sem autor — provisionamento e rotina não têm usuário', async () => {
    db.prisma.auditLog.create.mockResolvedValue({});
    await audit({ userId: null, action: 'HOME_RESTAURADA', entity: 'SystemSetting', entityId: 'home_sections' });
    const dados = db.prisma.auditLog.create.mock.calls[0][0].data;
    expect(dados.userId).toBeNull();
    expect(dados.before).toBeUndefined();
    expect(dados.after).toBeUndefined();
  });

  it('converte null de before/after em ausência, para não gravar JSON null', async () => {
    db.prisma.auditLog.create.mockResolvedValue({});
    await audit({ userId: 'u1', action: 'X', entity: 'Y', entityId: 'z', before: null, after: null });
    const dados = db.prisma.auditLog.create.mock.calls[0][0].data;
    expect(dados.before).toBeUndefined();
    expect(dados.after).toBeUndefined();
  });
});
