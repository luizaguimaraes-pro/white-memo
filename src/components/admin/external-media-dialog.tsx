'use client';

import * as React from 'react';
import { useState, useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import {
  HiOutlineVideoCamera,
  HiOutlineXMark,
  HiOutlinePlus,
  HiOutlineCheck,
  HiOutlinePhoto,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineInformationCircle,
} from 'react-icons/hi2';
import {
  detectVideoPlatform,
  getYoutubeThumbnail,
  detectVideoMimeType,
  toEmbedUrl,
} from '@/lib/acervo';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export interface ExternalMediaEntry {
  id?: string;
  url: string;
  caption?: string | null;
  thumbnailUrl?: string | null;
  mimeType?: string | null;
  title?: string | null;
}

export interface ExternalMediaDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSave: (media: ExternalMediaEntry) => void;
  readonly initialMedia?: ExternalMediaEntry | null;
}

const emptySubscribe = () => () => {};

export function ExternalMediaDialog({
  isOpen,
  onClose,
  onSave,
  initialMedia,
}: ExternalMediaDialogProps): React.JSX.Element | null {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  useBodyScrollLock(isOpen);

  const [url, setUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [customThumbnailUrl, setCustomThumbnailUrl] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [prevWasOpen, setPrevWasOpen] = useState(isOpen);
  const [prevInitialMedia, setPrevInitialMedia] = useState(initialMedia);
  const inputRef = useRef<HTMLInputElement>(null);

  const urlInputId = useId();
  const captionInputId = useId();
  const thumbInputId = useId();

  if (isOpen && (!prevWasOpen || initialMedia !== prevInitialMedia)) {
    setPrevWasOpen(true);
    setPrevInitialMedia(initialMedia);
    setUrl(initialMedia?.url ?? '');
    setCaption(initialMedia?.caption ?? '');
    setCustomThumbnailUrl(initialMedia?.thumbnailUrl ?? '');
    setShowPreview(Boolean(initialMedia?.url));
  } else if (!isOpen && prevWasOpen) {
    setPrevWasOpen(false);
  }

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const detected = detectVideoPlatform(url);
  const autoThumb = getYoutubeThumbnail(url);
  const effectiveThumb = customThumbnailUrl.trim() || autoThumb;
  const embedUrl = toEmbedUrl(url);
  const isValidUrl = Boolean(detected && embedUrl);

  const handleSubmit = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    if (!isValidUrl || !embedUrl) {
      toast.error('Informe um endereço de vídeo ou transmissão válido (YouTube, Vimeo, IPTVMax, etc.).');
      return;
    }

    const mimeType = detectVideoMimeType(url);

    onSave({
      id: initialMedia?.id,
      url: url.trim(),
      caption: caption.trim() || null,
      thumbnailUrl: effectiveThumb || null,
      mimeType,
    });

    toast.success(initialMedia ? 'Vídeo externo atualizado com sucesso.' : 'Vídeo adicionado ao acervo!');
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter') {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT') {
        e.preventDefault();
        e.stopPropagation();
        handleSubmit();
      }
    }
  };

  const dialogContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-ink/75 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex flex-col w-full max-w-2xl max-h-[92vh] bg-surface rounded-xl border border-line shadow-overlay overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-surface-2/40">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-action-subtle text-action shrink-0">
              <HiOutlineVideoCamera className="w-5 h-5" />
            </div>
            <div>
              <h2 id="dialog-title" className="text-base font-semibold text-ink">
                {initialMedia ? 'Editar Vídeo Externo' : 'Adicionar Vídeo ou Transmissão'}
              </h2>
              <p className="text-xs text-ink-muted">
                Vincule conteúdo hospedado no YouTube, Vimeo, IPTVMax ou reprodutores externos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-2 transition-colors cursor-pointer"
            aria-label="Fechar modal"
          >
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div onKeyDown={handleKeyDown} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* URL Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor={urlInputId} className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                URL do Vídeo ou Transmissão <span className="text-danger">*</span>
              </label>
              {detected && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-action-subtle text-action border border-action/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-action animate-pulse" />
                  {detected.label}
                </span>
              )}
            </div>
            <input
              ref={inputRef}
              id={urlInputId}
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Informe a URL do vídeo ou transmissão"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm border border-line bg-surface text-ink placeholder:text-ink-muted focus:outline-hidden focus:ring-2 focus:ring-action/20 focus:border-action transition-all"
              required
            />
            <p className="text-[11px] text-ink-muted flex items-center gap-1">
              <HiOutlineInformationCircle className="w-3.5 h-3.5 shrink-0" />
              Informe o endereço completo do vídeo ou transmissão (formatos aceitos: YouTube, Vimeo, IPTVMax).
            </p>
          </div>

          {/* Caption Input */}
          <div className="space-y-1.5">
            <label htmlFor={captionInputId} className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Legenda ou Título da Peça (Opcional)
            </label>
            <input
              id={captionInputId}
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Informe o título ou legenda explicativa do vídeo"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm border border-line bg-surface text-ink placeholder:text-ink-muted focus:outline-hidden focus:ring-2 focus:ring-action/20 focus:border-action transition-all"
              maxLength={500}
            />
            <div className="flex justify-between text-[11px] text-ink-muted">
              <span>Informe o texto explicativo ou identificação da transmissão exibida para os cidadãos.</span>
              <span>{caption.length}/500</span>
            </div>
          </div>

          {/* Cover / Thumbnail URL */}
          <div className="space-y-1.5">
            <label htmlFor={thumbInputId} className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              URL da Imagem de Capa (Opcional)
            </label>
            <div className="flex gap-2">
              <input
                id={thumbInputId}
                type="url"
                value={customThumbnailUrl}
                onChange={(e) => setCustomThumbnailUrl(e.target.value)}
                placeholder={autoThumb || 'Informe a URL da imagem de capa'}
                className="flex-1 px-3.5 py-2.5 rounded-lg text-sm border border-line bg-surface text-ink placeholder:text-ink-muted focus:outline-hidden focus:ring-2 focus:ring-action/20 focus:border-action transition-all"
              />
              {autoThumb && !customThumbnailUrl && (
                <span className="inline-flex items-center px-2.5 py-1 text-xs rounded-lg bg-surface-2 text-ink-2 border border-line shrink-0">
                  Capa Automática (HQ)
                </span>
              )}
            </div>
            <p className="text-[11px] text-ink-muted">
              {autoThumb
                ? 'Miniatura oficial em alta resolução extraída automaticamente. Você pode sobrescrever colando outro link de imagem.'
                : 'Informe o endereço direto de uma imagem HTTPS para ser usada como capa deste vídeo no acervo.'}
            </p>
          </div>

          {/* Preview Section */}
          {isValidUrl && embedUrl && (
            <div className="border border-line rounded-xl overflow-hidden bg-surface-2/20">
              <div className="flex items-center justify-between px-4 py-2.5 bg-surface-2/60 border-b border-line text-xs font-medium text-ink-2">
                <span className="flex items-center gap-1.5">
                  <HiOutlinePhoto className="w-4 h-4 text-action" />
                  Pré-visualização do Reprodutor
                </span>
                <button
                  type="button"
                  onClick={() => setShowPreview(!showPreview)}
                  className="flex items-center gap-1 text-action hover:underline text-xs cursor-pointer"
                >
                  {showPreview ? (
                    <>
                      <HiOutlineEyeSlash className="w-3.5 h-3.5" /> Ocultar
                    </>
                  ) : (
                    <>
                      <HiOutlineEye className="w-3.5 h-3.5" /> Exibir teste
                    </>
                  )}
                </button>
              </div>

              {showPreview ? (
                <div className="aspect-video w-full bg-ink">
                  <iframe
                    src={embedUrl}
                    title="Pré-visualização do reprodutor de vídeo"
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : effectiveThumb ? (
                <div className="relative aspect-video w-full bg-ink/5 overflow-hidden flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={effectiveThumb}
                    alt="Miniatura do vídeo"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-ink/20 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => setShowPreview(true)}
                      className="px-3 py-1.5 rounded-lg bg-surface/90 text-ink text-xs font-medium shadow-sm hover:bg-surface flex items-center gap-1.5 backdrop-blur-xs cursor-pointer"
                    >
                      <HiOutlineEye className="w-4 h-4 text-action" />
                      Testar Reprodução
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 text-center text-xs text-ink-muted">
                  Clique em &quot;Exibir teste&quot; para validar o reprodutor.
                </div>
              )}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-ink-2 hover:text-ink hover:bg-surface-2 rounded-lg border border-line transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!isValidUrl}
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all shadow-sm cursor-pointer',
                isValidUrl
                  ? 'bg-action text-white hover:bg-action/90 active:scale-[0.98]'
                  : 'bg-surface-3 text-ink-muted cursor-not-allowed opacity-60'
              )}
            >
              {initialMedia ? (
                <>
                  <HiOutlineCheck className="w-4 h-4" /> Atualizar Vídeo
                </>
              ) : (
                <>
                  <HiOutlinePlus className="w-4 h-4" /> Adicionar Vídeo
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(dialogContent, document.body);
}
