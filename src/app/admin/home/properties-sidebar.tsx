'use client';

import type { ComponentType } from 'react';
import { X } from 'lucide-react';
import type { HomeSection } from '@/lib/brand/contract';
import { HOME_BLOCKS } from './blocks/registry';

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
    <div className="z-50 flex h-full w-80 shrink-0 flex-col border-l border-line-subtle bg-surface shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.05)]">
      <div className="flex items-center justify-between border-b border-line-subtle bg-surface-2 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
          Propriedades
          <span className="rounded-full bg-line-subtle px-2 py-0.5 text-[10px] text-ink-2">
            {block?.label ?? section.type}
          </span>
        </h2>
        <button
          onClick={onClose}
          aria-label="Fechar propriedades"
          className="rounded-md p-1 text-ink-muted transition-colors hover:bg-line-subtle hover:text-ink"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
        {Editor ? (
          <Editor
            section={section}
            // A alteração é parcial: o bloco devolve só os campos que edita, e
            // o resto da seção — inclusive o `uid` e os campos comuns que
            // nenhum formulário toca — sobrevive à mesclagem.
            onChange={(patch) => onChange({ ...section, ...patch } as SectionWithUid)}
          />
        ) : (
          <p className="text-sm text-ink-muted">
            O bloco “{section.type}” não tem formulário neste editor. Ele pode ser reordenado e
            removido, mas seus campos vivem no arquivo do cliente.
          </p>
        )}
      </div>
    </div>
  );
}
