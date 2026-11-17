'use client';

import { useState } from 'react';
import {
  LuCompass as Compass,
  LuPlus as Plus,
  LuTrash2 as Trash2,
  LuChevronDown as ChevronDown,
  LuChevronUp as ChevronUp,
  LuGripVertical as GripVertical,
  LuExternalLink as ExternalLink,
  LuLayers as Layers,
  LuFileText as FileText,
  LuSearch as Search,
  LuLoader as Loader,
} from 'react-icons/lu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getPublishedPages } from '../actions';
import { cn } from '@/lib/utils';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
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

import type { MemoriaConfig, NavItem } from '@/lib/brand/contract';
import type { SkinPreset } from '@/lib/brand/skins';
import { ClientLogo } from '@/components/client-logo';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import type { BlockDefinition } from './types';
import { FieldGroup, BooleanField, ImageUploadField } from './fields';

export interface NavigationBarBlockContext {
  config: MemoriaConfig;
  skin: SkinPreset;
}

let _navCtx: NavigationBarBlockContext | null = null;

export function setNavigationBarBlockContext(ctx: NavigationBarBlockContext) {
  _navCtx = ctx;
}

function navCtx(): NavigationBarBlockContext | null {
  return _navCtx;
}

export const NAV_ITEM_TYPE = {
  LINK: 'LINK',
  DROPDOWN: 'DROPDOWN',
} as const;

export type NavItemType = (typeof NAV_ITEM_TYPE)[keyof typeof NAV_ITEM_TYPE];

interface NavItemExtended extends NavItem {
  id?: string;
  type?: NavItemType;
  openInNewTab?: boolean;
}

export const navigationBarBlock: BlockDefinition<'navigation-bar'> = {
  label: 'Barra de navegação',
  icon: Compass,
  create: () => ({
    type: 'navigation-bar',
    showLogo: true,
    isSticky: true,
    items: [
      { label: 'Início', href: '/' },
      { label: 'Acervo', href: '/busca' },
      {
        label: 'Coleções',
        href: '/c',
        children: [
          { label: 'Destaques', href: '/c/destaques' },
          { label: 'Documentos', href: '/c/documentos' },
        ],
      },
    ],
  }),

  Editor: ({ section, onChange }) => {
    const rawItems = (section.items ?? []) as NavItemExtended[];
    // Garante que todo item tenha um id para DnD
    const items: NavItemExtended[] = rawItems.map((item, idx) => ({
      ...item,
      id: item.id || `nav-item-${idx}-${item.label}`,
      type: item.children && item.children.length > 0 ? 'DROPDOWN' : (item.type || 'LINK'),
      children: item.children?.map((sub, sIdx) => ({
        ...sub,
        id: (sub as NavItemExtended).id || `nav-sub-${idx}-${sIdx}-${sub.label}`,
      })),
    }));

    const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

    const toggleExpand = (id: string) => {
      setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const sensors = useSensors(
      useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
      useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const handleDragEnd = (event: DragEndEvent) => {
      const { active, over } = event;
      if (over && active.id !== over.id) {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        onChange({ items: arrayMove(items, oldIndex, newIndex) });
      }
    };

    const addItem = () => {
      const newItem: NavItemExtended = {
        id: `nav-${Date.now()}`,
        label: 'Novo Link',
        href: '/',
        type: 'LINK',
      };
      onChange({ items: [...items, newItem] });
    };

    const updateItem = (index: number, patch: Partial<NavItemExtended>) => {
      const updated = [...items];
      updated[index] = { ...updated[index], ...patch };
      onChange({ items: updated });
    };

    const removeItem = (index: number) => {
      onChange({ items: items.filter((_, i) => i !== index) });
    };

    const addSubItem = (parentIndex: number) => {
      const parent = items[parentIndex];
      const newSub: NavItemExtended = {
        id: `sub-${Date.now()}`,
        label: 'Sub-item',
        href: '',
      };
      const children = [...(parent.children || []), newSub];
      updateItem(parentIndex, {
        children,
        type: 'DROPDOWN',
        ...(parent.href === '/' ? { href: '' } : {}),
      });
      if (parent.id && !expandedIds[parent.id]) {
        toggleExpand(parent.id);
      }
    };

    const updateSubItem = (
      parentIndex: number,
      subIndex: number,
      patch: Partial<NavItemExtended>,
    ) => {
      const parent = items[parentIndex];
      if (!parent.children) return;
      const children = [...parent.children];
      children[subIndex] = { ...children[subIndex], ...patch };
      updateItem(parentIndex, { children });
    };

    const removeSubItem = (parentIndex: number, subIndex: number) => {
      const parent = items[parentIndex];
      if (!parent.children) return;
      const children = parent.children.filter((_, i) => i !== subIndex);
      updateItem(parentIndex, { children });
    };

    return (
      <div className="space-y-4">
        <FieldGroup title="Exibição e Comportamento" icon={Compass}>
          <BooleanField
            label="Exibir Logo"
            value={section.showLogo !== false}
            onChange={(showLogo: boolean) => onChange({ showLogo })}
            help="Exibe a logo na barra de navegação."
          />
          {section.showLogo !== false && (
            <div className="pt-1">
              <ImageUploadField
                label="Logo personalizada da barra"
                value={section.logoUrl}
                onChange={(logoUrl) => onChange({ logoUrl })}
                subCategory="logos"
                help="Envie uma imagem (PNG, JPG, JPEG, WebP ou SVG) ou informe uma URL direta. Se não informada, será exibida a logo padrão da instituição configurada nas aparências."
              />
            </div>
          )}
          <BooleanField
            label="Fixar no Topo (Sticky)"
            value={section.isSticky ?? false}
            onChange={(isSticky: boolean) => onChange({ isSticky })}
            help="Mantém a barra de navegação visível no topo da tela ao rolar a página."
          />
        </FieldGroup>

        <FieldGroup title="Itens de Navegação" icon={Layers}>
          <div className="flex items-center justify-between pb-1">
            <span className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
              Links do Menu
            </span>
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-1 rounded-lg bg-action/10 px-2.5 py-1 text-xs font-bold text-action transition-colors hover:bg-action/20 cursor-pointer"
            >
              <Plus size={13} />
              Adicionar Item
            </button>
          </div>

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-ink-muted">
              Nenhum item na navegação. Clique em &quot;Adicionar Item&quot; acima.
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext
                items={items.map((i) => i.id!)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2.5">
                  {items.map((item, index) => (
                    <SortableNavItemRow
                      key={item.id}
                      item={item}
                      index={index}
                      isExpanded={Boolean(item.id && expandedIds[item.id])}
                      onToggleExpand={() => item.id && toggleExpand(item.id)}
                      onUpdate={(patch) => updateItem(index, patch)}
                      onRemove={() => removeItem(index)}
                      onAddSubItem={() => addSubItem(index)}
                      onUpdateSubItem={(subIdx, patch) => updateSubItem(index, subIdx, patch)}
                      onRemoveSubItem={(subIdx) => removeSubItem(index, subIdx)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </FieldGroup>
      </div>
    );
  },

  Preview: ({ section }) => {
    const items = section.items ?? [];
    const context = navCtx();
    const showLogo = section.showLogo !== false;

    return (
      <div className="w-full bg-white">
        {/* Faixa com a Logo Centralizada */}
        {showLogo && (
          <div className="flex w-full items-center justify-center bg-white px-4 py-6">
            <div className="flex max-w-full items-center justify-center">
              {section.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={section.logoUrl}
                  alt="Logo"
                  className="h-[75px] md:h-[80px] max-h-[80px] max-w-[min(380px,100%)] md:max-w-[480px] w-auto object-contain transition-opacity duration-150"
                />
              ) : (
                <ClientLogo config={context?.config} tone="on-page" />
              )}
            </div>
          </div>
        )}

        {/* Faixa com os links de navegação */}
        <div className="border-t border-b border-[#eaeaea] bg-[#f8f9fa] px-4">
          <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center">
            {items.length > 0 ? (
              items.map((item, idx) => (
                <div
                  key={item.href + item.label + idx}
                  className="flex items-center border-t-2 border-transparent px-4 py-3.5 text-[11px] font-medium tracking-wider whitespace-nowrap text-[#333333] uppercase transition-colors hover:border-action hover:bg-white hover:text-action cursor-default"
                >
                  <span>{item.label}</span>
                  {item.children && item.children.length > 0 && (
                    <ChevronDown size={12} className="ml-1 opacity-70" />
                  )}
                </div>
              ))
            ) : (
              <span className="py-3.5 text-xs text-ink-muted italic">
                Nenhum link adicionado na navegação
              </span>
            )}
          </div>
        </div>
      </div>
    );
  },
};

interface PageItem {
  id: string;
  title: string;
  slug: string;
}

function PagePickerButton({
  onSelect,
  compact = false,
}: {
  onSelect: (page: PageItem) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('');

  const loadPages = async () => {
    if (pages.length > 0) return;
    setLoading(true);
    try {
      const data = await getPublishedPages();
      setPages(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const filtered = pages.filter(
    (p) =>
      p.title.toLowerCase().includes(filter.toLowerCase()) ||
      p.slug.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <Popover
      open={open}
      onOpenChange={(val) => {
        setOpen(val);
        if (val) loadPages();
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex items-center gap-1 font-semibold text-action hover:text-action-hover hover:underline cursor-pointer',
            compact ? 'text-[10px]' : 'text-[11px]'
          )}
        >
          <FileText size={compact ? 11 : 12} />
          Escolher página
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2 shadow-xl z-[150] border-line bg-surface">
        <div className="space-y-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filtrar páginas..."
              className="w-full rounded-md border border-line bg-surface-2 pl-7 pr-2.5 py-1 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:outline-none"
            />
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1 scrollbar-thin">
            {loading ? (
              <div className="flex items-center justify-center py-4 text-xs text-ink-muted gap-1.5">
                <Loader size={14} className="animate-spin text-action" />
                Carregando...
              </div>
            ) : filtered.length === 0 ? (
              <p className="py-3 text-center text-xs text-ink-muted italic">
                {pages.length === 0 ? 'Nenhuma página publicada.' : 'Nenhum resultado.'}
              </p>
            ) : (
              filtered.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => {
                    onSelect(page);
                    setOpen(false);
                  }}
                  className="w-full text-left rounded p-1.5 text-xs hover:bg-surface-2 transition-colors cursor-pointer group"
                >
                  <p className="font-semibold text-ink group-hover:text-action truncate">{page.title}</p>
                  <p className="text-[10px] text-ink-muted truncate">/{page.slug}</p>
                </button>
              ))
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function SortableNavItemRow({
  item,
  isExpanded,
  onToggleExpand,
  onUpdate,
  onRemove,
  onAddSubItem,
  onUpdateSubItem,
  onRemoveSubItem,
}: {
  item: NavItemExtended;
  index: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onUpdate: (patch: Partial<NavItemExtended>) => void;
  onRemove: () => void;
  onAddSubItem: () => void;
  onUpdateSubItem: (subIndex: number, patch: Partial<NavItemExtended>) => void;
  onRemoveSubItem: (subIndex: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id!,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : 1,
  };

  const isDropdown = item.type === NAV_ITEM_TYPE.DROPDOWN;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-line-subtle bg-surface shadow-xs transition-all overflow-hidden"
    >
      {/* Header da linha */}
      <div className="flex items-center gap-2 bg-surface px-3 py-2.5 border-b border-line-subtle/50">
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab p-1 text-ink-muted hover:text-ink transition-colors rounded"
        >
          <GripVertical size={14} />
        </div>

        <button
          type="button"
          onClick={onToggleExpand}
          className="p-1 text-ink-muted hover:text-ink transition-colors cursor-pointer"
        >
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        <span className="flex-1 truncate text-xs font-semibold text-ink">
          {item.label || 'Sem rótulo'}
          <span className="ml-1.5 rounded bg-surface-2 px-1.5 py-0.5 text-[9px] font-normal tracking-wider text-ink-muted uppercase">
            {isDropdown ? 'Dropdown' : 'Link'}
          </span>
        </span>

        {isDropdown && (
          <button
            type="button"
            onClick={onAddSubItem}
            title="Adicionar Sub-link"
            className="rounded p-1 text-ink-muted transition-colors hover:bg-action/10 hover:text-action cursor-pointer"
          >
            <Plus size={14} />
          </button>
        )}

        <button
          type="button"
          onClick={onRemove}
          title="Remover"
          className="rounded p-1 text-ink-muted transition-colors hover:bg-danger/10 hover:text-danger cursor-pointer"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Corpo expansível */}
      {isExpanded && (
        <div className="space-y-3 bg-surface-2/40 p-3 sm:p-3.5 border-t border-line-subtle">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                Tipo
              </label>
              <Select
                value={item.type || NAV_ITEM_TYPE.LINK}
                onValueChange={(val: NavItemType) => {
                  onUpdate({
                    type: val,
                    children: val === NAV_ITEM_TYPE.DROPDOWN ? item.children || [] : undefined,
                    ...(val === NAV_ITEM_TYPE.DROPDOWN && item.href === '/' ? { href: '' } : {}),
                  });
                }}
              >
                <SelectTrigger className="h-9 w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink focus:border-action focus:ring-2 focus:ring-action/20">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent className="border border-line-subtle bg-surface text-ink shadow-md z-[100]">
                  <SelectItem value="LINK">Link Simples</SelectItem>
                  <SelectItem value="DROPDOWN">Menu Dropdown</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                Rótulo
              </label>
              <input
                type="text"
                value={item.label}
                onChange={(e) => onUpdate({ label: e.target.value })}
                placeholder="Informe o rótulo do link"
                className="flex h-9 w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted/60 transition-all focus:border-action focus:ring-2 focus:ring-action/20 focus:bg-surface focus:outline-none hover:border-line-strong"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                URL / Destino {isDropdown && '(Opcional)'}
              </label>
              <PagePickerButton
                onSelect={(page) => {
                  onUpdate({
                    href: `/${page.slug}`,
                    label: !item.label || item.label === 'Novo Link' ? page.title : item.label,
                  });
                }}
              />
            </div>
            <input
              type="text"
              value={item.href || ''}
              onChange={(e) => onUpdate({ href: e.target.value })}
              placeholder="Informe o endereço ou âncora de destino"
              className="flex h-9 w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted/60 transition-all focus:border-action focus:ring-2 focus:ring-action/20 focus:bg-surface focus:outline-none hover:border-line-strong"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              id={`external-${item.id}`}
              checked={item.external ?? false}
              onCheckedChange={(checked) => onUpdate({ external: Boolean(checked) })}
            />
            <label
              htmlFor={`external-${item.id}`}
              className="flex items-center gap-1.5 text-xs font-medium text-ink-2 cursor-pointer select-none"
            >
              Abrir em nova aba <ExternalLink size={12} className="opacity-60" />
            </label>
          </div>

          {/* Subitens para Dropdown */}
          {isDropdown && (
            <div className="mt-2 space-y-2 border-t border-line-subtle pt-2.5 pl-2 sm:pl-3 border-l-2 border-action/30">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-[10px] font-bold tracking-wider text-ink-muted uppercase">
                  Sub-links Aninhados
                </span>
                <button
                  type="button"
                  onClick={onAddSubItem}
                  className="text-[11px] font-semibold text-action hover:underline cursor-pointer"
                >
                  + Adicionar Sub-link
                </button>
              </div>

              {(!item.children || item.children.length === 0) && (
                <p className="text-[11px] text-ink-muted italic py-1">
                  Nenhum sub-link anexado.
                </p>
              )}

              <div className="space-y-2">
                {item.children?.map((sub, sIdx) => (
                  <div
                    key={(sub as NavItemExtended).id || sIdx}
                    className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface p-2 shadow-xs"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={sub.label}
                        onChange={(e) => onUpdateSubItem(sIdx, { label: e.target.value })}
                        placeholder="Informe o rótulo do sub-link"
                        className="flex h-8 flex-1 min-w-0 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink placeholder:text-ink-muted/60 transition-all focus:border-action focus:ring-1 focus:ring-action/20 focus:outline-none hover:border-line-strong"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveSubItem(sIdx)}
                        className="p-1.5 text-ink-muted hover:text-danger rounded cursor-pointer shrink-0 transition-colors"
                        title="Remover sub-link"
                        aria-label="Remover sub-link"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">
                          Destino
                        </span>
                        <PagePickerButton
                          compact
                          onSelect={(page) => {
                            onUpdateSubItem(sIdx, {
                              href: `/${page.slug}`,
                              label: !sub.label || sub.label === 'Sub-item' ? page.title : sub.label,
                            });
                          }}
                        />
                      </div>
                      <input
                        type="text"
                        value={sub.href}
                        onChange={(e) => onUpdateSubItem(sIdx, { href: e.target.value })}
                        placeholder="Informe o endereço de destino"
                        className="flex h-8 w-full min-w-0 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink placeholder:text-ink-muted/60 transition-all focus:border-action focus:ring-1 focus:ring-action/20 focus:outline-none hover:border-line-strong"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
