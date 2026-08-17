'use client';

import React from 'react';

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

function renderFormattedValue(key: string, value: unknown): React.ReactNode {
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
        <div className="flex flex-col gap-1.5 mt-1">
          <div className="relative h-28 w-48 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-2xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Preview" className="h-full w-full object-cover" />
          </div>
          <span className="font-mono text-[10px] text-slate-400 truncate max-w-xs">{value}</span>
        </div>
      );
    }
  }
  if (typeof value === 'object' && value !== null) {
    return <FormattedObject data={value as Record<string, unknown>} />;
  }
  return <span className="font-semibold text-slate-800 break-words">{String(value)}</span>;
}

export function FormattedObject({ data }: { data: Record<string, unknown> }) {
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
            <div className="text-xs text-slate-900">{renderFormattedValue(key, val)}</div>
          </div>
        );
      })}
    </div>
  );
}

export function FormattedBlockArray({ blocks }: { blocks: Record<string, unknown>[] }) {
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
            <FormattedObject data={block} />
          </div>
        );
      })}
    </div>
  );
}

export function FormattedDataView({ data }: { data: unknown }) {
  if (!data) return <span className="text-xs italic text-slate-400">Sem dados registrados</span>;

  if (Array.isArray(data)) {
    if (data.every((item) => typeof item === 'object' && item !== null)) {
      return <FormattedBlockArray blocks={data as Record<string, unknown>[]} />;
    }
  }

  if (typeof data === 'object' && data !== null) {
    return <FormattedObject data={data as Record<string, unknown>} />;
  }

  return <span className="font-mono text-xs text-slate-800">{String(data)}</span>;
}
