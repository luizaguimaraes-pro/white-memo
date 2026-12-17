import { describe, it, expect, vi } from 'vitest';
import type { PDFPageProxy } from 'pdfjs-dist';
import {
  PageRenderScheduler,
  type RenderSchedulerDeps,
} from '../page-render-scheduler';
import { TIER_SPECS } from '../pdf-page-rasterizer';
import type { CachedDocumentResult } from '../document-cache';
import { PDFRenderStatus, RenderTier } from '../types';

const tierOf = (maxDimension: number): RenderTier =>
  (Number(
    Object.entries(TIER_SPECS).find(([, spec]) => spec.maxDimension === maxDimension)?.[0],
  ) || RenderTier.FULL) as RenderTier;

interface Harness {
  scheduler: PageRenderScheduler;
  renders: Array<{ page: number; tier: RenderTier }>;
  cacheWrites: number[];
  revoked: string[];
  runIdle: () => void;
}

function makeHarness(
  opts: { numPages?: number; cached?: CachedDocumentResult | null; failLoad?: boolean } = {},
): Harness {
  const numPages = opts.numPages ?? 20;
  const renders: Harness['renders'] = [];
  const cacheWrites: number[] = [];
  const revoked: string[] = [];
  const idleTasks: Array<() => void> = [];
  let urlSeq = 0;

  const fakePage = (n: number) => ({ pageNumber: n, cleanup: vi.fn() }) as unknown as PDFPageProxy;

  const deps: RenderSchedulerDeps = {
    loadDocument: async () => {
      if (opts.failLoad) throw new Error('rede caiu');
      return { numPages, getPage: async (n: number) => fakePage(n) };
    },
    measure: () => ({ width: 600, height: 800 }),
    rasterize: async (page, spec) => {
      renders.push({ page: (page as unknown as { pageNumber: number }).pageNumber, tier: tierOf(spec.maxDimension) });
      return { blob: new Blob(['x']), thumbBlob: null, width: 600, height: 800 };
    },
    readCache: async () => opts.cached ?? null,
    writeCache: (_url, _total, page) => cacheWrites.push(page.pageNumber),
    createUrl: () => `blob:${++urlSeq}`,
    revokeUrl: (u) => revoked.push(u),
    scheduleIdle: (task) => {
      idleTasks.push(task);
      return () => {
        const i = idleTasks.indexOf(task);
        if (i >= 0) idleTasks.splice(i, 1);
      };
    },
  };

  const scheduler = new PageRenderScheduler('/doc.pdf', deps);
  return {
    scheduler,
    renders,
    cacheWrites,
    revoked,
    runIdle: () => idleTasks.splice(0).forEach((t) => t()),
  };
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 30; i++) await Promise.resolve();
};

describe('PageRenderScheduler', () => {
  it('renderiza primeiro as páginas visíveis (prévia e depois nítida), não a página 1', async () => {
    const h = makeHarness();
    h.scheduler.setDemand({ visible: [10, 11], ahead: [12, 13], hiRes: false });
    h.scheduler.subscribe(() => {});
    await flush();

    expect(h.renders.slice(0, 4)).toEqual([
      { page: 10, tier: RenderTier.PREVIEW },
      { page: 11, tier: RenderTier.PREVIEW },
      { page: 10, tier: RenderTier.FULL },
      { page: 11, tier: RenderTier.FULL },
    ]);
    expect(h.renders.slice(4, 6)).toEqual([
      { page: 12, tier: RenderTier.FULL },
      { page: 13, tier: RenderTier.FULL },
    ]);
    expect(h.renders.some((r) => r.page === 1)).toBe(false);
  });

  it('expõe total e proporção da página assim que o PDF abre', async () => {
    const h = makeHarness({ numPages: 7 });
    h.scheduler.subscribe(() => {});
    await flush();

    const snap = h.scheduler.getSnapshot();
    expect(snap.totalPages).toBe(7);
    expect(snap.pageAspect).toBeCloseTo(0.75);
  });

  it('persiste só a versão nítida no cache e libera a prévia substituída', async () => {
    vi.useFakeTimers();
    const h = makeHarness();
    h.scheduler.setDemand({ visible: [3], ahead: [], hiRes: false });
    h.scheduler.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(0);
    await flush();

    expect(h.cacheWrites).toEqual([3]);
    const asset = h.scheduler.getSnapshot().pages.get(3);
    expect(asset?.tier).toBe(RenderTier.FULL);

    await vi.advanceTimersByTimeAsync(6000);
    expect(h.revoked).toContain('blob:1'); // URL da prévia
    expect(h.revoked).not.toContain(asset?.src);
    vi.useRealTimers();
  });

  it('com o documento inteiro em cache, não abre o PDF nem renderiza nada', async () => {
    const pages = [1, 2].map((n) => ({
      pageNumber: n,
      dataUrl: `cache:${n}`,
      thumbUrl: `cache:t${n}`,
      width: 600,
      height: 800,
    }));
    const h = makeHarness({ cached: { pages, totalPages: 2, isComplete: true } });
    h.scheduler.setDemand({ visible: [1], ahead: [2], hiRes: false });
    h.scheduler.subscribe(() => {});
    await flush();

    expect(h.renders).toEqual([]);
    expect(h.scheduler.getSnapshot().status).toBe(PDFRenderStatus.DONE);
    expect(h.scheduler.getSnapshot().pages.get(1)?.src).toBe('cache:1');
  });

  it('gera versão de zoom só para páginas visíveis quando o leitor amplia', async () => {
    const h = makeHarness();
    h.scheduler.setDemand({ visible: [5], ahead: [], hiRes: false });
    h.scheduler.subscribe(() => {});
    await flush();
    expect(h.renders.some((r) => r.tier === RenderTier.ZOOM)).toBe(false);

    h.scheduler.setDemand({ visible: [5], ahead: [], hiRes: true });
    await flush();
    expect(h.renders.at(-1)).toEqual({ page: 5, tier: RenderTier.ZOOM });
    expect(h.scheduler.getSnapshot().pages.get(5)?.tier).toBe(RenderTier.ZOOM);
  });

  it('preenche o restante em segundo plano a partir da página atual', async () => {
    const h = makeHarness({ numPages: 6 });
    h.scheduler.setDemand({ visible: [4], ahead: [], hiRes: false });
    h.scheduler.subscribe(() => {});
    await flush();

    for (let i = 0; i < 10; i++) {
      h.runIdle();
      await flush();
    }
    const backgroundOrder = h.renders.filter((r) => r.tier === RenderTier.FULL).map((r) => r.page);
    expect(backgroundOrder).toEqual([4, 5, 3, 6, 2, 1]);
    expect(h.scheduler.getSnapshot().status).toBe(PDFRenderStatus.DONE);
  });

  it('sinaliza erro quando o PDF não abre e não há páginas em cache', async () => {
    const h = makeHarness({ failLoad: true });
    h.scheduler.subscribe(() => {});
    await flush();

    const snap = h.scheduler.getSnapshot();
    expect(snap.status).toBe(PDFRenderStatus.ERROR);
    expect(snap.error).toBe('rede caiu');
  });
});
