"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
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
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
    Save,
    ExternalLink,
    Settings,
    Trash2,
    GripVertical,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
    LayoutTemplate,
    PlusCircle,
    Blocks,
    Search,
} from "lucide-react";
import { toast } from "sonner";

import type { HomeSection, MemoriaConfig } from "@/lib/brand/contract";
import type { SkinPreset } from "@/lib/brand/skins";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { resetHomeSections, saveHomeSections } from "./actions";
import { setHeroBlockContext } from "./blocks/hero";
import { MockHomeSections } from "./visual-builder-preview";
import { PropertiesSidebar } from "./properties-sidebar";
import {
    HOME_BLOCKS,
    PALETTE_ORDER,
    BLOCK_CATEGORIES,
    BLOCK_CATEGORY_MAP,
    type BlockCategoryId,
} from "./blocks/registry";

/** Hook para garantir que listeners e atributos de drag só sejam aplicados após hidratação no cliente */
function useMounted() {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);
    return mounted;
}

/**
 * `uid` é identidade de tela, não do contrato.
 */
type SectionWithUid = HomeSection & { uid: string };

const newUid = () => Math.random().toString(36).slice(2, 11);

/** Algoritmo de colisão DND inteligente que encontra a seção de destino no canvas. */
const customCollisionDetectionAlgorithm: CollisionDetection = (args) => {
    // 1. Procura primeiro colisão com as seções ordenáveis individuais (SortableSection)
    const sortableCollisions = closestCenter(args);
    const sortableMatch = sortableCollisions.find((c) => c.id !== "main-canvas-dropzone");
    if (sortableMatch) {
        return [sortableMatch];
    }

    // 2. Se for canvas vazio ou soltura na borda, usa a dropzone principal
    const pointerCollisions = pointerWithin(args);
    const canvasDropzone = pointerCollisions.find((c) => c.id === "main-canvas-dropzone");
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
                isDragging ? "opacity-40 ring-2 ring-action" : ""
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

function WidgetPalette() {
    const [isOpen, setIsOpen] = useState(true);
    const [activeCategory, setActiveCategory] = useState<BlockCategoryId>("all");
    const [search, setSearch] = useState("");

    const filteredBlocks = PALETTE_ORDER.filter((type) => {
        const block = HOME_BLOCKS[type];
        if (!block) return false;
        const categoryMatch =
            activeCategory === "all" || BLOCK_CATEGORY_MAP[type] === activeCategory;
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
                                    ? "bg-action text-on-action shadow-sm"
                                    : "bg-raised text-ink-2 hover:bg-surface-2-hover hover:text-ink"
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
    onDelete,
}: {
    section: SectionWithUid;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const mounted = useMounted();
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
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
            {/* Contorno sutil e interativo apenas no Hover */}
            <div className="pointer-events-none absolute inset-0 z-20 transition-all duration-150 ring-2 ring-transparent group-hover:ring-action/80" />

            {/* Overlay de Ações Flutuante (Aparece no Hover da Seção) */}
            <div className="absolute top-3 right-4 z-40 flex items-center gap-2 rounded-full border border-slate-200 bg-white/98 text-slate-900 shadow-2xl px-3.5 py-1.5 backdrop-blur-md transition-all duration-150 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 pr-1">
                    <span className="size-2 rounded-full bg-blue-600 shrink-0 shadow-xs" />
                    {blockLabel}
                </span>
                <div className="h-3.5 w-px bg-slate-200" />
                <button
                    {...(mounted ? attributes : {})}
                    {...(mounted ? listeners : {})}
                    className="cursor-grab rounded-md p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 active:cursor-grabbing"
                    title="Arraste para reordenar"
                >
                    <GripVertical size={14} />
                </button>
                <button
                    type="button"
                    onClick={onEdit}
                    className="flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow cursor-pointer"
                    title="Editar propriedades"
                >
                    <Settings size={12} />
                    Editar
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

            {/* Conteúdo do Bloco com 100% de fidelidade visual */}
            <div className="relative">
                <div className="pointer-events-none">
                    <MockHomeSections sections={[section]} />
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

/* ── Canvas Principal de Soltura ───────────────────────────────────────── */

function MainCanvas({
    sections,
    onEdit,
    onDelete,
}: {
    sections: SectionWithUid[];
    onEdit: (section: SectionWithUid) => void;
    onDelete: (uid: string) => void;
}) {
    const { isOver, setNodeRef } = useDroppable({
        id: "main-canvas-dropzone",
        data: { isMainCanvasDropZone: true },
    });

    return (
        <main className="hidden flex-1 overflow-y-auto bg-page lg:block">
            <div
                ref={setNodeRef}
                className="mx-auto flex min-h-[800px] max-w-[1440px] flex-col overflow-hidden border border-line-subtle bg-surface shadow-2xl ring-1 ring-black/5"
            >
                {/* Mock do Header do Site — contexto visual, não editável */}
                <div className="w-full bg-action text-on-action py-3 px-6 shrink-0">
                    <div className="mx-auto flex max-w-7xl items-center gap-4">
                        {/* Logo placeholder */}
                        <div className="flex items-center gap-2.5 shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src="/logo.png"
                                alt="Logo"
                                className="h-10 w-auto object-contain brightness-0 invert opacity-90"
                                onError={(e) => {
                                    const t = e.currentTarget;
                                    t.style.display = 'none';
                                    const fb = t.nextElementSibling as HTMLElement | null;
                                    if (fb) fb.style.display = 'flex';
                                }}
                            />
                            <div className="hidden items-center gap-2">
                                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/15 text-sm font-bold">
                                    CM
                                </span>
                                <span className="flex flex-col leading-tight">
                                    <span className="text-sm font-bold">Centro de Memória</span>
                                    <span className="text-[10px] font-medium uppercase opacity-70">Acervo Digital</span>
                                </span>
                            </div>
                        </div>
                        {/* Busca placeholder */}
                        <div className="ml-auto hidden max-w-xs flex-1 md:block">
                            <div className="flex items-center gap-2 rounded-lg bg-white/15 px-3 py-1.5 text-sm text-white/60">
                                <Search size={14} />
                                <span className="truncate">Pesquisar…</span>
                            </div>
                        </div>
                        {/* Ações placeholder */}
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
                                    ? "border-action bg-action/10 shadow-2xl scale-[1.01]"
                                    : "border-line bg-surface-2/50 hover:border-action/40"
                            }`}
                        >
                            <div
                                className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${
                                    isOver
                                        ? "bg-action text-on-action shadow-lg"
                                        : "bg-surface text-ink-muted"
                                }`}
                            >
                                <LayoutTemplate
                                    className={`h-8 w-8 ${isOver ? "animate-pulse" : ""}`}
                                />
                            </div>
                            <h3
                                className={`mb-2 text-xl font-bold tracking-tight ${
                                    isOver ? "text-action" : "text-ink"
                                }`}
                            >
                                {isOver ? "Solte o Bloco Aqui!" : "O Canvas está Vazio"}
                            </h3>
                            <p className="max-w-md text-center text-sm text-ink-muted">
                                {isOver
                                    ? "Solte o botão do mouse para posicionar o bloco na Home."
                                    : "Arraste componentes da Paleta de Blocos lateral para começar a construir a sua página inicial."}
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
                                onDelete={() => onDelete(section.uid)}
                            />
                        ))
                    )}
                </SortableContext>
            </div>
        </main>
    );
}

/* ── Editor da Home (Página Completa) ─────────────────────────────────── */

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
    const [deletingSection, setDeletingSection] = useState<SectionWithUid | null>(null);
    const [activeDragId, setActiveDragId] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    function save() {
        const toastId = toast.loading("Sincronizando alterações da página inicial...");
        startTransition(async () => {
            try {
                const clean: HomeSection[] = sections.map((section) => {
                    const copy = { ...section } as Partial<SectionWithUid>;
                    delete copy.uid;
                    return copy as HomeSection;
                });
                await saveHomeSections(JSON.stringify(clean));
                toast.success("Página inicial salva com sucesso!", { id: toastId });
            } catch (error) {
                console.error(error);
                toast.error("Erro ao salvar página inicial.", { id: toastId });
            }
        });
    }

    function restore() {
        const ok = window.confirm(
            "Descartar a composição salva e voltar à do arquivo do cliente?\n\n" +
                "A home volta a seguir config/clients/ e passa a acompanhar os deploys de novo.",
        );
        if (!ok) return;

        const toastId = toast.loading("Restaurando composição do arquivo...");
        startTransition(async () => {
            try {
                await resetHomeSections();
                toast.success("Home restaurada para o arquivo do cliente!", { id: toastId });
            } catch {
                toast.error("Erro ao restaurar arquivo.", { id: toastId });
            }
        });
    }

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;
        setActiveDragId(null);
        if (!over) return;

        const activeId = String(active.id);
        const overId = String(over.id);

        if (activeId.startsWith("palette-")) {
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

    const draggingType = activeDragId?.startsWith("palette-")
        ? (activeDragId.replace("palette-", "") as keyof typeof HOME_BLOCKS)
        : null;
    const draggingBlock = draggingType ? HOME_BLOCKS[draggingType] : null;

    const draggingSection = !draggingType ? sections.find((s) => s.uid === activeDragId) : null;
    const draggingSectionLabel = draggingSection
        ? (HOME_BLOCKS[draggingSection.type]?.label ?? draggingSection.type)
        : null;

    return (
        <div className="fixed inset-0 z-50 flex h-screen flex-col bg-surface">
            {/* Header Sticky Superior */}
            <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-subtle bg-raised px-4 py-3 shadow-sm lg:h-16 lg:flex-nowrap lg:px-6 lg:py-0">
                <div className="flex min-w-0 items-center gap-4">
                    <Link
                        href="/admin"
                        aria-label="Voltar ao painel"
                        className="flex shrink-0 items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
                    >
                        <ChevronLeft size={16} />
                        <span className="hidden sm:inline">Voltar ao painel</span>
                    </Link>
                    <div className="hidden h-6 w-px shrink-0 bg-line-subtle sm:block" />
                    <h1 className="shrink-0 text-base font-bold text-ink">
                        Construtor da Página Inicial
                    </h1>

                    <span
                        className={`hidden shrink-0 rounded-pill px-2.5 py-1 text-[11px] font-semibold lg:inline ${
                            overridden ? "bg-brand-soft text-link" : "bg-sunken text-ink-2"
                        }`}
                    >
                        {overridden
                            ? "Composição editada aqui"
                            : "Composição do arquivo do cliente"}
                    </span>
                </div>

                <div className="hidden items-center gap-3 lg:flex">
                    {overridden && (
                        <button
                            onClick={restore}
                            disabled={isPending}
                            className="flex items-center gap-2 rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink-2 transition-all hover:bg-surface-2-hover disabled:opacity-70"
                            title="Voltar à composição do arquivo do cliente"
                        >
                            <RotateCcw size={14} />
                            Restaurar do arquivo
                        </button>
                    )}

                    <Link
                        href="/"
                        target="_blank"
                        className="flex items-center gap-2 rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink-2 transition-all hover:bg-surface-2-hover"
                    >
                        <ExternalLink size={14} />
                        Ver site
                    </Link>

                    <button
                        onClick={save}
                        disabled={isPending}
                        className="flex items-center gap-2 rounded-pill bg-action px-5 py-2 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:bg-action-hover disabled:opacity-70"
                    >
                        <Save size={16} />
                        {isPending ? "Salvando…" : "Salvar alterações"}
                    </button>
                </div>
            </header>

            {/* DND Context */}
            <DndContext
                id="home-builder-dnd-context"
                sensors={sensors}
                collisionDetection={customCollisionDetectionAlgorithm}
                onDragStart={(event) => setActiveDragId(String(event.active.id))}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveDragId(null)}
            >
                <div className="flex min-h-0 flex-1 overflow-hidden">
                    {/* Mensagem em telas menores */}
                    <div className="flex flex-1 items-center justify-center p-8 text-center lg:hidden">
                        <p className="max-w-sm text-sm text-ink-muted">
                            O editor visual da página inicial precisa de uma tela mais larga — ele
                            monta a página arrastando blocos.
                            <span className="mt-2 block font-semibold text-ink">
                                Abra em um computador ou gire o tablet para a horizontal.
                            </span>
                        </p>
                    </div>

                    {/* Paleta Lateral */}
                    <WidgetPalette />

                    {/* Canvas Principal */}
                    <MainCanvas
                        sections={sections}
                        onEdit={(sec) => setEditing(sec)}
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
                        />
                    )}
                </div>

                {/* Drag Overlay de feedback visual */}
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

            {/* Modal de Confirmação de Exclusão no Top-Level */}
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
                        toast.success("Bloco removido com sucesso!");
                        setDeletingSection(null);
                    }}
                    onClose={() => setDeletingSection(null)}
                />
            )}
        </div>
    );
}
