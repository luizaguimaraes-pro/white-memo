'use client';

import type { ComponentType } from 'react';
import {
  LuX as X,
  LuSlidersHorizontal as SlidersHorizontal,
  LuHash as Hash,
  LuCopy as Copy,
  LuTrash2 as Trash2,
} from 'react-icons/lu';
import type { PageSection } from '@/lib/brand/contract';
import { HOME_BLOCKS } from '@/app/admin/home/blocks/registry';
import { FieldGroup, TextField } from '@/app/admin/home/blocks/fields';

type SectionWithUid = PageSection & { uid: string };

/**
 * Painel de propriedades do bloco selecionado.
 *
 * Não conhece nenhum tipo de seção: pega o formulário no registro e o desenha.
 * Um tipo novo aparece aqui sozinho ao ser registrado.
 */
export function PropertiesSidebar({
  section,
  onChange,
  onClose,
  onDuplicate,
  onDelete,
}: {
  section: SectionWithUid;
  onChange: (updated: SectionWithUid) => void;
  onClose: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
}) {
  const block = HOME_BLOCKS[section.type];
  const Icon = block?.icon ?? SlidersHorizontal;

  /*
    Conversão pontual, no único lugar que despacha para o bloco.
    O registro é indexado pelo tipo e casa chave com variante, mas o
    TypeScript não consegue provar isso sozinho ao indexar com um tipo que
    ainda é a união inteira. Fora daqui, cada bloco recebe a própria variante
    já estreitada — é o `BlockDefinition<K>` que garante isso na definição.
  */
  const Editor = block?.Editor as
    | ComponentType<{ section: SectionWithUid; onChange: (patch: Partial<PageSection>) => void }>
    | undefined;

  return (
    <div className="z-50 flex h-full w-full sm:w-[440px] md:w-[480px] lg:w-[520px] max-w-[95vw] shrink-0 flex-col border-l border-line-subtle bg-surface shadow-2xl transition-all">
      {/* Cabeçalho do Painel */}
      <div className="flex items-center justify-between border-b border-line-subtle bg-surface-2 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-action/10 text-action">
            <Icon size={16} />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink truncate">
              Propriedades do Bloco
            </h2>
            <span className="block text-[11px] font-medium text-ink-muted truncate">
              {block?.label ?? section.type}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {onDuplicate && (
            <button
              type="button"
              onClick={onDuplicate}
              aria-label="Duplicar bloco"
              title="Duplicar bloco"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-3 hover:text-ink cursor-pointer"
            >
              <Copy size={15} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Remover bloco"
              title="Remover bloco"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
            >
              <Trash2 size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel de propriedades"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-3 hover:text-ink cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Conteúdo com Scroll */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 pb-36">
        {/* Identificador Âncora da Seção */}
        <FieldGroup title="Identificação & Navegação" icon={Hash}>
          <TextField
            label="ID da Seção (Âncora)"
            value={section.id ?? ''}
            onChange={(val) => onChange({ ...section, id: val || undefined } as SectionWithUid)}
            placeholder="ex: destaques, historia"
            help="Permite linkar diretamente para este bloco usando #id."
          />
        </FieldGroup>

        {/* Formulário Específico do Bloco */}
        {Editor ? (
          <Editor
            section={section}
            onChange={(patch) => onChange({ ...section, ...patch } as SectionWithUid)}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-ink-muted">
            Este bloco não possui opções configuráveis.
          </div>
        )}
      </div>

      {/* Rodapé com Ações Rápidas */}
      <div className="border-t border-line-subtle bg-surface-2/80 backdrop-blur-sm p-3 flex items-center justify-between gap-2 shrink-0">
        {onDelete ? (
          <button
            type="button"
            onClick={onDelete}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
            title="Excluir este bloco"
          >
            <Trash2 size={14} />
            Remover
          </button>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          {onDuplicate && (
            <button
              type="button"
              onClick={onDuplicate}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-2 hover:border-line-strong cursor-pointer shadow-xs"
              title="Duplicar este bloco"
            >
              <Copy size={13} />
              Duplicar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-lg bg-action px-3.5 py-1.5 text-xs font-semibold text-on-action shadow-xs hover:bg-action-hover transition-colors cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
