'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  DragOverlay,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Save, ExternalLink, Settings, Trash2, GripVertical, ChevronLeft, RotateCcw } from 'lucide-react';

import type { HomeSection, MemoriaConfig } from '@/lib/brand/contract';
import type { SkinPreset } from '@/lib/brand/skins';
import { resetHomeSections, saveHomeSections } from './actions';
import { setHeroBlockContext } from './blocks/hero';
import { MockHomeSections } from './visual-builder-preview';
import { PropertiesSidebar } from './properties-sidebar';
import { HOME_BLOCKS, PALETTE_ORDER } from './blocks/registry';

/**
 * `uid` é identidade de tela, não do contrato.
 *
 * Duas seções do mesmo tipo são indistinguíveis pelos próprios campos, e o
 * arrastar-e-soltar precisa de uma chave estável para não trocar uma pela
 * outra ao reordenar. Sai antes de salvar.
 */
type SectionWithUid = HomeSection & { uid: string };

const newUid = () => Math.random().toString(36).slice(2, 11);

/* ── Paleta ───────────────────────────────────────────────────────────── */

function PaletteItem({ type }: { type: keyof typeof HOME_BLOCKS }) {
  const block = HOME_BLOCKS[type]!;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { type, isPalette: true },
  });
  const Icon = block.icon;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`flex cursor-grab items-center gap-3 rounded-card border border-line bg-raised px-4 py-3 shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md ${
        isDragging ? 'opacity-50' : ''
      }`}
    >
      <Icon size={18} className="text-ink-muted" />
      <span className="text-sm font-semibold text-ink-2">{block.label}</span>
    </div>
  );
}

/* ── Bloco na tela ────────────────────────────────────────────────────── */

function SortableSection({
  section,
  onEdit,
  onDelete,
}: {
  section: SectionWithUid;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.uid,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 1,
        // Escondido enquanto arrasta: o DragOverlay é que acompanha o cursor.
        opacity: isDragging ? 0 : 1,
      }}
      className="group relative"
    >
      <div className="absolute top-3 left-0 z-20 flex w-full justify-center opacity-0 transition-opacity group-hover:opacity-100">
        <div className="flex items-center gap-1 rounded-pill border border-line-subtle bg-surface px-2 py-1 shadow-md">
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab rounded-full p-1.5 text-ink-muted hover:bg-surface-2 hover:text-ink"
            title="Arraste para reordenar"
          >
            <GripVertical size={14} />
          </button>
          <div className="mx-1 h-4 w-px bg-line-subtle" />
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-semibold text-ink-muted hover:bg-surface-2 hover:text-ink"
          >
            <Settings size={14} />
            Editar
          </button>
          <div className="mx-1 h-4 w-px bg-line-subtle" />
          <button
            onClick={onDelete}
            className="rounded-full p-1.5 text-danger-ink/80 hover:bg-danger hover:text-danger-ink"
            title="Remover bloco"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="relative border-2 border-transparent transition-colors group-hover:border-link/30">
        {/* Sem eventos de ponteiro: um clique no bloco abre o editor em vez de
            seguir os links da prévia. */}
        <div className="pointer-events-none">
          <MockHomeSections sections={[section]} />
        </div>
        <button
          type="button"
          aria-label="Editar este bloco"
          className="absolute inset-0 cursor-pointer"
          onClick={onEdit}
        />
      </div>
    </div>
  );
}

/* ── Editor ───────────────────────────────────────────────────────────── */

export function HomeEditor({
  initialSections,
  overridden,
  config,
  skin,
}: {
  initialSections: HomeSection[];
  overridden: boolean;
  config: MemoriaConfig;
  skin: SkinPreset;
}) {
  setHeroBlockContext({ config, skin });
  const [sections, setSections] = useState<SectionWithUid[]>(() =>
    initialSections.map((section) => ({ ...section, uid: newUid() })),
  );
  const [editing, setEditing] = useState<SectionWithUid | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function save() {
    startTransition(async () => {
      // O `uid` é identidade de tela e não entra no que é salvo.
      const clean: HomeSection[] = sections.map((section) => {
        const copy = { ...section } as Partial<SectionWithUid>;
        delete copy.uid;
        return copy as HomeSection;
      });
      await saveHomeSections(JSON.stringify(clean));
      setNotice('Página inicial salva.');
    });
  }

  function restore() {
    const ok = window.confirm(
      'Descartar a composição salva e voltar à do arquivo do cliente?\n\n' +
        'A home volta a seguir config/clients/ e passa a acompanhar os deploys de novo. ' +
        'O histórico guarda a composição atual.',
    );
    if (!ok) return;

    startTransition(async () => {
      await resetHomeSections();
      setNotice('Home restaurada. Recarregue para ver a composição do arquivo.');
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over) return;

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
      return;
    }

    if (activeId !== overId) {
      setSections((prev) =>
        arrayMove(
          prev,
          prev.findIndex((s) => s.uid === activeId),
          prev.findIndex((s) => s.uid === overId),
        ),
      );
    }
  }

  const draggingType = activeDragId?.startsWith('palette-')
    ? (activeDragId.replace('palette-', '') as keyof typeof HOME_BLOCKS)
    : null;
  const draggingBlock = draggingType ? HOME_BLOCKS[draggingType] : null;

  return (
    <div className="fixed inset-0 z-50 flex h-screen flex-col bg-surface">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-subtle bg-raised px-4 py-3 shadow-sm lg:h-16 lg:flex-nowrap lg:px-6 lg:py-0">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href="/admin"
            aria-label="Voltar ao painel"
            className="flex shrink-0 items-center gap-2 text-sm font-semibold text-ink-muted hover:text-ink"
          >
            <ChevronLeft size={16} />
            <span className="hidden sm:inline">Voltar ao painel</span>
          </Link>
          <div className="hidden h-6 w-px shrink-0 bg-line-subtle sm:block" />
          <h1 className="shrink-0 text-base font-bold text-ink">Página inicial</h1>

          {/*
            Qual composição está no ar. Sem isto, quem edita `config/clients/`
            num deploy não tem como saber que a tabela está vencendo o arquivo.
          */}
          <span
            className={`hidden shrink-0 rounded-pill px-2.5 py-1 text-[11px] font-semibold lg:inline ${
              overridden ? 'bg-brand-soft text-link' : 'bg-sunken text-ink-2'
            }`}
          >
            {overridden ? 'Composição editada aqui' : 'Composição do arquivo do cliente'}
          </span>
        </div>

        {/*
          As ações somem junto com o construtor: oferecer "Salvar" numa tela
          onde não dá para editar nada convida a gravar sem querer a
          composição que veio carregada.
        */}
        <div className="hidden items-center gap-3 lg:flex">
          {notice && <span className="text-xs font-medium text-success-ink">{notice}</span>}

          {overridden && (
            <button
              onClick={restore}
              disabled={isPending}
              className="flex items-center gap-2 rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover disabled:opacity-70"
              title="Voltar à composição de config/clients/"
            >
              <RotateCcw size={14} />
              Restaurar do arquivo
            </button>
          )}

          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 text-sm font-semibold text-link hover:underline"
          >
            <ExternalLink size={14} />
            Ver site
          </Link>

          <button
            onClick={save}
            disabled={isPending}
            className="flex items-center gap-2 rounded-pill bg-action px-5 py-2 text-sm font-semibold text-on-action shadow-md hover:bg-action-hover disabled:opacity-70"
          >
            <Save size={16} />
            {isPending ? 'Salvando…' : 'Salvar alterações'}
          </button>
        </div>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={(event) => setActiveDragId(String(event.active.id))}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveDragId(null)}
      >
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/*
            O construtor visual depende de arrastar blocos entre uma paleta e
            uma prévia lado a lado. Abaixo de `lg` não há largura para os dois,
            e espremer vira uma tela que parece defeito. Melhor dizer.
          */}
          <div className="flex flex-1 items-center justify-center p-8 text-center lg:hidden">
            <p className="max-w-sm text-sm text-ink-muted">
              O editor visual da página inicial precisa de uma tela mais larga — ele monta a
              página arrastando blocos, e isso não cabe no telefone.
              <span className="mt-2 block">
                Abra em um computador ou gire o tablet para a horizontal.
              </span>
            </p>
          </div>

          <aside className="hidden w-80 shrink-0 flex-col border-r border-line-subtle bg-surface-2 lg:flex">
            <div className="border-b border-line-subtle p-4">
              <h2 className="text-sm font-bold text-ink">Blocos</h2>
              <p className="mt-1 text-xs text-ink-muted">
                Arraste para a página. A lista vem do catálogo de blocos — o mesmo que a home
                pública usa para renderizar.
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="flex flex-col gap-3">
                {PALETTE_ORDER.map((type) => (
                  <PaletteItem key={type} type={type} />
                ))}
              </div>
            </div>
          </aside>

          <main className="hidden flex-1 overflow-y-auto bg-page p-4 lg:block lg:p-8">
            <div className="mx-auto flex min-h-[800px] max-w-[1440px] flex-col overflow-hidden rounded-xl border border-line-subtle bg-surface shadow-2xl ring-1 ring-black/5">
              <SortableContext
                items={sections.map((s) => s.uid)}
                strategy={verticalListSortingStrategy}
              >
                {sections.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center p-12 text-center text-ink-muted">
                    <p>Página inicial vazia. Arraste os blocos da lateral para começar.</p>
                  </div>
                ) : (
                  sections.map((section) => (
                    <SortableSection
                      key={section.uid}
                      section={section}
                      onEdit={() => setEditing(section)}
                      onDelete={() =>
                        setSections((prev) => prev.filter((s) => s.uid !== section.uid))
                      }
                    />
                  ))
                )}
              </SortableContext>
            </div>
          </main>

          {editing && (
            <PropertiesSidebar
              section={editing}
              onChange={(updated) => {
                setEditing(updated);
                setSections((prev) => prev.map((s) => (s.uid === updated.uid ? updated : s)));
              }}
              onClose={() => setEditing(null)}
            />
          )}
        </div>

        <DragOverlay>
          {draggingBlock ? (
            <div className="flex scale-105 items-center gap-3 rounded-card border border-link bg-raised px-4 py-3 opacity-90 shadow-2xl">
              <draggingBlock.icon size={18} className="text-link" />
              <span className="text-sm font-semibold text-link">{draggingBlock.label}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
