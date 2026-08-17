import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: {
    collection: { findMany: vi.fn().mockResolvedValue([]) },
    group: { findMany: vi.fn().mockResolvedValue([]) },
  },
}));
vi.mock('@/lib/db', () => db);

const auth = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  can: vi.fn(),
  audit: vi.fn(),
  CAN_EDIT: ['ADMIN', 'CURADOR', 'COLABORADOR'],
}));
vi.mock('@/lib/auth', () => auth);

const settings = vi.hoisted(() => ({
  getSystemSetting: vi.fn(),
  setSystemSetting: vi.fn(),
  clearSystemSetting: vi.fn(),
}));
vi.mock('@/lib/system-settings', () => settings);

const cache = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock('next/cache', () => cache);

import {
  saveHomeSections,
  resetHomeSections,
  searchCollections,
  searchGroups,
} from '@/app/admin/home/actions';

const CURADOR = { id: 'u1', role: 'CURADOR' };

function autoriza(permitido = true) {
  auth.getCurrentUser.mockResolvedValue(permitido ? CURADOR : null);
  auth.can.mockReturnValue(permitido);
}

beforeEach(() => {
  vi.clearAllMocks();
  autoriza();
  settings.getSystemSetting.mockResolvedValue(null);
});

describe('saveHomeSections — autorização', () => {
  it('recusa quem não pode editar', async () => {
    autoriza(false);
    await expect(saveHomeSections('[]')).rejects.toThrow(/não tem permissão/);
    expect(settings.setSystemSetting).not.toHaveBeenCalled();
  });

  it('a lista de papéis vem de lib/auth, não é reescrita aqui', async () => {
    await saveHomeSections('[]');
    expect(auth.can).toHaveBeenCalledWith(CURADOR, auth.CAN_EDIT);
  });
});

describe('saveHomeSections — conteúdo', () => {
  it('grava a composição na chave home_sections', async () => {
    const secoes = [{ type: 'hero', title: 'Centro de Memória' }, { type: 'search' }];
    await saveHomeSections(JSON.stringify(secoes));
    expect(settings.setSystemSetting).toHaveBeenCalledWith('home_sections', secoes);
  });

  it('recusa JSON malformado nomeando o problema', async () => {
    await expect(saveHomeSections('{ isto não é json')).rejects.toThrow(/JSON inválido/);
    expect(settings.setSystemSetting).not.toHaveBeenCalled();
  });

  it('recusa JSON válido que não seja uma lista de seções', async () => {
    await expect(saveHomeSections('{"type":"hero"}')).rejects.toThrow(/lista de seções/);
    await expect(saveHomeSections('"texto"')).rejects.toThrow(/lista de seções/);
    await expect(saveHomeSections('42')).rejects.toThrow(/lista de seções/);
    expect(settings.setSystemSetting).not.toHaveBeenCalled();
  });

  it('aceita home vazia — é uma composição legítima', async () => {
    await saveHomeSections('[]');
    expect(settings.setSystemSetting).toHaveBeenCalledWith('home_sections', []);
  });

  it('guarda o estado anterior na auditoria, para desfazer manualmente', async () => {
    const anterior = [{ type: 'hero' }];
    settings.getSystemSetting.mockResolvedValue(anterior);
    const nova = [{ type: 'search' }];

    await saveHomeSections(JSON.stringify(nova));

    expect(auth.audit).toHaveBeenCalledWith({
      userId: 'u1',
      action: 'HOME_ATUALIZADA',
      entity: 'SystemSetting',
      entityId: 'home_sections',
      before: anterior,
      after: nova,
    });
  });

  it('lê o estado anterior antes de gravar o novo', async () => {
    const ordem: string[] = [];
    settings.getSystemSetting.mockImplementation(async () => {
      ordem.push('leu');
      return null;
    });
    settings.setSystemSetting.mockImplementation(async () => {
      ordem.push('gravou');
    });
    await saveHomeSections('[]');
    expect(ordem).toEqual(['leu', 'gravou']);
  });

  it('invalida a home pública e a tela do editor', async () => {
    await saveHomeSections('[]');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/admin/home');
  });
});

describe('resetHomeSections', () => {
  it('recusa quem não pode editar', async () => {
    autoriza(false);
    await expect(resetHomeSections()).rejects.toThrow(/não tem permissão/);
    expect(settings.clearSystemSetting).not.toHaveBeenCalled();
  });

  it('apaga a chave — é o que devolve o controle ao arquivo do cliente', async () => {
    await resetHomeSections();
    expect(settings.clearSystemSetting).toHaveBeenCalledWith('home_sections');
    expect(settings.setSystemSetting).not.toHaveBeenCalled();
  });

  it('registra o que havia antes de restaurar', async () => {
    settings.getSystemSetting.mockResolvedValue([{ type: 'hero' }]);
    await resetHomeSections();
    expect(auth.audit).toHaveBeenCalledWith({
      userId: 'u1',
      action: 'HOME_RESTAURADA',
      entity: 'SystemSetting',
      entityId: 'home_sections',
      before: [{ type: 'hero' }],
    });
  });

  it('invalida a home pública e a tela do editor', async () => {
    await resetHomeSections();
    expect(cache.revalidatePath).toHaveBeenCalledWith('/');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/admin/home');
  });
});

describe('buscas do editor', () => {
  it('coleções: busca sem diferenciar maiúscula, limitada a 20', async () => {
    await searchCollections('camp');
    expect(db.prisma.collection.findMany).toHaveBeenCalledWith({
      where: { title: { contains: 'camp', mode: 'insensitive' } },
      orderBy: { title: 'asc' },
      take: 20,
      select: { id: true, slug: true, title: true },
    });
  });

  it('grupos: mesma regra, pelo nome', async () => {
    await searchGroups('fund');
    expect(db.prisma.group.findMany).toHaveBeenCalledWith({
      where: { name: { contains: 'fund', mode: 'insensitive' } },
      orderBy: { name: 'asc' },
      take: 20,
      select: { id: true, slug: true, name: true },
    });
  });

  it('as duas buscas exigem sessão com permissão de edição', async () => {
    autoriza(false);
    await expect(searchCollections('x')).rejects.toThrow(/não tem permissão/);
    await expect(searchGroups('x')).rejects.toThrow(/não tem permissão/);
    expect(db.prisma.collection.findMany).not.toHaveBeenCalled();
    expect(db.prisma.group.findMany).not.toHaveBeenCalled();
  });

  it('não devolve o acervo inteiro quando a busca vem vazia', async () => {
    await searchCollections('');
    expect(db.prisma.collection.findMany.mock.calls[0][0].take).toBe(20);
  });
});
