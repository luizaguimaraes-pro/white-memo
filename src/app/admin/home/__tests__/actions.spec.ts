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

const uploads = vi.hoisted(() => ({
  storeFiles: vi.fn().mockResolvedValue({
    stored: [
      {
        url: '/api/media/home/2026/08/test.jpg',
        fileName: 'test.jpg',
        sizeBytes: 1024,
      },
    ],
    rejected: [],
  }),
  deleteStoredFile: vi.fn().mockResolvedValue(undefined),
  downloadExternalImage: vi.fn().mockResolvedValue(new File(['dummy'], 'imported.png', { type: 'image/png' })),
}));
vi.mock('@/lib/uploads', () => uploads);

import {
  saveHomeSections,
  resetHomeSections,
  searchCollections,
  getCollectionsBySlugs,
  getFeaturedCollectionsPreview,
  searchGroups,
  uploadHomeImageAction,
  importHomeImageByUrlAction,
  deleteHomeImageAction,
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

  it('remove do storage imagens que foram excluídas da composição ao salvar', async () => {
    const anterior = [
      { type: 'banner', image: { src: '/api/media/home/banners/banner-removido.webp' } },
      { type: 'hero', image: { src: '/api/media/home/hero/hero-mantido.webp' } },
    ];
    settings.getSystemSetting.mockImplementation(async (key: string) => {
      if (key === 'home_sections') return anterior;
      if (key === 'home_images') return [{ url: '/api/media/home/banners/banner-removido.webp' }];
      return null;
    });

    const nova = [
      { type: 'hero', image: { src: '/api/media/home/hero/hero-mantido.webp' } },
    ];

    await saveHomeSections(JSON.stringify(nova));

    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/home/banners/banner-removido.webp');
    expect(uploads.deleteStoredFile).not.toHaveBeenCalledWith('/api/media/home/hero/hero-mantido.webp');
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
      select: { id: true, slug: true, title: true, coverUrl: true },
    });
  });

  it('getCollectionsBySlugs: busca coleções pelos slugs fornecidos', async () => {
    await getCollectionsBySlugs(['camp-1', 'camp-2']);
    expect(db.prisma.collection.findMany).toHaveBeenCalledWith({
      where: { slug: { in: ['camp-1', 'camp-2'] } },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        coverUrl: true,
        eyebrow: true,
        _count: { select: { items: true } },
      },
    });
  });

  it('getFeaturedCollectionsPreview: busca coleções com fallback para destaques', async () => {
    await getFeaturedCollectionsPreview(undefined, 6);
    expect(db.prisma.collection.findMany).toHaveBeenCalledWith({
      where: { status: 'PUBLICADO', kind: 'PADRAO' },
      orderBy: [{ featured: 'desc' }, { position: 'asc' }, { publishedAt: 'desc' }],
      take: 6,
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        coverUrl: true,
        eyebrow: true,
        _count: { select: { items: true } },
      },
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

describe('uploadHomeImageAction', () => {
  it('envia o arquivo para a subpasta correta da home no MinIO e grava na chave home_images', async () => {
    const formData = new FormData();
    const mockFile = new File(['dummy'], 'logo.png', { type: 'image/png' });
    formData.append('file', mockFile);
    formData.append('subCategory', 'patrocinadores');

    const result = await uploadHomeImageAction(formData);

    expect(result.success).toBe(true);
    expect(result.url).toBe('/api/media/home/2026/08/test.jpg');
    expect(uploads.storeFiles).toHaveBeenCalledWith([mockFile], 'home', { subCategory: 'patrocinadores' });
    expect(settings.setSystemSetting).toHaveBeenCalledWith('home_images', expect.any(Array));
    expect(auth.audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'HOME_IMAGEM_ENVIADA',
        entity: 'SystemSetting',
        entityId: 'home_images',
      }),
    );
  });

  it('recusa quando nenhum arquivo é enviado no FormData', async () => {
    const formData = new FormData();
    await expect(uploadHomeImageAction(formData)).rejects.toThrow(/Nenhum arquivo/);
  });

  it('recusa se o usuário não tiver permissão', async () => {
    autoriza(false);
    const formData = new FormData();
    formData.append('file', new File(['dummy'], 'hero-banner.jpg', { type: 'image/jpeg' }));
    await expect(uploadHomeImageAction(formData)).rejects.toThrow(/não tem permissão/);
  });
});

describe('importHomeImageByUrlAction', () => {
  it('baixa imagem externa e grava na subpasta correta do MinIO', async () => {
    const result = await importHomeImageByUrlAction('https://empresa.com.br/logo.png', 'patrocinadores');
    expect(result.success).toBe(true);
    expect(uploads.downloadExternalImage).toHaveBeenCalledWith('https://empresa.com.br/logo.png');
    expect(uploads.storeFiles).toHaveBeenCalledWith([expect.any(File)], 'home', { subCategory: 'patrocinadores' });
  });

  it('se a URL já for do próprio bucket (/api/media/), não refaz o download', async () => {
    uploads.downloadExternalImage.mockClear();
    const result = await importHomeImageByUrlAction('/api/media/home/patrocinadores/logo.png');
    expect(result.success).toBe(true);
    expect(result.url).toBe('/api/media/home/patrocinadores/logo.png');
    expect(uploads.downloadExternalImage).not.toHaveBeenCalled();
  });

  it('recusa quando a URL for vazia', async () => {
    await expect(importHomeImageByUrlAction('')).rejects.toThrow(/não pode ser vazia/);
  });
});

describe('deleteHomeImageAction', () => {
  it('deleta o arquivo do MinIO e atualiza as configurações no banco', async () => {
    settings.getSystemSetting.mockResolvedValue([
      { url: '/api/media/home/2026/08/test.jpg', fileName: 'test.jpg' },
      { url: '/api/media/home/2026/08/outro.jpg', fileName: 'outro.jpg' },
    ]);

    const result = await deleteHomeImageAction('/api/media/home/2026/08/test.jpg');

    expect(result.success).toBe(true);
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/home/2026/08/test.jpg');
    expect(settings.setSystemSetting).toHaveBeenCalledWith('home_images', [
      { url: '/api/media/home/2026/08/outro.jpg', fileName: 'outro.jpg' },
    ]);
    expect(auth.audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'HOME_IMAGEM_REMOVIDA',
        entity: 'SystemSetting',
        entityId: 'home_images',
      }),
    );
  });
});
