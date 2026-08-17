import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: {
    systemSetting: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));
vi.mock('@/lib/db', () => db);

import { getSystemSetting, setSystemSetting, clearSystemSetting } from '@/lib/system-settings';

beforeEach(() => vi.clearAllMocks());

describe('getSystemSetting', () => {
  it('devolve o conteúdo gravado na chave', async () => {
    db.prisma.systemSetting.findUnique.mockResolvedValue({ key: 'home_sections', value: [{ type: 'hero' }] });
    await expect(getSystemSetting('home_sections')).resolves.toEqual([{ type: 'hero' }]);
    expect(db.prisma.systemSetting.findUnique).toHaveBeenCalledWith({ where: { key: 'home_sections' } });
  });

  it('ausência é resposta válida, não erro — instalação nova não tem chave nenhuma', async () => {
    db.prisma.systemSetting.findUnique.mockResolvedValue(null);
    await expect(getSystemSetting('inexistente')).resolves.toBeNull();
  });

  it('preserva um valor JSON legítimo, inclusive falso ou vazio', async () => {
    db.prisma.systemSetting.findUnique.mockResolvedValue({ key: 'k', value: false });
    await expect(getSystemSetting('k')).resolves.toBe(false);

    db.prisma.systemSetting.findUnique.mockResolvedValue({ key: 'k', value: [] });
    await expect(getSystemSetting('k')).resolves.toEqual([]);
  });
});

describe('setSystemSetting', () => {
  it('grava criando quando não existe e atualizando quando existe', async () => {
    db.prisma.systemSetting.upsert.mockResolvedValue({});
    await setSystemSetting('tenant_config', { skin: 'arquivo-publico' });
    expect(db.prisma.systemSetting.upsert).toHaveBeenCalledWith({
      where: { key: 'tenant_config' },
      update: { value: { skin: 'arquivo-publico' } },
      create: { key: 'tenant_config', value: { skin: 'arquivo-publico' } },
    });
  });

  it('aceita lista, que é o formato das seções da home', async () => {
    db.prisma.systemSetting.upsert.mockResolvedValue({});
    await setSystemSetting('home_sections', [{ type: 'hero' }, { type: 'search' }]);
    const chamada = db.prisma.systemSetting.upsert.mock.calls[0][0];
    expect(chamada.create.value).toHaveLength(2);
  });
});

describe('clearSystemSetting', () => {
  it('apaga a chave — é assim que o controle volta ao arquivo do cliente', async () => {
    db.prisma.systemSetting.deleteMany.mockResolvedValue({ count: 1 });
    await clearSystemSetting('home_sections');
    expect(db.prisma.systemSetting.deleteMany).toHaveBeenCalledWith({ where: { key: 'home_sections' } });
  });

  it('não grava null — null é valor legítimo e confundiria "limpo" com "nunca configurado"', async () => {
    db.prisma.systemSetting.deleteMany.mockResolvedValue({ count: 0 });
    await clearSystemSetting('inexistente');
    expect(db.prisma.systemSetting.upsert).not.toHaveBeenCalled();
  });

  it('apagar chave inexistente não é erro', async () => {
    db.prisma.systemSetting.deleteMany.mockResolvedValue({ count: 0 });
    await expect(clearSystemSetting('nada')).resolves.toBeUndefined();
  });
});
