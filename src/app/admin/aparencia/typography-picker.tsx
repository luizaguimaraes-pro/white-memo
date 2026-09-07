'use client';

import React, { useState, useEffect } from 'react';
import { Control, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import {
  HiCheck as Check,
  HiSparkles as Sparkles,
  HiAdjustmentsHorizontal as Sliders,
  HiChevronDown as ChevronDown,
  HiChevronUp as ChevronUp,
  HiArrowTopRightOnSquare as ExternalLink,
} from 'react-icons/hi2';
import { LuType as Type } from 'react-icons/lu';
import { cn } from '@/lib/utils';
import { FONT_PAIRINGS, type FontPairingPreset, findMatchingPairing } from '@/lib/brand/typography-presets';
import type { TenantFormInput, TenantFormValues } from '@/lib/schemas/tenant';
import { Select, Field } from '@/components/admin/ui';

interface TypographyPickerProps {
  control: Control<TenantFormInput, unknown, TenantFormValues>;
  setValue: UseFormSetValue<TenantFormInput>;
  watch: UseFormWatch<TenantFormInput>;
  error?: string;
}

export function TypographyPicker({
  control,
  setValue,
  watch,
  error,
}: TypographyPickerProps) {
  const currentDisplay = watch('typography.display') || 'Inter';
  const currentDisplayKind = watch('typography.displayKind') || 'sans';
  const currentBody = watch('typography.body') || 'Inter';
  const currentBodyKind = watch('typography.bodyKind') || 'sans';
  const currentScale = watch('typography.scale') || 'default';
  const currentBaseSize = watch('typography.baseSize') || 16;
  const currentStylesheet = watch('typography.stylesheet') || '';

  const [selectedPairingId, setSelectedPairingId] = useState<string>(() => {
    const match = findMatchingPairing({ display: currentDisplay, body: currentBody });
    return match ? match.id : 'moderno-tech';
  });

  const [showAdvanced, setShowAdvanced] = useState(false);

  // Injetar stylesheet no head para renderização imediata do preview em tempo real
  useEffect(() => {
    if (!currentStylesheet) return;
    const linkId = 'preview-typography-font';
    let link = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    link.href = currentStylesheet;
  }, [currentStylesheet]);

  const handleSelectPairing = (pairing: FontPairingPreset) => {
    setSelectedPairingId(pairing.id);
    setValue('typography.display', pairing.display, { shouldValidate: true, shouldDirty: true });
    setValue('typography.displayKind', pairing.displayKind, { shouldValidate: true, shouldDirty: true });
    setValue('typography.body', pairing.body, { shouldValidate: true, shouldDirty: true });
    setValue('typography.bodyKind', pairing.bodyKind, { shouldValidate: true, shouldDirty: true });
    setValue('typography.scale', pairing.scale, { shouldValidate: true, shouldDirty: true });
    setValue('typography.baseSize', pairing.baseSize, { shouldValidate: true, shouldDirty: true });
    setValue('typography.stylesheet', pairing.stylesheet, { shouldValidate: true, shouldDirty: true });
  };

  return (
    <div className="space-y-6">
      {/* Hidden inputs para sincronização com FormData da Server Action */}
      <input type="hidden" name="typography.display" value={currentDisplay} />
      <input type="hidden" name="typography.displayKind" value={currentDisplayKind} />
      <input type="hidden" name="typography.body" value={currentBody} />
      <input type="hidden" name="typography.bodyKind" value={currentBodyKind} />
      <input type="hidden" name="typography.scale" value={currentScale} />
      <input type="hidden" name="typography.baseSize" value={String(currentBaseSize ?? 16)} />
      <input type="hidden" name="typography.stylesheet" value={currentStylesheet} />

      {/* ── Cabeçalho da Seção Tipográfica ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
        <div>
          <h4 className="text-sm font-bold text-ink flex items-center gap-2">
            <Type size={16} className="text-action" />
            Combinações Tipográficas Curadas (Font Pairings)
          </h4>
          <p className="text-xs text-ink-muted mt-0.5">
            Selecione a personalidade tipográfica do centro de memória. Cada combinação foi balanceada entre peso de títulos e legibilidade de leitura contínua.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-action hover:text-action-hover px-2.5 py-1.5 rounded-pill hover:bg-surface-2 transition-colors cursor-pointer"
        >
          <Sliders size={13} />
          {showAdvanced ? 'Ocultar ajustes finos' : 'Ajustes finos e URL'}
          {showAdvanced ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>

      {/* ── Grade de Pares Tipográficos de Mercado ── */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {FONT_PAIRINGS.map((pairing) => {
          const isSelected = selectedPairingId === pairing.id;

          return (
            <button
              key={pairing.id}
              type="button"
              onClick={() => handleSelectPairing(pairing)}
              className={cn(
                'group relative flex flex-col justify-between rounded-card border p-4 text-left transition-all cursor-pointer',
                isSelected
                  ? 'border-action bg-action/5 shadow-sm ring-2 ring-action/20'
                  : 'border-line-subtle bg-surface hover:border-line hover:bg-surface-2'
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={cn(
                      'text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-pill',
                      isSelected
                        ? 'bg-action text-on-action'
                        : 'bg-surface-2 text-ink-muted group-hover:text-ink'
                    )}
                  >
                    {pairing.sampleBadge}
                  </span>

                  {isSelected && (
                    <span className="flex size-4 items-center justify-center rounded-full bg-action text-on-action">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                </div>

                <h5 className="text-sm font-bold text-ink mb-1">{pairing.name}</h5>

                {/* Amostra da tipografia */}
                <div className="my-3 py-2 px-2.5 rounded-md bg-page border border-line-subtle/60">
                  <span
                    className="block text-xl font-bold tracking-tight text-ink leading-none truncate"
                    style={{
                      fontFamily: `"${pairing.display}", ${pairing.displayKind === 'serif' ? 'serif' : 'sans-serif'}`,
                    }}
                  >
                    Acervo 1968
                  </span>
                  <span
                    className="block text-xs text-ink-muted mt-1 truncate"
                    style={{
                      fontFamily: `"${pairing.body}", sans-serif`,
                    }}
                  >
                    {pairing.display} + {pairing.body}
                  </span>
                </div>

                <p className="text-[11px] text-ink-muted line-clamp-2 leading-relaxed">
                  {pairing.description}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-line-subtle flex items-center justify-between text-[10px] text-ink-muted">
                <span>Escala {pairing.scale}</span>
                <span>Base {pairing.baseSize}px</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Amostra / Live Preview em Tempo Real ── */}
      <div className="rounded-card border border-line-subtle bg-page p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-line-subtle pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-action" />
            <span className="text-xs font-bold tracking-wider text-ink uppercase">
              Amostra em Tempo Real do Acervo
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-pill bg-surface-2 px-2.5 py-0.5 font-medium text-ink-2">
              Título: <strong className="text-ink">{currentDisplay}</strong> ({currentDisplayKind === 'serif' ? 'Serifada' : 'Sem serifa'})
            </span>
            <span className="inline-flex items-center gap-1 rounded-pill bg-surface-2 px-2.5 py-0.5 font-medium text-ink-2">
              Leitura: <strong className="text-ink">{currentBody}</strong>
            </span>
          </div>
        </div>

        {/* Bloco de simulação do design da plataforma */}
        <div
          className="space-y-3 transition-all"
          style={{
            fontFamily: `"${currentBody}", sans-serif`,
          }}
        >
          <span
            className="block text-xs font-bold tracking-widest text-action uppercase"
            style={{
              fontFamily: `"${currentDisplay}", ${currentDisplayKind === 'serif' ? 'serif' : 'sans-serif'}`,
            }}
          >
            COLEÇÃO DOCUMENTAL · ATAS E REGISTROS HISTÓRICOS
          </span>

          <h3
            className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink leading-tight"
            style={{
              fontFamily: `"${currentDisplay}", ${currentDisplayKind === 'serif' ? 'serif' : 'sans-serif'}`,
            }}
          >
            Preservação e Acesso Público ao Patrimônio da Instituição
          </h3>

          <p
            className="text-ink-2 leading-relaxed text-sm sm:text-base max-w-3xl"
            style={{
              fontSize: `${currentBaseSize}px`,
            }}
          >
            O acervo reúne fotografias, publicações oficiais, depoimentos audiovisuais e registros catalogados para consulta pública, pesquisa acadêmica e valorização da trajetória e patrimônio histórico.
          </p>

          <div className="flex items-center gap-3 pt-1 text-xs text-ink-muted">
            <span>Marco cronológico: <strong>1968 – 2026</strong></span>
            <span>•</span>
            <span>Classificação: <strong>Fundo Institucional</strong></span>
            <span>•</span>
            <span className="text-action font-semibold">Acesso Aberto</span>
          </div>
        </div>
      </div>

      {/* ── Painel de Ajustes Finos (Opcional / Avançado) ── */}
      {showAdvanced && (
        <div className="rounded-card border border-line-subtle bg-surface p-4 shadow-2xs animate-in fade-in-50 duration-200">
          <h5 className="text-xs font-bold tracking-wider text-ink uppercase mb-3">
            Ajustes Finos de Tipografia e URL da Fonte
          </h5>

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Escala Tipográfica"
              name="typography.scale"
              value={currentScale}
              onValueChange={(val) =>
                setValue('typography.scale', val as 'compact' | 'default' | 'editorial', { shouldDirty: true })
              }
              options={[
                { value: 'compact', label: 'Compacta (densidade alta de dados)' },
                { value: 'default', label: 'Padrão (balanceada)' },
                { value: 'editorial', label: 'Editorial (títulos amplos e nobres)' },
              ]}
              help="Define as proporções matemáticas entre títulos e texto."
            />

            <Select
              label="Tamanho Base do Texto"
              name="typography.baseSize"
              value={String(currentBaseSize)}
              onValueChange={(val) =>
                setValue('typography.baseSize', (Number(val) as 15 | 16 | 17), { shouldDirty: true })
              }
              options={[
                { value: '15', label: '15px (Compacto)' },
                { value: '16', label: '16px (Padrão web moderno)' },
                { value: '17', label: '17px (Conforto de leitura expandido)' },
              ]}
              help="Tamanho base da fonte a partir do qual todos os corpos são derivados."
            />

            <div className="sm:col-span-1">
              <Field
                label="URL da Folha de Estilos (Google/Adobe)"
                name="typography.stylesheet"
                value={currentStylesheet}
                onChange={(e) => {
                  setSelectedPairingId('custom');
                  setValue('typography.stylesheet', e.target.value, { shouldDirty: true, shouldValidate: true });
                }}
                placeholder="https://fonts.googleapis.com/css2?family=..."
                error={error}
                help="Carrega famílias adicionais via @import ou link."
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
