'use client';

import { useState } from 'react';
import {
  LuPanelBottom as PanelBottom,
  LuPlus as Plus,
  LuTrash2 as Trash2,
  LuChevronDown as ChevronDown,
  LuChevronUp as ChevronUp,
  LuGripVertical as GripVertical,
  LuExternalLink as ExternalLink,
  LuLayers as Layers,
  LuPhone as Phone,
  LuLink as LinkIcon,
} from 'react-icons/lu';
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

import type { NavItem } from '@/lib/brand/contract';
import { Checkbox } from '@/components/ui/checkbox';
import type { BlockDefinition } from './types';
import { FieldGroup } from './fields';

interface NavItemExtended extends NavItem {
  id?: string;
  type?: 'LINK' | 'DROPDOWN';
  openInNewTab?: boolean;
}

export const footerBlock: BlockDefinition<'footer'> = {
  label: 'Rodapé (Global)',
  icon: PanelBottom,
  create: () => ({
    type: 'footer',
    navigation: [
      { label: 'Início', href: '/' },
      { label: 'Acervo', href: '/busca' },
    ],
    contact: {
      email: '',
      phone: '',
      address: '',
    }
  }),

  Editor: ({ section, onChange }) => {
    const rawItems = (section.navigation ?? []) as NavItemExtended[];
    const items: NavItemExtended[] = rawItems.map((item, idx) => ({
      ...item,
      id: item.id || `nav-item-${idx}-${item.label}`,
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
        onChange({ navigation: arrayMove(items, oldIndex, newIndex) });
      }
    };

    const addItem = () => {
      const newItem: NavItemExtended = {
        id: `nav-${Date.now()}`,
        label: 'Novo Link',
        href: '/',
        type: 'LINK',
      };
      onChange({ navigation: [...items, newItem] });
    };

    const updateItem = (index: number, patch: Partial<NavItemExtended>) => {
      const updated = [...items];
      updated[index] = { ...updated[index], ...patch };
      onChange({ navigation: updated });
    };

    const removeItem = (index: number) => {
      onChange({ navigation: items.filter((_, i) => i !== index) });
    };

    const contact = section.contact || {};

    const updateContact = (field: string, value: string) => {
      onChange({ contact: { ...contact, [field]: value } });
    };

    const getSocialLink = (label: string) => {
      const social = contact.social || [];
      const item = social.find(
        (s: { label: string; href: string }) => s.label.toLowerCase() === label.toLowerCase()
      );
      return item?.href || '';
    };

    const updateSocial = (label: string, href: string) => {
      const currentSocial = contact.social || [];
      if (href.trim()) {
        const existingIndex = currentSocial.findIndex(
          (s: { label: string; href: string }) => s.label.toLowerCase() === label.toLowerCase()
        );
        if (existingIndex >= 0) {
          const updated = [...currentSocial];
          updated[existingIndex] = { label, href: href.trim() };
          onChange({ contact: { ...contact, social: updated } });
        } else {
          onChange({ contact: { ...contact, social: [...currentSocial, { label, href: href.trim() }] } });
        }
      } else {
        onChange({
          contact: {
            ...contact,
            social: currentSocial.filter(
              (s: { label: string; href: string }) => s.label.toLowerCase() !== label.toLowerCase()
            ),
          },
        });
      }
    };

    return (
      <div className="space-y-4">
        <FieldGroup title="Contato e Endereço" icon={Phone}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-2">E-mail</label>
              <input
                type="email"
                value={contact.email || ''}
                onChange={(e) => updateContact('email', e.target.value)}
                placeholder="Informe o e-mail de contato"
                className="w-full rounded-md border border-line-subtle bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:border-action focus:ring-1 focus:ring-action/20"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Informe o endereço de e-mail institucional para atendimento ao público.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-2">Telefone</label>
              <input
                type="text"
                value={contact.phone || ''}
                onChange={(e) => updateContact('phone', e.target.value)}
                placeholder="Informe o telefone de contato"
                className="w-full rounded-md border border-line-subtle bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:border-action focus:ring-1 focus:ring-action/20"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Informe o número de telefone ou ramal para atendimento ao público.
              </p>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink-2">Endereço</label>
              <input
                type="text"
                value={contact.address || ''}
                onChange={(e) => updateContact('address', e.target.value)}
                placeholder="Informe o endereço institucional"
                className="w-full rounded-md border border-line-subtle bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:border-action focus:ring-1 focus:ring-action/20"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Informe a localização física da instituição sede do centro de memória.
              </p>
            </div>
          </div>
        </FieldGroup>

        <FieldGroup title="Redes Sociais" icon={LinkIcon}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-2">Instagram</label>
              <input
                type="text"
                value={getSocialLink('Instagram')}
                onChange={(e) => updateSocial('Instagram', e.target.value)}
                placeholder="Informe a URL do perfil no Instagram"
                className="w-full rounded-md border border-line-subtle bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:border-action focus:ring-1 focus:ring-action/20"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Informe o link direto para a página institucional no Instagram.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-2">Facebook</label>
              <input
                type="text"
                value={getSocialLink('Facebook')}
                onChange={(e) => updateSocial('Facebook', e.target.value)}
                placeholder="Informe a URL da página no Facebook"
                className="w-full rounded-md border border-line-subtle bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:border-action focus:ring-1 focus:ring-action/20"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Informe o link direto para a página institucional no Facebook.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-2">X (Twitter)</label>
              <input
                type="text"
                value={getSocialLink('X')}
                onChange={(e) => updateSocial('X', e.target.value)}
                placeholder="Informe a URL do perfil no X (Twitter)"
                className="w-full rounded-md border border-line-subtle bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:border-action focus:ring-1 focus:ring-action/20"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Informe o link direto para a conta institucional no X (Twitter).
              </p>
            </div>
          </div>
        </FieldGroup>

        <FieldGroup title="Links de Navegação" icon={Layers}>
          <div className="flex items-center justify-between pb-1">
            <span className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
              Menu do Rodapé
            </span>
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-1 rounded-lg bg-action/10 px-2.5 py-1 text-xs font-bold text-action transition-colors hover:bg-action/20 cursor-pointer"
            >
              <Plus size={13} />
              Adicionar Link
            </button>
          </div>

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-ink-muted">
              Nenhum link configurado no rodapé.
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
    const items = section.navigation ?? [];
    const contact = section.contact ?? {};

    return (
      <div className="w-full bg-sunken/80 border-t border-line mt-8 py-10 px-6">
        <div className="flex flex-col md:flex-row gap-8 justify-between max-w-4xl mx-auto">
          <div>
            <h4 className="text-xs font-bold tracking-wider text-action uppercase mb-3">Navegação</h4>
            <ul className="space-y-2 text-sm text-ink-2">
              {items.map((item, idx) => (
                <li key={idx}>{item.label}</li>
              ))}
              {items.length === 0 && <li className="text-ink-muted italic text-xs">Nenhum link</li>}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold tracking-wider text-action uppercase mb-3">Contato</h4>
            <ul className="space-y-2 text-sm text-ink-2">
              {contact.email && <li>{contact.email}</li>}
              {contact.phone && <li>{contact.phone}</li>}
              {contact.address && <li className="text-xs max-w-xs">{contact.address}</li>}
              {!contact.email && !contact.phone && !contact.address && <li className="text-ink-muted italic text-xs">Nenhum contato</li>}
            </ul>
          </div>
        </div>
      </div>
    );
  },
};

function SortableNavItemRow({
  item,
  isExpanded,
  onToggleExpand,
  onUpdate,
  onRemove,
}: {
  item: NavItemExtended;
  index: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onUpdate: (patch: Partial<NavItemExtended>) => void;
  onRemove: () => void;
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

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-line-subtle bg-surface shadow-xs transition-all overflow-hidden"
    >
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
        </span>

        <button
          type="button"
          onClick={onRemove}
          title="Remover"
          className="rounded p-1 text-ink-muted transition-colors hover:bg-danger/10 hover:text-danger cursor-pointer"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-3 bg-surface-2/40 p-3 sm:p-3.5 border-t border-line-subtle">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                URL / Destino
              </label>
              <input
                type="text"
                value={item.href || ''}
                onChange={(e) => onUpdate({ href: e.target.value })}
                placeholder="Informe o endereço ou âncora de destino"
                className="flex h-9 w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted/60 transition-all focus:border-action focus:ring-2 focus:ring-action/20 focus:bg-surface focus:outline-none hover:border-line-strong"
              />
            </div>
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
        </div>
      )}
    </div>
  );
}
