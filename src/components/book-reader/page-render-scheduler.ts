/**
 * PageRenderScheduler: Model/serviço que transforma um PDF em páginas-imagem SOB DEMANDA.
 *
 * Por que existe: renderizar o PDF inteiro em sequência (1 → N) fazia o leitor esperar por
 * páginas que ninguém estava vendo. Aqui a ordem é ditada pelo que está na tela:
 *
 *   1. PREVIEW das páginas visíveis que ainda não têm imagem (aparecem em milissegundos)
 *   2. FULL das páginas visíveis (versão nítida substitui a prévia sem piscar)
 *   3. ZOOM das páginas visíveis, só quando o leitor amplia
 *   4. FULL dos spreads vizinhos (virada de página instantânea)
 *   5. Restante do documento em segundo plano, a partir da página atual, em tempo ocioso
 *
 * Padrões: Observer (subscribe/getSnapshot, compatível com useSyncExternalStore),
 * Strategy (TIER_SPECS) e injeção de dependências (testável sem pdf.js, canvas ou IndexedDB).
 */
import type { PDFPageProxy } from 'pdfjs-dist';
import { logger } from '@/lib/logger';
import {
  getCachedDocument,
  saveCachedPage,
  type CachedDocumentResult,
  type CachedPageRaw,
} from './document-cache';
import { getSharedPDFDocument } from './pdf-loader';
import {
  measurePage,
  rasterizePage,
  TIER_SPECS,
  type PageSize,
  type RasterizedPage,
  type TierSpec,
} from './pdf-page-rasterizer';
import { PDFRenderStatus, RenderTier } from './types';

export interface PageAsset {
  readonly pageNumber: number;
  readonly src: string;
  readonly thumbSrc: string;
  readonly width: number;
  readonly height: number;
  readonly tier: RenderTier;
}

export interface BookRenderSnapshot {
  readonly status: PDFRenderStatus;
  readonly totalPages: number;
  readonly pages: ReadonlyMap<number, PageAsset>;
  /** Proporção largura/altura da página, conhecida assim que o PDF abre (antes de renderizar). */
  readonly pageAspect: number | null;
  /** Páginas com versão nítida (FULL ou superior). */
  readonly readyCount: number;
  readonly error: string | null;
}

export interface PageRenderRequest {
  /** Páginas na tela agora (incluindo as da folha em transição). */
  readonly visible: readonly number[];
  /** Páginas dos spreads vizinhos, em ordem de probabilidade de leitura. */
  readonly ahead: readonly number[];
  /** Leitor ampliado: gerar versão de altíssima resolução das páginas visíveis. */
  readonly hiRes: boolean;
}

export interface PdfDocumentLike {
  readonly numPages: number;
  getPage(pageNumber: number): Promise<PDFPageProxy>;
}

export interface RenderSchedulerDeps {
  loadDocument(url: string): Promise<PdfDocumentLike>;
  measure(page: PDFPageProxy): PageSize;
  rasterize(page: PDFPageProxy, spec: TierSpec, withThumb: boolean): Promise<RasterizedPage>;
  readCache(url: string): Promise<CachedDocumentResult | null>;
  writeCache(url: string, totalPages: number, page: CachedPageRaw, isComplete: boolean): void;
  createUrl(blob: Blob): string;
  revokeUrl(url: string): void;
  /** Agenda trabalho de baixa prioridade; devolve a função de cancelamento. */
  scheduleIdle(task: () => void): () => void;
}

interface Variant {
  readonly src: string;
  readonly thumbSrc: string | null;
  readonly width: number;
  readonly height: number;
  /** true = URL criada e liberada por este scheduler; false = pertence ao cache de documentos. */
  readonly owned: boolean;
}

interface RenderJob {
  readonly pageNumber: number;
  readonly tier: RenderTier;
}

/** 2 renderizações simultâneas: enquanto uma pinta no canvas, o worker do pdf.js prepara a outra. */
const MAX_CONCURRENT = 2;
const MAX_ZOOM_PAGES = 6;
const REVOKE_DELAY_MS = 5000;
const DISPOSE_GRACE_MS = 1000;
const IDLE_TIMEOUT_MS = 400;

export const EMPTY_RENDER_SNAPSHOT: BookRenderSnapshot = Object.freeze({
  status: PDFRenderStatus.LOADING,
  totalPages: 0,
  pages: new Map<number, PageAsset>(),
  pageAspect: null,
  readyCount: 0,
  error: null,
});

const EMPTY_REQUEST: PageRenderRequest = { visible: [], ahead: [], hiRes: false };

const browserDeps: RenderSchedulerDeps = {
  loadDocument: getSharedPDFDocument,
  measure: measurePage,
  rasterize: rasterizePage,
  readCache: getCachedDocument,
  writeCache: (url, totalPages, page, isComplete) => {
    void saveCachedPage(url, totalPages, page, isComplete);
  },
  createUrl: (blob) => URL.createObjectURL(blob),
  revokeUrl: (url) => URL.revokeObjectURL(url),
  scheduleIdle: (task) => {
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(task, { timeout: IDLE_TIMEOUT_MS });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(task, 32);
    return () => clearTimeout(id);
  },
};

export class PageRenderScheduler {
  private readonly slots = new Map<number, Map<RenderTier, Variant>>();
  private readonly inFlight = new Map<number, RenderTier>();
  private readonly failed = new Set<number>();
  private readonly zoomLru: number[] = [];
  private readonly listeners = new Set<() => void>();

  private demand: PageRenderRequest = EMPTY_REQUEST;
  private doc: PdfDocumentLike | null = null;
  private docPromise: Promise<void> | null = null;
  private totalPages = 0;
  private pageAspect: number | null = null;
  private error: string | null = null;
  private snapshot: BookRenderSnapshot = EMPTY_RENDER_SNAPSHOT;
  private emitQueued = false;
  private started = false;
  private disposed = false;
  private cancelIdle: (() => void) | null = null;
  private disposeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly url: string,
    private readonly deps: RenderSchedulerDeps = browserDeps,
  ) {}

  // ── API pública (Observer) ───────────────────────────────────────────────

  readonly getSnapshot = (): BookRenderSnapshot => this.snapshot;

  /** Primeiro inscrito inicia o pipeline; sem inscritos por DISPOSE_GRACE_MS, libera tudo. */
  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    if (this.disposeTimer) {
      clearTimeout(this.disposeTimer);
      this.disposeTimer = null;
    }
    if (!this.started && !this.disposed) {
      this.started = true;
      void this.start();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && !this.disposed) {
        this.disposeTimer = setTimeout(() => this.dispose(), DISPOSE_GRACE_MS);
      }
    };
  };

  setDemand(request: PageRenderRequest): void {
    this.demand = request;
    this.pump();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.cancelIdle?.();
    this.cancelIdle = null;
    for (const variants of this.slots.values()) {
      for (const v of variants.values()) this.revoke(v);
    }
    this.slots.clear();
    this.listeners.clear();
  }

  // ── Ciclo de vida ────────────────────────────────────────────────────────

  private async start(): Promise<void> {
    try {
      const cached = await this.deps.readCache(this.url);
      if (this.disposed) return;
      if (cached && cached.pages.length > 0) {
        this.totalPages = cached.totalPages;
        for (const p of cached.pages) {
          this.setVariant(p.pageNumber, RenderTier.FULL, {
            src: p.dataUrl,
            thumbSrc: p.thumbUrl,
            width: p.width,
            height: p.height,
            owned: false,
          });
        }
        const first = cached.pages[0];
        if (first.height > 0) this.pageAspect = first.width / first.height;
        this.emit();
      }
    } catch (err) {
      logger.debug({ error: err }, '[PageRenderScheduler] Cache indisponível');
    }
    this.pump();
  }

  private ensureDocument(): void {
    if (this.docPromise) return;
    this.docPromise = (async () => {
      try {
        const doc = await this.deps.loadDocument(this.url);
        if (this.disposed) return;
        this.totalPages = doc.numPages;
        if (this.pageAspect === null && doc.numPages > 0) {
          const size = this.deps.measure(await doc.getPage(1));
          if (size.height > 0) this.pageAspect = size.width / size.height;
        }
        this.doc = doc;
        this.emit();
        this.pump();
      } catch (err) {
        if (this.disposed) return;
        logger.error({ error: err }, '[PageRenderScheduler] Falha ao abrir o PDF');
        // Com páginas em cache o leitor segue funcionando; sem elas, é erro de verdade.
        if (this.slots.size === 0) {
          this.error = err instanceof Error ? err.message : 'Erro ao abrir o documento PDF.';
        }
        this.emit();
      }
    })();
  }

  // ── Agendamento ──────────────────────────────────────────────────────────

  private pump(): void {
    if (this.disposed || !this.started) return;
    if (!this.doc) {
      if (this.totalPages === 0 || this.hasPendingWork()) this.ensureDocument();
      return;
    }
    while (this.inFlight.size < MAX_CONCURRENT) {
      const job = this.nextForegroundJob();
      if (!job) break;
      void this.run(job);
    }
    this.scheduleBackground();
  }

  private hasPendingWork(): boolean {
    return this.nextForegroundJob() !== null || this.countReady() < this.totalPages;
  }

  private bestTier(pageNumber: number): RenderTier | 0 {
    const variants = this.slots.get(pageNumber);
    if (!variants || variants.size === 0) return 0;
    return Math.max(...variants.keys()) as RenderTier;
  }

  private canRender(pageNumber: number): boolean {
    return (
      pageNumber >= 1 &&
      pageNumber <= this.totalPages &&
      !this.inFlight.has(pageNumber) &&
      !this.failed.has(pageNumber)
    );
  }

  private pick(pages: readonly number[], tier: RenderTier, onlyIfEmpty = false): RenderJob | null {
    for (const pageNumber of pages) {
      if (!this.canRender(pageNumber)) continue;
      const best = this.bestTier(pageNumber);
      if (onlyIfEmpty ? best === 0 : best < tier) return { pageNumber, tier };
    }
    return null;
  }

  private nextForegroundJob(): RenderJob | null {
    const { visible, ahead, hiRes } = this.demand;
    return (
      this.pick(visible, RenderTier.PREVIEW, true) ??
      this.pick(visible, RenderTier.FULL) ??
      (hiRes ? this.pick(visible, RenderTier.ZOOM) : null) ??
      this.pick(ahead, RenderTier.FULL)
    );
  }

  /** Próxima página sem versão nítida, expandindo a partir da página atual (leitura provável). */
  private nextBackgroundJob(): RenderJob | null {
    const center = this.demand.visible[0] ?? 1;
    for (let d = 0; d <= this.totalPages; d++) {
      const job = this.pick(d === 0 ? [center] : [center + d, center - d], RenderTier.FULL);
      if (job) return job;
    }
    return null;
  }

  private scheduleBackground(): void {
    if (this.cancelIdle || this.inFlight.size > 0 || this.disposed) return;
    if (!this.nextBackgroundJob()) return;
    this.cancelIdle = this.deps.scheduleIdle(() => {
      this.cancelIdle = null;
      if (this.disposed || this.inFlight.size > 0) return;
      const job = this.nextForegroundJob() ?? this.nextBackgroundJob();
      if (job) void this.run(job);
    });
  }

  private async run(job: RenderJob): Promise<void> {
    const doc = this.doc;
    if (!doc) return;
    this.inFlight.set(job.pageNumber, job.tier);
    let page: PDFPageProxy | null = null;
    try {
      page = await doc.getPage(job.pageNumber);
      if (this.disposed) return;
      const result = await this.deps.rasterize(
        page,
        TIER_SPECS[job.tier],
        job.tier === RenderTier.FULL,
      );
      if (this.disposed) return;
      this.store(job, result);
    } catch (err) {
      if (!this.disposed) {
        this.failed.add(job.pageNumber);
        logger.warn(
          { error: err, pageNumber: job.pageNumber, tier: job.tier },
          '[PageRenderScheduler] Falha ao renderizar página',
        );
      }
    } finally {
      page?.cleanup();
      this.inFlight.delete(job.pageNumber);
      if (!this.disposed) {
        this.emit();
        this.pump();
      }
    }
  }

  // ── Armazenamento das variantes ──────────────────────────────────────────

  private store(job: RenderJob, result: RasterizedPage): void {
    const { pageNumber, tier } = job;
    const src = this.deps.createUrl(result.blob);
    const thumbSrc = result.thumbBlob ? this.deps.createUrl(result.thumbBlob) : null;
    const persisted = tier === RenderTier.FULL;

    this.setVariant(pageNumber, tier, {
      src,
      thumbSrc,
      width: result.width,
      height: result.height,
      owned: !persisted,
    });

    if (persisted) {
      this.dropVariant(pageNumber, RenderTier.PREVIEW);
      this.deps.writeCache(
        this.url,
        this.totalPages,
        {
          pageNumber,
          dataBlob: result.blob,
          thumbBlob: result.thumbBlob ?? result.blob,
          width: result.width,
          height: result.height,
          dataUrl: src,
          thumbUrl: thumbSrc ?? src,
        },
        this.countReady() >= this.totalPages,
      );
    }

    if (tier === RenderTier.ZOOM) this.trackZoom(pageNumber);
  }

  private setVariant(pageNumber: number, tier: RenderTier, variant: Variant): void {
    let variants = this.slots.get(pageNumber);
    if (!variants) {
      variants = new Map();
      this.slots.set(pageNumber, variants);
    }
    const previous = variants.get(tier);
    variants.set(tier, variant);
    if (previous) this.revokeLater(previous);
  }

  private dropVariant(pageNumber: number, tier: RenderTier): void {
    const variants = this.slots.get(pageNumber);
    const variant = variants?.get(tier);
    if (!variants || !variant) return;
    variants.delete(tier);
    this.revokeLater(variant);
  }

  /** Mantém no máximo MAX_ZOOM_PAGES páginas em altíssima resolução (LRU). */
  private trackZoom(pageNumber: number): void {
    const idx = this.zoomLru.indexOf(pageNumber);
    if (idx >= 0) this.zoomLru.splice(idx, 1);
    this.zoomLru.push(pageNumber);
    while (this.zoomLru.length > MAX_ZOOM_PAGES) {
      const evicted = this.zoomLru.shift();
      if (evicted !== undefined) this.dropVariant(evicted, RenderTier.ZOOM);
    }
  }

  private revoke(variant: Variant): void {
    if (!variant.owned) return;
    this.deps.revokeUrl(variant.src);
    if (variant.thumbSrc) this.deps.revokeUrl(variant.thumbSrc);
  }

  /** Adia a liberação: a imagem antiga pode estar na folha animada ou ainda sendo trocada. */
  private revokeLater(variant: Variant): void {
    if (!variant.owned) return;
    setTimeout(() => this.revoke(variant), REVOKE_DELAY_MS);
  }

  // ── Snapshot (estado imutável para a View) ───────────────────────────────

  private countReady(): number {
    let ready = 0;
    for (const pageNumber of this.slots.keys()) {
      if (this.bestTier(pageNumber) >= RenderTier.FULL) ready++;
    }
    return ready;
  }

  private emit(): void {
    if (this.emitQueued) return;
    this.emitQueued = true;
    // Agrupa várias mudanças síncronas em uma única renderização do React.
    queueMicrotask(() => {
      this.emitQueued = false;
      if (this.disposed) return;
      this.snapshot = this.buildSnapshot();
      for (const listener of this.listeners) listener();
    });
  }

  private buildSnapshot(): BookRenderSnapshot {
    const pages = new Map<number, PageAsset>();
    const numbers = [...this.slots.keys()].sort((a, b) => a - b);
    for (const pageNumber of numbers) {
      const variants = this.slots.get(pageNumber);
      const tier = this.bestTier(pageNumber);
      const best = tier ? variants?.get(tier) : undefined;
      if (!variants || !best || !tier) continue;
      const thumbSrc =
        variants.get(RenderTier.FULL)?.thumbSrc ??
        variants.get(RenderTier.PREVIEW)?.src ??
        best.src;
      pages.set(pageNumber, {
        pageNumber,
        src: best.src,
        thumbSrc,
        width: best.width,
        height: best.height,
        tier,
      });
    }
    const readyCount = this.countReady();
    const status = this.error
      ? PDFRenderStatus.ERROR
      : this.totalPages > 0 && readyCount >= this.totalPages
        ? PDFRenderStatus.DONE
        : PDFRenderStatus.LOADING;
    return {
      status,
      totalPages: this.totalPages,
      pages,
      pageAspect: this.pageAspect,
      readyCount,
      error: this.error,
    };
  }
}
