'use client';

import { useState, useTransition, useSyncExternalStore, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  DndContext,
  closestCenter,
  pointerWithin,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  DragOverlay,
  type DragEndEvent,
  type CollisionDetection,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  LuSave as Save,
  LuExternalLink as ExternalLink,
  LuSettings as Settings,
  LuTrash2 as Trash2,
  LuCopy as Copy,
  LuMonitor as Monitor,
  LuTablet as Tablet,
  LuSmartphone as Smartphone,
  LuGripVertical as GripVertical,
  LuChevronLeft as ChevronLeft,
  LuRotateCcw as RotateCcw,
  LuRotateCw as RotateCw,
  LuLayoutTemplate as LayoutTemplate,
  LuCirclePlus as PlusCircle,
  LuBlocks as Blocks,
  LuSearch as Search,
  LuGlobe as Globe,
  LuEyeOff as EyeOff,
  LuLock as Lock,
} from 'react-icons/lu';
import { toast } from 'sonner';

import { PublishStatus } from '@/generated/prisma';

import type { PageSection, MemoriaConfig } from '@/lib/brand/contract';
import type { SkinPreset } from '@/lib/brand/skins';
import { ConfirmModal } from '@/components/admin/confirm-modal';
import { ClientLogo } from '@/components/client-logo';
import { usePageLock } from '@/hooks/use-page-lock';
import { setHeroBlockContext } from '@/app/admin/home/blocks/hero';
import { setNavigationBarBlockContext } from '@/app/admin/home/blocks/navigation-bar';
import { MockPageSections } from './visual-builder-preview';
import { PropertiesSidebar } from './properties-sidebar';
import { MediaScopeContext } from '@/lib/page-sections/media-context';
import { logger } from '@/lib/logger';
import {
  HOME_BLOCKS,
  PALETTE_ORDER,
  BLOCK_CATEGORIES,
  BLOCK_CATEGORY_MAP,
  type BlockCategoryId,
} from '@/app/admin/home/blocks/registry';

export interface PageEditorProps {
  initialSections: PageSection[];
  config: MemoriaConfig;
  skin: SkinPreset;
  onSave: (json: string) => Promise<unknown>;
  /** Ausente = página comum. Presente = home, que pode voltar ao arquivo. */
  onReset?: () => Promise<unknown>;
  overridden?: boolean;
  previewUrl: string;
  /** Pasta no armazenamento: 'home' ou `pages/${slug}`. */
  mediaScope: string;
  /** Qual catálogo de blocos oferecer: 'home' esconde 'page-only', 'page' mostra tudo. */
  palette: 'home' | 'page';
  title?: string;
  backHref?: string;
  backLabel?: string;
  status?: PublishStatus;
  onPublish?: (publish: boolean) => Promise<unknown>;
  uploadImage?: (file: File, subCategory?: string) => Promise<{ success: boolean; url?: string; fileName?: string }>;
  importImageByUrl?: (url: string, subCategory?: string) => Promise<{ success: boolean; url?: string; fileName?: string }>;
  deleteImage?: (url: string) => Promise<{ success: boolean }>;
}

const emptySubscribe = () => () => {};

/** Hook para garantir que listeners e atributos de drag só sejam aplicados após hidratação no cliente */
function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

type SectionWithUid = PageSection & { uid: string };
type ViewportMode = 'desktop' | 'tablet' | 'mobile';
const newUid = () => Math.random().toString(36).slice(2, 11);

/** Algoritmo de colisão DND que encontra a seção de destino no canvas. */
const customCollisionDetectionAlgorithm: CollisionDetection = (args) => {
  const sortableCollisions = closestCenter(args);
  const sortableMatch = sortableCollisions.find((c) => c.id !== 'main-canvas-dropzone');
  if (sortableMatch) {
    return [sortableMatch];
  }

  const pointerCollisions = pointerWithin(args);
  const canvasDropzone = pointerCollisions.find((c) => c.id === 'main-canvas-dropzone');
  if (canvasDropzone) {
    return [canvasDropzone];
  }

  return sortableCollisions;
};

/* ── Item de Bloco na Paleta ───────────────────────────────────────────── */

function PaletteItem({ type }: { type: keyof typeof HOME_BLOCKS }) {
  const mounted = useMounted();
  const block = HOME_BLOCKS[type]!;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { type, isPalette: true },
  });
  const Icon = block.icon;

  return (
    <div
      ref={setNodeRef}
      {...(mounted ? listeners : {})}
      {...(mounted ? attributes : {})}
      className={`group relative flex cursor-grab items-center gap-3.5 rounded-card border border-line bg-raised p-3.5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md hover:border-action/40 active:cursor-grabbing ${
        isDragging ? 'opacity-40 ring-2 ring-action' : ''
      }`}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-surface-2 text-ink-muted transition-colors group-hover:bg-action group-hover:text-on-action">
        <Icon size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink-2 group-hover:text-ink">
          {block.label}
        </span>
        <span className="block truncate text-[11px] font-medium text-ink-muted">
          Arraste para a página
        </span>
      </div>
      <GripVertical
        size={14}
        className="shrink-0 text-ink-muted/50 transition-opacity group-hover:opacity-100"
      />
    </div>
  );
}

/* ── Paleta de Blocos Lateral ──────────────────────────────────────────── */

function WidgetPalette({ palette }: { palette: 'home' | 'page' }) {
  const [isOpen, setIsOpen] = useState(true);
  const [activeCategory, setActiveCategory] = useState<BlockCategoryId>('all');
  const [search, setSearch] = useState('');

  const filteredBlocks = PALETTE_ORDER.filter((type) => {
    const block = HOME_BLOCKS[type];
    if (!block) return false;
    if (palette === 'home' && block.scope === 'page-only') return false;
    const categoryMatch =
      activeCategory === 'all' || BLOCK_CATEGORY_MAP[type] === activeCategory;
    const searchMatch = !search || block.label.toLowerCase().includes(search.toLowerCase());
    return categoryMatch && searchMatch;
  });

  if (!isOpen) {
    return (
      <aside className="hidden shrink-0 flex-col items-center border-r border-line-subtle bg-surface-2 py-4 shadow-sm transition-all lg:flex w-16">
        <button
          onClick={() => setIsOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-pill bg-action/10 text-action transition-colors hover:bg-action hover:text-on-action"
          title="Expandir Paleta de Blocos"
        >
          <Blocks size={20} />
        </button>
      </aside>
    );
  }

  return (
    <aside className="hidden w-80 shrink-0 flex-col border-r border-line-subtle bg-surface-2 transition-all lg:flex">
      {/* Header */}
      <div className="border-b border-line-subtle p-4 pb-3">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <LayoutTemplate size={18} className="text-action" />
            Blocos de Layout
          </h2>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-full p-1.5 text-ink-muted transition-colors hover:bg-surface-2-hover hover:text-ink"
            title="Ocultar Painel"
          >
            <ChevronLeft size={18} />
          </button>
        </div>

        {/* Busca */}
        <div className="relative mb-3">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="text"
            placeholder="Buscar bloco..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-pill border border-line bg-page py-1.5 pl-8 pr-3 text-xs text-ink outline-none transition-all placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action/20"
          />
        </div>

        {/* Abas de Categoria */}
        <div className="custom-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-1">
          {BLOCK_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`whitespace-nowrap rounded-pill px-3 py-1 text-xs font-semibold transition-all ${
                activeCategory === cat.id
                  ? 'bg-action text-on-action shadow-sm'
                  : 'bg-raised text-ink-2 hover:bg-surface-2-hover hover:text-ink'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Blocos */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-3">
          {filteredBlocks.map((type) => (
            <PaletteItem key={type} type={type} />
          ))}
          {filteredBlocks.length === 0 && (
            <div className="py-8 text-center text-xs font-medium text-ink-muted">
              Nenhum bloco encontrado nesta categoria.
            </div>
          )}
        </div>
      </div>

      {/* Dica */}
      <div className="border-t border-line-subtle p-3 bg-raised/50 text-[11px] leading-relaxed text-ink-muted">
        💡 <strong className="text-ink-2">Dica:</strong> Arraste os componentes diretamente
        para a posição desejada no canvas.
      </div>
    </aside>
  );
}

/* ── Bloco Ordenável no Canvas ─────────────────────────────────────────── */

function SortableSection({
  section,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  section: SectionWithUid;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const mounted = useMounted();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.uid,
  });

  const blockDef = HOME_BLOCKS[section.type];
  const blockLabel = blockDef?.label ?? section.type;

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 30 : 1,
        opacity: isDragging ? 0.35 : 1,
      }}
      className="group relative transition-all duration-150"
    >
      {/* Contorno sutil no hover */}
      <div className="pointer-events-none absolute inset-0 z-20 transition-all duration-150 ring-2 ring-transparent group-hover:ring-action/80" />

      {/* Overlay de Ações Flutuante (Aparece no Hover da Seção) */}
      <div className="absolute top-2 right-2 sm:top-3 sm:right-4 z-40 flex max-w-[calc(100%-1rem)] items-center gap-1.5 sm:gap-2 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100 shadow-xl px-2.5 sm:px-3.5 py-1 sm:py-1.5 backdrop-blur-md transition-all duration-150 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto">
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 pr-1 truncate max-w-[100px] sm:max-w-none">
          <span className="size-2 rounded-full bg-blue-600 shrink-0 shadow-xs" />
          <span className="truncate">{blockLabel.split('(')[0].trim()}</span>
        </span>
        <div className="h-3.5 w-px bg-slate-200 dark:bg-slate-700" />
        <button
          {...(mounted ? attributes : {})}
          {...(mounted ? listeners : {})}
          className="cursor-grab rounded-md p-1 text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 active:cursor-grabbing"
          title="Arraste para reordenar"
        >
          <GripVertical size={14} />
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="flex items-center gap-1.5 rounded-full bg-blue-600 px-2.5 sm:px-3 py-1 text-xs font-bold text-white shadow-xs transition-all hover:bg-blue-700 hover:shadow cursor-pointer"
          title="Editar propriedades"
        >
          <Settings size={12} />
          <span>Editar</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate();
          }}
          className="flex items-center gap-1 rounded-md p-1 sm:px-2 sm:py-1 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 cursor-pointer"
          title="Duplicar bloco"
        >
          <Copy size={13} />
          <span className="hidden sm:inline">Duplicar</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
          title="Remover bloco"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Conteúdo do Bloco */}
      <div className="relative">
        <div className="pointer-events-none">
          <MockPageSections sections={[section]} />
        </div>
        <button
          type="button"
          aria-label={`Editar ${blockLabel}`}
          className="absolute inset-0 cursor-pointer"
          onClick={onEdit}
        />
      </div>
    </div>
  );
}

/* ── Moldura de Iframe Responsivo Isolado ───────────────────────────────── */

function ResponsiveFrame({
  children,
  title = 'Prévia Responsiva',
  className = '',
}: {
  children: React.ReactNode;
  title?: string;
  className?: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);

  const initFrame = useCallback((iframe: HTMLIFrameElement | null) => {
    iframeRef.current = iframe;
    if (!iframe) return;

    const setupFrame = () => {
      try {
        const doc = iframe.contentDocument;
        if (!doc) return;

        // Base tag para garantir que URLs relativas de fontes, imagens e ícones funcionem
        if (typeof window !== 'undefined' && window.location?.origin) {
          doc.head.innerHTML = '';
          const base = doc.createElement('base');
          base.href = window.location.origin + '/';
          doc.head.appendChild(base);

          const meta = doc.createElement('meta');
          meta.name = 'viewport';
          meta.content = 'width=device-width, initial-scale=1';
          doc.head.appendChild(meta);
        }

        // Copia folhas de estilo (Tailwind / CSS) do documento principal
        const parentStyles = document.querySelectorAll('style, link[rel="stylesheet"]');
        parentStyles.forEach((el) => {
          doc.head.appendChild(el.cloneNode(true));
        });

        // Sincroniza classes e variáveis CSS de tema (light/dark, fontes do cliente)
        if (document.documentElement) {
          doc.documentElement.className = document.documentElement.className;
          doc.documentElement.style.cssText = document.documentElement.style.cssText;
        }
        if (document.body) {
          doc.body.className =
            (document.body.className || '') +
            ' bg-surface text-ink antialiased overflow-y-auto overflow-x-hidden min-h-full m-0 p-0 selection:bg-action selection:text-on-action';
          doc.body.style.cssText = document.body.style.cssText;
        }

        setMountNode(doc.body);
      } catch {
        // Fallback para contextos restritos
      }
    };

    if (iframe.contentDocument?.readyState === 'complete') {
      setupFrame();
    } else {
      iframe.addEventListener('load', setupFrame, { once: true });
    }
  }, []);

  useEffect(() => {
    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined' && document.documentElement) {
      observer = new MutationObserver(() => {
        try {
          const doc = iframeRef.current?.contentDocument;
          if (doc?.documentElement) {
            doc.documentElement.className = document.documentElement.className;
            doc.documentElement.style.cssText = document.documentElement.style.cssText;
          }
        } catch {
          // ignore
        }
      });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    }

    return () => {
      observer?.disconnect();
    };
  }, []);

  return (
    <iframe
      ref={initFrame}
      title={title}
      className={`size-full border-none block ${className}`}
    >
      {mountNode ? (
        createPortal(children, mountNode)
      ) : (
        <div className="p-4">{children}</div>
      )}
    </iframe>
  );
}

/* ── Canvas Principal de Soltura ───────────────────────────────────────── */

function subscribeWindowResize(callback: () => void) {
  window.addEventListener('resize', callback);
  return () => window.removeEventListener('resize', callback);
}

function getWindowHeightSnapshot() {
  return typeof window !== 'undefined' ? window.innerHeight : 800;
}

function MainCanvas({
  sections,
  onEdit,
  onDuplicate,
  onDelete,
  config,
  viewport,
  setViewport,
}: {
  sections: SectionWithUid[];
  onEdit: (section: SectionWithUid) => void;
  onDuplicate: (uid: string) => void;
  onDelete: (uid: string) => void;
  config: MemoriaConfig;
  viewport: ViewportMode;
  setViewport: (viewport: ViewportMode) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: 'main-canvas-dropzone',
    data: { isMainCanvasDropZone: true },
  });

  const [isLandscape, setIsLandscape] = useState(false);
  const [scaleMode, setScaleMode] = useState<'100' | '85' | '75' | 'fit'>('100');
  const [showFrame, setShowFrame] = useState(true);
  const winHeight = useSyncExternalStore(subscribeWindowResize, getWindowHeightSnapshot, () => 800);

  if (viewport !== 'desktop') {
    const isMobile = viewport === 'mobile';

    // Dimensões nativas de tela do dispositivo
    const screenWidth = isMobile ? (isLandscape ? 844 : 390) : (isLandscape ? 1024 : 768);
    const screenHeight = isMobile ? (isLandscape ? 390 : 844) : (isLandscape ? 768 : 1024);

    // Dimensões com moldura de hardware Apple realista
    const framePadding = isMobile ? 10 : 12;
    const overallWidth = showFrame ? screenWidth + framePadding * 2 : screenWidth;
    const overallHeight = showFrame ? screenHeight + framePadding * 2 : screenHeight;

    // Cálculo proporcional de escala sem distorcer o aspect-ratio
    let scale = 1;
    if (scaleMode === '75') {
      scale = 0.75;
    } else if (scaleMode === '85') {
      scale = 0.85;
    } else if (scaleMode === 'fit') {
      const availableHeight = Math.max(380, winHeight - 220);
      scale = Math.min(1, Math.max(0.4, Number((availableHeight / overallHeight).toFixed(2))));
    }

    return (
      <main className="hidden flex-1 overflow-x-auto overflow-y-auto bg-slate-100/90 dark:bg-slate-950/80 p-4 lg:p-6 lg:block transition-all duration-300">
        <div className="flex flex-col items-center min-w-fit mx-auto pb-12">
          {/* Barra de Controles e Indicação Responsiva */}
          <div className="mb-5 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-line-subtle bg-surface/95 backdrop-blur-md px-4 py-2 shadow-sm transition-all text-xs font-medium text-ink-muted">
            <div className="flex items-center gap-2">
              <span>
                Prévia responsiva: <strong className="text-ink font-semibold">{isMobile ? 'Celular (390px)' : 'Tablet (768px)'}</strong>
              </span>
              <span className="text-[11px] text-ink-muted hidden sm:inline">
                ({screenWidth} × {screenHeight}px)
              </span>
            </div>

            <span className="text-line-subtle hidden sm:inline">•</span>

            {/* Alternar Orientação (Retrato / Paisagem) */}
            <button
              type="button"
              onClick={() => setIsLandscape((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-pill border border-line-subtle bg-surface-2 px-2.5 py-1 text-ink hover:bg-surface-2-hover cursor-pointer font-medium transition-all"
              title="Girar orientação (Retrato / Paisagem)"
            >
              <RotateCw size={12} className={isLandscape ? 'text-action rotate-90 transition-transform' : 'transition-transform'} />
              <span>{isLandscape ? 'Paisagem' : 'Retrato'}</span>
            </button>

            {/* Seletor de Escala */}
            <div className="flex items-center rounded-pill border border-line-subtle bg-surface-2 p-0.5">
              <button
                type="button"
                onClick={() => setScaleMode('fit')}
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  scaleMode === 'fit' ? 'bg-surface text-ink shadow-xs font-bold' : 'text-ink-muted hover:text-ink'
                }`}
                title="Ajustar proporcionalmente à altura da tela"
              >
                Ajustar
              </button>
              <button
                type="button"
                onClick={() => setScaleMode('75')}
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  scaleMode === '75' ? 'bg-surface text-ink shadow-xs font-bold' : 'text-ink-muted hover:text-ink'
                }`}
                title="Escala 75%"
              >
                75%
              </button>
              <button
                type="button"
                onClick={() => setScaleMode('85')}
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  scaleMode === '85' ? 'bg-surface text-ink shadow-xs font-bold' : 'text-ink-muted hover:text-ink'
                }`}
                title="Escala 85%"
              >
                85%
              </button>
              <button
                type="button"
                onClick={() => setScaleMode('100')}
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  scaleMode === '100' ? 'bg-surface text-ink shadow-xs font-bold' : 'text-ink-muted hover:text-ink'
                }`}
                title="Tamanho Real 100%"
              >
                100%
              </button>
            </div>

            {/* Alternar Moldura Realista */}
            <button
              type="button"
              onClick={() => setShowFrame((prev) => !prev)}
              className={`flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                showFrame
                  ? 'border-action/30 bg-action/10 text-action'
                  : 'border-line-subtle bg-surface-2 text-ink-muted hover:text-ink'
              }`}
              title="Alternar entre moldura de hardware Apple e viewport plano"
            >
              <Smartphone size={12} />
              <span>{showFrame ? 'Moldura Ativa' : 'Sem Moldura'}</span>
            </button>

            <span className="text-line-subtle hidden sm:inline">•</span>

            {/* Voltar para Desktop */}
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className="text-action hover:underline cursor-pointer font-semibold"
            >
              Voltar para Desktop
            </button>
          </div>

          {/* Wrapper com escala proporcional sem distorção */}
          <div
            style={{
              width: overallWidth * scale,
              height: overallHeight * scale,
            }}
            className="relative transition-all duration-300 ease-out shrink-0"
          >
            <div
              style={{
                width: overallWidth,
                height: overallHeight,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
              className="relative flex flex-col"
            >
              {showFrame ? (
                /* Moldura Realista Apple Studio (iPhone 16 Pro / iPad Pro) */
                <div
                  className={`relative flex flex-col shadow-2xl transition-all duration-300 select-none ${
                    isMobile
                      ? 'rounded-[52px] p-[10px] bg-gradient-to-b from-slate-700 via-slate-800 to-slate-950 shadow-[0_30px_80px_-15px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.14),inset_0_1px_2px_rgba(255,255,255,0.3)] border border-slate-600/40'
                      : 'rounded-[34px] p-[12px] bg-gradient-to-b from-slate-600 via-slate-700 to-slate-900 shadow-[0_35px_85px_-15px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.15),inset_0_1px_2px_rgba(255,255,255,0.25)] border border-slate-600/40'
                  }`}
                  style={{ width: overallWidth, height: overallHeight }}
                >
                  {/* Botões físicos de hardware */}
                  {isMobile ? (
                    <>
                      <div className="absolute -left-[3px] top-28 h-8 w-[3px] rounded-l-xs bg-slate-500/80" />
                      <div className="absolute -left-[3px] top-40 h-12 w-[3px] rounded-l-xs bg-slate-500/80" />
                      <div className="absolute -left-[3px] top-56 h-12 w-[3px] rounded-l-xs bg-slate-500/80" />
                      <div className="absolute -right-[3px] top-44 h-16 w-[3px] rounded-r-xs bg-slate-500/80" />
                    </>
                  ) : (
                    <>
                      <div className="absolute -top-[3px] right-20 h-[3px] w-12 rounded-t-xs bg-slate-500/80" />
                      <div className="absolute -right-[3px] top-20 h-10 w-[3px] rounded-r-xs bg-slate-500/80" />
                      <div className="absolute -right-[3px] top-32 h-10 w-[3px] rounded-r-xs bg-slate-500/80" />
                      {/* Câmera frontal no bezel superior */}
                      <div className="absolute top-[4px] left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
                        <div className="size-2 rounded-full bg-slate-950 ring-1 ring-slate-600/60 shadow-inner" />
                        <div className="size-1 rounded-full bg-slate-900" />
                      </div>
                    </>
                  )}

                  {/* Tela interna com curvatura do visor Retina */}
                  <div
                    className={`relative flex flex-col size-full overflow-hidden bg-surface ring-1 ring-black/70 shadow-inner ${
                      isMobile ? 'rounded-[42px]' : 'rounded-[22px]'
                    }`}
                  >
                    {/* Status Bar do Sistema Operacional */}
                    {isMobile ? (
                      /* iOS Status Bar */
                      <div className="flex h-11 w-full shrink-0 items-center justify-between px-6 bg-action text-on-action select-none z-30">
                        <span className="text-[13px] font-semibold tracking-tight font-sans">9:41</span>
                        {/* Dynamic Island */}
                        <div className="flex h-6 w-28 items-center justify-between rounded-full bg-black px-2.5 shadow-inner ring-1 ring-white/10">
                          <div className="relative flex size-2.5 items-center justify-center rounded-full bg-slate-950 ring-1 ring-slate-800/80">
                            <div className="size-1 rounded-full bg-blue-500/30" />
                          </div>
                          <div className="size-1.5 rounded-full bg-slate-900" />
                        </div>
                        {/* Ícones de sinal, wifi e bateria */}
                        <div className="flex items-center gap-1.5">
                          <svg className="h-3 w-4" viewBox="0 0 18 12" fill="currentColor">
                            <rect x="1" y="9" width="2.5" height="3" rx="0.75" />
                            <rect x="5.5" y="6.5" width="2.5" height="5.5" rx="0.75" />
                            <rect x="10" y="3.5" width="2.5" height="8.5" rx="0.75" />
                            <rect x="14.5" y="0.5" width="2.5" height="11.5" rx="0.75" />
                          </svg>
                          <svg className="h-3.5 w-3.5" viewBox="0 0 16 12" fill="currentColor">
                            <path d="M8 9.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm-4.24-2.83a6.002 6.002 0 018.48 0l-1.06 1.06a4.5 4.5 0 00-6.36 0L3.76 6.67zm-2.83-2.83a10.003 10.003 0 0114.14 0l-1.06 1.06a8.5 8.5 0 00-12.02 0L.93 3.84z" />
                          </svg>
                          <svg className="h-3 w-5" viewBox="0 0 24 12" fill="currentColor">
                            <rect x="1" y="1" width="19" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
                            <rect x="2.5" y="2.5" width="13" height="7" rx="1.5" />
                            <path d="M21.5 4.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                        </div>
                      </div>
                    ) : (
                      /* iPadOS Status Bar */
                      <div className="flex h-8 w-full shrink-0 items-center justify-between px-6 bg-action text-on-action select-none z-30">
                        <span className="text-xs font-semibold tracking-tight">Ter., 29 de set. &nbsp;9:41</span>
                        <div className="flex items-center gap-2">
                          <svg className="h-3.5 w-3.5" viewBox="0 0 16 12" fill="currentColor">
                            <path d="M8 9.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm-4.24-2.83a6.002 6.002 0 018.48 0l-1.06 1.06a4.5 4.5 0 00-6.36 0L3.76 6.67zm-2.83-2.83a10.003 10.003 0 0114.14 0l-1.06 1.06a8.5 8.5 0 00-12.02 0L.93 3.84z" />
                          </svg>
                          <span className="text-[11px] font-semibold">100%</span>
                          <svg className="h-3 w-5" viewBox="0 0 24 12" fill="currentColor">
                            <rect x="1" y="1" width="19" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
                            <rect x="2.5" y="2.5" width="15" height="7" rx="1.5" />
                            <path d="M21.5 4.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                        </div>
                      </div>
                    )}

                    {/* Tela com Iframe Responsivo Isolado */}
                    <div className="flex-1 w-full bg-surface overflow-hidden relative">
                      <ResponsiveFrame
                        title={isMobile ? 'Prévia Celular (390px)' : 'Prévia Tablet (768px)'}
                      >
                        {/* Mock do Header do Site dentro do viewport do dispositivo */}
                        <div className="w-full bg-action text-on-action py-3 px-4 sm:px-6 shrink-0">
                          <div className="mx-auto flex max-w-7xl items-center gap-3">
                            <div className="flex items-center shrink-0">
                              <ClientLogo config={config} tone="on-action" />
                            </div>
                            <div className="ml-auto hidden max-w-xs flex-1 md:block">
                              <div className="flex items-center gap-2 rounded-lg bg-white/15 px-3 py-1.5 text-sm text-white/60">
                                <Search size={14} />
                                <span className="truncate">Pesquisar…</span>
                              </div>
                            </div>
                            <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
                              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">Painel</span>
                              <span className="rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-action">Entrar</span>
                            </div>
                          </div>
                        </div>

                        {/* Conteúdo das seções com suporte a clique e hover */}
                        <SortableContext
                          items={sections.map((s) => s.uid)}
                          strategy={verticalListSortingStrategy}
                        >
                          {sections.length === 0 ? (
                            <div className="flex flex-1 min-h-[400px] flex-col items-center justify-center p-8 text-center text-sm text-ink-muted">
                              Nenhum bloco adicionado ainda.
                            </div>
                          ) : (
                            sections.map((section) => (
                              <SortableSection
                                key={section.uid}
                                section={section}
                                onEdit={() => onEdit(section)}
                                onDuplicate={() => onDuplicate(section.uid)}
                                onDelete={() => onDelete(section.uid)}
                              />
                            ))
                          )}
                        </SortableContext>
                      </ResponsiveFrame>
                    </div>

                    {/* Rodapé / Barra de início (Home indicator) */}
                    <div className="flex h-5 w-full shrink-0 items-center justify-center bg-surface select-none pointer-events-none">
                      <div
                        className={`h-1 rounded-full bg-slate-400/50 dark:bg-white/40 ${
                          isMobile ? 'w-32' : 'w-44'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                /* Viewport Plano / Sem Moldura (Chrome DevTools Style) */
                <div
                  className="relative flex flex-col rounded-2xl overflow-hidden bg-surface shadow-2xl border border-line-subtle ring-1 ring-black/5"
                  style={{ width: screenWidth, height: screenHeight }}
                >
                  <div className="flex h-8 w-full shrink-0 items-center justify-between px-4 bg-surface-2 text-ink-muted border-b border-line-subtle text-[11px] font-medium select-none">
                    <span>{isMobile ? 'Dispositivo Móvel' : 'Tablet'}</span>
                    <span className="font-mono">{screenWidth} × {screenHeight} px</span>
                  </div>
                  <div className="flex-1 w-full bg-surface overflow-hidden relative">
                    <ResponsiveFrame
                      title={isMobile ? 'Prévia Celular (390px)' : 'Prévia Tablet (768px)'}
                    >
                      <div className="w-full bg-action text-on-action py-3 px-4 sm:px-6 shrink-0">
                        <div className="mx-auto flex max-w-7xl items-center gap-3">
                          <div className="flex items-center shrink-0">
                            <ClientLogo config={config} tone="on-action" />
                          </div>
                          <div className="ml-auto hidden max-w-xs flex-1 md:block">
                            <div className="flex items-center gap-2 rounded-lg bg-white/15 px-3 py-1.5 text-sm text-white/60">
                              <Search size={14} />
                              <span className="truncate">Pesquisar…</span>
                            </div>
                          </div>
                          <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
                            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">Painel</span>
                            <span className="rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-action">Entrar</span>
                          </div>
                        </div>
                      </div>

                      <SortableContext
                        items={sections.map((s) => s.uid)}
                        strategy={verticalListSortingStrategy}
                      >
                        {sections.length === 0 ? (
                          <div className="flex flex-1 min-h-[400px] flex-col items-center justify-center p-8 text-center text-sm text-ink-muted">
                            Nenhum bloco adicionado ainda.
                          </div>
                        ) : (
                          sections.map((section) => (
                            <SortableSection
                              key={section.uid}
                              section={section}
                              onEdit={() => onEdit(section)}
                              onDuplicate={() => onDuplicate(section.uid)}
                              onDelete={() => onDelete(section.uid)}
                            />
                          ))
                        )}
                      </SortableContext>
                    </ResponsiveFrame>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="hidden flex-1 overflow-y-auto bg-page lg:block p-0 lg:p-4 transition-all duration-300">
      <div
        ref={setNodeRef}
        className="mx-auto flex min-h-[800px] max-w-[1440px] w-full flex-col overflow-hidden border border-line-subtle bg-surface shadow-2xl ring-1 ring-black/5 transition-all duration-300 ease-out"
      >
        {/* Mock do Header do Site — contexto visual com logo real do cliente */}
        <div className="w-full bg-action text-on-action py-3 px-6 shrink-0">
          <div className="mx-auto flex max-w-7xl items-center gap-4">
            <div className="flex items-center shrink-0">
              <ClientLogo config={config} tone="on-action" />
            </div>
            <div className="ml-auto hidden max-w-xs flex-1 md:block">
              <div className="flex items-center gap-2 rounded-lg bg-white/15 px-3 py-1.5 text-sm text-white/60">
                <Search size={14} />
                <span className="truncate">Pesquisar…</span>
              </div>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">Painel</span>
              <span className="rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-action">Entrar</span>
            </div>
          </div>
        </div>

        <SortableContext
          items={sections.map((s) => s.uid)}
          strategy={verticalListSortingStrategy}
        >
          {sections.length === 0 ? (
            <div
              className={`flex flex-1 min-h-[500px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 transition-all duration-300 ${
                isOver
                  ? 'border-action bg-action/10 shadow-2xl scale-[1.01]'
                  : 'border-line bg-surface-2/50 hover:border-action/40'
              }`}
            >
              <div
                className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${
                  isOver
                    ? 'bg-action text-on-action shadow-lg'
                    : 'bg-surface text-ink-muted'
                }`}
              >
                <LayoutTemplate
                  className={`h-8 w-8 ${isOver ? 'animate-pulse' : ''}`}
                />
              </div>
              <h3
                className={`mb-2 text-xl font-bold tracking-tight ${
                  isOver ? 'text-action' : 'text-ink'
                }`}
              >
                {isOver ? 'Solte o Bloco Aqui!' : 'O Canvas está Vazio'}
              </h3>
              <p className="max-w-md text-center text-sm text-ink-muted">
                {isOver
                  ? 'Solte o botão do mouse para posicionar o bloco.'
                  : 'Arraste componentes da Paleta de Blocos lateral para começar a construir a página.'}
              </p>
              {!isOver && (
                <div className="mt-6 flex items-center gap-2 rounded-pill border border-line bg-raised px-4 py-2 text-xs font-semibold text-ink-2 shadow-sm">
                  <PlusCircle size={14} className="text-action" />
                  Arraste & Solte para Adicionar
                </div>
              )}
            </div>
          ) : (
            sections.map((section) => (
              <SortableSection
                key={section.uid}
                section={section}
                onEdit={() => onEdit(section)}
                onDuplicate={() => onDuplicate(section.uid)}
                onDelete={() => onDelete(section.uid)}
              />
            ))
          )}
        </SortableContext>
      </div>
    </main>
  );
}

/* ── Componente Principal do Construtor de Páginas ────────────────────── */

export function PageEditor({
  initialSections,
  config,
  skin,
  onSave,
  onReset,
  overridden,
  previewUrl,
  mediaScope,
  palette,
  title,
  backHref = '/admin',
  backLabel = 'Voltar ao painel',
  status,
  onPublish,
  uploadImage,
  importImageByUrl,
  deleteImage,
}: PageEditorProps) {
  setHeroBlockContext({ config, skin });
  setNavigationBarBlockContext({ config, skin });

  const [sections, setSections] = useState<SectionWithUid[]>(() =>
    initialSections.map((section) => ({ ...section, uid: newUid() })),
  );
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [editing, setEditing] = useState<SectionWithUid | null>(null);
  const [deletingSection, setDeletingSection] = useState<SectionWithUid | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [currentStatus, setCurrentStatus] = useState<PublishStatus | undefined>(status);
  const [isPublishing, setIsPublishing] = useState(false);
  const { isLocked, lockedBy } = usePageLock(mediaScope);

  function duplicateSection(uid: string) {
    if (isLocked) return;
    const index = sections.findIndex((s) => s.uid === uid);
    if (index === -1) return;
    const source = sections[index];
    const cloned: SectionWithUid = {
      ...JSON.parse(JSON.stringify(source)),
      uid: newUid(),
      id: source.id ? `${source.id}-copia` : undefined,
    };
    setSections((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, cloned);
      return next;
    });
    setEditing(cloned);
    const label = HOME_BLOCKS[source.type]?.label ?? source.type;
    toast.success(`Bloco "${label}" duplicado com sucesso!`);
  }

  async function togglePublish() {
    if (!onPublish || !currentStatus || isLocked) return;
    const willPublish = currentStatus !== PublishStatus.PUBLICADO;
    setIsPublishing(true);
    const toastId = toast.loading(willPublish ? 'Publicando página...' : 'Despublicando página...');
    try {
      await onPublish(willPublish);
      setCurrentStatus(willPublish ? PublishStatus.PUBLICADO : PublishStatus.RASCUNHO);
      toast.success(
        willPublish
          ? 'Página publicada com sucesso! Ela já está visível para os visitantes.'
          : 'Página despublicada. Agora ela está em modo rascunho.',
        { id: toastId },
      );
    } catch (error) {
      logger.error({ error, context: 'pageEditorPublish' }, 'Erro ao alterar status de publicação');
      toast.error('Erro ao alterar status da página.', { id: toastId });
    } finally {
      setIsPublishing(false);
    }
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function save() {
    if (isLocked) return;
    const toastId = toast.loading('Salvando alterações...');
    startTransition(async () => {
      try {
        const clean: PageSection[] = sections.map((section) => {
          const copy = { ...section } as Partial<SectionWithUid>;
          delete copy.uid;
          return copy as PageSection;
        });
        await onSave(JSON.stringify(clean));
        toast.success('Salvo com sucesso!', { id: toastId });
      } catch (error) {
        logger.error({ error, context: 'pageEditorSave' }, 'Erro ao salvar página');
        toast.error('Erro ao salvar.', { id: toastId });
      }
    });
  }

  function restore() {
    if (!onReset || isLocked) return;
    const ok = window.confirm(
      'Descartar a composição salva e voltar à do arquivo do cliente?\n\n' +
        'A home volta a seguir config/clients/ e passa a acompanhar os deploys de novo.',
    );
    if (!ok) return;

    const toastId = toast.loading('Restaurando composição do arquivo...');
    startTransition(async () => {
      try {
        await onReset();
        toast.success('Home restaurada para o arquivo do cliente!', { id: toastId });
      } catch {
        toast.error('Erro ao restaurar arquivo.', { id: toastId });
      }
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over || isLocked) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeId.startsWith('palette-')) {
      const type = active.data.current?.type as keyof typeof HOME_BLOCKS;
      const block = HOME_BLOCKS[type];
      if (!block) return;

      const created = { ...block.create(), uid: newUid() } as SectionWithUid;
      setSections((prev) => {
        const at = prev.findIndex((s) => s.uid === overId);
        const next = [...prev];
        if (at >= 0) next.splice(at, 0, created);
        else next.push(created);
        return next;
      });
      setEditing(created);
      toast.success(`Bloco "${block.label}" inserido na página!`);
      return;
    }

    if (activeId !== overId) {
      setSections((prev) => {
        const oldIndex = prev.findIndex((s) => s.uid === activeId);
        const newIndex = prev.findIndex((s) => s.uid === overId);
        if (oldIndex !== -1 && newIndex !== -1) {
          return arrayMove(prev, oldIndex, newIndex);
        }
        return prev;
      });
    }
  }

  const draggingType = activeDragId?.startsWith('palette-')
    ? (activeDragId.replace('palette-', '') as keyof typeof HOME_BLOCKS)
    : null;
  const draggingBlock = draggingType ? HOME_BLOCKS[draggingType] : null;

  const draggingSection = !draggingType ? sections.find((s) => s.uid === activeDragId) : null;
  const draggingSectionLabel = draggingSection
    ? (HOME_BLOCKS[draggingSection.type]?.label ?? draggingSection.type)
    : null;

  const displayTitle = title ?? (palette === 'home' ? 'Construtor da Página Inicial' : 'Construtor de Página');

  return (
    <MediaScopeContext.Provider value={{ mediaScope, uploadImage, importImageByUrl, deleteImage }}>
      <div className="fixed inset-0 z-50 flex h-screen flex-col bg-surface">
        {/* Header Sticky Superior */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-subtle bg-raised px-4 py-3 shadow-sm lg:h-16 lg:flex-nowrap lg:px-6 lg:py-0">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              href={backHref}
              aria-label={backLabel}
              className="flex shrink-0 items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
            >
              <ChevronLeft size={16} />
              <span className="hidden sm:inline">{backLabel}</span>
            </Link>
            <div className="hidden h-6 w-px shrink-0 bg-line-subtle sm:block" />
            <h1 className="min-w-0 truncate text-base font-bold text-ink">
              {displayTitle}
            </h1>

            {overridden !== undefined && (
              <span
                className={`hidden shrink-0 rounded-pill px-2.5 py-1 text-[11px] font-semibold lg:inline ${
                  overridden ? 'bg-brand-soft text-link' : 'bg-sunken text-ink-2'
                }`}
              >
                {overridden
                  ? 'Composição editada aqui'
                  : 'Composição do arquivo do cliente'}
              </span>
            )}
          </div>

          {/* Seletor de Modo de Visualização (Desktop / Tablet / Celular) */}
          <div className="hidden items-center rounded-pill border border-line-subtle bg-surface-2 p-1 md:flex shadow-xs">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                viewport === 'desktop'
                  ? 'bg-surface text-ink shadow-xs font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
              title="Modo Desktop (1440px)"
              aria-pressed={viewport === 'desktop'}
            >
              <Monitor size={14} />
              <span className="hidden xl:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                viewport === 'tablet'
                  ? 'bg-surface text-ink shadow-xs font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
              title="Modo Tablet (768px)"
              aria-pressed={viewport === 'tablet'}
            >
              <Tablet size={14} />
              <span className="hidden xl:inline">Tablet</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                viewport === 'mobile'
                  ? 'bg-surface text-ink shadow-xs font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
              title="Modo Celular (390px)"
              aria-pressed={viewport === 'mobile'}
            >
              <Smartphone size={14} />
              <span className="hidden xl:inline">Celular</span>
            </button>
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            {currentStatus && (
              <div className="flex items-center gap-2 mr-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    currentStatus === PublishStatus.PUBLICADO
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20'
                  }`}
                >
                  <span
                    className={`size-2 rounded-full ${
                      currentStatus === PublishStatus.PUBLICADO ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  {currentStatus === PublishStatus.PUBLICADO ? 'Publicada' : 'Rascunho'}
                </span>
                {onPublish && (
                  <button
                    type="button"
                    onClick={togglePublish}
                    disabled={isPending || isPublishing || isLocked}
                    className={`flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                      currentStatus === PublishStatus.PUBLICADO
                        ? 'border-line text-ink-2 hover:bg-surface-2-hover hover:text-amber-700 dark:hover:text-amber-400'
                        : 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
                    }`}
                    title={
                      currentStatus === PublishStatus.PUBLICADO
                        ? 'Tornar página um rascunho (invisível publicamente)'
                        : 'Publicar página para que fique visível ao público'
                    }
                  >
                    {currentStatus === PublishStatus.PUBLICADO ? (
                      <>
                        <EyeOff size={13} />
                        Despublicar
                      </>
                    ) : (
                      <>
                        <Globe size={13} />
                        Publicar agora
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {overridden && onReset && (
              <button
                onClick={restore}
                disabled={isPending || isLocked}
                className="flex items-center gap-2 rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink-2 transition-all hover:bg-surface-2-hover disabled:opacity-70 cursor-pointer"
                title="Voltar à composição do arquivo do cliente"
              >
                <RotateCcw size={14} />
                Restaurar do arquivo
              </button>
            )}

            <Link
              href={previewUrl}
              target="_blank"
              className="flex items-center gap-2 rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink-2 transition-all hover:bg-surface-2-hover"
            >
              <ExternalLink size={14} />
              {palette === 'home' ? 'Ver site' : 'Ver página'}
            </Link>

            <button
              onClick={save}
              disabled={isPending || isLocked}
              className="flex items-center gap-2 rounded-pill bg-action px-5 py-2 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:bg-action-hover disabled:opacity-70 cursor-pointer"
            >
              {isLocked ? <Lock size={16} /> : <Save size={16} />}
              {isPending ? 'Salvando…' : isLocked ? 'Somente leitura' : 'Salvar alterações'}
            </button>
          </div>
        </header>

        {/* Banner de Aviso de Edição Simultânea (Page Lock) */}
        {isLocked && (
          <div
            role="alert"
            className="flex shrink-0 items-center justify-center gap-3 border-b border-red-200 bg-red-50 px-6 py-3 text-xs sm:text-sm text-red-900 shadow-xs"
          >
            <Lock size={18} className="shrink-0 text-red-600" />
            <div>
              <strong className="font-bold">Esta página está em modo Somente Leitura.</strong>{' '}
              <span>
                O usuário <strong>{lockedBy || 'outro curador'}</strong> está editando esta página
                agora. Suas alterações estão bloqueadas até que ele conclua a edição.
              </span>
            </div>
          </div>
        )}

        {/* DND Context */}
        <DndContext
          id="page-builder-dnd-context"
          sensors={sensors}
          collisionDetection={customCollisionDetectionAlgorithm}
          onDragStart={(event) => {
            if (!isLocked) setActiveDragId(String(event.active.id));
          }}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveDragId(null)}
        >
          <div
            className={`flex min-h-0 flex-1 overflow-hidden transition-opacity ${
              isLocked ? 'pointer-events-none opacity-65' : ''
            }`}
          >
            {/* Mensagem em telas menores */}
            <div className="flex flex-1 items-center justify-center p-8 text-center lg:hidden">
              <p className="max-w-sm text-sm text-ink-muted">
                O editor visual de páginas precisa de uma tela mais larga — ele
                monta a página arrastando blocos.
                <span className="mt-2 block font-semibold text-ink">
                  Abra em um computador ou gire o tablet para a horizontal.
                </span>
              </p>
            </div>

            {/* Paleta Lateral */}
            <WidgetPalette palette={palette} />

            {/* Canvas Principal */}
            <MainCanvas
              sections={sections}
              config={config}
              viewport={viewport}
              setViewport={setViewport}
              onEdit={(sec) => setEditing(sec)}
              onDuplicate={duplicateSection}
              onDelete={(uid) => {
                const target = sections.find((s) => s.uid === uid);
                if (target) setDeletingSection(target);
              }}
            />

            {/* Sidebar de Propriedades */}
            {editing && (
              <PropertiesSidebar
                section={editing}
                onChange={(updated) => {
                  setEditing(updated);
                  setSections((prev) =>
                    prev.map((s) => (s.uid === updated.uid ? updated : s)),
                  );
                }}
                onClose={() => setEditing(null)}
                onDuplicate={() => duplicateSection(editing.uid)}
                onDelete={() => setDeletingSection(editing)}
              />
            )}
          </div>

          {/* Drag Overlay */}
          <DragOverlay>
            {draggingBlock ? (
              <div className="flex scale-105 items-center gap-3 rounded-card border border-action bg-white px-4 py-3 text-slate-900 shadow-2xl">
                <draggingBlock.icon size={18} className="text-action" />
                <span className="text-sm font-bold">{draggingBlock.label}</span>
              </div>
            ) : draggingSectionLabel ? (
              <div className="flex scale-105 items-center gap-3 rounded-card border-2 border-action bg-white px-5 py-3.5 text-slate-900 shadow-2xl">
                <GripVertical size={18} className="text-slate-600" />
                <span className="text-sm font-bold">
                  Movendo: {draggingSectionLabel}
                </span>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>

        {/* Modal de Confirmação de Exclusão */}
        {deletingSection && (
          <ConfirmModal
            isOpen={!!deletingSection}
            title="Remover Bloco"
            description={`Tem certeza que deseja remover o bloco "${
              HOME_BLOCKS[deletingSection.type]?.label ?? deletingSection.type
            }"? Ele será removido da página e você precisará salvar as alterações.`}
            confirmText="Remover"
            cancelText="Cancelar"
            onConfirm={() => {
              setSections((prev) => prev.filter((s) => s.uid !== deletingSection.uid));
              if (editing?.uid === deletingSection.uid) {
                setEditing(null);
              }
              toast.success('Bloco removido com sucesso!');
              setDeletingSection(null);
            }}
            onClose={() => setDeletingSection(null)}
          />
        )}
      </div>
    </MediaScopeContext.Provider>
  );
}
