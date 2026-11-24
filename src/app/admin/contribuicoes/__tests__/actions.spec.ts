import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  requireRole: vi.fn(),
  audit: vi.fn(),
  headers: vi.fn(),
  revalidatePath: vi.fn(),
  contributionCreate: vi.fn(),
  itemFindFirst: vi.fn(),
}));

vi.mock('next/headers', () => ({
  headers: mocks.headers,
}));

vi.mock('next/cache', () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock('@/lib/auth', () => ({
  getCurrentUser: mocks.getCurrentUser,
  requireRole: mocks.requireRole,
  audit: mocks.audit,
  CAN_PUBLISH: ['ADMIN', 'CURADOR', 'REVISOR'],
}));

vi.mock('@/lib/db', () => ({
  prisma: {
    contribution: {
      create: mocks.contributionCreate,
    },
    item: {
      findFirst: mocks.itemFindFirst,
    },
  },
}));

import { submitContribution } from '../actions';

let ipCounter = 1;

describe('submitContribution (Server Action Security)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ipCounter += 1;
    mocks.headers.mockResolvedValue(new Headers({ 'x-forwarded-for': `203.0.113.${ipCounter}` }));
    mocks.getCurrentUser.mockResolvedValue(null);
    mocks.contributionCreate.mockResolvedValue({ id: 'contrib-1' });
    mocks.itemFindFirst.mockResolvedValue({ id: 'item-pub', slug: 'item-publicado' });
  });

  it('ignora userId enviado pelo cliente quando não há sessão autenticada (impede userId spoofing)', async () => {
    mocks.getCurrentUser.mockResolvedValue(null);

    await submitContribution(
      undefined,
      'spoofed-admin-user-id',
      'Relato histórico legítimo sobre a fundação.',
      'Visitante Real',
      'visitante@exemplo.org.br',
    );

    expect(mocks.contributionCreate).toHaveBeenCalledWith({
      data: {
        itemId: null,
        userId: null,
        authorName: 'Visitante Real',
        authorEmail: 'visitante@exemplo.org.br',
        content: 'Relato histórico legítimo sobre a fundação.',
      },
    });
  });

  it('usa o userId real da sessão JWT quando o usuário está autenticado', async () => {
    mocks.getCurrentUser.mockResolvedValue({
      id: 'verified-session-user',
      name: 'Maria Pesquisadora',
      email: 'maria@instituicao.org.br',
    });

    await submitContribution(
      'item-pub',
      'spoofed-other-id',
      'Identificação das personalidades presentes na fotografia.',
    );

    expect(mocks.contributionCreate).toHaveBeenCalledWith({
      data: {
        itemId: 'item-pub',
        userId: 'verified-session-user',
        authorName: 'Maria Pesquisadora',
        authorEmail: 'maria@instituicao.org.br',
        content: 'Identificação das personalidades presentes na fotografia.',
      },
    });
  });

  it('rejeita payloads que excedem o limite de 600 caracteres ou sem nome/e-mail para anônimos', async () => {
    await expect(
      submitContribution(undefined, undefined, 'A'.repeat(605), 'Autor', 'autor@exemplo.org'),
    ).rejects.toThrow(/600 caracteres/i);

    await expect(
      submitContribution(undefined, undefined, 'Texto válido com mais de cinco letras.'),
    ).rejects.toThrow(/informe seu nome/i);

    expect(mocks.contributionCreate).not.toHaveBeenCalled();
  });

  it('bloqueia flood de contribuições do mesmo IP via rate limit', async () => {
    for (let i = 0; i < 10; i++) {
      await submitContribution(
        undefined,
        undefined,
        `Contribuição válida número ${i + 1} para o acervo.`,
        'Colaborador',
        'colab@exemplo.org',
      );
    }

    await expect(
      submitContribution(
        undefined,
        undefined,
        'Décima primeira contribuição seguida do mesmo IP.',
        'Colaborador',
        'colab@exemplo.org',
      ),
    ).rejects.toThrow(/Muitas contribuições enviadas/i);
  });
});
