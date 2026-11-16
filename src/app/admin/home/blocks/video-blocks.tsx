'use client';

import React, { useState } from 'react';
import {
  LuVideo as VideoIcon,
  LuFolderPlus as FolderPlusIcon,
  LuPlus as PlusIcon,
  LuTrash2 as TrashIcon,
  LuArrowUp as ArrowUpIcon,
  LuArrowDown as ArrowDownIcon,
  LuChevronDown as ChevronDownIcon,
  LuChevronUp as ChevronUpIcon,
  LuPlay as PlayIcon,
  LuCopy as CopyIcon,
  LuCheck as CheckIcon,
  LuRefreshCw as RefreshIcon,
} from 'react-icons/lu';
import type { BlockDefinition } from './types';
import {
  TextField,
  AreaField,
  SliderField,
  SelectField,
  ImageUploadField,
} from './fields';
import { PreviewBand, PreviewMissing } from './previews';
import type { VideoEmbedItem, VideoCategoryGroupItem } from '@/lib/brand/contract';

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function makeId(prefix = 'vid'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`;
}

function SlugAnchorEditor({
  title,
  slug,
  onChange,
}: {
  title?: string;
  slug?: string;
  onChange: (slug: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const effectiveSlug = slug || slugify(title || '');

  const handleCopy = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${origin}/#${effectiveSlug}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-bold tracking-wider text-ink-muted uppercase">
        Link Direto (Âncora #slug)
      </label>
      <div className="flex items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3 py-2">
        <span className="font-mono text-xs text-ink-muted">#</span>
        <input
          type="text"
          value={slug ?? ''}
          placeholder={slugify(title || 'secao-videos')}
          onChange={(e) => {
            const clean = e.target.value
              .toLowerCase()
              .replace(/[^a-z0-9-]/g, '-')
              .replace(/-{2,}/g, '-')
              .replace(/^-/, '');
            onChange(clean);
          }}
          className="min-w-0 flex-1 bg-transparent font-mono text-xs text-ink outline-none"
        />
        <button
          type="button"
          onClick={() => onChange(slugify(title || ''))}
          title="Regenerar a partir do título"
          className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <RefreshIcon size={12} />
        </button>
        <button
          type="button"
          onClick={handleCopy}
          title="Copiar link direto com âncora"
          className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-ink-muted transition-colors hover:bg-surface hover:text-action"
        >
          {copied ? <CheckIcon size={12} className="text-emerald-600" /> : <CopyIcon size={12} />}
        </button>
      </div>
    </div>
  );
}

function VideoItemsListEditor({
  items,
  onChange,
}: {
  items: VideoEmbedItem[];
  onChange: (items: VideoEmbedItem[]) => void;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggle = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const updateItem = (idx: number, patch: Partial<VideoEmbedItem>) => {
    const next = items.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onChange(next);
  };

  const removeItem = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  const moveItem = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const addItem = () => {
    const created: VideoEmbedItem = {
      id: makeId('vid'),
      title: 'Novo Vídeo',
      description: '',
      thumbnailUrl: '',
      videoSource: 'EXTERNAL_EMBED',
      embedPlatform: 'OTHER',
      embedId: '',
    };
    onChange([...items, created]);
    setExpanded((prev) => ({ ...prev, [created.id]: true }));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold tracking-wider text-ink-muted uppercase">
          Vídeos ({items.length})
        </span>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-action px-3 py-1.5 text-xs font-bold text-on-action shadow-xs transition-opacity hover:opacity-90"
        >
          <PlusIcon size={14} />
          Adicionar Vídeo
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface-2/50 py-6 text-center text-xs text-ink-muted">
          Nenhum vídeo adicionado.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const isOpen = Boolean(expanded[item.id]);
            return (
              <div
                key={item.id || idx}
                className="overflow-hidden rounded-xl border border-line bg-surface shadow-2xs"
              >
                <div
                  onClick={() => toggle(item.id)}
                  className="flex cursor-pointer items-center gap-2.5 bg-surface-2/60 px-3 py-2.5 transition-colors hover:bg-surface-2"
                >
                  <div className="relative flex h-9 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-neutral-900">
                    {item.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.thumbnailUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <PlayIcon size={14} className="text-white/70" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-ink">
                      {item.title || `Vídeo ${idx + 1}`}
                    </p>
                    <p className="truncate text-[10px] text-ink-muted">
                      {item.embedPlatform || 'EMBED'} · {item.embedId || item.videoUrl || 'Sem link'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="cursor-pointer rounded p-1 text-ink-muted hover:bg-surface hover:text-ink disabled:opacity-30"
                      title="Mover para cima"
                    >
                      <ArrowUpIcon size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      className="cursor-pointer rounded p-1 text-ink-muted hover:bg-surface hover:text-ink disabled:opacity-30"
                      title="Mover para baixo"
                    >
                      <ArrowDownIcon size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="cursor-pointer rounded p-1 text-ink-muted hover:bg-red-50 hover:text-red-600"
                      title="Remover vídeo"
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>

                  <span className="text-ink-muted">
                    {isOpen ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
                  </span>
                </div>

                {isOpen && (
                  <div className="space-y-3 border-t border-line p-3.5">
                    <TextField
                      label="Título do Vídeo"
                      value={item.title}
                      onChange={(title) => updateItem(idx, { title })}
                    />

                    <SelectField<'YOUTUBE' | 'VIMEO' | 'OTHER'>
                      label="Plataforma de Vídeo"
                      value={item.embedPlatform ?? 'OTHER'}
                      onChange={(embedPlatform) =>
                        updateItem(idx, {
                          embedPlatform,
                          videoSource: 'EXTERNAL_EMBED',
                        })
                      }
                      options={[
                        { value: 'YOUTUBE', label: 'YouTube' },
                        { value: 'VIMEO', label: 'Vimeo' },
                        { value: 'OTHER', label: 'IPTVMax / Outro / Iframe' },
                      ]}
                    />

                    <TextField
                      label="URL de Embed ou ID do Vídeo"
                      value={item.embedId ?? item.videoUrl ?? ''}
                      placeholder="Ex: https://app.iptvmax.com/s/embed?v=... ou ID do YouTube"
                      onChange={(val) =>
                        updateItem(idx, {
                          embedId: val,
                          videoUrl: val.startsWith('http') ? val : item.videoUrl,
                        })
                      }
                    />

                    <AreaField
                      label="Descrição Curta (opcional)"
                      value={item.description}
                      onChange={(description) => updateItem(idx, { description })}
                      rows={2}
                    />

                    <ImageUploadField
                      label="Capa do Vídeo (Thumbnail)"
                      value={item.thumbnailUrl}
                      subCategory="videos"
                      onChange={(thumbnailUrl) =>
                        updateItem(idx, { thumbnailUrl: thumbnailUrl ?? '' })
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const videoCarouselBlock: BlockDefinition<'video-carousel'> = {
  label: 'Carrossel de vídeos (TV)',
  icon: VideoIcon,
  create: () => ({
    type: 'video-carousel',
    title: 'Vídeos em Destaque',
    slug: 'videos-em-destaque',
    itemCount: 4,
    maxVisibleVideos: 8,
    items: [],
  }),

  Editor: ({ section, onChange }) => (
    <div className="space-y-5">
      <TextField
        label="Título da Seção"
        value={section.title}
        onChange={(title) => onChange({ title })}
      />

      <SlugAnchorEditor
        title={section.title}
        slug={section.slug}
        onChange={(slug) => onChange({ slug })}
      />

      <SliderField
        label="Vídeos visíveis por linha"
        value={section.itemCount ?? 4}
        min={2}
        max={6}
        step={1}
        unit=" cols"
        onChange={(itemCount) => onChange({ itemCount })}
      />

      <SliderField
        label='Quantidade de Vídeos Antes de "Ver Mais"'
        value={section.maxVisibleVideos ?? 8}
        min={4}
        max={24}
        step={1}
        unit=" vídeos"
        onChange={(maxVisibleVideos) => onChange({ maxVisibleVideos })}
        help='Se o total de vídeos ultrapassar este valor, o botão "Ver mais vídeos" será exibido abrindo o modal com busca e paginação.'
      />

      <div className="border-t border-line pt-4">
        <VideoItemsListEditor
          items={section.items || []}
          onChange={(items) => onChange({ items })}
        />
      </div>
    </div>
  ),

  Preview: ({ section }) => {
    const items = section.items || [];
    const maxVisible = section.maxVisibleVideos || 8;
    if (items.length === 0) {
      return (
        <PreviewMissing>
          Carrossel de vídeos vazio — adicione vídeos no painel lateral.
        </PreviewMissing>
      );
    }

    return (
      <PreviewBand>
        <div className="mb-8">
          <h3 className="text-2xl font-extrabold tracking-tight text-gray-900 uppercase md:text-3xl">
            {section.title || 'Carrossel de Vídeos'}
          </h3>
          <div className="mt-3 h-1 w-16 rounded-full bg-[#E20F19]" />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.slice(0, 4).map((item, idx) => (
            <div
              key={item.id || idx}
              className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
            >
              <div className="relative aspect-video bg-gray-900">
                {item.thumbnailUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/20 text-white backdrop-blur-sm">
                    <PlayIcon size={16} className="ml-0.5 fill-current" />
                  </div>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="line-clamp-2 text-sm font-bold text-gray-900">{item.title}</p>
                <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3 text-[11px] font-bold text-[#E20F19] uppercase">
                  <span>Veja Agora</span>
                  <PlayIcon size={11} className="fill-current" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {items.length > maxVisible && (
          <div className="mt-6 flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-6 py-2.5 text-xs font-bold text-[#E20F19] ring-1 ring-gray-200">
              Ver mais vídeos ({items.length}) →
            </span>
          </div>
        )}
      </PreviewBand>
    );
  },
};

export const videoCategoryBlock: BlockDefinition<'video-category'> = {
  label: 'Categorias de vídeos (Campanhas / TV)',
  icon: FolderPlusIcon,
  create: () => ({
    type: 'video-category',
    title: 'Nova Seção de Vídeos',
    slug: 'nova-secao-de-videos',
    maxVisibleVideos: 8,
    categories: [
      {
        id: 'cat-1',
        categoryTitle: '',
        slug: 'geral',
        items: [],
      },
    ],
  }),

  Editor: ({ section, onChange }) => {
    const categories = section.categories || [];

    const updateCat = (catIdx: number, patch: Partial<VideoCategoryGroupItem>) => {
      const next = categories.map((c, i) => (i === catIdx ? { ...c, ...patch } : c));
      onChange({ categories: next });
    };

    const removeCat = (catIdx: number) => {
      onChange({ categories: categories.filter((_, i) => i !== catIdx) });
    };

    const moveCat = (catIdx: number, delta: number) => {
      const target = catIdx + delta;
      if (target < 0 || target >= categories.length) return;
      const next = [...categories];
      const [moved] = next.splice(catIdx, 1);
      next.splice(target, 0, moved);
      onChange({ categories: next });
    };

    const addCat = () => {
      const nextIndex = categories.length + 1;
      const baseSlug = slugify(section.title || 'videos') || 'videos';
      const created: VideoCategoryGroupItem = {
        id: makeId('cat'),
        categoryTitle: 'Nova Categoria',
        slug: `${baseSlug}-categoria-${nextIndex}`,
        items: [],
      };
      onChange({ categories: [...categories, created] });
    };

    return (
      <div className="space-y-5">
        <TextField
          label="Título da Seção Principal"
          value={section.title}
          placeholder="Ex: Campanhas Institucionais ou Programas Partidários"
          onChange={(title) => {
            const nextSectionSlug = slugify(title || '');
            const updatedCategories = categories.map((cat, idx) => {
              if (!cat.categoryTitle?.trim() && (!cat.slug || cat.slug === 'nova-categoria')) {
                return {
                  ...cat,
                  slug: nextSectionSlug
                    ? idx > 0
                      ? `${nextSectionSlug}-${idx + 1}`
                      : nextSectionSlug
                    : `cat-${idx + 1}`,
                };
              }
              return cat;
            });
            onChange({ title, categories: updatedCategories });
          }}
        />

        <SlugAnchorEditor
          title={section.title}
          slug={section.slug}
          onChange={(slug) => onChange({ slug })}
        />

        <SliderField
          label='Quantidade de Vídeos Antes de "Ver Mais"'
          value={section.maxVisibleVideos ?? 8}
          min={4}
          max={24}
          step={1}
          unit=" vídeos"
          onChange={(maxVisibleVideos) => onChange({ maxVisibleVideos })}
          help='Se o número de vídeos de uma categoria ultrapassar este valor, um botão "Ver mais vídeos" aparecerá abrindo o popup com busca e paginação.'
        />

        <div className="space-y-4 border-t border-line pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-ink uppercase">
              Categorias de Vídeo ({categories.length})
            </span>
            <button
              type="button"
              onClick={addCat}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink transition-colors hover:bg-surface"
            >
              <PlusIcon size={14} />
              Nova Categoria
            </button>
          </div>

          {categories.map((cat, catIdx) => (
            <div
              key={cat.id || catIdx}
              className="space-y-3.5 rounded-2xl border border-line bg-surface-2/40 p-3.5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5">
                <span className="text-xs font-extrabold text-ink uppercase">
                  {cat.categoryTitle?.trim() || `Categoria ${catIdx + 1} (Sem subtítulo)`}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveCat(catIdx, -1)}
                    disabled={catIdx === 0}
                    className="cursor-pointer rounded p-1 text-ink-muted hover:bg-surface hover:text-ink disabled:opacity-30"
                    title="Subir categoria"
                  >
                    <ArrowUpIcon size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCat(catIdx, 1)}
                    disabled={catIdx === categories.length - 1}
                    className="cursor-pointer rounded p-1 text-ink-muted hover:bg-surface hover:text-ink disabled:opacity-30"
                    title="Descer categoria"
                  >
                    <ArrowDownIcon size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCat(catIdx)}
                    className="cursor-pointer rounded p-1 text-ink-muted hover:bg-red-50 hover:text-red-600"
                    title="Excluir categoria"
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>
              </div>

              <TextField
                label="Subtítulo da Categoria (deixe em branco para faixa única)"
                value={cat.categoryTitle}
                placeholder="Ex: NÃO VIOLÊNCIA ATIVA"
                onChange={(categoryTitle) =>
                  updateCat(catIdx, {
                    categoryTitle,
                    slug: slugify(categoryTitle || section.title || `cat-${catIdx + 1}`),
                  })
                }
              />

              <VideoItemsListEditor
                items={cat.items || []}
                onChange={(items) => updateCat(catIdx, { items })}
              />
            </div>
          ))}
        </div>
      </div>
    );
  },

  Preview: ({ section }) => {
    const categories = section.categories || [];
    const maxVisible = section.maxVisibleVideos || 8;
    const totalVideos = categories.reduce((acc, c) => acc + (c.items?.length || 0), 0);

    if (categories.length === 0 || totalVideos === 0) {
      return (
        <PreviewMissing>
          Seção de vídeos sem itens configurados — adicione vídeos no painel lateral.
        </PreviewMissing>
      );
    }

    return (
      <PreviewBand>
        {section.title && (
          <div className="mb-8">
            <h3 className="text-2xl font-extrabold tracking-tight text-gray-900 uppercase md:text-3xl">
              {section.title}
            </h3>
            <div className="mt-3 h-1 w-16 rounded-full bg-[#E20F19]" />
          </div>
        )}

        <div className="space-y-10">
          {categories.map((cat, cIdx) => {
            const items = cat.items || [];
            return (
              <div key={cat.id || cIdx}>
                {cat.categoryTitle?.trim() ? (
                  <h4 className="mb-4 border-l-4 border-[#E20F19] pl-3 text-lg font-bold text-gray-800 uppercase">
                    {cat.categoryTitle}
                  </h4>
                ) : null}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {items.slice(0, 4).map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
                    >
                      <div className="relative aspect-video bg-gray-900">
                        {item.thumbnailUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/20 text-white backdrop-blur-sm">
                            <PlayIcon size={16} className="ml-0.5 fill-current" />
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <p className="line-clamp-2 text-sm font-bold text-gray-900">{item.title}</p>
                        <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3 text-[11px] font-bold text-[#E20F19] uppercase">
                          <span>Veja Agora</span>
                          <PlayIcon size={11} className="fill-current" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {items.length > maxVisible && (
                  <div className="mt-6 flex justify-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-6 py-2.5 text-xs font-bold text-[#E20F19] ring-1 ring-gray-200">
                      Ver mais vídeos ({items.length}) →
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </PreviewBand>
    );
  },
};
