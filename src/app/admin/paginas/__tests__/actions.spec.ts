import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PublishStatus } from '@/generated/prisma';

const db = vi.hoisted(() => ({
  prisma: {
    page: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));
vi.mock('@/lib/db', () => db);

const auth = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  can: vi.fn(),
  audit: vi.fn(),
  CAN_EDIT: ['ADMIN', 'CURADOR'],
}));
vi.mock('@/lib/auth', () => auth);

const cache = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock('next/cache', () => cache);

const uploads = vi.hoisted(() => ({
  storeFiles: vi.fn(),
  deleteStoredFile: vi.fn().mockResolvedValue(undefined),
  downloadExternalImage: vi.fn(),
}));
vi.mock('@/lib/uploads', () => uploads);

import {
  createPage,
  updatePageMeta,
  savePageSections,
  publishPage,
  duplicatePage,
  deletePage,
} from '../actions';

const CURADOR = { id: 'u1', name: 'Curador', role: 'CURADOR' };

function autoriza(permitido = true) {
  auth.getCurrentUser.mockResolvedValue(permitido ? CURADOR : null);
  auth.can.mockReturnValue(permitido);
}

beforeEach(() => {
  vi.clearAllMocks();
  autoriza(true);
});

describe('createPage', () => {
  it('recusa usuário não autorizado', async () => {
    autoriza(false);
    const res = await createPage({
      title: 'Teste',
      slug: 'teste',
      status: PublishStatus.RASCUNHO,
      showInNav: false,
      hideSiteChrome: false,
      position: 0,
    });
    expect(res.success).toBe(false);
    expect(res.error).toContain('permissão');
  });

  it('rejeita slug reservado', async () => {
    const res = await createPage({
      title: 'Busca Customizada',
      slug: 'busca',
      status: PublishStatus.RASCUNHO,
      showInNav: false,
      hideSiteChrome: false,
      position: 0,
    });
    expect(res.success).toBe(false);
    expect(res.error).toContain('reservado pelo sistema');
  });

  it('rejeita slug duplicado', async () => {
    db.prisma.page.findUnique.mockResolvedValue({ id: 'p1', slug: 'historia' });
    const res = await createPage({
      title: 'História',
      slug: 'historia',
      status: PublishStatus.RASCUNHO,
      showInNav: false,
      hideSiteChrome: false,
      position: 0,
    });
    expect(res.success).toBe(false);
    expect(res.error).toContain('Já existe uma página cadastrada');
  });

  it('cria a página com sucesso e audita', async () => {
    db.prisma.page.findUnique.mockResolvedValue(null);
    db.prisma.page.create.mockResolvedValue({
      id: 'p-new',
      slug: 'nova-pagina',
      title: 'Nova Página',
      status: PublishStatus.RASCUNHO,
    });

    const res = await createPage({
      title: 'Nova Página',
      slug: 'nova-pagina',
      description: 'Uma descrição',
      status: PublishStatus.RASCUNHO,
      showInNav: true,
      hideSiteChrome: false,
      position: 1,
    });

    expect(res.success).toBe(true);
    expect(res.data?.id).toBe('p-new');
    expect(db.prisma.page.create).toHaveBeenCalled();
    expect(auth.audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PAGINA_CRIADA',
        entityId: 'p-new',
      })
    );
  });
});

describe('updatePageMeta', () => {
  it('atualiza metadados com validação', async () => {
    db.prisma.page.findUnique.mockResolvedValue({
      id: 'p1',
      title: 'Título Antigo',
      slug: 'slug-antigo',
      status: PublishStatus.RASCUNHO,
    });
    db.prisma.page.update.mockResolvedValue({
      id: 'p1',
      title: 'Título Novo',
      slug: 'slug-antigo',
      status: PublishStatus.RASCUNHO,
    });

    const res = await updatePageMeta('p1', {
      title: 'Título Novo',
      slug: 'slug-antigo',
      status: PublishStatus.RASCUNHO,
      showInNav: false,
      hideSiteChrome: false,
      position: 0,
    });

    expect(res.success).toBe(true);
    expect(db.prisma.page.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'p1' },
        data: expect.objectContaining({ title: 'Título Novo' }),
      })
    );
  });
});

describe('savePageSections', () => {
  it('salva seções no banco e limpa mídias órfãs', async () => {
    db.prisma.page.findUnique.mockResolvedValue({
      id: 'p1',
      slug: 'sobre',
      sections: [
        {
          type: 'hero',
          image: { src: '/api/media/pages/sobre/hero/antiga.webp' },
        },
      ],
    });
    db.prisma.page.update.mockResolvedValue({});

    const newSections = [
      {
        type: 'hero',
        image: { src: '/api/media/pages/sobre/hero/nova.webp' },
      },
    ];

    const res = await savePageSections('p1', JSON.stringify(newSections));
    expect(res.success).toBe(true);
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/pages/sobre/hero/antiga.webp');
    expect(db.prisma.page.update).toHaveBeenCalled();
  });
});

describe('publishPage', () => {
  it('altera status para PUBLICADO com timestamp', async () => {
    db.prisma.page.findUnique.mockResolvedValue({
      id: 'p1',
      slug: 'galeria',
      status: PublishStatus.RASCUNHO,
      publishedAt: null,
    });
    db.prisma.page.update.mockResolvedValue({});

    const res = await publishPage('p1', true);
    expect(res.success).toBe(true);
    expect(db.prisma.page.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'p1' },
        data: expect.objectContaining({
          status: PublishStatus.PUBLICADO,
          publishedAt: expect.any(Date),
        }),
      })
    );
  });
});

describe('duplicatePage', () => {
  it('duplica página com sufixo -copia e status RASCUNHO', async () => {
    db.prisma.page.findUnique
      .mockResolvedValueOnce({
        id: 'p1',
        title: 'Original',
        slug: 'original',
        description: 'Desc',
        sections: [{ type: 'hero' }],
        position: 1,
        status: PublishStatus.PUBLICADO,
      })
      .mockResolvedValueOnce(null); // original-copia não existe

    db.prisma.page.create.mockResolvedValue({
      id: 'p-clone',
      title: 'Original (Cópia)',
      slug: 'original-copia',
    });

    const res = await duplicatePage('p1');
    expect(res.success).toBe(true);
    expect(res.data?.slug).toBe('original-copia');
    expect(db.prisma.page.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Original (Cópia)',
          slug: 'original-copia',
          status: PublishStatus.RASCUNHO,
        }),
      })
    );
  });
});

describe('deletePage', () => {
  it('exclui a página do banco e apaga seus arquivos de mídia', async () => {
    db.prisma.page.findUnique.mockResolvedValue({
      id: 'p1',
      slug: 'excluir',
      coverUrl: '/api/media/pages/excluir/capa.jpg',
      sections: [
        {
          type: 'banner',
          image: { src: '/api/media/pages/excluir/banners/foto.jpg' },
        },
      ],
    });
    db.prisma.page.delete.mockResolvedValue({});

    const res = await deletePage('p1');
    expect(res.success).toBe(true);
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/pages/excluir/banners/foto.jpg');
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/pages/excluir/capa.jpg');
    expect(db.prisma.page.delete).toHaveBeenCalledWith({ where: { id: 'p1' } });
  });
});
