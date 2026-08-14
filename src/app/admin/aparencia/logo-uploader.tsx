'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';

export function LogoUploader({ currentLogoUrl }: { currentLogoUrl?: string }) {
  const [willRemove, setWillRemove] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* Indicador visual / Pré-visualização da Logo */}
      {!willRemove && currentLogoUrl ? (
        <div className="flex items-center gap-3 rounded-card border border-line-subtle bg-sunken p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentLogoUrl}
            alt="Logo ativa"
            className="size-12 rounded-[12px] object-cover shadow-sm"
          />
          <span className="text-xs font-medium text-ink-2">Logo ativa</span>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-card border border-dashed border-line p-2">
          <span className="grid size-12 place-items-center rounded-[12px] bg-action text-sm font-bold text-on-action">
            CM
          </span>
          <span className="text-xs text-ink-muted">Padrão (iniciais)</span>
        </div>
      )}

      {/* Inputs e Botão Remover */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="hidden"
          name="brand.removeLogoMark"
          value={willRemove ? 'on' : 'off'}
        />

        <input
          type="file"
          name="brand.logoMarkFile"
          accept="image/*"
          onChange={() => setWillRemove(false)}
          className="block w-full max-w-xs text-xs text-ink-muted file:mr-3 file:rounded-pill file:border-0 file:bg-surface-2 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-ink hover:file:bg-surface-2-hover cursor-pointer"
        />

        {currentLogoUrl && !willRemove && (
          <button
            type="button"
            onClick={() => setWillRemove(true)}
            className="flex items-center gap-1.5 rounded-pill border border-red-200 bg-red-50/50 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-100 hover:text-red-700"
          >
            <Trash2 size={13} />
            Remover logo
          </button>
        )}

        {willRemove && (
          <span className="text-xs font-medium text-red-600">
            A logo será removida ao clicar em &quot;Salvar configuração&quot;
          </span>
        )}
      </div>
    </div>
  );
}
