'use client';

import React, { useState } from 'react';
import {
  HiXMark as X,
  HiArrowDownTray as Download,
  HiArrowTopRightOnSquare as ExternalLink,
} from 'react-icons/hi2';
import { LuMaximize2 as Maximize2 } from 'react-icons/lu';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';

const FIELD_NAME_MAP: Record<string, string> = {
  type: 'Tipo de Bloco',
  title: 'Título',
  subtitle: 'Subtítulo',
  body: 'Texto / Conteúdo',
  align: 'Alinhamento',
  placeholder: 'Texto de Busca',
  src: 'Imagem (URL)',
  alt: 'Texto Alternativo',
  width: 'Largura',
  height: 'Altura',
  aspectRatio: 'Proporção de Tela',
  objectFit: 'Ajuste da Imagem',
  variant: 'Estilo Visual',
  name: 'Nome',
  email: 'E-mail',
  role: 'Função / Perfil',
  isPublic: 'Visibilidade Pública',
  status: 'Status',
  description: 'Descrição',
  created_at: 'Data de Criação',
  createdAt: 'Data de Criação',
  updatedAt: 'Última Atualização',
  cover: 'Capa / Imagem',
  url: 'Link / URL',
  itemsCount: 'Quantidade de Itens',
};

const BLOCK_TYPE_LABELS: Record<string, string> = {
  hero: 'Banner Principal (Hero)',
  intro: 'Seção de Introdução / Texto',
  search: 'Barra de Pesquisa',
  banner: 'Banner Promocional / Imagem',
  grid: 'Grade de Imagens',
  carousel: 'Carrossel Destaque',
  highlights: 'Destaques do Acervo',
};

function renderFormattedValue(
  key: string,
  value: unknown,
  onImageClick?: (url: string) => void,
): React.ReactNode {
  if (value === null || value === undefined || value === '') {
    return <span className="text-slate-400 italic font-mono">—</span>;
  }
  if (typeof value === 'boolean') {
    return value ? (
      <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
        Sim (Ativo)
      </span>
    ) : (
      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 border border-slate-200">
        Não (Inativo)
      </span>
    );
  }
  if (
    typeof value === 'string' &&
    (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/'))
  ) {
    const isImg =
      value.match(/\.(jpeg|jpg|gif|png|webp|svg)($|\?)/i) ||
      value.includes('/api/media/') ||
      value.includes('minio') ||
      key === 'src' ||
      key === 'cover';
    if (isImg) {
      return (
        <div className="flex flex-col gap-1.5 mt-1 max-w-full">
          <button
            type="button"
            onClick={() => onImageClick?.(value)}
            className="group relative h-28 w-48 max-w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-2xs hover:border-action cursor-pointer text-left transition-all"
            title="Clique para ampliar a imagem (Lightbox)"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Preview"
              className="h-full w-full object-cover transition-transform group-hover:scale-105 duration-200"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="inline-flex items-center gap-1 rounded-pill bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-md">
                <Maximize2 size={12} /> Ampliar
              </span>
            </div>
          </button>
          <span className="font-mono text-[10px] text-slate-400 truncate max-w-full">{value}</span>
        </div>
      );
    }
  }
  if (typeof value === 'object' && value !== null) {
    return <FormattedObject data={value as Record<string, unknown>} onImageClick={onImageClick} />;
  }
  return <span className="font-semibold text-slate-800 break-words">{String(value)}</span>;
}

export function FormattedObject({
  data,
  onImageClick,
}: {
  data: Record<string, unknown>;
  onImageClick?: (url: string) => void;
}) {
  const entries = Object.entries(data);
  if (entries.length === 0) {
    return <span className="text-xs italic text-slate-400">Nenhum atributo informado</span>;
  }

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {entries.map(([key, val]) => {
        const label = FIELD_NAME_MAP[key] || key;
        return (
          <div key={key} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs">
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              {label}
            </span>
            <div className="text-xs text-slate-900">{renderFormattedValue(key, val, onImageClick)}</div>
          </div>
        );
      })}
    </div>
  );
}

export function FormattedBlockArray({
  blocks,
  onImageClick,
}: {
  blocks: Record<string, unknown>[];
  onImageClick?: (url: string) => void;
}) {
  return (
    <div className="space-y-3">
      {blocks.map((block, idx) => {
        const blockType = String(block.type || 'bloco');
        const blockTitle = BLOCK_TYPE_LABELS[blockType] || `Bloco #${idx + 1} (${blockType})`;

        return (
          <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-bold text-blue-700">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                {blockTitle}
              </span>
              <span className="text-[11px] font-semibold text-slate-400">Bloco #{idx + 1}</span>
            </div>
            <FormattedObject data={block} onImageClick={onImageClick} />
          </div>
        );
      })}
    </div>
  );
}

export function FormattedDataView({ data }: { data: unknown }) {
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  useBodyScrollLock(Boolean(lightboxUrl));

  if (!data) return <span className="text-xs italic text-slate-400">Sem dados registrados</span>;

  return (
    <>
      {Array.isArray(data) ? (
        data.every((item) => typeof item === 'object' && item !== null) ? (
          <FormattedBlockArray blocks={data as Record<string, unknown>[]} onImageClick={setLightboxUrl} />
        ) : (
          <span className="font-mono text-xs text-slate-800">{String(data)}</span>
        )
      ) : typeof data === 'object' && data !== null ? (
        <FormattedObject data={data as Record<string, unknown>} onImageClick={setLightboxUrl} />
      ) : (
        <span className="font-mono text-xs text-slate-800">{String(data)}</span>
      )}

      {/* Lightbox Modal de Pré-visualização de Imagem */}
      {lightboxUrl && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md animate-in fade-in duration-150">
          <div className="relative flex max-h-[90vh] max-w-[90vw] flex-col items-center justify-center">
            <div className="absolute -top-12 right-0 flex items-center gap-2">
              <a
                href={lightboxUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/30 transition-colors"
                title="Abrir em Nova Aba"
              >
                <ExternalLink size={14} /> Abrir Original
              </a>
              <a
                href={lightboxUrl}
                download
                className="flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/30 transition-colors"
                title="Baixar Arquivo"
              >
                <Download size={14} /> Baixar
              </a>
              <button
                onClick={() => setLightboxUrl(null)}
                className="rounded-full bg-white/20 p-1.5 text-white hover:bg-white/30 transition-colors cursor-pointer"
                title="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Ampliação"
              className="max-h-[80vh] max-w-[85vw] rounded-2xl object-contain shadow-2xl border border-white/10"
            />
            <span className="mt-3 font-mono text-xs text-slate-300 truncate max-w-lg bg-black/60 px-3 py-1 rounded-full">
              {lightboxUrl}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
