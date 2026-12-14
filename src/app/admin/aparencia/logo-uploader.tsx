'use client';

import { useState, useRef, useEffect } from 'react';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import {
  HiTrash as Trash2,
  HiPhoto as ImageIcon,
  HiXMark as X,
} from 'react-icons/hi2';
import {
  LuSun as Sun,
  LuMoon as Moon,
  LuGrid2X2 as Grid,
  LuSparkles as Sparkles,
  LuMaximize2 as Maximize2,
  LuZoomIn as ZoomIn,
  LuZoomOut as ZoomOut,
  LuCheck as Check,
  LuTriangleAlert as AlertTriangle,
  LuInfo as Info,
  LuDownload as Download,
} from 'react-icons/lu';

type BackgroundMode = 'light' | 'dark' | 'transparent';

const CHECKERBOARD_LIGHT_STYLE = {
  backgroundImage:
    'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
  backgroundColor: '#f8fafc',
};

const CHECKERBOARD_DARK_STYLE = {
  backgroundImage:
    'linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
  backgroundColor: '#0f172a',
};

interface LogoInspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  logoUrl: string;
  label: string;
  dimensions: { width: number; height: number } | null;
  isSvg: boolean;
}

function LogoInspectionModal({
  isOpen,
  onClose,
  logoUrl,
  label,
  dimensions,
  isSvg,
}: LogoInspectionModalProps) {
  useBodyScrollLock(isOpen);
  const [zoom, setZoom] = useState<number>(100);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [bgMode, setBgMode] = useState<BackgroundMode>('transparent');

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setZoom(100);
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const bgStyle =
    bgMode === 'light'
      ? { backgroundColor: '#ffffff' }
      : bgMode === 'dark'
      ? { backgroundColor: '#0f172a' }
      : CHECKERBOARD_LIGHT_STYLE;

  const aspect =
    dimensions && dimensions.height > 0
      ? (dimensions.width / dimensions.height).toFixed(2)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-raised border border-line shadow-2xl animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-line-subtle px-6 py-4 bg-sunken/40">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-action/10 text-action">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Inspeção em Alta Resolução (Fidelidade 100%)</h3>
              <p className="text-xs text-ink-muted">{label}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-full p-2 text-ink-muted hover:bg-surface-2-hover hover:text-ink transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Barra de Ferramentas / Controles de Visualização */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-2.5 bg-surface border-b border-line-subtle text-xs">
          {/* Fundo do Visualizador */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider mr-1">
              Fundo:
            </span>
            <button
              type="button"
              onClick={() => setBgMode('transparent')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                bgMode === 'transparent'
                  ? 'bg-action text-on-action shadow-xs'
                  : 'bg-surface-2 text-ink hover:bg-surface-2-hover'
              }`}
              title="Fundo Quadriculado Transparente (Padrão Figma/Photoshop)"
            >
              <Grid size={12} />
              <span>Transparência</span>
            </button>
            <button
              type="button"
              onClick={() => setBgMode('light')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                bgMode === 'light'
                  ? 'bg-action text-on-action shadow-xs'
                  : 'bg-surface-2 text-ink hover:bg-surface-2-hover'
              }`}
              title="Fundo Branco Limpo"
            >
              <Sun size={12} />
              <span>Claro</span>
            </button>
            <button
              type="button"
              onClick={() => setBgMode('dark')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                bgMode === 'dark'
                  ? 'bg-action text-on-action shadow-xs'
                  : 'bg-surface-2 text-ink hover:bg-surface-2-hover'
              }`}
              title="Fundo Escuro Slate"
            >
              <Moon size={12} />
              <span>Escuro</span>
            </button>
          </div>

          {/* Nível de Zoom */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
              Zoom:
            </span>
            <div className="inline-flex items-center rounded-lg bg-surface-2 p-0.5 border border-line-subtle">
              <button
                type="button"
                onClick={() => setZoom((prev) => Math.max(50, prev - 25))}
                disabled={zoom <= 50}
                className="p-1 text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                title="Diminuir zoom"
              >
                <ZoomOut size={13} />
              </button>
              <span className="px-2 font-mono text-[11px] font-semibold text-ink min-w-[48px] text-center">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((prev) => Math.min(300, prev + 25))}
                disabled={zoom >= 300}
                className="p-1 text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                title="Aumentar zoom"
              >
                <ZoomIn size={13} />
              </button>
            </div>
            {zoom !== 100 && (
              <button
                type="button"
                onClick={() => setZoom(100)}
                className="text-[11px] font-semibold text-action hover:underline cursor-pointer"
              >
                100%
              </button>
            )}
          </div>
        </div>

        {/* Canvas da Imagem */}
        <div
          style={bgStyle}
          className="flex-1 overflow-auto p-8 flex items-center justify-center min-h-[320px] max-h-[55vh] transition-colors"
        >
          <div
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'center center',
              transition: 'transform 0.15s ease-out',
            }}
            className="flex items-center justify-center p-4 max-w-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt={label}
              style={{ imageRendering: 'auto' }}
              className="max-h-[360px] max-w-full object-contain select-none drop-shadow-md"
            />
          </div>
        </div>

        {/* Rodapé Informativo de Metadados e Alta Fidelidade */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line-subtle px-6 py-4 bg-sunken/30 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-ink-muted">
            <div>
              <span className="font-semibold text-ink">Formato: </span>
              <span className="font-mono uppercase text-ink-2">
                {isSvg ? 'SVG Vetorial' : logoUrl.split('.').pop() || 'Imagem'}
              </span>
            </div>
            {dimensions && (
              <div>
                <span className="font-semibold text-ink">Dimensões Naturais: </span>
                <span className="font-mono text-ink-2">
                  {dimensions.width} × {dimensions.height} px {aspect && `(${aspect}:1)`}
                </span>
              </div>
            )}
            <div className="flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              <Check size={12} strokeWidth={2.5} />
              <span className="text-[11px] font-semibold">Master Original Preservado</span>
            </div>
          </div>

          <a
            href={logoUrl}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-semibold text-ink border border-line-subtle shadow-xs hover:bg-surface-2 transition-colors cursor-pointer"
          >
            <Download size={13} />
            <span>Baixar Arquivo</span>
          </a>
        </div>
      </div>
    </div>
  );
}

interface LogoSlotProps {
  label: string;
  description: string;
  currentUrl?: string;
  fieldName: string;
  removeFieldName: string;
  defaultBackground?: BackgroundMode;
  recommendedDimensions?: string;
}

function LogoSlot({
  label,
  description,
  currentUrl,
  fieldName,
  removeFieldName,
  defaultBackground = 'light',
  recommendedDimensions = 'Mínimo 600px de largura ou arquivo SVG',
}: LogoSlotProps) {
  const [willRemove, setWillRemove] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [selectedFileSize, setSelectedFileSize] = useState<string | null>(null);
  const [bgMode, setBgMode] = useState<BackgroundMode>(defaultBackground);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeUrl = !willRemove ? (localPreview || currentUrl) : null;
  const isSvg = Boolean(activeUrl?.toLowerCase().includes('.svg') || selectedFileName?.toLowerCase().endsWith('.svg'));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setWillRemove(false);
      const url = URL.createObjectURL(file);
      setLocalPreview(url);
      setSelectedFileName(file.name);
      const kb = (file.size / 1024).toFixed(0);
      setSelectedFileSize(`${kb} KB`);
      setDimensions(null);
    }
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
  };

  const previewStyle =
    bgMode === 'light'
      ? { backgroundColor: '#ffffff' }
      : bgMode === 'dark'
      ? { backgroundColor: '#0f172a' }
      : CHECKERBOARD_LIGHT_STYLE;

  // Classificação de qualidade
  const isHighResolution = isSvg || (dimensions && dimensions.width >= 800);
  const isGoodResolution = dimensions && dimensions.width >= 400 && dimensions.width < 800;
  const isLowResolution = dimensions && dimensions.width < 400;

  return (
    <div className="flex flex-col gap-3 rounded-card border border-line-subtle bg-raised p-4 shadow-2xs transition-all hover:border-line">
      {/* Título e Descrição */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-ink leading-tight">{label}</h4>
          <p className="text-[11px] text-ink-muted mt-0.5 leading-snug">{description}</p>
        </div>
      </div>

      {/* Caixa de Prévia em Alta Definição */}
      <div className="relative group overflow-hidden rounded-xl border border-line-subtle shadow-xs">
        {/* Barra superior de controles rápidos de fundo e inspeção */}
        {activeUrl && (
          <div className="absolute top-2 right-2 z-10 flex items-center gap-1 rounded-lg bg-surface/90 backdrop-blur-md p-1 border border-line-subtle shadow-xs opacity-90 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => setBgMode('light')}
              title="Fundo Claro"
              className={`p-1 rounded transition-colors cursor-pointer ${
                bgMode === 'light' ? 'bg-action text-on-action' : 'text-ink-muted hover:text-ink hover:bg-surface-2'
              }`}
            >
              <Sun size={12} />
            </button>
            <button
              type="button"
              onClick={() => setBgMode('dark')}
              title="Fundo Escuro"
              className={`p-1 rounded transition-colors cursor-pointer ${
                bgMode === 'dark' ? 'bg-action text-on-action' : 'text-ink-muted hover:text-ink hover:bg-surface-2'
              }`}
            >
              <Moon size={12} />
            </button>
            <button
              type="button"
              onClick={() => setBgMode('transparent')}
              title="Fundo Quadriculado Transparente"
              className={`p-1 rounded transition-colors cursor-pointer ${
                bgMode === 'transparent' ? 'bg-action text-on-action' : 'text-ink-muted hover:text-ink hover:bg-surface-2'
              }`}
            >
              <Grid size={12} />
            </button>

            <div className="h-3 w-px bg-line-subtle mx-0.5" />

            <button
              type="button"
              onClick={() => setInspectModalOpen(true)}
              title="Inspecionar em Tela Cheia / Zoom 100%"
              className="p-1 rounded text-ink-muted hover:text-action hover:bg-action/10 transition-colors cursor-pointer"
            >
              <Maximize2 size={12} />
            </button>
          </div>
        )}

        {/* Área Visual da Imagem */}
        <div
          style={previewStyle}
          className="flex h-36 w-full items-center justify-center p-4 transition-colors"
        >
          {activeUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeUrl}
              alt={label}
              onLoad={handleImageLoad}
              style={{ imageRendering: 'auto' }}
              className="max-h-26 w-auto max-w-[90%] object-contain drop-shadow-xs transition-transform duration-150 group-hover:scale-105 cursor-pointer"
              onClick={() => setInspectModalOpen(true)}
              title="Clique para inspecionar em alta resolução"
            />
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-ink-muted text-center p-2">
              <div className="p-2 rounded-full bg-surface-2/60">
                <ImageIcon size={22} className="opacity-50" />
              </div>
              <span className="text-[11px] font-medium opacity-70">Nenhum arquivo enviado</span>
            </div>
          )}
        </div>

        {/* Faixa inferior de status de resolução da imagem */}
        {activeUrl && (
          <div className="flex items-center justify-between px-3 py-1.5 bg-surface border-t border-line-subtle text-[10px]">
            {isSvg ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <Sparkles size={11} className="text-emerald-600" />
                Vetor SVG • Qualidade Infinita
              </span>
            ) : isHighResolution ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <Check size={11} className="text-emerald-600" />
                Alta Resolução {dimensions ? `(${dimensions.width}×${dimensions.height}px)` : ''}
              </span>
            ) : isGoodResolution ? (
              <span className="inline-flex items-center gap-1 font-medium text-sky-700">
                <Check size={11} className="text-sky-600" />
                Boa Resolução ({dimensions?.width}×{dimensions?.height}px)
              </span>
            ) : isLowResolution ? (
              <span
                className="inline-flex items-center gap-1 font-semibold text-amber-700"
                title="Para evitar desfoque em telas de alta densidade, envie uma versão com pelo menos 600px de largura ou arquivo SVG."
              >
                <AlertTriangle size={11} className="text-amber-600" />
                Resolução Baixa ({dimensions?.width}×{dimensions?.height}px)
              </span>
            ) : (
              <span className="text-ink-muted">Processando dimensões...</span>
            )}

            {localPreview && (
              <span className="font-semibold text-action uppercase tracking-wider text-[9px] bg-action/10 px-1.5 py-0.5 rounded">
                Novo Arquivo
              </span>
            )}
          </div>
        )}
      </div>

      {/* Controles de Arquivo */}
      <div className="flex flex-col gap-2 pt-0.5">
        <input type="hidden" name={removeFieldName} value={willRemove ? 'on' : 'off'} />

        <input
          ref={fileInputRef}
          type="file"
          name={fieldName}
          accept="image/png,image/svg+xml,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="block w-full text-xs text-ink-muted file:mr-2 file:rounded-pill file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink hover:file:bg-surface-2-hover cursor-pointer"
        />

        {selectedFileName && (
          <p className="text-[11px] text-ink truncate px-0.5" title={selectedFileName}>
            Arquivo selecionado: <strong className="font-mono text-ink-2">{selectedFileName}</strong>{' '}
            {selectedFileSize && `(${selectedFileSize})`}
          </p>
        )}

        <div className="flex items-center justify-between pt-1">
          {activeUrl ? (
            <button
              type="button"
              onClick={() => {
                setWillRemove(true);
                setLocalPreview(null);
                setSelectedFileName(null);
                setDimensions(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 hover:text-red-700 cursor-pointer"
            >
              <Trash2 size={12} />
              Remover esta versão
            </button>
          ) : willRemove ? (
            <span className="text-[11px] font-medium text-red-600">
              Será removido ao salvar.
            </span>
          ) : (
            <span className="text-[10px] text-ink-muted/80 leading-tight">
              {recommendedDimensions}
            </span>
          )}

          {activeUrl && (
            <button
              type="button"
              onClick={() => setInspectModalOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-action hover:underline cursor-pointer ml-auto"
            >
              <ZoomIn size={12} />
              Inspecionar (100%)
            </button>
          )}
        </div>
      </div>

      {/* Modal de Inspeção */}
      {activeUrl && (
        <LogoInspectionModal
          isOpen={inspectModalOpen}
          onClose={() => setInspectModalOpen(false)}
          logoUrl={activeUrl}
          label={label}
          dimensions={dimensions}
          isSvg={isSvg}
        />
      )}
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
    <div className="space-y-4">
      {/* Banner Informativo de Garantia de Qualidade */}
      <div className="flex items-start gap-2.5 rounded-xl border border-action/20 bg-action/5 p-3.5 text-xs text-ink">
        <Sparkles size={16} className="text-action shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold text-ink">
            Garantia de Qualidade Máxima e Alta Fidelidade
          </p>
          <p className="text-ink-muted text-[11px] leading-relaxed">
            Para garantir nitidez absoluta em telas de alta densidade (Retina, MacBooks, iPads e displays 4K),
            dê preferência ao formato <strong>SVG (vetorial)</strong> ou <strong>PNG em alta resolução com fundo transparente</strong> (mínimo de 600px a 1200px de largura).
            O sistema armazena os arquivos originais sem compressão com perdas.
          </p>
        </div>
      </div>

      {/* Grade dos Slots com Visualizador Avançado */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <LogoSlot
          label="1. Logotipo Principal (Fundo Claro)"
          description="Versão padrão colorida para fundos brancos, documentos e cabeçalho claro."
          currentUrl={headerUrl}
          fieldName="brand.logoHeaderFile"
          removeFieldName="brand.removeLogoHeader"
          defaultBackground="light"
          recommendedDimensions="Recomendado: SVG ou PNG (mínimo 800px)"
        />
        <LogoSlot
          label="2. Logotipo Negativo (Fundo Escuro)"
          description="Versão clara/monocromática para fundos escuros, faixa institucional e rodapé."
          currentUrl={headerDarkUrl}
          fieldName="brand.logoDarkFile"
          removeFieldName="brand.removeLogoDark"
          defaultBackground="dark"
          recommendedDimensions="Recomendado: SVG ou PNG branco transparente"
        />
        <LogoSlot
          label="3. Símbolo / Monograma (Favicon)"
          description="Símbolo isolado para Favicon da aba do navegador, aplicativo PWA e ícones."
          currentUrl={markUrl}
          fieldName="brand.logoMarkFile"
          removeFieldName="brand.removeLogoMark"
          defaultBackground="transparent"
          recommendedDimensions="Recomendado: SVG ou PNG quadrado (512×512px)"
        />
        <LogoSlot
          label="4. Submarca / Canal Especial"
          description="Logo secundário para acervo audiovisual, canais temáticos e projetos de mídia."
          currentUrl={secondaryUrl}
          fieldName="brand.logoSecondaryFile"
          removeFieldName="brand.removeLogoSecondary"
          defaultBackground="dark"
          recommendedDimensions="Recomendado: SVG ou PNG em alta resolução"
        />
      </div>
    </div>
  );
}
