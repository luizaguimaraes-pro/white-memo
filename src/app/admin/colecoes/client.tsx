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
  LuFolder,
} from 'react-icons/lu';
import { PublishStatus, CollectionKind } from '@/generated/prisma';
import { deleteCollection } from '@/app/admin/actions';
import { DeleteForm, StatusBadge } from '@/components/admin/ui';
import { AdminRow, FeaturedBadge, RowThumb } from '@/components/admin/admin-row';
import { ClientPagination } from '@/components/admin/client-pagination';
import { ReorderButton } from '@/components/admin/reorder-button';
import { getCollectionsForReorder, reorderCollections } from '@/app/admin/actions';
import { parseMediaFraming } from '@/lib/media/framing';
import { stripHtml } from '@/lib/utils/strings';
import {
  newLabel,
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

export const COLLECTION_STATUS_CONFIG = {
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

export type CollectionStatusKey = keyof typeof COLLECTION_STATUS_CONFIG;

export interface CollectionListItem {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description?: string | null;
  readonly coverUrl?: string | null;
  readonly eyebrow?: string | null;
  readonly featured: boolean;
  readonly kind: CollectionKind;
  readonly status: PublishStatus;
  readonly position: number;
  readonly updatedAt: Date | string;
  readonly group?: { readonly id: string; readonly name: string } | null;
  readonly _count: { readonly items: number };
}

export interface CollectionStats {
  readonly all: number;
  readonly rascunho: number;
  readonly emRevisao: number;
  readonly aprovado: number;
  readonly publicado: number;
  readonly arquivado?: number;
}

export interface GroupOption {
  readonly id: string;
  readonly name: string;
}

export interface CollectionsClientProps {
  readonly initialCollections: ReadonlyArray<CollectionListItem>;
  readonly total: number;
  readonly currentPage: number;
  readonly pageSize: number | 'all';
  readonly currentStatus?: string;
  readonly currentGroupId?: string;
  readonly currentFeatured?: string;
  readonly currentKind?: string;
  readonly currentSort?: string;
  readonly currentQuery?: string;
  readonly currentViewMode?: 'lista' | 'grade';
  readonly stats: CollectionStats;
  readonly groups: ReadonlyArray<GroupOption>;
  readonly vocabulary: Vocabulary;
}

export function CollectionsClient({
  initialCollections,
  total,
  currentPage,
  pageSize,
  currentStatus = '',
  currentGroupId = '',
  currentFeatured = '',
  currentKind = '',
  currentSort = 'posicao',
  currentQuery = '',
  currentViewMode = 'lista',
  stats,
  groups,
  vocabulary,
}: CollectionsClientProps): React.JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(currentQuery);
  const [viewMode, setViewMode] = useState<'lista' | 'grade'>(currentViewMode);
  const [isSearching, startSearchTransition] = useTransition();
  const isTypingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const savedParam = searchParams?.get('salvo');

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

  useEffect(() => {
    setViewMode(currentViewMode);
  }, [currentViewMode]);

  const updateFilters = (updates: Record<string, string | null>, replace = false) => {
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    if (!('pagina' in updates)) {
      params.delete('pagina');
    }
    const qs = params.toString();
    const targetUrl = `/admin/colecoes${qs ? `?${qs}` : ''}`;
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
    router.push(`/admin/colecoes${qs ? `?${qs}` : ''}`);
  };

  const hasActiveFilters = Boolean(
    currentStatus ||
      currentGroupId ||
      currentFeatured ||
      currentKind ||
      (currentSort && currentSort !== 'posicao') ||
      currentQuery ||
      currentPage > 1 ||
      pageSize !== 24
  );

  const totalPages =
    pageSize === 'all'
      ? 1
      : Math.max(1, Math.ceil(total / (typeof pageSize === 'number' ? pageSize : 24)));

  return (
    <div className="container-memo py-10 space-y-8">
      {savedParam && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-2xs animate-in fade-in duration-200"
        >
          <span className="inline-block size-2 rounded-full bg-emerald-500" />
          <span>{vocabulary.collection.one} salva com sucesso!</span>
        </div>
      )}

      {/* 1. Header com Título, Subtítulo, Reordenar e Novo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
            {vocabulary.collection.many}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {total}{' '}
            {total === 1
              ? `${vocabulary.collection.one.toLowerCase()} registrad${vocabulary.collection.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'}`
              : `${vocabulary.collection.many.toLowerCase()} registrad${vocabulary.collection.gender === GRAMMATICAL_GENDER.FEMININE ? 'as' : 'os'}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ReorderButton
            label={vocabulary.collection.many.toLowerCase()}
            fetchItems={getCollectionsForReorder}
            onSave={reorderCollections}
          />
          <Link
            href="/admin/colecoes/nova"
            className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg cursor-pointer"
          >
            <LuPlus size={16} />
            {newLabel(vocabulary.collection)}
          </Link>
        </div>
      </div>

      {/* 2. KPI Summary Cards com Contadores em Tempo Real */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 sm:gap-4">
        {/* Card Total / Todos */}
        <button
          type="button"
          onClick={() => updateFilters({ status: null })}
          className={cn(
            'flex flex-col justify-between rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer',
            !currentStatus
              ? 'border-action ring-1 ring-action/20 bg-action/5'
              : 'border-line-subtle'
          )}
        >
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-semibold uppercase tracking-wider">Total</span>
            <LuLayers size={16} className="text-action" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">{stats.all}</p>
          <span className="mt-0.5 text-xs text-ink-muted">
            Todas as {vocabulary.collection.many.toLowerCase()}
          </span>
        </button>

        {/* Cards por Status */}
        {(Object.keys(COLLECTION_STATUS_CONFIG) as CollectionStatusKey[]).map((st) => {
          const cfg = COLLECTION_STATUS_CONFIG[st];
          const Icon = cfg.icon;
          const count =
            st === PublishStatus.RASCUNHO
              ? stats.rascunho
              : st === PublishStatus.EM_REVISAO
              ? stats.emRevisao
              : st === PublishStatus.APROVADO
              ? stats.aprovado
              : stats.publicado;
          const isActive = currentStatus === st;

          return (
            <button
              key={st}
              type="button"
              onClick={() => updateFilters({ status: isActive ? null : st })}
              className={cn(
                'flex flex-col justify-between rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer',
                isActive ? cfg.activeKpiClass : 'border-line-subtle'
              )}
            >
              <div className={cn('flex items-center justify-between', cfg.textClass)}>
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {cfg.label}
                </span>
                <Icon size={16} />
              </div>
              <p className={cn('mt-2 text-2xl font-extrabold', cfg.textClass)}>{count}</p>
              <span className="mt-0.5 text-xs text-ink-muted">{cfg.description}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Toolbar Completa de Filtros, Busca e Modos de Exibição */}
      <div className="space-y-3 rounded-card border border-line-subtle bg-raised p-4 shadow-xs">
        {/* Linha Superior: Busca Textual + Alternador de Visualização + Botão Limpar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Campo de Busca */}
          <div className="relative w-full sm:w-auto sm:flex-1 sm:min-w-[240px] max-w-lg">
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
              placeholder="Informe o título ou termo para buscar"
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

          <div className="flex items-center gap-2">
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
          {/* Select de Status */}
          <Select
            value={currentStatus || 'ALL'}
            onValueChange={(val) => updateFilters({ status: val === 'ALL' ? null : val })}
          >
            <SelectTrigger className="w-full sm:w-[160px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
              <SelectValue placeholder="Todos os Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os status</SelectItem>
              <SelectItem value={PublishStatus.RASCUNHO}>Rascunhos</SelectItem>
              <SelectItem value={PublishStatus.EM_REVISAO}>Em revisão</SelectItem>
              <SelectItem value={PublishStatus.APROVADO}>Aprovados</SelectItem>
              <SelectItem value={PublishStatus.PUBLICADO}>Publicados</SelectItem>
            </SelectContent>
          </Select>

          {/* Select de Grupo */}
          {groups.length > 0 && (
            <Select
              value={currentGroupId || 'ALL'}
              onValueChange={(val) => updateFilters({ groupId: val === 'ALL' ? null : val })}
            >
              <SelectTrigger className="w-full sm:w-[185px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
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

          {/* Select de Destaque */}
          <Select
            value={currentFeatured || 'ALL'}
            onValueChange={(val) => updateFilters({ featured: val === 'ALL' ? null : val })}
          >
            <SelectTrigger className="w-full sm:w-[155px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
              <SelectValue placeholder="Destaque" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os destaques</SelectItem>
              <SelectItem value="true">Apenas destaques</SelectItem>
              <SelectItem value="false">Sem destaque</SelectItem>
            </SelectContent>
          </Select>

          {/* Select de Natureza (Kind) */}
          <Select
            value={currentKind || 'ALL'}
            onValueChange={(val) => updateFilters({ kind: val === 'ALL' ? null : val })}
          >
            <SelectTrigger className="w-full sm:w-[160px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
              <SelectValue placeholder="Natureza" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todas as naturezas</SelectItem>
              <SelectItem value={CollectionKind.PADRAO}>Padrão</SelectItem>
              <SelectItem value={CollectionKind.PERSONALIDADE}>Personalidade</SelectItem>
            </SelectContent>
          </Select>

          {/* Select de Ordenação */}
          <Select
            value={currentSort || 'posicao'}
            onValueChange={(val) => updateFilters({ sort: val === 'posicao' ? null : val })}
          >
            <SelectTrigger className="w-full sm:w-[175px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="posicao">Ordem do catálogo</SelectItem>
              <SelectItem value="recentes">Mais recentes</SelectItem>
              <SelectItem value="antigos">Mais antigas</SelectItem>
              <SelectItem value="az">Título (A–Z)</SelectItem>
              <SelectItem value="za">Título (Z–A)</SelectItem>
              <SelectItem value="itens">Mais itens</SelectItem>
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
              <SelectItem value="all">Todas as coleções</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 4. Listagem ou Grade de Coleções */}
      {initialCollections.length === 0 ? (
        <div className="overflow-hidden rounded-card border border-dashed border-line bg-raised p-16 text-center flex flex-col items-center shadow-xs">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-ink-muted mb-3">
            <LuFolder size={24} />
          </div>
          <p className="font-semibold text-ink">
            {`Nenhum${vocabulary.collection.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : ''} ${vocabulary.collection.one.toLowerCase()} encontrad${vocabulary.collection.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'}`}
          </p>
          <p className="mt-1 text-xs text-ink-muted max-w-md">
            {hasActiveFilters
              ? 'Tente remover ou ajustar os filtros aplicados para localizar os registros desejados.'
              : `Nenhum${vocabulary.collection.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : ''} ${vocabulary.collection.one.toLowerCase()} cadastrad${vocabulary.collection.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'} no momento. Clique no botão acima para adicionar.`}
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
          {initialCollections.map((collection) => {
            const { cleanUrl, style: framingStyle } = parseMediaFraming(collection.coverUrl);
            const groupName = collection.group?.name;
            const itemsCount = collection._count.items;

            return (
              <div
                key={collection.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-card border border-line-subtle bg-raised shadow-xs hover:border-line hover:shadow-md transition-all"
              >
                <div>
                  {/* Capa com Enquadramento e Selos Sobrepostos */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-sunken">
                    {collection.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cleanUrl || collection.coverUrl}
                        alt={collection.title}
                        style={framingStyle}
                        className="size-full transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-surface-2 text-line-strong">
                        <LuFolder size={32} />
                      </div>
                    )}

                    {/* Selos de Status e Destaque */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                      <StatusBadge status={collection.status} />
                      {collection.featured && <FeaturedBadge />}
                    </div>
                  </div>

                  {/* Detalhes Textuais */}
                  <div className="p-4 space-y-2">
                    {groupName && (
                      <div className="flex items-center gap-1.5 text-2xs font-semibold text-ink-muted uppercase tracking-wider truncate">
                        <span className="truncate">{groupName}</span>
                      </div>
                    )}

                    <h3 className="line-clamp-2 text-sm sm:text-base font-bold text-ink leading-snug group-hover:text-action transition-colors">
                      <Link
                        href={`/admin/colecoes/${collection.id}`}
                        className="focus:outline-none before:absolute before:inset-0"
                      >
                        {collection.title}
                      </Link>
                    </h3>

                    {collection.description && (
                      <p className="line-clamp-2 text-xs text-ink-muted leading-relaxed">
                        {stripHtml(collection.description)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Rodapé com Quantidade de Itens e Ações */}
                <div className="relative z-10 flex items-center justify-between border-t border-line-subtle p-3.5 pt-3 text-xs text-ink-muted bg-surface/50">
                  <span className="text-2xs font-semibold text-ink">
                    {itemsCount}{' '}
                    {(itemsCount === 1 ? vocabulary.item.one : vocabulary.item.many).toLowerCase()}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/admin/colecoes/${collection.id}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink shadow-2xs cursor-pointer"
                      title="Editar coleção"
                    >
                      <LuPencil size={13} />
                      <span className="hidden sm:inline">Editar</span>
                    </Link>

                    {collection.status === PublishStatus.PUBLICADO && (
                      <Link
                        href={`/c/${collection.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-link/10 hover:text-link shadow-2xs cursor-pointer"
                        title="Ver no acervo público"
                      >
                        <LuExternalLink size={13} />
                      </Link>
                    )}

                    <DeleteForm
                      action={deleteCollection}
                      id={collection.id}
                      itemName={withArticle(vocabulary.collection, collection.title)}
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
          {initialCollections.map((collection) => {
            const subtitle = collection.group?.name ?? `Sem ${vocabulary.group.one.toLowerCase()}`;
            const itemsCount = collection._count.items;

            return (
              <AdminRow
                key={collection.id}
                href={`/admin/colecoes/${collection.id}`}
                title={collection.title}
                subtitle={subtitle}
                badges={
                  <>
                    <StatusBadge status={collection.status} />
                    {collection.featured && <FeaturedBadge />}
                  </>
                }
                thumb={
                  <RowThumb
                    url={collection.coverUrl}
                    fallback={<LuFolder size={16} />}
                  />
                }
                meta={`${itemsCount} ${(itemsCount === 1 ? vocabulary.item.one : vocabulary.item.many).toLowerCase()}`}
                actions={
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/colecoes/${collection.id}`}
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink shadow-2xs cursor-pointer"
                    >
                      <LuPencil size={13} />
                      <span className="hidden lg:inline">Editar</span>
                    </Link>
                    {collection.status === PublishStatus.PUBLICADO && (
                      <Link
                        href={`/c/${collection.slug}`}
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
                      action={deleteCollection}
                      id={collection.id}
                      itemName={withArticle(vocabulary.collection, collection.title)}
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
          itemLabelSingular={vocabulary.collection.one.toLowerCase()}
          itemLabelPlural={vocabulary.collection.many.toLowerCase()}
        />
      )}
    </div>
  );
}
