'use client';

import { useState } from 'react';
import {
  HiTrash as Trash2,
  HiPhoto as ImageIcon,
  HiSparkles as Sparkles,
} from 'react-icons/hi2';

interface LogoSlotProps {
  label: string;
  description: string;
  currentUrl?: string;
  fieldName: string;
  removeFieldName: string;
  isDarkPreview?: boolean;
}

function LogoSlot({
  label,
  description,
  currentUrl,
  fieldName,
  removeFieldName,
  isDarkPreview = false,
}: LogoSlotProps) {
  const [willRemove, setWillRemove] = useState(false);

  return (
    <div className="flex flex-col gap-3 rounded-card border border-line-subtle bg-raised p-4 shadow-2xs">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-ink">{label}</h4>
          <p className="text-xs text-ink-muted">{description}</p>
        </div>
      </div>

      {/* Preview Box */}
      <div
        className={`flex h-24 w-full items-center justify-center rounded-lg border border-dashed transition-all ${
          isDarkPreview
            ? 'border-white/20 bg-[#004E91] text-white'
            : 'border-line bg-sunken text-ink-muted'
        }`}
      >
        {!willRemove && currentUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentUrl}
            alt={label}
            className="max-h-16 w-auto max-w-[85%] object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-1">
            <ImageIcon size={20} className="opacity-40" />
            <span className="text-[11px] opacity-60">Nenhum arquivo enviado</span>
          </div>
        )}
      </div>

      {/* Action controls */}
      <div className="flex flex-col gap-2 pt-1">
        <input type="hidden" name={removeFieldName} value={willRemove ? 'on' : 'off'} />

        <input
          type="file"
          name={fieldName}
          accept="image/png,image/svg+xml,image/jpeg,image/webp"
          onChange={() => setWillRemove(false)}
          className="block w-full text-xs text-ink-muted file:mr-2 file:rounded-pill file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink hover:file:bg-surface-2-hover cursor-pointer"
        />

        {currentUrl && !willRemove && (
          <button
            type="button"
            onClick={() => setWillRemove(true)}
            className="inline-flex w-fit items-center gap-1 text-[11px] font-medium text-red-600 hover:text-red-700"
          >
            <Trash2 size={12} />
            Remover esta versão
          </button>
        )}

        {willRemove && (
          <span className="text-[11px] font-medium text-red-600">
            Será removido ao salvar.
          </span>
        )}
      </div>
    </div>
  );
}

export function LogoUploader({
  logos,
  currentLogoUrl,
}: {
  logos?: {
    header?: { src: string };
    headerDark?: { src: string };
    mark?: { src: string };
    secondary?: { src: string };
  };
  currentLogoUrl?: string;
}) {
  const headerUrl = logos?.header?.src || currentLogoUrl;
  const headerDarkUrl = logos?.headerDark?.src;
  const markUrl = logos?.mark?.src;
  const secondaryUrl = logos?.secondary?.src;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <LogoSlot
        label="1. Logotipo Principal (Fundo Claro)"
        description="Versão padrão colorida para fundos brancos, documentos e cabeçalho claro."
        currentUrl={headerUrl}
        fieldName="brand.logoHeaderFile"
        removeFieldName="brand.removeLogoHeader"
      />
      <LogoSlot
        label="2. Logotipo Negativo (Fundo Escuro)"
        description="Versão clara/monocromática para fundos escuros, faixa institucional e rodapé."
        currentUrl={headerDarkUrl}
        fieldName="brand.logoDarkFile"
        removeFieldName="brand.removeLogoDark"
        isDarkPreview
      />
      <LogoSlot
        label="3. Símbolo / Monograma (Favicon)"
        description="Símbolo isolado para Favicon da aba do navegador, aplicativo PWA e ícones."
        currentUrl={markUrl}
        fieldName="brand.logoMarkFile"
        removeFieldName="brand.removeLogoMark"
      />
      <LogoSlot
        label="4. Submarca / Canal Especial"
        description="Logo secundário para acervo audiovisual, canais temáticos e projetos de mídia."
        currentUrl={secondaryUrl}
        fieldName="brand.logoSecondaryFile"
        removeFieldName="brand.removeLogoSecondary"
      />
    </div>
  );
}
