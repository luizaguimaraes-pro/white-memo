'use client';

import type { ComponentType } from 'react';
import {
  LuX as X,
  LuSlidersHorizontal as SlidersHorizontal,
  LuHash as Hash,
} from 'react-icons/lu';
import type { HomeSection } from '@/lib/brand/contract';
import { HOME_BLOCKS } from './blocks/registry';
import { FieldGroup, TextField } from './blocks/fields';

type SectionWithUid = HomeSection & { uid: string };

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
}: {
  section: SectionWithUid;
  onChange: (updated: SectionWithUid) => void;
  onClose: () => void;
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
    | ComponentType<{ section: SectionWithUid; onChange: (patch: Partial<HomeSection>) => void }>
    | undefined;

  return (
    <div className="z-50 flex h-full w-full sm:w-88 md:w-96 max-w-full shrink-0 flex-col border-l border-line-subtle bg-surface shadow-2xl transition-all">
      {/* Cabeçalho do Painel */}
      <div className="flex items-center justify-between border-b border-line-subtle bg-surface-2 px-4 py-3.5">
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
        <button
          onClick={onClose}
          aria-label="Fechar propriedades"
          className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      {/* Conteúdo dos Campos */}
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 scrollbar-thin">
        {Editor ? (
          <Editor
            section={section}
            // A alteração é parcial: o bloco devolve só os campos que edita, e
            // o resto da seção — inclusive o `uid` e os campos comuns que
            // nenhum formulário toca — sobrevive à mesclagem.
            onChange={(patch) => onChange({ ...section, ...patch } as SectionWithUid)}
          />
        ) : (
          <div className="rounded-xl border border-line-subtle bg-surface-2 p-4 text-center">
            <p className="text-xs text-ink-muted">
              O bloco “{section.type}” não possui campos configuráveis neste painel.
            </p>
          </div>
        )}

        <div className="mt-2 pt-4 border-t border-line-subtle">
          <FieldGroup title="Configurações Avançadas" icon={Hash}>
            <TextField
              label="ID da Seção (Âncora)"
              value={section.id}
              onChange={(val) => onChange({ ...section, id: val } as SectionWithUid)}
              placeholder="Informe o identificador da seção"
              help="Informe o identificador âncora para permitir navegação direta até este bloco na página inicial."
            />
          </FieldGroup>
        </div>
      </div>
    </div>
  );
}
