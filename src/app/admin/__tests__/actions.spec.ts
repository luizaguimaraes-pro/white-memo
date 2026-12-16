import { describe, it, expect, vi, beforeEach } from 'vitest';

/* ── Dublês ───────────────────────────────────────────────────────────── */

const db = vi.hoisted(() => {
  const modelo = () => ({
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  });
  return {
    prisma: {
      item: modelo(),
      collection: modelo(),
      group: modelo(),
      person: modelo(),
      event: modelo(),
      mediaFile: modelo(),
      personAlbumImage: modelo(),
      collectionOnItem: modelo(),
      groupOnCollection: modelo(),
      groupOnItem: modelo(),
      collectionOnPerson: modelo(),
      personOnItem: modelo(),
      $transaction: vi.fn(async (ops: unknown[]) => ops),
    },
  };
});
vi.mock('@/lib/db', () => db);

const auth = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  can: vi.fn(),
  audit: vi.fn(),
  CAN_EDIT: ['ADMIN', 'CURADOR', 'COLABORADOR'],
  CAN_PUBLISH: ['ADMIN', 'CURADOR', 'REVISOR'],
}));
vi.mock('@/lib/auth', () => auth);

const uploads = vi.hoisted(() => ({
  storeFiles: vi.fn().mockResolvedValue({
    stored: [
      {
        url: '/api/media/capa-baixada.jpg',
        fileName: 'capa-baixada.jpg',
        originalName: 'capa-baixada.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1024,
        checksum: 'checksum123',
        thumbnailUrl: '/api/media/capa-baixada.jpg',
      },
    ],
    rejected: [],
  }),
  deleteStoredFile: vi.fn(),
  downloadExternalImage: vi.fn().mockResolvedValue(new File(['fake-image'], 'capa.jpg', { type: 'image/jpeg' })),
}));
vi.mock('@/lib/uploads', () => uploads);

const cache = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock('next/cache', () => cache);

const nav = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock('next/navigation', () => nav);

import {
  saveItem,
  deleteItem,
  saveCollection,
  deleteCollection,
  saveGroup,
  deleteGroup,
  savePerson,
  deletePerson,
  reorderGroups,
  reorderCollections,
  reorderCollectionItems,
  reorderGroupCollections,
  reorderGroupItems,
  getCollectionItemsForReorder,
  getGroupsForReorder,
  getCollectionsForReorder,
} from '@/app/admin/actions';

/* ── Auxiliares ───────────────────────────────────────────────────────── */

function formulario(campos: Record<string, string | string[] | File | File[]>) {
  const form = new FormData();
  for (const [chave, valor] of Object.entries(campos)) {
    for (const item of Array.isArray(valor) ? valor : [valor]) {
      form.append(chave, item as string | File);
    }
  }
  return form;
}

function arquivo(nome = 'foto.png', tipo = 'image/png') {
  return new File([new Uint8Array([1, 2, 3])], nome, { type: tipo });
}

/** Papel do usuário da requisição. `null` = sem sessão. */
function comoPapel(papel: string | null) {
  if (papel === null) {
    auth.getCurrentUser.mockResolvedValue(null);
    auth.can.mockReturnValue(false);
    return;
  }
  auth.getCurrentUser.mockResolvedValue({ id: 'u1', role: papel });
  auth.can.mockImplementation((usuario: { role: string } | null, permitidos: string[]) =>
    Boolean(usuario && permitidos.includes(usuario.role)),
  );
}

/** Para onde a action redirecionou. */
function destino(): string {
  return String(nav.redirect.mock.calls.at(-1)?.[0] ?? '');
}

/** Executa esperando o redirect final da action. */
async function esperandoRedirect(promessa: Promise<unknown>) {
  await expect(promessa).rejects.toThrow('NEXT_REDIRECT');
}

const gravadoEm = (modelo: { create: { mock: { calls: unknown[][] } } }) =>
  (modelo.create.mock.calls.at(-1)![0] as { data: Record<string, unknown> }).data;

const atualizadoEm = (modelo: { update: { mock: { calls: unknown[][] } } }) =>
  (modelo.update.mock.calls.at(-1)![0] as { data: Record<string, unknown> }).data;

const ITEM_BASE = { title: 'Ata da sessão', type: 'DOCUMENTO', status: 'RASCUNHO' };

beforeEach(() => {
  vi.clearAllMocks();
  comoPapel('ADMIN');

  for (const modelo of ['item', 'collection', 'group', 'person', 'event', 'mediaFile', 'personAlbumImage'] as const) {
    db.prisma[modelo].findUnique.mockResolvedValue(null);
    db.prisma[modelo].findFirst.mockResolvedValue(null);
    db.prisma[modelo].findMany.mockResolvedValue([]);
    db.prisma[modelo].create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'novo',
      ...data,
    }));
    db.prisma[modelo].update.mockImplementation(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => ({
      id: where.id,
      ...data,
    }));
    db.prisma[modelo].delete.mockResolvedValue({});
    db.prisma[modelo].deleteMany.mockResolvedValue({ count: 0 });
    db.prisma[modelo].updateMany.mockResolvedValue({ count: 0 });
    db.prisma[modelo].createMany.mockResolvedValue({ count: 0 });
  }
  for (const ponte of ['collectionOnItem', 'groupOnCollection', 'groupOnItem', 'collectionOnPerson', 'personOnItem'] as const) {
    db.prisma[ponte].findFirst.mockResolvedValue(null);
    db.prisma[ponte].findMany.mockResolvedValue([]);
    db.prisma[ponte].deleteMany.mockResolvedValue({ count: 0 });
    db.prisma[ponte].createMany.mockResolvedValue({ count: 0 });
    db.prisma[ponte].updateMany.mockResolvedValue({ count: 0 });
    db.prisma[ponte].upsert.mockResolvedValue({});
  }
  uploads.downloadExternalImage.mockImplementation(async (url: string) => {
    const name = url.split('/').pop() || 'capa.jpg';
    return new File(['fake-image'], name, { type: 'image/jpeg' });
  });
  uploads.storeFiles.mockImplementation(async (files: File[]) => ({
    stored: files.map((f, i) => ({
      index: i,
      fileId: `file-${i}`,
      fileName: f.name,
      originalName: f.name,
      url: `/api/media/${f.name}`,
      thumbnailUrl: `/api/media/${f.name}`,
      mimeType: f.type || 'image/jpeg',
      sizeBytes: f.size || 1024,
      checksum: 'checksum123',
      mediaType: 'IMAGEM',
    })),
    rejected: [],
  }));
});

/* ══ saveItem ═════════════════════════════════════════════════════════ */

describe('saveItem — porta de entrada', () => {
  it('recusa quem não tem sessão, sem tocar no banco', async () => {
    comoPapel(null);
    await expect(saveItem({}, formulario(ITEM_BASE))).resolves.toEqual({
      error: 'Você não tem permissão para editar o acervo.',
    });
    expect(db.prisma.item.create).not.toHaveBeenCalled();
  });

  it('recusa quem só consulta — bloquear na interface não basta', async () => {
    comoPapel('CONSULTA');
    const estado = await saveItem({}, formulario(ITEM_BASE));
    expect(estado.error).toMatch(/não tem permissão/);
  });

  it('quem cataloga não publica', async () => {
    comoPapel('COLABORADOR');
    await expect(saveItem({}, formulario({ ...ITEM_BASE, status: 'PUBLICADO' }))).resolves.toEqual({
      error: 'Seu papel permite editar, mas não aprovar ou publicar.',
    });
    expect(db.prisma.item.create).not.toHaveBeenCalled();
  });

  it('quem cataloga também não aprova', async () => {
    comoPapel('COLABORADOR');
    const estado = await saveItem({}, formulario({ ...ITEM_BASE, status: 'APROVADO' }));
    expect(estado.error).toMatch(/não aprovar ou publicar/);
  });

  it('quem cataloga salva em rascunho e em revisão', async () => {
    comoPapel('COLABORADOR');
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, status: 'EM_REVISAO' })));
    expect(db.prisma.item.create).toHaveBeenCalled();
  });
});

describe('saveItem — validação', () => {
  it('exige título com pelo menos dois caracteres', async () => {
    const estado = await saveItem({}, formulario({ ...ITEM_BASE, title: 'A' }));
    expect(estado.error).toMatch(/pelo menos 2 caracteres/);
  });

  it('recusa tipo fora do enum', async () => {
    const estado = await saveItem({}, formulario({ ...ITEM_BASE, type: 'PARTITURA' }));
    expect(estado.error).toBeTruthy();
    expect(db.prisma.item.create).not.toHaveBeenCalled();
  });

  it('recusa estado fora do enum', async () => {
    const estado = await saveItem({}, formulario({ ...ITEM_BASE, status: 'INVENTADO' }));
    expect(estado.error).toBeTruthy();
  });

  it('recorta espaço do título antes de validar', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, title: '  Ata  ' })));
    expect(gravadoEm(db.prisma.item).title).toBe('Ata');
  });
});

describe('saveItem — vídeo incorporado', () => {
  it('converte link do YouTube para o domínio sem cookie', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, embedUrl: 'https://www.youtube.com/watch?v=abc123' })),
    );
    expect(gravadoEm(db.prisma.item).embedUrl).toBe('https://www.youtube-nocookie.com/embed/abc123');
  });

  it('converte link do IPTVMax para URL de embed', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, embedUrl: 'https://app.iptvmax.com/s/share?v=TYVDJ0QPL4' })),
    );
    expect(gravadoEm(db.prisma.item).embedUrl).toBe('https://app.iptvmax.com/s/embed?v=TYVDJ0QPL4');
  });

  it('recusa protocolo perigoso ou inválido', async () => {
    const estado = await saveItem({}, formulario({ ...ITEM_BASE, embedUrl: 'javascript:alert(1)' }));
    expect(estado.error).toMatch(/Link de vídeo/i);
    expect(db.prisma.item.create).not.toHaveBeenCalled();
  });

  it('campo vazio grava nulo, sem erro', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, embedUrl: '' })));
    expect(gravadoEm(db.prisma.item).embedUrl).toBeNull();
  });

  it('salva capa de imagem por URL externa baixando para o bucket e criando MediaFile correspondente', async () => {
    await esperandoRedirect(
      saveItem(
        {},
        formulario({ ...ITEM_BASE, embedUrl: 'https://app.iptvmax.com/s/share?v=TYVDJ0QPL4', capaUrl: 'https://exemplo.com/capa-video.jpg' }),
      ),
    );
    expect(uploads.downloadExternalImage).toHaveBeenCalledWith('https://exemplo.com/capa-video.jpg');
    expect(db.prisma.mediaFile.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          url: '/api/media/capa-video.jpg',
          fileName: 'capa-video.jpg',
          position: 0,
          caption: '$$custom_cover$$',
        }),
      }),
    );
  });

  it('salva capa enviada por upload de arquivo local (campo capa) com ponto focal na posição 0', async () => {
    const capaLocal = arquivo('capa-upload.png', 'image/png');
    await esperandoRedirect(
      saveItem(
        {},
        formulario({
          ...ITEM_BASE,
          type: 'VIDEO',
          embedUrl: 'https://app.iptvmax.com/s/share?v=TYVDJ0QPL4',
          capa: capaLocal,
          capaFocalPoint: '30,70',
          capaFitMode: 'cover',
        }),
      ),
    );
    expect(uploads.storeFiles).toHaveBeenCalledWith([capaLocal], 'acervos');
    expect(db.prisma.mediaFile.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          url: expect.stringContaining('/api/media/capa-upload.png'),
          fileName: 'capa-upload.png',
          position: 0,
          caption: '$$custom_cover$$',
        }),
      }),
    );
  });

  it('grava múltiplos vídeos externos enviados via externalMediaJson na tabela MediaFile', async () => {
    const externalMedia = [
      {
        tempId: 'external:1',
        url: 'https://www.youtube.com/watch?v=video1',
        caption: 'Vídeo 1',
        thumbnailUrl: null,
      },
      {
        tempId: 'external:2',
        url: 'https://vimeo.com/123456789',
        caption: 'Vídeo 2',
        thumbnailUrl: 'https://exemplo.com/thumb2.jpg',
      },
    ];

    await esperandoRedirect(
      saveItem(
        {},
        formulario({
          ...ITEM_BASE,
          externalMediaJson: JSON.stringify(externalMedia),
        }),
      ),
    );

    expect(db.prisma.mediaFile.create).toHaveBeenCalledTimes(2);
    const firstCall = db.prisma.mediaFile.create.mock.calls[0][0].data;
    expect(firstCall.url).toBe('https://www.youtube.com/watch?v=video1');
    expect(firstCall.caption).toBe('Vídeo 1');
    expect(firstCall.thumbnailUrl).toBe('https://img.youtube.com/vi/video1/hqdefault.jpg');
    expect(firstCall.mimeType).toBe('video/youtube');

    const secondCall = db.prisma.mediaFile.create.mock.calls[1][0].data;
    expect(secondCall.url).toBe('https://vimeo.com/123456789');
    expect(secondCall.caption).toBe('Vídeo 2');
    expect(secondCall.thumbnailUrl).toBe('https://exemplo.com/thumb2.jpg');
    expect(secondCall.mimeType).toBe('video/vimeo');
  });
});

describe('saveItem — slug', () => {
  it('deriva do título, sem acento e em caixa baixa', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, title: 'Ata da Sessão Nº 3' })));
    expect(gravadoEm(db.prisma.item).slug).toBe('ata-da-sessao-n-3');
  });

  it('respeita o slug informado pelo curador', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, slug: 'Ata Especial' })));
    expect(gravadoEm(db.prisma.item).slug).toBe('ata-especial');
  });

  it('acrescenta sufixo numérico quando o slug já existe', async () => {
    db.prisma.item.findUnique
      .mockResolvedValueOnce({ id: 'outro' })
      .mockResolvedValueOnce({ id: 'mais-outro' })
      .mockResolvedValue(null);

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, title: 'Ata' })));
    expect(gravadoEm(db.prisma.item).slug).toBe('ata-3');
  });

  it('o próprio registro não conta como colisão ao editar', async () => {
    db.prisma.item.findUnique.mockResolvedValue({ id: 'i1' });
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', title: 'Ata' })));
    expect(atualizadoEm(db.prisma.item).slug).toBe('ata');
  });

  it('título só com pontuação cai em "sem-titulo" em vez de slug vazio', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, title: '···' })));
    expect(gravadoEm(db.prisma.item).slug).toBe('sem-titulo');
  });
});

describe('saveItem — datação', () => {
  it('sem precisão declarada, não inventa data', async () => {
    await esperandoRedirect(saveItem({}, formulario(ITEM_BASE)));
    expect(gravadoEm(db.prisma.item)).toMatchObject({
      datePrecision: null,
      dateStart: null,
      dateEnd: null,
    });
  });

  it('DIA grava a data em meia-noite UTC — sem isso ela recua um dia', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, datePrecision: 'DIA', dateDay: '1964-03-31' })),
    );
    const dados = gravadoEm(db.prisma.item);
    expect(dados.datePrecision).toBe('DIA');
    expect((dados.dateStart as Date).toISOString()).toBe('1964-03-31T00:00:00.000Z');
    expect(dados.dateEnd).toBeNull();
  });

  it('MES completa com o primeiro dia', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, datePrecision: 'MES', dateMonth: '1988-10' })),
    );
    expect((gravadoEm(db.prisma.item).dateStart as Date).toISOString()).toBe('1988-10-01T00:00:00.000Z');
  });

  it('ANO completa com 1º de janeiro, e a precisão registra que só o ano é sabido', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, datePrecision: 'ANO', dateYear: '1950' })),
    );
    const dados = gravadoEm(db.prisma.item);
    expect(dados.datePrecision).toBe('ANO');
    expect((dados.dateStart as Date).toISOString()).toBe('1950-01-01T00:00:00.000Z');
  });

  it('PERIODO fecha o fim em 31 de dezembro', async () => {
    await esperandoRedirect(
      saveItem(
        {},
        formulario({ ...ITEM_BASE, datePrecision: 'PERIODO', dateYearStart: '1979', dateYearEnd: '1985' }),
      ),
    );
    const dados = gravadoEm(db.prisma.item);
    expect((dados.dateStart as Date).toISOString()).toBe('1979-01-01T00:00:00.000Z');
    expect((dados.dateEnd as Date).toISOString()).toBe('1985-12-31T00:00:00.000Z');
  });

  it('PERIODO sem fim fica em aberto, não inventa encerramento', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, datePrecision: 'PERIODO', dateYearStart: '1979' })),
    );
    expect(gravadoEm(db.prisma.item).dateEnd).toBeNull();
  });

  it('PERIODO de meses fecha o fim no último dia do mês em UTC', async () => {
    await esperandoRedirect(
      saveItem(
        {},
        formulario({
          ...ITEM_BASE,
          datePrecision: 'PERIODO',
          datePeriodType: 'MES',
          dateMonthStart: '2024-02',
          dateMonthEnd: '2024-02',
        }),
      ),
    );
    const dados = gravadoEm(db.prisma.item);
    expect(dados.datePrecision).toBe('PERIODO');
    expect((dados.dateStart as Date).toISOString()).toBe('2024-02-01T00:00:00.000Z');
    expect((dados.dateEnd as Date).toISOString()).toBe('2024-02-29T00:00:00.000Z');
  });

  it('PERIODO de dias salva dateStart e dateEnd exatos', async () => {
    await esperandoRedirect(
      saveItem(
        {},
        formulario({
          ...ITEM_BASE,
          datePrecision: 'PERIODO',
          datePeriodType: 'DIA',
          dateDayStart: '2026-06-10',
          dateDayEnd: '2026-06-15',
        }),
      ),
    );
    const dados = gravadoEm(db.prisma.item);
    expect(dados.datePrecision).toBe('PERIODO');
    expect((dados.dateStart as Date).toISOString()).toBe('2026-06-10T00:00:00.000Z');
    expect((dados.dateEnd as Date).toISOString()).toBe('2026-06-15T00:00:00.000Z');
  });

  it('precisão declarada sem o campo correspondente não grava datação parcial', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, datePrecision: 'DIA', dateDay: '' })));
    expect(gravadoEm(db.prisma.item)).toMatchObject({ datePrecision: null, dateStart: null });
  });
});

describe('saveItem — direitos autorais', () => {
  it('grava direitos autorais ao criar um item', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, rights: 'Acervo Institucional — CC BY-NC 4.0' })),
    );
    expect(gravadoEm(db.prisma.item).rights).toBe('Acervo Institucional — CC BY-NC 4.0');
  });

  it('atualiza direitos autorais ao editar um item existente', async () => {
    db.prisma.item.findUnique.mockResolvedValue({
      id: 'i1',
      slug: 'ata-da-sessao',
      rights: 'Versão antiga',
      publishedAt: null,
    });
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', rights: 'Versão atualizada de direitos' })),
    );
    expect(atualizadoEm(db.prisma.item).rights).toBe('Versão atualizada de direitos');
  });

  it('limpa direitos autorais para null quando o campo é esvaziado', async () => {
    db.prisma.item.findUnique.mockResolvedValue({
      id: 'i1',
      slug: 'ata-da-sessao',
      rights: 'Versão antiga',
      publishedAt: null,
    });
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', rights: '   ' })));
    expect(atualizadoEm(db.prisma.item).rights).toBeNull();
  });

  it('recusa direitos autorais acima de 1000 caracteres', async () => {
    const estado = await saveItem({}, formulario({ ...ITEM_BASE, rights: 'x'.repeat(1001) }));
    expect(estado.error).toMatch(/direitos autorais/i);
    expect(db.prisma.item.create).not.toHaveBeenCalled();
  });
});

describe('saveItem — localização', () => {
  it('grava cidade e estado juntos', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, locationState: 'PE', locationCity: 'Recife' })),
    );
    expect(gravadoEm(db.prisma.item)).toMatchObject({
      locationCountry: null,
      locationState: 'PE',
      locationCity: 'Recife',
    });
  });

  it('preserva cidade mesmo quando o estado é omitido (estado opcional)', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, locationCity: 'Recife' })));
    expect(gravadoEm(db.prisma.item)).toMatchObject({
      locationCountry: null,
      locationState: null,
      locationCity: 'Recife',
    });
  });

  it('grava país internacional (ex.: China) com ou sem cidade e estado, incluindo no índice de busca', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, locationCountry: 'China', locationCity: 'Pequim' })),
    );
    expect(gravadoEm(db.prisma.item)).toMatchObject({
      locationCountry: 'China',
      locationState: null,
      locationCity: 'Pequim',
    });
    expect(gravadoEm(db.prisma.item).searchText).toContain('China');
    expect(gravadoEm(db.prisma.item).searchText).toContain('Pequim');
  });
});

describe('saveItem — data de publicação', () => {
  it('publicar pela primeira vez carimba a data', async () => {
    comoPapel('CURADOR');
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, status: 'PUBLICADO' })));
    expect(gravadoEm(db.prisma.item).publishedAt).toBeInstanceOf(Date);
  });

  it('salvar de novo preserva a data da primeira publicação', async () => {
    comoPapel('CURADOR');
    const original = new Date('2019-05-01T00:00:00.000Z');
    db.prisma.item.findUnique.mockResolvedValue({ id: 'i1', publishedAt: original });

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', status: 'PUBLICADO' })));

    // Recalcular jogaria uma correção de vírgula de 2019 para o topo da lista.
    expect(atualizadoEm(db.prisma.item).publishedAt).toBe(original);
  });

  it('despublicar limpa a data', async () => {
    comoPapel('CURADOR');
    db.prisma.item.findUnique.mockResolvedValue({ id: 'i1', publishedAt: new Date('2019-05-01') });
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', status: 'ARQUIVADO' })));
    expect(atualizadoEm(db.prisma.item).publishedAt).toBeNull();
  });

  it('rascunho nunca tem data de publicação', async () => {
    await esperandoRedirect(saveItem({}, formulario(ITEM_BASE)));
    expect(gravadoEm(db.prisma.item).publishedAt).toBeNull();
  });
});

describe('saveItem — evento e busca', () => {
  it('reaproveita o evento pelo slug em vez de duplicar', async () => {
    db.prisma.event.upsert.mockResolvedValue({ id: 'e1' });
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, event: 'Congresso de 1979' })));

    expect(db.prisma.event.upsert).toHaveBeenCalledWith({
      where: { slug: 'congresso-de-1979' },
      update: {},
      create: { slug: 'congresso-de-1979', name: 'Congresso de 1979' },
    });
    expect(gravadoEm(db.prisma.item).eventId).toBe('e1');
  });

  it('sem evento, não cria registro nenhum', async () => {
    await esperandoRedirect(saveItem({}, formulario(ITEM_BASE)));
    expect(db.prisma.event.upsert).not.toHaveBeenCalled();
    expect(gravadoEm(db.prisma.item).eventId).toBeNull();
  });

  it('pessoas, evento e localização entram no texto indexado da busca', async () => {
    db.prisma.event.upsert.mockResolvedValue({ id: 'e1' });
    await esperandoRedirect(
      saveItem(
        {},
        formulario({
          ...ITEM_BASE,
          people: 'Alguém da Silva, Outra Pessoa',
          event: 'Congresso',
          locationState: 'PE',
          locationCity: 'Recife',
        }),
      ),
    );
    const texto = gravadoEm(db.prisma.item).searchText as string;
    expect(texto).toContain('Alguém da Silva');
    expect(texto).toContain('Outra Pessoa');
    expect(texto).toContain('Congresso');
    expect(texto).toContain('Recife');
    expect(texto).toContain('PE');
  });
});

describe('saveItem — vínculos de coleção', () => {
  it('apaga os vínculos que saíram da seleção, insere novos no final e preserva a ordem curatorial dos que ficaram', async () => {
    db.prisma.collectionOnItem.findFirst
      .mockResolvedValueOnce({ position: 4 })
      .mockResolvedValueOnce({ position: 9 });

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, collectionIds: ['c1', 'c2'] })));

    expect(db.prisma.collectionOnItem.deleteMany).toHaveBeenCalledWith({
      where: { itemId: 'novo', collectionId: { notIn: ['c1', 'c2'] } },
    });
    expect(db.prisma.collectionOnItem.upsert).toHaveBeenCalledTimes(2);
    expect(db.prisma.collectionOnItem.upsert.mock.calls[0][0]).toMatchObject({
      update: {},
      create: { itemId: 'novo', collectionId: 'c1', position: 5 },
    });
    expect(db.prisma.collectionOnItem.upsert.mock.calls[1][0]).toMatchObject({
      update: {},
      create: { itemId: 'novo', collectionId: 'c2', position: 10 },
    });
  });

  it('seleção vazia remove todos os vínculos', async () => {
    await esperandoRedirect(saveItem({}, formulario(ITEM_BASE)));
    expect(db.prisma.collectionOnItem.deleteMany).toHaveBeenCalledWith({
      where: { itemId: 'novo', collectionId: { notIn: ['—'] } },
    });
    expect(db.prisma.collectionOnItem.upsert).not.toHaveBeenCalled();
  });
});

describe('saveItem — vínculos de agrupamento', () => {
  it('apaga os vínculos que saíram da seleção, insere novos no final e preserva a ordem curatorial dos que ficaram', async () => {
    db.prisma.groupOnItem.findFirst
      .mockResolvedValueOnce({ position: 2 })
      .mockResolvedValueOnce({ position: 7 });

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, groupIds: ['g1', 'g2'] })));

    expect(db.prisma.groupOnItem.deleteMany).toHaveBeenCalledWith({
      where: { itemId: 'novo', groupId: { notIn: ['g1', 'g2'] } },
    });
    expect(db.prisma.groupOnItem.upsert).toHaveBeenCalledTimes(2);
    expect(db.prisma.groupOnItem.upsert.mock.calls[0][0]).toMatchObject({
      update: {},
      create: { groupId: 'g1', itemId: 'novo', position: 3 },
    });
    expect(db.prisma.groupOnItem.upsert.mock.calls[1][0]).toMatchObject({
      update: {},
      create: { groupId: 'g2', itemId: 'novo', position: 8 },
    });
  });

  it('seleção vazia de agrupamentos remove todos os vínculos diretos', async () => {
    await esperandoRedirect(saveItem({}, formulario(ITEM_BASE)));
    expect(db.prisma.groupOnItem.deleteMany).toHaveBeenCalledWith({
      where: { itemId: 'novo', groupId: { notIn: ['—'] } },
    });
    expect(db.prisma.groupOnItem.upsert).not.toHaveBeenCalled();
  });
});

describe('saveItem — personalidades', () => {
  it('vincula só quem já existe no banco, casando por nome ou slug', async () => {
    db.prisma.person.findMany.mockResolvedValue([
      { id: 'p1', name: 'Alguém da Silva', slug: 'alguem-da-silva' },
      { id: 'p2', name: 'Ninguém', slug: 'ninguem' },
    ]);

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, people: 'alguem da silva' })));

    expect(db.prisma.personOnItem.deleteMany).toHaveBeenCalledWith({ where: { itemId: 'novo' } });
    expect(db.prisma.personOnItem.createMany).toHaveBeenCalledWith({
      data: [{ itemId: 'novo', personId: 'p1' }],
    });
  });

  it('nome desconhecido não cria personalidade automaticamente', async () => {
    db.prisma.person.findMany.mockResolvedValue([]);
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, people: 'Fulano Inexistente' })));
    expect(db.prisma.person.create).not.toHaveBeenCalled();
    expect(db.prisma.personOnItem.createMany).not.toHaveBeenCalled();
  });

  it('preserva o texto digitado pelo curador mesmo sem vínculo', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, people: 'Fulano, Beltrano' })));
    expect(gravadoEm(db.prisma.item).peopleText).toBe('Fulano, Beltrano');
  });
});

describe('saveItem — arquivos', () => {
  it('grava os arquivos aceitos a partir da última posição usada', async () => {
    db.prisma.mediaFile.findFirst.mockResolvedValue({ position: 4 });
    uploads.storeFiles.mockResolvedValue({
      stored: [
        { url: '/api/media/a.png', fileName: 'a.png', originalName: 'a.png', mimeType: 'image/png', sizeBytes: 1, checksum: 'x', mediaType: 'IMAGEM', index: 0 },
        { url: '/api/media/b.png', fileName: 'b.png', originalName: 'b.png', mimeType: 'image/png', sizeBytes: 1, checksum: 'y', mediaType: 'IMAGEM', index: 1 },
      ],
      rejected: [],
    });

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, arquivos: [arquivo('a.png'), arquivo('b.png')] })));

    const criados = db.prisma.mediaFile.createMany.mock.calls[0][0].data;
    expect(criados.map((f: { position: number }) => f.position)).toEqual([5, 6]);
  });

  it('só imagem ganha miniatura', async () => {
    uploads.storeFiles.mockResolvedValue({
      stored: [
        { url: '/api/media/a.png', fileName: 'a.png', originalName: 'a.png', mimeType: 'image/png', sizeBytes: 1, checksum: 'x', mediaType: 'IMAGEM', index: 0 },
        { url: '/api/media/b.pdf', fileName: 'b.pdf', originalName: 'b.pdf', mimeType: 'application/pdf', sizeBytes: 1, checksum: 'y', mediaType: 'DOCUMENTO', index: 1 },
      ],
      rejected: [],
    });

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, arquivos: [arquivo(), arquivo('b.pdf', 'application/pdf')] })));

    const criados = db.prisma.mediaFile.createMany.mock.calls[0][0].data;
    expect(criados[0].thumbnailUrl).toBe('/api/media/a.png');
    expect(criados[1].thumbnailUrl).toBeNull();
  });

  it('casa a legenda pelo índice do lote enviado, não pela posição em stored', async () => {
    // O do meio foi recusado: usar o índice de `stored` deslocaria as legendas.
    uploads.storeFiles.mockResolvedValue({
      stored: [
        { url: '/api/media/a.png', fileName: 'a.png', originalName: 'a.png', mimeType: 'image/png', sizeBytes: 1, checksum: 'x', mediaType: 'IMAGEM', index: 0 },
        { url: '/api/media/c.png', fileName: 'c.png', originalName: 'c.png', mimeType: 'image/png', sizeBytes: 1, checksum: 'z', mediaType: 'IMAGEM', index: 2 },
      ],
      rejected: [{ fileName: 'b.exe', reason: 'formato não aceito' }],
    });

    await esperandoRedirect(
      saveItem(
        {},
        formulario({
          ...ITEM_BASE,
          arquivos: [arquivo('a.png'), arquivo('b.exe'), arquivo('c.png')],
          captions: ['capa', 'meio', 'verso da folha 3'],
        }),
      ),
    );

    const criados = db.prisma.mediaFile.createMany.mock.calls[0][0].data;
    expect(criados.map((f: { caption: string }) => f.caption)).toEqual(['capa', 'verso da folha 3']);
  });

  it('legenda em branco vira nulo', async () => {
    uploads.storeFiles.mockResolvedValue({
      stored: [{ url: '/a', fileName: 'a', originalName: 'a', mimeType: 'image/png', sizeBytes: 1, checksum: 'x', mediaType: 'IMAGEM', index: 0 }],
      rejected: [],
    });
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, arquivos: arquivo(), captions: '   ' })));
    expect(db.prisma.mediaFile.createMany.mock.calls[0][0].data[0].caption).toBeNull();
  });

  it('o tipo do item passa a vir do arquivo — o select não manda', async () => {
    uploads.storeFiles.mockResolvedValue({
      stored: [{ url: '/a.pdf', fileName: 'a.pdf', originalName: 'a.pdf', mimeType: 'application/pdf', sizeBytes: 1, checksum: 'x', mediaType: 'DOCUMENTO', index: 0 }],
      rejected: [],
    });

    // O curador esqueceu de trocar o campo: marcou Imagem e enviou um PDF.
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, type: 'IMAGEM', arquivos: arquivo('a.pdf', 'application/pdf') })),
    );

    expect(db.prisma.item.update).toHaveBeenCalledWith({
      where: { id: 'novo' },
      data: { type: 'DOCUMENTO' },
    });
  });

  it('não reescreve o tipo quando já bate com o arquivo', async () => {
    uploads.storeFiles.mockResolvedValue({
      stored: [{ url: '/a.png', fileName: 'a.png', originalName: 'a.png', mimeType: 'image/png', sizeBytes: 1, checksum: 'x', mediaType: 'IMAGEM', index: 0 }],
      rejected: [],
    });
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, type: 'IMAGEM', arquivos: arquivo() })));
    expect(db.prisma.item.update).not.toHaveBeenCalled();
  });

  it('remove primeiro do banco e depois do storage, só do próprio item', async () => {
    db.prisma.mediaFile.findMany.mockResolvedValue([{ id: 'f1', url: '/api/media/velha.png' }]);

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', removerArquivo: 'f1' })));

    expect(db.prisma.mediaFile.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['f1'] }, itemId: 'i1' },
    });
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/velha.png');
  });

  it('edita legenda de arquivo já enviado com o item no filtro', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', 'legenda:f1': 'nova legenda' })),
    );
    // Sem o escopo por item, um envio forjado reescreveria legenda alheia.
    expect(db.prisma.mediaFile.updateMany).toHaveBeenCalledWith({
      where: { id: 'f1', itemId: 'i1' },
      data: { caption: 'nova legenda' },
    });
  });

  it('legenda apagada vira nulo, não string vazia', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', 'legenda:f1': '  ' })));
    expect(db.prisma.mediaFile.updateMany.mock.calls[0][0].data).toEqual({ caption: null });
  });
});

describe('saveItem — ordem dos arquivos', () => {
  beforeEach(() => {
    db.prisma.mediaFile.findMany.mockResolvedValue([{ id: 'f1' }, { id: 'f2' }, { id: 'f3' }]);
  });

  it('a ordem pedida na tela é aplicada', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', ordemArquivos: 'f3,f1,f2' })),
    );
    const posicoes = db.prisma.mediaFile.update.mock.calls.map((call: unknown[]) => {
      const arg = call[0] as { where: { id: string }; data: { position: number } };
      return [arg.where.id, arg.data.position];
    });
    expect(posicoes).toEqual([['f3', 0], ['f1', 1], ['f2', 2]]);
  });

  it('definir capa é reordenar — não existe segundo conceito de imagem principal', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', capaArquivo: 'f3' })));
    const primeira = db.prisma.mediaFile.update.mock.calls[0][0];
    expect(primeira.where.id).toBe('f3');
    expect(primeira.data.position).toBe(0);
  });

  it('ignora id que não está mais no item e mantém os que a tela não conhecia', async () => {
    await esperandoRedirect(
      saveItem({}, formulario({ ...ITEM_BASE, id: 'i1', ordemArquivos: 'apagado,f2' })),
    );
    const ids = db.prisma.mediaFile.update.mock.calls.map(
      (call: unknown[]) => (call[0] as { where: { id: string } }).where.id,
    );
    expect(ids).toEqual(['f2', 'f1', 'f3']);
  });

  it('sem ordem nem capa pedidas, não reordena nada', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, id: 'i1' })));
    expect(db.prisma.mediaFile.update).not.toHaveBeenCalled();
  });
});

describe('saveItem — desfecho', () => {
  it('registra na auditoria com o antes e o depois', async () => {
    const antes = { id: 'i1', title: 'Antigo', publishedAt: null };
    db.prisma.item.findUnique.mockResolvedValue(antes);

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, id: 'i1' })));

    expect(auth.audit).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1', action: 'ITEM_ATUALIZADO', entity: 'Item', entityId: 'i1', before: antes }),
    );
  });

  it('distingue criação de atualização na auditoria', async () => {
    await esperandoRedirect(saveItem({}, formulario(ITEM_BASE)));
    expect(auth.audit.mock.calls[0][0].action).toBe('ITEM_CRIADO');
  });

  it('invalida o painel, a home e a página pública do item', async () => {
    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, title: 'Ata' })));
    expect(cache.revalidatePath).toHaveBeenCalledWith('/admin/itens');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/item/ata');
  });

  it('mantém na tela de edição do registro salvo', async () => {
    await esperandoRedirect(saveItem({}, formulario(ITEM_BASE)));
    expect(destino()).toBe('/admin/itens/novo?salvo=1');
  });

  it('envio parcialmente recusado não sai silencioso — volta à ficha com o motivo', async () => {
    uploads.storeFiles.mockResolvedValue({
      stored: [],
      rejected: [{ fileName: 'grande.png', reason: '40.0 MB excede o limite de 25 MB' }],
    });

    await esperandoRedirect(saveItem({}, formulario({ ...ITEM_BASE, arquivos: arquivo() })));

    expect(destino()).toContain('/admin/itens/novo?recusados=');
    expect(decodeURIComponent(destino())).toContain('grande.png (40.0 MB excede o limite de 25 MB)');
  });
});

/* ══ deleteItem ═══════════════════════════════════════════════════════ */

describe('deleteItem', () => {
  it('exige papel de publicação — quem só cataloga não apaga', async () => {
    comoPapel('COLABORADOR');
    await esperandoRedirect(deleteItem(formulario({ id: 'i1' })));
    expect(destino()).toBe('/admin?erro=permissao');
    expect(db.prisma.item.delete).not.toHaveBeenCalled();
  });

  it('item inexistente volta à listagem sem apagar nada', async () => {
    db.prisma.item.findUnique.mockResolvedValue(null);
    await esperandoRedirect(deleteItem(formulario({ id: 'sumido' })));
    expect(destino()).toBe('/admin/itens');
    expect(db.prisma.item.delete).not.toHaveBeenCalled();
  });

  it('apaga o registro e os binários — o cascade não limpa o storage', async () => {
    db.prisma.item.findUnique.mockResolvedValue({
      id: 'i1',
      files: [{ url: '/api/media/a.png' }, { url: '/api/media/b.png' }],
    });

    await esperandoRedirect(deleteItem(formulario({ id: 'i1' })));

    expect(db.prisma.item.delete).toHaveBeenCalledWith({ where: { id: 'i1' } });
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/a.png');
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/b.png');
    expect(auth.audit).toHaveBeenCalledWith(expect.objectContaining({ action: 'ITEM_EXCLUIDO' }));
    expect(destino()).toBe('/admin/itens');
  });
});

/* ══ saveCollection ═══════════════════════════════════════════════════ */

describe('saveCollection', () => {
  const BASE = { title: 'Campanhas', status: 'RASCUNHO' };

  it('recusa quem não pode editar', async () => {
    comoPapel('CONSULTA');
    await expect(saveCollection({}, formulario(BASE))).resolves.toMatchObject({
      error: expect.stringMatching(/não tem permissão/),
    });
  });

  it('exige título com pelo menos dois caracteres', async () => {
    const estado = await saveCollection({}, formulario({ ...BASE, title: 'A' }));
    expect(estado.error).toMatch(/pelo menos 2 caracteres/);
  });

  it('quem cataloga não publica coleção', async () => {
    comoPapel('COLABORADOR');
    const estado = await saveCollection({}, formulario({ ...BASE, status: 'PUBLICADO' }));
    expect(estado.error).toMatch(/não aprovar ou publicar/);
  });

  it('só aceita os dois tipos que o formulário oferece', async () => {
    await esperandoRedirect(saveCollection({}, formulario({ ...BASE, kind: 'INVENTADO' })));
    expect(gravadoEm(db.prisma.collection).kind).toBe('PADRAO');

    vi.clearAllMocks();
    comoPapel('ADMIN');
    db.prisma.collection.findUnique.mockResolvedValue(null);
    db.prisma.collection.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'novo', ...data }));
    await esperandoRedirect(saveCollection({}, formulario({ ...BASE, kind: 'PERSONALIDADE' })));
    expect(gravadoEm(db.prisma.collection).kind).toBe('PERSONALIDADE');
  });

  it('substitui a capa e apaga a anterior do storage', async () => {
    db.prisma.collection.findUnique.mockResolvedValue({ id: 'c1', coverUrl: '/api/media/velha.png', publishedAt: null });
    uploads.storeFiles.mockResolvedValue({ stored: [{ url: '/api/media/nova.png' }], rejected: [] });

    await esperandoRedirect(saveCollection({}, formulario({ ...BASE, id: 'c1', capa: arquivo() })));

    expect(uploads.storeFiles).toHaveBeenCalledWith([expect.any(File)], 'colecoes');
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/velha.png');
    expect(atualizadoEm(db.prisma.collection).coverUrl).toBe('/api/media/nova.png');
  });

  it('capa recusada devolve erro em vez de gravar sem imagem', async () => {
    uploads.storeFiles.mockResolvedValue({ stored: [], rejected: [{ fileName: 'x.exe', reason: 'formato não aceito' }] });
    const estado = await saveCollection({}, formulario({ ...BASE, capa: arquivo('x.exe', 'image/png') }));
    expect(estado.error).toMatch(/Capa não aceita/);
    expect(db.prisma.collection.create).not.toHaveBeenCalled();
  });

  it('remover capa apaga o arquivo e zera o campo', async () => {
    db.prisma.collection.findUnique.mockResolvedValue({ id: 'c1', coverUrl: '/api/media/atual.png', publishedAt: null });
    await esperandoRedirect(saveCollection({}, formulario({ ...BASE, id: 'c1', removerCapa: '1' })));
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/atual.png');
    expect(atualizadoEm(db.prisma.collection).coverUrl).toBeNull();
  });

  it('campo de capa vazio preserva a imagem atual', async () => {
    db.prisma.collection.findUnique.mockResolvedValue({ id: 'c1', coverUrl: '/api/media/atual.png', publishedAt: null });
    await esperandoRedirect(saveCollection({}, formulario({ ...BASE, id: 'c1' })));
    expect(atualizadoEm(db.prisma.collection).coverUrl).toBe('/api/media/atual.png');
    expect(uploads.deleteStoredFile).not.toHaveBeenCalled();
  });

  it('salva capa de coleção via link de URL externo baixando para o bucket', async () => {
    await esperandoRedirect(
      saveCollection({}, formulario({ ...BASE, capaUrl: 'https://exemplo.com/capa-colecao.jpg' })),
    );
    expect(uploads.downloadExternalImage).toHaveBeenCalledWith('https://exemplo.com/capa-colecao.jpg');
    expect(gravadoEm(db.prisma.collection).coverUrl).toBe('/api/media/capa-colecao.jpg');
  });

  it('regrava os vínculos de personalidade sem duplicar', async () => {
    await esperandoRedirect(saveCollection({}, formulario({ ...BASE, personIds: ['p1', 'p2', 'p1'] })));
    expect(db.prisma.collectionOnPerson.deleteMany).toHaveBeenCalledWith({ where: { collectionId: 'novo' } });
    expect(db.prisma.collectionOnPerson.createMany).toHaveBeenCalledWith({
      data: [
        { collectionId: 'novo', personId: 'p1' },
        { collectionId: 'novo', personId: 'p2' },
      ],
    });
  });

  it('posição não numérica cai em zero em vez de NaN', async () => {
    await esperandoRedirect(saveCollection({}, formulario({ ...BASE, position: 'abc' })));
    expect(gravadoEm(db.prisma.collection).position).toBe(0);
  });

  it('destaque é caixa marcada, não texto livre', async () => {
    await esperandoRedirect(saveCollection({}, formulario({ ...BASE, featured: 'on' })));
    expect(gravadoEm(db.prisma.collection).featured).toBe(true);
  });

  it('invalida a home e a página pública da coleção', async () => {
    await esperandoRedirect(saveCollection({}, formulario({ ...BASE, title: 'Campanhas' })));
    expect(cache.revalidatePath).toHaveBeenCalledWith('/c/campanhas');
    expect(destino()).toBe('/admin/colecoes?salvo=novo');
  });
});

/* ══ saveGroup / deleteGroup / deleteCollection ═══════════════════════ */

describe('saveGroup', () => {
  it('exige nome com pelo menos dois caracteres', async () => {
    const estado = await saveGroup({}, formulario({ name: 'A' }));
    expect(estado.error).toMatch(/pelo menos 2 caracteres/);
  });

  it('grava o grupo com slug derivado e invalida a página pública', async () => {
    await esperandoRedirect(saveGroup({}, formulario({ name: 'Fundos Pessoais' })));
    expect(gravadoEm(db.prisma.group).slug).toBe('fundos-pessoais');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/g/fundos-pessoais');
    expect(destino()).toBe('/admin/grupos?salvo=novo');
  });

  it('a capa do grupo vai para a pasta de grupos', async () => {
    uploads.storeFiles.mockResolvedValue({ stored: [{ url: '/api/media/g.png' }], rejected: [] });
    await esperandoRedirect(saveGroup({}, formulario({ name: 'Fundos', capa: arquivo() })));
    expect(uploads.storeFiles).toHaveBeenCalledWith([expect.any(File)], 'grupos');
  });

  it('salva capa de grupo via link de URL externo baixando para o bucket', async () => {
    await esperandoRedirect(
      saveGroup({}, formulario({ name: 'Fundos', capaUrl: 'https://exemplo.com/capa-grupo.jpg' })),
    );
    expect(uploads.downloadExternalImage).toHaveBeenCalledWith('https://exemplo.com/capa-grupo.jpg');
    expect(gravadoEm(db.prisma.group).coverUrl).toBe('/api/media/capa-grupo.jpg');
  });

  it('preserva parentId existente quando o formulário não envia o campo', async () => {
    db.prisma.group.findUnique.mockResolvedValue({
      id: 'g1',
      slug: 'fundos',
      parentId: 'g-pai',
      coverUrl: null,
    });
    await esperandoRedirect(saveGroup({}, formulario({ id: 'g1', name: 'Fundos Atualizados' })));
    expect(atualizadoEm(db.prisma.group).parentId).toBe('g-pai');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/admin/grupos/g1');
  });
});

describe('deleteGroup e deleteCollection', () => {
  it('grupo: exige papel de publicação', async () => {
    comoPapel('COLABORADOR');
    await esperandoRedirect(deleteGroup(formulario({ id: 'g1' })));
    expect(destino()).toBe('/admin?erro=permissao');
  });

  it('grupo: apaga o registro e a capa', async () => {
    db.prisma.group.findUnique.mockResolvedValue({ id: 'g1', coverUrl: '/api/media/g.png' });
    await esperandoRedirect(deleteGroup(formulario({ id: 'g1' })));
    expect(db.prisma.group.delete).toHaveBeenCalledWith({ where: { id: 'g1' } });
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/g.png');
    expect(destino()).toBe('/admin/grupos');
  });

  it('grupo sem capa não tenta apagar arquivo nenhum', async () => {
    db.prisma.group.findUnique.mockResolvedValue({ id: 'g1', coverUrl: null });
    await esperandoRedirect(deleteGroup(formulario({ id: 'g1' })));
    expect(uploads.deleteStoredFile).not.toHaveBeenCalled();
  });

  it('coleção: apaga o registro e a capa', async () => {
    db.prisma.collection.findUnique.mockResolvedValue({ id: 'c1', coverUrl: '/api/media/c.png' });
    await esperandoRedirect(deleteCollection(formulario({ id: 'c1' })));
    expect(db.prisma.collection.delete).toHaveBeenCalledWith({ where: { id: 'c1' } });
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/c.png');
    expect(destino()).toBe('/admin/colecoes');
  });

  it('coleção inexistente só volta à listagem', async () => {
    db.prisma.collection.findUnique.mockResolvedValue(null);
    await esperandoRedirect(deleteCollection(formulario({ id: 'sumida' })));
    expect(destino()).toBe('/admin/colecoes');
    expect(db.prisma.collection.delete).not.toHaveBeenCalled();
  });
});

/* ══ savePerson ═══════════════════════════════════════════════════════ */

describe('savePerson', () => {
  const BASE = { name: 'Alguém da Silva', status: 'RASCUNHO' };

  it('exige nome com pelo menos dois caracteres', async () => {
    const estado = await savePerson({}, formulario({ ...BASE, name: 'A' }));
    expect(estado.error).toMatch(/pelo menos 2 caracteres/);
  });

  it('recusa publicar em vez de rebaixar em silêncio', async () => {
    comoPapel('COLABORADOR');
    const estado = await savePerson({}, formulario({ ...BASE, status: 'PUBLICADO' }));
    // Rebaixar devolveria a tela dizendo "salvo" com outro estado.
    expect(estado.error).toMatch(/não aprovar ou publicar/);
    expect(db.prisma.person.create).not.toHaveBeenCalled();
  });

  it('editar registro inexistente devolve erro em vez de criar outro', async () => {
    db.prisma.person.findUnique.mockResolvedValue(null);
    await expect(savePerson({}, formulario({ ...BASE, id: 'p-sumida' }))).resolves.toEqual({
      error: 'Personalidade não encontrada.',
    });
    expect(db.prisma.person.create).not.toHaveBeenCalled();
  });

  it('grava as datas ao meio-dia UTC — nascimento não pode recuar um dia', async () => {
    await esperandoRedirect(
      savePerson({}, formulario({ ...BASE, birthDate: '1922-04-01', deathDate: '2004-07-15' })),
    );
    const dados = gravadoEm(db.prisma.person);
    expect((dados.birthDate as Date).toISOString()).toBe('1922-04-01T12:00:00.000Z');
    expect((dados.deathDate as Date).toISOString()).toBe('2004-07-15T12:00:00.000Z');
  });

  it('datas em branco ficam nulas', async () => {
    await esperandoRedirect(savePerson({}, formulario({ ...BASE, birthDate: '', deathDate: '' })));
    expect(gravadoEm(db.prisma.person)).toMatchObject({ birthDate: null, deathDate: null });
  });

  it('a capa vai para a pasta de personalidades', async () => {
    uploads.storeFiles.mockResolvedValue({ stored: [{ url: '/api/media/p.png' }], rejected: [] });
    await esperandoRedirect(savePerson({}, formulario({ ...BASE, capa: arquivo() })));
    expect(uploads.storeFiles).toHaveBeenCalledWith([expect.any(File)], 'personalidades');
  });

  it('remove do álbum só o que foi marcado, e só desta pessoa', async () => {
    db.prisma.personAlbumImage.findMany.mockResolvedValue([{ id: 'a1', url: '/api/media/a1.png' }]);
    db.prisma.person.findUnique.mockResolvedValue({ id: 'p1', albumImages: [], publishedAt: null });

    await esperandoRedirect(savePerson({}, formulario({ ...BASE, id: 'p1', removerAlbum: 'a1' })));

    expect(db.prisma.personAlbumImage.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['a1'] }, personId: 'p1' },
    });
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/a1.png');
  });

  it('sem marcação de remoção, o álbum fica intacto', async () => {
    db.prisma.person.findUnique.mockResolvedValue({ id: 'p1', albumImages: [{ id: 'a1' }], publishedAt: null });
    await esperandoRedirect(savePerson({}, formulario({ ...BASE, id: 'p1' })));
    // A versão anterior apagava tudo que não viesse no envio.
    expect(db.prisma.personAlbumImage.deleteMany).not.toHaveBeenCalled();
  });

  it('legenda do álbum é escopada pela pessoa', async () => {
    db.prisma.person.findUnique.mockResolvedValue({ id: 'p1', albumImages: [], publishedAt: null });
    await esperandoRedirect(savePerson({}, formulario({ ...BASE, id: 'p1', 'albumLegenda:a1': 'Retrato' })));
    expect(db.prisma.personAlbumImage.updateMany).toHaveBeenCalledWith({
      where: { id: 'a1', personId: 'p1' },
      data: { caption: 'Retrato' },
    });
  });

  it('casa a legenda nova pelo índice do lote enviado', async () => {
    uploads.storeFiles.mockResolvedValue({
      stored: [
        { url: '/a', fileName: 'a', originalName: 'a', mimeType: 'image/png', sizeBytes: 1, checksum: 'x', mediaType: 'IMAGEM', index: 0 },
        { url: '/c', fileName: 'c', originalName: 'c', mimeType: 'image/png', sizeBytes: 1, checksum: 'z', mediaType: 'IMAGEM', index: 2 },
      ],
      rejected: [],
    });

    await esperandoRedirect(
      savePerson(
        {},
        formulario({
          ...BASE,
          albumFiles: [arquivo('a.png'), arquivo('b.png'), arquivo('c.png')],
          albumLegendasNovas: ['primeira', 'segunda', 'terceira'],
        }),
      ),
    );

    const criadas = db.prisma.personAlbumImage.create.mock.calls.map(
      (c: Array<{ data: { caption: string } }>) => c[0].data,
    );
    expect(criadas.map((i: { caption: string }) => i.caption)).toEqual(['primeira', 'terceira']);
  });

  it('slug repetido devolve mensagem específica em vez de estourar', async () => {
    const { Prisma } = await import('@/generated/prisma');
    const falha = Object.create(Prisma.PrismaClientKnownRequestError.prototype);
    Object.assign(falha, { code: 'P2002', message: 'Unique constraint' });
    db.prisma.person.create.mockRejectedValue(falha);

    await expect(savePerson({}, formulario(BASE))).resolves.toEqual({
      error: 'Este endereço (slug) já está em uso por outra personalidade.',
    });
  });

  it('álbum parcialmente recusado volta à ficha com o motivo', async () => {
    uploads.storeFiles.mockResolvedValue({
      stored: [],
      rejected: [{ fileName: 'IMG.jpg', reason: 'o arquivo é HEIC com extensão trocada' }],
    });
    await esperandoRedirect(savePerson({}, formulario({ ...BASE, albumFiles: arquivo() })));
    expect(decodeURIComponent(destino())).toContain('IMG.jpg (o arquivo é HEIC com extensão trocada)');
  });

  it('invalida o verbete, a listagem pública e a home', async () => {
    await esperandoRedirect(savePerson({}, formulario({ ...BASE, name: 'Alguém da Silva' })));
    expect(cache.revalidatePath).toHaveBeenCalledWith('/admin/personalidades/novo');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/p');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/p/alguem-da-silva');
    expect(destino()).toBe('/admin/personalidades/novo?salvo=1');
  });

  it('persiste enquadramento de imagens existentes do álbum', async () => {
    db.prisma.person.findUnique.mockResolvedValue({
      id: 'p1',
      slug: 'alguem-da-silva',
      albumImages: [{ id: 'a1', url: '/api/media/a1.png' }],
      publishedAt: null,
    });
    db.prisma.personAlbumImage.findMany.mockResolvedValue([
      { id: 'a1', url: '/api/media/a1.png' },
    ]);

    await esperandoRedirect(
      savePerson({}, formulario({ ...BASE, id: 'p1', 'enquadramento:a1': '25,75:contain' })),
    );

    expect(db.prisma.personAlbumImage.update).toHaveBeenCalledWith({
      where: { id: 'a1' },
      data: { url: '/api/media/a1.png?focal=25%2C75&fit=contain' },
    });
  });

  it('persiste metadados completos (evento, localização, data, pessoas e direitos) das fotos do álbum', async () => {
    db.prisma.person.findUnique.mockResolvedValue({
      id: 'p1',
      slug: 'alguem-da-silva',
      albumImages: [{ id: 'a1', url: '/api/media/a1.png' }],
      publishedAt: null,
    });

    await esperandoRedirect(
      savePerson(
        {},
        formulario({
          ...BASE,
          id: 'p1',
          'albumLegenda:a1': 'Foto histórica',
          'albumMeta:a1': JSON.stringify({
            event: 'Congresso Nacional',
            locationCountry: 'Brasil',
            locationState: 'DF',
            locationCity: 'Brasília',
            dateText: '1998',
            peopleText: 'Maria Silva, João Costa',
            rights: 'Acervo Institucional',
          }),
        }),
      ),
    );

    expect(db.prisma.personAlbumImage.updateMany).toHaveBeenCalledWith({
      where: { id: 'a1', personId: 'p1' },
      data: {
        caption: 'Foto histórica',
        event: 'Congresso Nacional',
        locationCountry: 'Brasil',
        locationState: 'DF',
        locationCity: 'Brasília',
        dateText: '1998',
        peopleText: 'Maria Silva, João Costa',
        rights: 'Acervo Institucional',
      },
    });
  });
});

describe('deletePerson', () => {
  it('exige papel de publicação', async () => {
    comoPapel('COLABORADOR');
    await esperandoRedirect(deletePerson(formulario({ id: 'p1' })));
    expect(destino()).toBe('/admin?erro=permissao');
  });

  it('limpa capa e álbum do storage antes de apagar do banco', async () => {
    db.prisma.person.findUnique.mockResolvedValue({
      id: 'p1',
      coverUrl: '/api/media/capa.png',
      albumImages: [{ url: '/api/media/a1.png' }, { url: '/api/media/a2.png' }],
    });

    await esperandoRedirect(deletePerson(formulario({ id: 'p1' })));

    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/capa.png');
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/a1.png');
    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/a2.png');
    expect(db.prisma.person.delete).toHaveBeenCalledWith({ where: { id: 'p1' } });
  });

  it('uma falha de storage não impede as demais exclusões', async () => {
    db.prisma.person.findUnique.mockResolvedValue({
      id: 'p1',
      coverUrl: '/api/media/capa.png',
      albumImages: [{ url: '/api/media/a1.png' }],
    });
    uploads.deleteStoredFile.mockRejectedValueOnce(new Error('storage fora'));

    await esperandoRedirect(deletePerson(formulario({ id: 'p1' })));

    expect(uploads.deleteStoredFile).toHaveBeenCalledTimes(2);
    expect(db.prisma.person.delete).toHaveBeenCalled();
  });

  it('pessoa sem capa nem álbum apaga sem tocar no storage', async () => {
    db.prisma.person.findUnique.mockResolvedValue({ id: 'p1', coverUrl: null, albumImages: [] });
    await esperandoRedirect(deletePerson(formulario({ id: 'p1' })));
    expect(uploads.deleteStoredFile).not.toHaveBeenCalled();
    expect(destino()).toBe('/admin/personalidades');
  });
});

/* ══ Reordenação ══════════════════════════════════════════════════════ */

describe('reorderGroups e reorderCollections', () => {
  it('grupos: exigem papel de publicação', async () => {
    comoPapel('COLABORADOR');
    await expect(reorderGroups(['g1'])).rejects.toThrow('Não autorizado');
    expect(db.prisma.$transaction).not.toHaveBeenCalled();
  });

  it('grupos: gravam a posição pelo índice, numa transação', async () => {
    await reorderGroups(['g3', 'g1', 'g2']);
    expect(db.prisma.$transaction).toHaveBeenCalledTimes(1);
    const posicoes = db.prisma.group.update.mock.calls.map((call: unknown[]) => {
      const arg = call[0] as { where: { id: string }; data: { position: number } };
      return [arg.where.id, arg.data.position];
    });
    expect(posicoes).toEqual([['g3', 0], ['g1', 1], ['g2', 2]]);
  });

  it('coleções: mesma regra', async () => {
    await reorderCollections(['c2', 'c1']);
    const posicoes = db.prisma.collection.update.mock.calls.map((call: unknown[]) => {
      const arg = call[0] as { where: { id: string }; data: { position: number } };
      return [arg.where.id, arg.data.position];
    });
    expect(posicoes).toEqual([['c2', 0], ['c1', 1]]);
  });

  it('lista vazia não quebra', async () => {
    await expect(reorderGroups([])).resolves.toBeUndefined();
  });
});

describe('reorderCollectionItems', () => {
  it('exige apenas papel de edição — ordem é decisão de curadoria', async () => {
    comoPapel('COLABORADOR');
    db.prisma.collection.findUnique.mockResolvedValue({ slug: 'campanhas' });
    await expect(reorderCollectionItems('c1', ['i1'])).resolves.toBeUndefined();
  });

  it('recusa quem não edita', async () => {
    comoPapel('CONSULTA');
    await expect(reorderCollectionItems('c1', ['i1'])).rejects.toThrow('Não autorizado');
  });

  it('coleção inexistente é erro, não gravação silenciosa', async () => {
    db.prisma.collection.findUnique.mockResolvedValue(null);
    await expect(reorderCollectionItems('sumida', ['i1'])).rejects.toThrow('Coleção não encontrada');
    expect(db.prisma.$transaction).not.toHaveBeenCalled();
  });

  it('escopa cada atualização pela coleção — envio forjado não mexe em outra', async () => {
    db.prisma.collection.findUnique.mockResolvedValue({ slug: 'campanhas' });
    await reorderCollectionItems('c1', ['i2', 'i1']);
    expect(db.prisma.collectionOnItem.updateMany.mock.calls.map((call: unknown[]) => call[0])).toEqual([
      { where: { itemId: 'i2', collectionId: 'c1' }, data: { position: 0 } },
      { where: { itemId: 'i1', collectionId: 'c1' }, data: { position: 1 } },
    ]);
  });

  it('registra a reordenação e invalida as páginas afetadas', async () => {
    db.prisma.collection.findUnique.mockResolvedValue({ slug: 'campanhas' });
    await reorderCollectionItems('c1', ['i1']);
    expect(auth.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'COLECAO_ITENS_REORDENADOS', entityId: 'c1', after: { orderedIds: ['i1'] } }),
    );
    expect(cache.revalidatePath).toHaveBeenCalledWith('/c/campanhas');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/admin/colecoes/c1');
  });
});

describe('reorderGroupCollections e reorderGroupItems', () => {
  it('coleções do agrupamento: exige papel de edição e recusa CONSULTA', async () => {
    comoPapel('CONSULTA');
    await expect(reorderGroupCollections('g1', ['c1'])).rejects.toThrow('Não autorizado');
  });

  it('coleções do agrupamento: erro quando agrupamento não existe', async () => {
    db.prisma.group.findUnique.mockResolvedValue(null);
    await expect(reorderGroupCollections('g-sumido', ['c1'])).rejects.toThrow('Agrupamento não encontrado');
    expect(db.prisma.$transaction).not.toHaveBeenCalled();
  });

  it('coleções do agrupamento: atualiza GroupOnCollection e Collection escopados pelo grupo e revalida rotas', async () => {
    comoPapel('COLABORADOR');
    db.prisma.group.findUnique.mockResolvedValue({ slug: 'congressos' });

    await reorderGroupCollections('g1', ['c2', 'c1']);

    expect(db.prisma.groupOnCollection.updateMany.mock.calls.map((c: unknown[]) => c[0])).toEqual([
      { where: { groupId: 'g1', collectionId: 'c2' }, data: { position: 0 } },
      { where: { groupId: 'g1', collectionId: 'c1' }, data: { position: 1 } },
    ]);
    expect(db.prisma.collection.updateMany.mock.calls.map((c: unknown[]) => c[0])).toEqual([
      { where: { id: 'c2', groupId: 'g1' }, data: { position: 0 } },
      { where: { id: 'c1', groupId: 'g1' }, data: { position: 1 } },
    ]);
    expect(auth.audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'GRUPO_COLECOES_REORDENADAS',
        entityId: 'g1',
        after: { orderedIds: ['c2', 'c1'] },
      }),
    );
    expect(cache.revalidatePath).toHaveBeenCalledWith('/admin/grupos/g1');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/g/congressos');
  });

  it('itens diretos do agrupamento: atualiza GroupOnItem escopado pelo grupo e revalida rotas', async () => {
    comoPapel('COLABORADOR');
    db.prisma.group.findUnique.mockResolvedValue({ slug: 'congressos' });

    await reorderGroupItems('g1', ['i2', 'i1']);

    expect(db.prisma.groupOnItem.updateMany.mock.calls.map((c: unknown[]) => c[0])).toEqual([
      { where: { groupId: 'g1', itemId: 'i2' }, data: { position: 0 } },
      { where: { groupId: 'g1', itemId: 'i1' }, data: { position: 1 } },
    ]);
    expect(auth.audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'GRUPO_ITENS_REORDENADOS',
        entityId: 'g1',
        after: { orderedIds: ['i2', 'i1'] },
      }),
    );
    expect(cache.revalidatePath).toHaveBeenCalledWith('/admin/grupos/g1');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/g/congressos');
  });
});

describe('leitores da tela de reordenação', () => {
  it('itens: exclui rascunhos e retorna a capa de cada item', async () => {
    db.prisma.collectionOnItem.findMany.mockResolvedValue([
      {
        item: {
          id: 'i2',
          slug: 'foto-historica',
          title: 'Foto',
          status: 'PUBLICADO',
          type: 'IMAGEM',
          embedUrl: null,
          files: [{ url: '/api/media/foto.jpg', thumbnailUrl: '/api/media/foto-thumb.jpg', mimeType: 'image/jpeg', fileName: 'foto.jpg' }],
        },
      },
    ]);

    await expect(getCollectionItemsForReorder('c1')).resolves.toEqual([
      { id: 'i2', label: 'Foto', subtitle: 'Publicado', coverUrl: '/api/media/foto-thumb.jpg' },
    ]);

    expect(db.prisma.collectionOnItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          collectionId: 'c1',
          item: { status: { not: 'RASCUNHO' } },
        },
      }),
    );
  });

  it('itens: exigem papel de edição', async () => {
    comoPapel('CONSULTA');
    await expect(getCollectionItemsForReorder('c1')).rejects.toThrow('Não autorizado');
  });

  it('grupos: mostram a rota pública como subtítulo', async () => {
    db.prisma.group.findMany.mockResolvedValue([{ id: 'g1', name: 'Fundos', slug: 'fundos' }]);
    await expect(getGroupsForReorder()).resolves.toEqual([
      { id: 'g1', label: 'Fundos', subtitle: '/g/fundos' },
    ]);
  });

  it('coleções: mostram o grupo, e "Sem grupo" quando solta', async () => {
    db.prisma.collection.findMany.mockResolvedValue([
      { id: 'c1', title: 'Campanhas', group: { name: 'Fundos' } },
      { id: 'c2', title: 'Avulsa', group: null },
    ]);
    await expect(getCollectionsForReorder()).resolves.toEqual([
      { id: 'c1', label: 'Campanhas', subtitle: 'Fundos' },
      { id: 'c2', label: 'Avulsa', subtitle: 'Sem grupo' },
    ]);
  });

  it('grupos e coleções exigem papel de publicação', async () => {
    comoPapel('COLABORADOR');
    await expect(getGroupsForReorder()).rejects.toThrow('Não autorizado');
    await expect(getCollectionsForReorder()).rejects.toThrow('Não autorizado');
  });
});
