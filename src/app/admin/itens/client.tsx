'use client';

import { useState, useEffect, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  LuSearch,
  LuX,
  LuLoaderCircle,
  LuRotateCcw,
  LuPlus,
  LuLayers,
  LuFilePenLine,
  LuClock,
  LuCircleCheck,
  LuGlobe,
  LuArchive,
  LuList,
  LuLayoutGrid,
  LuPencil,
  LuExternalLink,
  LuCalendar,
  LuFolder,
  LuImage,
} from 'react-icons/lu';
import { PublishStatus, MediaType } from '@/generated/prisma';
import { deleteItem } from '@/app/admin/actions';
import { DeleteForm, StatusBadge } from '@/components/admin/ui';
import { MediaBadge } from '@/components/acervo/media-badge';
import { AdminRow, RowThumb } from '@/components/admin/admin-row';
import { ClientPagination } from '@/components/admin/client-pagination';
import { getMediaIcon } from '@/components/acervo/media-icons';
import {
  isImageMedia,
  getMediaThumbBadge,
  MEDIA_LABEL,
  getItemCoverUrl,
  filterNonDedicatedCoverFiles,
  detectVideoMimeType,
} from '@/lib/acervo';
import { parseMediaFraming } from '@/lib/media/framing';
import {
  newLabel,
  itemsOfArchive,
  withArticle,
  type Vocabulary,
} from '@/lib/brand/vocabulary';
import { GRAMMATICAL_GENDER } from '@/lib/brand/contract';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export const STATUS_TABS = [
  {
    key: '',
    label: 'Todos',
  },
  {
    key: PublishStatus.RASCUNHO,
    label: 'Rascunhos',
  },
  {
    key: PublishStatus.EM_REVISAO,
    label: 'Revisão',
  },
  {
    key: PublishStatus.APROVADO,
    label: 'Aprovados',
  },
  {
    key: PublishStatus.PUBLICADO,
    label: 'Publicados',
  },
] as const;

export const ITEM_STATUS_CONFIG = {
  [PublishStatus.RASCUNHO]: {
    label: 'Rascunhos',
    icon: LuFilePenLine,
    activeKpiClass: 'border-ink-muted ring-1 ring-ink-muted/20 bg-surface-2',
    textClass: 'text-ink-2',
    description: 'Aguardando edição',
  },
  [PublishStatus.EM_REVISAO]: {
    label: 'Em revisão',
    icon: LuClock,
    activeKpiClass: 'border-warning-ink ring-1 ring-warning-ink/20 bg-warning/10',
    textClass: 'text-warning-ink',
    description: 'Em análise editorial',
  },
  [PublishStatus.APROVADO]: {
    label: 'Aprovados',
    icon: LuCircleCheck,
    activeKpiClass: 'border-info-ink ring-1 ring-info-ink/20 bg-info/10',
    textClass: 'text-info-ink',
    description: 'Prontos para publicar',
  },
  [PublishStatus.PUBLICADO]: {
    label: 'Publicados',
    icon: LuGlobe,
    activeKpiClass: 'border-success-ink ring-1 ring-success-ink/20 bg-success/10',
    textClass: 'text-success-ink',
    description: 'Visíveis no acervo',
  },
} as const;

export type ItemStatusKey = keyof typeof ITEM_STATUS_CONFIG;

export interface ItemListItem {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description?: string | null;
  readonly type: MediaType;
  readonly status: PublishStatus;
  readonly embedUrl?: string | null;
  readonly createdAt?: Date | string;
  readonly updatedAt: Date | string;
  readonly collections: ReadonlyArray<{
    readonly collection: {
      readonly id: string;
      readonly title: string;
      readonly groupId?: string | null;
      readonly group?: { readonly id: string; readonly name: string } | null;
    };
  }>;
  readonly groups?: ReadonlyArray<{
    readonly group: { readonly id: string; readonly name: string };
  }>;
  readonly files: ReadonlyArray<{
    readonly thumbnailUrl?: string | null;
    readonly url: string;
    readonly mimeType?: string | null;
    readonly fileName?: string | null;
    readonly originalName?: string | null;
    readonly caption?: string | null;
  }>;
}

export interface ItemStats {
  readonly all: number;
  readonly rascunho: number;
  readonly emRevisao: number;
  readonly aprovado: number;
  readonly publicado: number;
  readonly arquivado?: number;
}

export interface CollectionOption {
  readonly id: string;
  readonly title: string;
  readonly groupId?: string | null;
}

export interface GroupOption {
  readonly id: string;
  readonly name: string;
}

export interface ItemsClientProps {
  readonly initialItems: ReadonlyArray<ItemListItem>;
  readonly total: number;
  readonly currentPage: number;
  readonly pageSize: number | 'all';
  readonly currentStatus?: string;
  readonly currentType?: string;
  readonly currentCollectionId?: string;
  readonly currentGroupId?: string;
  readonly currentSort?: string;
  readonly currentQuery?: string;
  readonly currentViewMode?: 'lista' | 'grade';
  readonly stats: ItemStats;
  readonly collections: ReadonlyArray<CollectionOption>;
  readonly groups: ReadonlyArray<GroupOption>;
  readonly vocabulary: Vocabulary;
}

export function ItemsClient({
  initialItems,
  total,
  currentPage,
  pageSize,
  currentStatus = '',
  currentType = '',
  currentCollectionId = '',
  currentGroupId = '',
  currentSort = 'recentes',
  currentQuery = '',
  currentViewMode = 'lista',
  stats,
  collections,
  groups,
  vocabulary,
}: ItemsClientProps): React.JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(currentQuery);
  const [viewMode, setViewMode] = useState<'lista' | 'grade'>(currentViewMode);
  const [isSearching, startSearchTransition] = useTransition();
  const isTypingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isTypingRef.current) {
      setSearchQuery(currentQuery);
    }
  }, [currentQuery]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const [prevCurrentViewMode, setPrevCurrentViewMode] = useState(currentViewMode);
  if (currentViewMode !== prevCurrentViewMode) {
    setPrevCurrentViewMode(currentViewMode);
    setViewMode(currentViewMode);
  }

  const updateFilters = (updates: Record<string, string | null>, replace = false) => {
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    // Ao alterar qualquer filtro que não seja estritamente 'pagina', volta para a pág. 1
    if (!('pagina' in updates)) {
      params.delete('pagina');
    }
    const qs = params.toString();
    const targetUrl = `/admin/itens${qs ? `?${qs}` : ''}`;
    if (replace && router.replace) {
      startSearchTransition(() => {
        router.replace(targetUrl, { scroll: false });
      });
    } else {
      router.push(targetUrl);
    }
  };

  const handleSearchChange = (val: string) => {
    isTypingRef.current = true;
    setSearchQuery(val);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const trimmed = val.trim();
      updateFilters({ q: trimmed.length > 0 ? trimmed : null }, true);
      isTypingRef.current = false;
    }, 200);
  };

  const handleSearchSubmit = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    isTypingRef.current = false;
    const trimmed = searchQuery.trim();
    updateFilters({ q: trimmed.length > 0 ? trimmed : null }, true);
  };

  const clearAllFilters = () => {
    isTypingRef.current = false;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setSearchQuery('');
    const params = new URLSearchParams();
    if (viewMode === 'grade') {
      params.set('modo', 'grade');
    }
    const qs = params.toString();
    router.push(`/admin/itens${qs ? `?${qs}` : ''}`);
  };

  const hasActiveFilters = Boolean(
    currentStatus ||
      currentType ||
      currentCollectionId ||
      currentGroupId ||
      (currentSort && currentSort !== 'recentes') ||
      currentQuery ||
      currentPage > 1 ||
      pageSize !== 24
  );

  const totalPages =
    pageSize === 'all' ? 1 : Math.max(1, Math.ceil(total / (typeof pageSize === 'number' ? pageSize : 24)));

  return (
    <div className="container-memo py-10 space-y-8">
      {/* 1. Header com Título Dinâmico, Subtítulo e Botão de Ação */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
            {itemsOfArchive(vocabulary)}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {total}{' '}
            {total === 1
              ? `${vocabulary.item.one.toLowerCase()} registrad${vocabulary.item.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'} no acervo`
              : `${vocabulary.item.many.toLowerCase()} registrad${vocabulary.item.gender === GRAMMATICAL_GENDER.FEMININE ? 'as' : 'os'} no acervo`}
          </p>
        </div>

        <Link
          href="/admin/itens/novo"
          className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg cursor-pointer"
        >
          <LuPlus size={16} />
          {newLabel(vocabulary.item)}
        </Link>
      </div>

      {/* 2. Toolbar Completa de Filtros, Busca e Modos de Exibição */}
      <div className="space-y-3 rounded-card border border-line-subtle bg-raised p-4 shadow-xs">
        {/* Linha Superior: Busca Textual + Status Tabs + Alternador de Visualização + Botão Limpar */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          {/* Campo de Busca */}
          <div className="relative flex-1 min-w-[240px] max-w-md">
            {isSearching ? (
              <LuLoaderCircle className="absolute left-3 top-1/2 -translate-y-1/2 size-4 animate-spin text-action pointer-events-none" />
            ) : (
              <LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-ink-muted pointer-events-none" />
            )}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearchSubmit();
                }
              }}
              placeholder="Buscar por título ou descrição..."
              className="w-full rounded-lg border border-line-subtle bg-surface pl-9 pr-8 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-action focus:outline-none focus:ring-1 focus:ring-action/20 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  isTypingRef.current = false;
                  if (debounceTimerRef.current) {
                    clearTimeout(debounceTimerRef.current);
                  }
                  setSearchQuery('');
                  updateFilters({ q: null }, true);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink p-0.5 cursor-pointer"
                title="Limpar busca"
              >
                <LuX size={14} />
              </button>
            )}
          </div>

          {/* Filtro de Status (100% padronizado) */}
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto pb-1 xl:pb-0">
            {STATUS_TABS.map(({ key, label }) => {
              const isActive = (currentStatus || '') === key;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => updateFilters({ status: key || null })}
                  className={cn(
                    'rounded-lg px-4 py-2 text-sm whitespace-nowrap transition-all cursor-pointer',
                    isActive
                      ? 'bg-[#232936] text-white font-semibold shadow-xs'
                      : 'text-ink-muted hover:text-ink hover:bg-surface-2 font-medium'
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 self-end xl:self-auto shrink-0">
            {/* Seletor de Modo de Exibição */}
            <div className="flex items-center rounded-lg border border-line-subtle bg-surface p-0.5">
              <button
                type="button"
                onClick={() => {
                  setViewMode('lista');
                  updateFilters({ modo: null });
                }}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  viewMode === 'lista'
                    ? 'bg-action text-on-action shadow-2xs'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-2'
                )}
                title="Visualização em Lista"
              >
                <LuList size={14} />
                <span className="hidden sm:inline">Lista</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('grade');
                  updateFilters({ modo: 'grade' });
                }}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  viewMode === 'grade'
                    ? 'bg-action text-on-action shadow-2xs'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-2'
                )}
                title="Visualização em Grade/Cards"
              >
                <LuLayoutGrid size={14} />
                <span className="hidden sm:inline">Grade</span>
              </button>
            </div>

            {/* Botão Limpar Filtros */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted hover:bg-surface-2 hover:text-ink transition-colors cursor-pointer"
                title="Limpar todos os filtros"
              >
                <LuRotateCcw size={12} />
                <span>Limpar</span>
              </button>
            )}
          </div>
        </div>

        {/* Linha Inferior: Selects de Filtros Dimensionais */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-line-subtle/50">

          {/* Select de Tipo de Mídia */}
          <Select
            value={currentType || 'ALL'}
            onValueChange={(val) => updateFilters({ type: val === 'ALL' ? null : val })}
          >
            <SelectTrigger className="w-full sm:w-[155px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
              <SelectValue placeholder="Todos os Tipos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os tipos</SelectItem>
              <SelectItem value={MediaType.DOCUMENTO}>
                {MEDIA_LABEL[MediaType.DOCUMENTO]}
              </SelectItem>
              <SelectItem value={MediaType.IMAGEM}>{MEDIA_LABEL[MediaType.IMAGEM]}</SelectItem>
              <SelectItem value={MediaType.LIVRO}>{MEDIA_LABEL[MediaType.LIVRO]}</SelectItem>
              <SelectItem value={MediaType.VIDEO}>{MEDIA_LABEL[MediaType.VIDEO]}</SelectItem>
              <SelectItem value={MediaType.AUDIO}>{MEDIA_LABEL[MediaType.AUDIO]}</SelectItem>
            </SelectContent>
          </Select>

          {/* Select de Coleção */}
          {collections.length > 0 && (
            <Select
              value={currentCollectionId || 'ALL'}
              onValueChange={(val) =>
                updateFilters({ collectionId: val === 'ALL' ? null : val })
              }
            >
              <SelectTrigger className="w-full sm:w-[185px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
                <SelectValue placeholder={`Todas as ${vocabulary.collection.many.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  Todas as {vocabulary.collection.many.toLowerCase()}
                </SelectItem>
                {collections.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Select de Grupo */}
          {groups.length > 0 && (
            <Select
              value={currentGroupId || 'ALL'}
              onValueChange={(val) => updateFilters({ groupId: val === 'ALL' ? null : val })}
            >
              <SelectTrigger className="w-full sm:w-[170px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
                <SelectValue placeholder={`Todos os ${vocabulary.group.many.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  Todos os {vocabulary.group.many.toLowerCase()}
                </SelectItem>
                {groups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Select de Ordenação */}
          <Select
            value={currentSort || 'recentes'}
            onValueChange={(val) => updateFilters({ sort: val === 'recentes' ? null : val })}
          >
            <SelectTrigger className="w-full sm:w-[160px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recentes">Mais recentes</SelectItem>
              <SelectItem value="antigos">Mais antigos</SelectItem>
              <SelectItem value="az">Título (A–Z)</SelectItem>
              <SelectItem value="za">Título (Z–A)</SelectItem>
            </SelectContent>
          </Select>

          {/* Select de Quantidade por Página */}
          <Select
            value={String(pageSize)}
            onValueChange={(val) =>
              updateFilters({
                itens: val === '24' ? null : val,
                pagina: null,
              })
            }
          >
            <SelectTrigger className="w-full sm:w-[140px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
              <SelectValue placeholder="Por página" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="12">12 por página</SelectItem>
              <SelectItem value="24">24 por página</SelectItem>
              <SelectItem value="48">48 por página</SelectItem>
              <SelectItem value="all">Todos os itens</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 4. Listagem ou Grade de Itens */}
      {initialItems.length === 0 ? (
        <div className="overflow-hidden rounded-card border border-dashed border-line bg-raised p-6 sm:p-16 text-center flex flex-col items-center shadow-xs">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-ink-muted mb-3">
            <LuLayers size={24} />
          </div>
          <p className="font-semibold text-ink">
            {`Nenhum${vocabulary.item.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : ''} ${vocabulary.item.one.toLowerCase()} encontrad${vocabulary.item.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'}`}
          </p>
          <p className="mt-1 text-xs text-ink-muted max-w-md">
            {hasActiveFilters
              ? 'Tente remover ou ajustar os filtros aplicados para localizar os registros desejados.'
              : `Nenhum${vocabulary.item.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : ''} ${vocabulary.item.one.toLowerCase()} cadastrad${vocabulary.item.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'} no momento. Clique no botão acima para adicionar.`}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-2 cursor-pointer shadow-2xs"
            >
              <LuRotateCcw size={12} />
              Limpar filtros
            </button>
          )}
        </div>
      ) : viewMode === 'grade' ? (
        /* Visualização em Grade (Cards Editoriais) */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {initialItems.map((item) => {
            const coverUrl =
              getItemCoverUrl({
                embedUrl: item.embedUrl,
                files: [...item.files],
              }) ?? null;
            const contentFiles = filterNonDedicatedCoverFiles(item);
            const badgeFiles = [
              ...(item.embedUrl
                ? [
                    {
                      url: item.embedUrl,
                      mimeType: detectVideoMimeType(item.embedUrl),
                      fileName: 'video-principal',
                    },
                  ]
                : []),
              ...contentFiles,
            ];
            const { cleanUrl, style: framingStyle } = parseMediaFraming(coverUrl);
            const MediaIcon = getMediaIcon(item.type);
            const directGroup = item.groups?.[0]?.group.name;
            const collectionTitle =
              item.collections[0]?.collection.title ??
              (directGroup ? directGroup : `Sem ${vocabulary.collection.one.toLowerCase()}`);
            const groupName = item.collections[0]?.collection.group?.name ?? (item.collections[0] ? directGroup : undefined);

            return (
              <div
                key={item.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-card border border-line-subtle bg-raised shadow-xs hover:border-line hover:shadow-md transition-all"
              >
                <div>
                  {/* Capa com Enquadramento e Selos Sobrepostos */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-sunken">
                    {coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cleanUrl || coverUrl}
                        alt={item.title}
                        style={framingStyle}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="size-full transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-surface-2 text-line-strong">
                        <MediaIcon size={32} />
                      </div>
                    )}

                    {/* Selos de Status e Mídia */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                      <StatusBadge status={item.status} />
                      <MediaBadge type={item.type} files={badgeFiles} />
                    </div>
                  </div>

                  {/* Detalhes Textuais */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-2xs font-semibold text-ink-muted uppercase tracking-wider truncate">
                      <LuFolder size={12} className="shrink-0 text-action" />
                      <span className="truncate">{collectionTitle}</span>
                      {groupName && (
                        <>
                          <span className="text-line-strong">•</span>
                          <span className="truncate">{groupName}</span>
                        </>
                      )}
                    </div>

                    <h3 className="line-clamp-2 text-sm sm:text-base font-bold text-ink leading-snug group-hover:text-action transition-colors">
                      <Link
                        href={`/admin/itens/${item.id}`}
                        className="focus:outline-none before:absolute before:inset-0"
                      >
                        {item.title}
                      </Link>
                    </h3>

                    {item.description && (
                      <p className="line-clamp-2 text-xs text-ink-muted leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Rodapé com Data e Ações */}
                <div className="relative z-10 flex items-center justify-between border-t border-line-subtle p-3.5 pt-3 text-xs text-ink-muted bg-surface/50">
                  <span className="inline-flex items-center gap-1 text-2xs font-medium">
                    <LuCalendar size={12} className="opacity-70" />
                    {new Date(item.createdAt || item.updatedAt).toLocaleDateString('pt-BR')}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/admin/itens/${item.id}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink shadow-2xs cursor-pointer"
                      title="Editar item"
                    >
                      <LuPencil size={13} />
                      <span className="hidden sm:inline">Editar</span>
                    </Link>

                    {item.status === PublishStatus.PUBLICADO && (
                      <Link
                        href={`/item/${item.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-link/10 hover:text-link shadow-2xs cursor-pointer"
                        title="Ver no acervo público"
                      >
                        <LuExternalLink size={13} />
                      </Link>
                    )}

                    <DeleteForm
                      action={deleteItem}
                      id={item.id}
                      itemName={withArticle(vocabulary.item, item.title)}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Visualização em Lista (AdminRow Aprimorada) */
        <div className="flex flex-col gap-3">
          {initialItems.map((item) => {
            const coverUrl =
              getItemCoverUrl({
                embedUrl: item.embedUrl,
                files: [...item.files],
              }) ?? null;
            const contentFiles = filterNonDedicatedCoverFiles(item);
            const badgeFiles = [
              ...(item.embedUrl
                ? [
                    {
                      url: item.embedUrl,
                      mimeType: detectVideoMimeType(item.embedUrl),
                      fileName: 'video-principal',
                    },
                  ]
                : []),
              ...contentFiles,
            ];
            const primaryContentFile = contentFiles[0];
            const MediaIcon = getMediaIcon(item.type);
            const directGroup = item.groups?.[0]?.group.name;
            const collectionTitle =
              item.collections[0]?.collection.title ??
              (directGroup ? directGroup : `Sem ${vocabulary.collection.one.toLowerCase()}`);
            const groupName = item.collections[0]?.collection.group?.name ?? (item.collections[0] ? directGroup : undefined);
            const subtitle = groupName ? `${collectionTitle} • ${groupName}` : collectionTitle;

            return (
              <AdminRow
                key={item.id}
                href={`/admin/itens/${item.id}`}
                title={item.title}
                subtitle={subtitle}
                badges={
                  <>
                    <StatusBadge status={item.status} />
                    <MediaBadge type={item.type} files={badgeFiles} />
                  </>
                }
                thumb={
                  <RowThumb
                    url={coverUrl}
                    fallback={
                      item.embedUrl ? (
                        <MediaIcon size={16} />
                      ) : primaryContentFile ? (
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          {getMediaThumbBadge(primaryContentFile.mimeType, primaryContentFile.url)}
                        </span>
                      ) : (
                        <LuImage size={16} />
                      )
                    }
                  />
                }
                meta={new Date(item.createdAt || item.updatedAt).toLocaleDateString('pt-BR')}
                actions={
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/itens/${item.id}`}
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink shadow-2xs cursor-pointer"
                    >
                      <LuPencil size={13} />
                      <span className="hidden lg:inline">Editar</span>
                    </Link>
                    {item.status === PublishStatus.PUBLICADO && (
                      <Link
                        href={`/item/${item.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-link/10 hover:text-link shadow-2xs cursor-pointer"
                        title="Ver no acervo público"
                      >
                        <LuExternalLink size={13} />
                        <span className="hidden lg:inline">Ver</span>
                      </Link>
                    )}
                    <DeleteForm
                      action={deleteItem}
                      id={item.id}
                      itemName={withArticle(vocabulary.item, item.title)}
                    />
                  </div>
                }
              />
            );
          })}
        </div>
      )}

      {/* 5. Paginação Profissional Integrada */}
      {total > 0 && (
        <ClientPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={total}
          pageSize={pageSize}
          pageSizeOptions={[12, 24, 48, 'all']}
          onPageChange={(page) =>
            updateFilters({ pagina: page > 1 ? String(page) : null })
          }
          onPageSizeChange={(size) =>
            updateFilters({
              itens: size === 24 ? null : String(size),
              pagina: null,
            })
          }
          itemLabelSingular={vocabulary.item.one.toLowerCase()}
          itemLabelPlural={vocabulary.item.many.toLowerCase()}
        />
      )}
    </div>
  );
}
