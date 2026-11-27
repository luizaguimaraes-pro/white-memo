'use client';

import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import {
  HiOutlineTag,
  HiOutlineXMark,
  HiOutlineCheck,
  HiOutlineSparkles,
  HiOutlineInformationCircle,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineClipboardDocument,
  HiOutlineCheckCircle,
  HiOutlineTrash,
  HiOutlineMagnifyingGlassPlus,
} from 'react-icons/hi2';
import { formatBytes } from '@/components/admin/ui';
import { resolveMediaType, getMediaBadgeLabel } from '@/lib/acervo';
import { MediaType } from '@/generated/prisma';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export interface MediaCaptionDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSave: (caption: string) => void;
  readonly fileName: string;
  readonly originalName?: string | null;
  readonly url?: string;
  readonly previewUrl?: string | null;
  readonly thumbnailUrl?: string | null;
  readonly mimeType?: string | null;
  readonly sizeBytes?: number | null;
  readonly checksum?: string | null;
  readonly initialCaption?: string | null;
  readonly placeholder?: string;
}

const ARCHIVAL_SUGGESTIONS: readonly { readonly label: string; readonly text: string }[] = [
  { label: 'Frente do documento', text: 'Frente do documento original' },
  { label: 'Verso da folha', text: 'Verso da folha com carimbos e anotações marginais' },
  { label: 'Fotografia oficial', text: 'Registro fotográfico oficial da solenidade institucional' },
  { label: 'Assinatura e chancela', text: 'Página de encerramento com assinaturas e chancelas oficiais' },
  { label: 'Reunião de diretoria', text: 'Sessão deliberativa de diretoria realizada na sede' },
  { label: 'Anexo ao processo', text: 'Documentação comprobatória integrante como anexo do processo' },
];

const MAX_CAPTION_LENGTH = 500;

export function MediaCaptionDialog({
  isOpen,
  onClose,
  onSave,
  fileName,
  originalName,
  url,
  previewUrl,
  thumbnailUrl,
  mimeType,
  sizeBytes,
  checksum,
  initialCaption = '',
  placeholder = 'Informe a descrição do documento, datação aproximada, autoria ou referência de folha...',
}: MediaCaptionDialogProps): React.JSX.Element | null {
  useBodyScrollLock(isOpen);

  const [caption, setCaption] = useState<string>(initialCaption ?? '');
  const [copiedHash, setCopiedHash] = useState(false);
  const [isPreviewPopupOpen, setIsPreviewPopupOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCaption(initialCaption ?? '');
      setCopiedHash(false);
      setIsPreviewPopupOpen(false);
      const timer = setTimeout(() => {
        textareaRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialCaption]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isPreviewPopupOpen) {
          setIsPreviewPopupOpen(false);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPreviewPopupOpen, onClose]);

  if (!isOpen) return null;

  const displayName = originalName || fileName;
  const mediaType = resolveMediaType(mimeType, displayName);
  const isDirectImage = mediaType === MediaType.IMAGEM;
  const badgeLabel = getMediaBadgeLabel(mimeType, displayName);
  const visualImageUrl = previewUrl || thumbnailUrl || (isDirectImage && url ? url : null);

  const handleCopyHash = async () => {
    if (!checksum) return;
    try {
      await navigator.clipboard.writeText(checksum);
      setCopiedHash(true);
      toast.success('Hash SHA-256 copiado para a área de transferência!');
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      toast.error('Falha ao copiar hash.');
    }
  };

  const handleApplySuggestion = (suggestionText: string) => {
    setCaption((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return suggestionText;
      return `${trimmed} — ${suggestionText}`;
    });
    textareaRef.current?.focus();
  };

  const handleClear = () => {
    setCaption('');
    textareaRef.current?.focus();
  };

  const handleSave = () => {
    onSave(caption.trim());
    onClose();
  };

  const charactersCount = caption.length;
  const isNearLimit = charactersCount > MAX_CAPTION_LENGTH * 0.85;
  const isOverLimit = charactersCount > MAX_CAPTION_LENGTH;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="caption-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-raised border border-line shadow-overlay animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between border-b border-line-subtle px-5 sm:px-6 py-4 bg-sunken/40">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-action/10 text-action shadow-2xs">
              <HiOutlineTag className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="caption-dialog-title" className="text-base sm:text-lg font-bold text-ink">
                  Definir Legenda do Documento
                </h2>
                <span className="rounded-pill bg-action/10 px-2.5 py-0.5 text-[11px] font-bold text-action uppercase tracking-wide">
                  {badgeLabel}
                </span>
              </div>
              <p className="text-xs font-medium text-ink-2">
                Enriqueça o acervo institucional com descrições arquivísticas, identificação de folha ou autoria.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-ink-muted hover:bg-surface-2 hover:text-ink transition-colors cursor-pointer"
            aria-label="Fechar janela"
          >
            <HiOutlineXMark className="size-5" />
          </button>
        </div>

        {/* Corpo do Modal: Layout em 2 Colunas */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-6 items-start">
            {/* Coluna 1: Vitrine Visual do Arquivo e Metadados Técnicos */}
            <div className="space-y-4 rounded-xl border border-line bg-surface-2/30 p-4">
              <div className="flex items-center justify-between text-xs font-bold text-ink-2 uppercase tracking-wider">
                <span>Visualização do Arquivo</span>
                {visualImageUrl ? (
                  <button
                    type="button"
                    onClick={() => setIsPreviewPopupOpen(true)}
                    className="inline-flex items-center gap-1 font-semibold text-action hover:underline cursor-pointer"
                    title="Ampliar imagem em popup"
                  >
                    <span>Ampliar</span>
                    <HiOutlineMagnifyingGlassPlus className="size-3.5" />
                  </button>
                ) : url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-action hover:underline cursor-pointer"
                    title="Abrir arquivo original em nova aba"
                  >
                    <span>Original</span>
                    <HiOutlineArrowTopRightOnSquare className="size-3.5" />
                  </a>
                ) : null}
              </div>

              {/* Box de Imagem / Placeholder */}
              <div
                onClick={visualImageUrl ? () => setIsPreviewPopupOpen(true) : undefined}
                role={visualImageUrl ? 'button' : undefined}
                tabIndex={visualImageUrl ? 0 : undefined}
                onKeyDown={
                  visualImageUrl
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setIsPreviewPopupOpen(true);
                        }
                      }
                    : undefined
                }
                title={visualImageUrl ? 'Clique para ampliar a imagem' : undefined}
                className={cn(
                  'relative aspect-4/3 w-full overflow-hidden rounded-xl border border-line-subtle bg-surface-2 flex items-center justify-center shadow-inner',
                  visualImageUrl && 'cursor-zoom-in group'
                )}
              >
                {visualImageUrl ? (
                  <>
                    <img
                      src={visualImageUrl}
                      alt={displayName}
                      className="h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="pointer-events-none absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-[10px] font-semibold text-white opacity-0 shadow-sm backdrop-blur-xs transition-opacity group-hover:opacity-100">
                      <HiOutlineMagnifyingGlassPlus className="size-3" />
                      <span>Ampliar</span>
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center p-4 text-center">
                    <MediaPlaceholder kind={mediaType} label={badgeLabel} className="h-16 w-20" />
                  </div>
                )}
              </div>

              {/* Especificações Técnicas */}
              <div className="space-y-2 pt-2 border-t border-line-subtle text-xs">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold text-ink-muted uppercase">Nome do Documento</span>
                  <p className="font-semibold text-ink break-all text-xs" title={displayName}>
                    {displayName}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-ink-2 pt-1">
                  <span>{sizeBytes != null ? formatBytes(sizeBytes) : 'Tamanho não especificado'}</span>
                  <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink-muted">
                    {badgeLabel}
                  </span>
                </div>

                {checksum && (
                  <div className="space-y-1 pt-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-ink-muted uppercase">Hash Criptográfico (SHA-256)</span>
                      <button
                        type="button"
                        onClick={handleCopyHash}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-action hover:underline cursor-pointer"
                      >
                        {copiedHash ? (
                          <>
                            <HiOutlineCheckCircle className="size-3 text-emerald-600" />
                            <span className="text-emerald-600">Copiado</span>
                          </>
                        ) : (
                          <>
                            <HiOutlineClipboardDocument className="size-3" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p
                      className="font-mono text-[10px] text-ink-muted truncate rounded bg-surface-2 px-2 py-1 border border-line-subtle cursor-pointer select-all"
                      title={`Clique para selecionar: ${checksum}`}
                      onClick={handleCopyHash}
                    >
                      {checksum}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Coluna 2: Editor Profissional de Legenda e Sugestões Arquivísticas */}
            <div className="space-y-5">
              {/* Sugestões Arquivísticas Rápidas */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-ink-2">
                  <HiOutlineSparkles className="size-4 text-action" />
                  <span>Atalhos e Referências Arquivísticas Rápidas:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ARCHIVAL_SUGGESTIONS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleApplySuggestion(item.text)}
                      className="rounded-lg border border-line-subtle bg-surface-2/60 hover:bg-action/10 hover:border-action/40 hover:text-action px-2.5 py-1 text-xs font-medium text-ink-2 transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                      title={`Inserir: "${item.text}"`}
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Área do Textarea */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="caption-input" className="text-sm font-bold text-ink">
                    Texto da Legenda / Descrição Visual
                  </label>
                  {caption.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClear}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-danger-ink hover:underline cursor-pointer"
                    >
                      <HiOutlineTrash className="size-3.5" />
                      <span>Limpar</span>
                    </button>
                  )}
                </div>

                <div className="relative">
                  <textarea
                    id="caption-input"
                    ref={textareaRef}
                    rows={4}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder={placeholder}
                    className={cn(
                      'w-full rounded-xl border border-line bg-page p-3.5 text-sm text-ink placeholder:text-ink-muted transition-all focus:outline-none focus:ring-2 leading-relaxed resize-y min-h-[110px]',
                      isOverLimit
                        ? 'border-danger-ink focus:border-danger-ink focus:ring-danger-ink/20'
                        : 'focus:border-action focus:ring-action/20'
                    )}
                  />
                </div>

                {/* Contador e Indicador Visual */}
                <div className="flex items-center justify-between text-xs pt-0.5">
                  <span className="text-ink-muted">
                    Informe uma legenda descritiva que será exibida para os cidadãos no leitor público e na galeria de mídias.
                  </span>
                  <span
                    className={cn(
                      'font-mono font-bold text-xs tabular-nums',
                      isOverLimit
                        ? 'text-danger-ink'
                        : isNearLimit
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-ink-muted'
                    )}
                  >
                    {charactersCount} / {MAX_CAPTION_LENGTH}
                  </span>
                </div>
              </div>

              {/* Pré-visualização Pública ao Vivo (Live Preview) */}
              <div className="rounded-xl border border-line-subtle bg-surface-2/40 p-4 space-y-2">
                <span className="text-xs font-bold text-ink-2 uppercase tracking-wider flex items-center gap-1.5">
                  <HiOutlineInformationCircle className="size-4 text-action" />
                  Como o cidadão visualizará no Acervo Público:
                </span>
                <div className="rounded-lg border border-line bg-page p-3.5 shadow-xs">
                  {caption.trim().length > 0 ? (
                    <p className="text-xs sm:text-sm text-ink leading-relaxed font-serif italic">
                      "{caption.trim()}"
                    </p>
                  ) : (
                    <p className="text-xs text-ink-muted italic">
                      (Nenhuma legenda definida — o item será apresentado apenas com o identificador padrão)
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Rodapé de Ações */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line-subtle px-5 sm:px-6 py-4 bg-sunken/30">
          <p className="text-xs text-ink-muted flex items-center gap-1.5">
            <HiOutlineInformationCircle className="size-4 shrink-0 text-action" />
            As alterações são aplicadas e serão consolidadas ao salvar o formulário principal.
          </p>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-line px-4 py-2 text-xs sm:text-sm font-semibold text-ink-2 hover:bg-surface-2 transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-lg bg-action px-5 py-2 text-xs sm:text-sm font-bold text-on-action shadow-sm hover:bg-action-hover transition-all cursor-pointer"
            >
              <HiOutlineCheck className="size-4" />
              Aplicar Legenda
            </button>
          </div>
        </div>
      </div>

      {/* Popup de Ampliação da Imagem (evita abrir nova aba durante edição da legenda) */}
      {isPreviewPopupOpen && visualImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada da imagem"
          onClick={() => setIsPreviewPopupOpen(false)}
          className="fixed inset-0 z-[70] grid grid-rows-[auto_minmax(0,1fr)] bg-black/90 p-4 backdrop-blur-md animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between gap-3 pb-3">
            <span className="truncate text-xs font-semibold text-white/85">{displayName}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPreviewPopupOpen(false);
              }}
              aria-label="Fechar ampliação"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-neutral-900/80 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg transition-colors hover:bg-red-600 hover:border-red-500"
            >
              <HiOutlineXMark className="size-4" />
              <span>Fechar</span>
            </button>
          </div>
          <div className="relative flex h-full w-full min-h-0 min-w-0 items-center justify-center overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={(mediaType === MediaType.IMAGEM && url ? url : visualImageUrl).split('?')[0]}
              alt={displayName}
              onClick={(e) => e.stopPropagation()}
              className="max-h-full max-w-full h-auto w-auto object-contain rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
