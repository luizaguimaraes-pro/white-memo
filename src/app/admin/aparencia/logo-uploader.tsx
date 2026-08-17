'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';

export function LogoUploader({ currentLogoUrl }: { currentLogoUrl?: string }) {
  const [willRemove, setWillRemove] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* Indicador visual / Pré-visualização da Logo */}
      {!willRemove && currentLogoUrl ? (
        <div className="flex items-center gap-4 rounded-card border border-line-subtle bg-sunken p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentLogoUrl}
            alt="Logo ativa"
            className="h-12 w-auto max-w-[220px] object-contain"
          />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-ink">Logo ativa</span>
            <span className="text-[11px] text-ink-muted">Exibida no cabeçalho e rodapé</span>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-card border border-dashed border-line p-3">
          <span className="grid size-11 place-items-center rounded-[12px] bg-action text-sm font-bold text-on-action">
            CM
          </span>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-ink-2">Padrão do sistema</span>
            <span className="text-[11px] text-ink-muted">Lockup tipográfico com iniciais</span>
          </div>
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
