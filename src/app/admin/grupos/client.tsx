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
  LuSparkles,
  LuFolderCheck,
  LuFolderX,
  LuList,
  LuLayoutGrid,
  LuPencil,
  LuExternalLink,
} from 'react-icons/lu';
import { deleteGroup } from '@/app/admin/actions';
import { DeleteForm } from '@/components/admin/ui';
import { AdminRow, FeaturedBadge, RowThumb } from '@/components/admin/admin-row';
import { ClientPagination } from '@/components/admin/client-pagination';
import { ReorderButton } from '@/components/admin/reorder-button';
import { getGroupsForReorder, reorderGroups } from '@/app/admin/actions';
import { parseMediaFraming } from '@/lib/media/framing';
import { newLabel, withArticle, type Vocabulary } from '@/lib/brand/vocabulary';
import { GRAMMATICAL_GENDER } from '@/lib/brand/contract';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface GroupListItem {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description?: string | null;
  readonly coverUrl?: string | null;
  readonly eyebrow?: string | null;
  readonly position: number;
  readonly featured: boolean;
  readonly updatedAt: Date | string;
  readonly parent?: { readonly name: string; readonly slug: string } | null;
  readonly _count: {
    readonly collections: number;
    readonly items?: number;
    readonly children?: number;
  };
}

export interface GroupStats {
  readonly all: number;
  readonly featured: number;
  readonly notFeatured: number;
  readonly withCollections: number;
  readonly empty: number;
}

export interface GroupsClientProps {
  readonly initialGroups: ReadonlyArray<GroupListItem>;
  readonly total: number;
  readonly currentPage: number;
  readonly pageSize: number | 'all';
  readonly currentFeatured?: string;
  readonly currentHasCollections?: string;
  readonly currentSort?: string;
  readonly currentQuery?: string;
  readonly currentViewMode?: 'lista' | 'grade';
  readonly stats: GroupStats;
  readonly vocabulary: Vocabulary;
}

export function GroupsClient({
  initialGroups,
  total,
  currentPage,
  pageSize,
  currentFeatured = '',
  currentHasCollections = '',
  currentSort = 'posicao',
  currentQuery = '',
  currentViewMode = 'lista',
  stats,
  vocabulary,
}: GroupsClientProps): React.JSX.Element {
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
    const targetUrl = `/admin/grupos${qs ? `?${qs}` : ''}`;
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
    router.push(`/admin/grupos${qs ? `?${qs}` : ''}`);
  };

  const hasActiveFilters = Boolean(
    currentFeatured ||
      currentHasCollections ||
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
          <span>{vocabulary.group.one} salvo com sucesso!</span>
        </div>
      )}

      {/* 1. Header com Título, Subtítulo, Reordenar e Novo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
            {vocabulary.group.many}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {total}{' '}
            {total === 1
              ? `${vocabulary.group.one.toLowerCase()} registrad${vocabulary.group.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'}`
              : `${vocabulary.group.many.toLowerCase()} registrad${vocabulary.group.gender === GRAMMATICAL_GENDER.FEMININE ? 'as' : 'os'}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ReorderButton
            label={vocabulary.group.many.toLowerCase()}
            fetchItems={getGroupsForReorder}
            onSave={reorderGroups}
          />
          <Link
            href="/admin/grupos/novo"
            className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg cursor-pointer"
          >
            <LuPlus size={16} />
            {newLabel(vocabulary.group)}
          </Link>
        </div>
      </div>

      {/* 2. KPI Summary Cards com Contadores em Tempo Real */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 sm:gap-4">
        {/* Card Total / Todos */}
        <button
          type="button"
          onClick={() => updateFilters({ featured: null, hasCollections: null })}
          className={cn(
            'flex flex-col justify-between rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer',
            !currentFeatured && !currentHasCollections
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
            Todos os {vocabulary.group.many.toLowerCase()}
          </span>
        </button>

        {/* Card Em Destaque */}
        <button
          type="button"
          onClick={() =>
            updateFilters({
              featured: currentFeatured === 'true' ? null : 'true',
            })
          }
          className={cn(
            'flex flex-col justify-between rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer',
            currentFeatured === 'true'
              ? 'border-brand ring-1 ring-brand/20 bg-brand-soft/20'
              : 'border-line-subtle'
          )}
        >
          <div className="flex items-center justify-between text-link">
            <span className="text-xs font-semibold uppercase tracking-wider">Destaque</span>
            <LuSparkles size={16} />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">{stats.featured}</p>
          <span className="mt-0.5 text-xs text-ink-muted">Com selo de destaque</span>
        </button>

        {/* Card Padrão (Sem Destaque) */}
        <button
          type="button"
          onClick={() =>
            updateFilters({
              featured: currentFeatured === 'false' ? null : 'false',
            })
          }
          className={cn(
            'flex flex-col justify-between rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer',
            currentFeatured === 'false'
              ? 'border-line-strong ring-1 ring-line-strong/20 bg-surface-2'
              : 'border-line-subtle'
          )}
        >
          <div className="flex items-center justify-between text-ink-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Padrão</span>
            <LuLayers size={16} />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">{stats.notFeatured}</p>
          <span className="mt-0.5 text-xs text-ink-muted">Sem destaque ativo</span>
        </button>

        {/* Card Com Coleções */}
        <button
          type="button"
          onClick={() =>
            updateFilters({
              hasCollections: currentHasCollections === 'true' ? null : 'true',
            })
          }
          className={cn(
            'flex flex-col justify-between rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer',
            currentHasCollections === 'true'
              ? 'border-success-ink ring-1 ring-success-ink/20 bg-success/10'
              : 'border-line-subtle'
          )}
        >
          <div className="flex items-center justify-between text-success-ink">
            <span className="text-xs font-semibold uppercase tracking-wider">Ativos</span>
            <LuFolderCheck size={16} />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-success-ink">
            {stats.withCollections}
          </p>
          <span className="mt-0.5 text-xs text-ink-muted">Com coleções vinculadas</span>
        </button>

        {/* Card Sem Coleções */}
        <button
          type="button"
          onClick={() =>
            updateFilters({
              hasCollections: currentHasCollections === 'false' ? null : 'false',
            })
          }
          className={cn(
            'flex flex-col justify-between rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer',
            currentHasCollections === 'false'
              ? 'border-warning-ink ring-1 ring-warning-ink/20 bg-warning/10'
              : 'border-line-subtle'
          )}
        >
          <div className="flex items-center justify-between text-warning-ink">
            <span className="text-xs font-semibold uppercase tracking-wider">Vazios</span>
            <LuFolderX size={16} />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-warning-ink">{stats.empty}</p>
          <span className="mt-0.5 text-xs text-ink-muted">Aguardando coleções</span>
        </button>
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
              placeholder="Informe o nome ou termo para filtrar"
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
          {/* Select de Destaque */}
          <Select
            value={currentFeatured || 'ALL'}
            onValueChange={(val) =>
              updateFilters({ featured: val === 'ALL' ? null : val })
            }
          >
            <SelectTrigger className="w-full sm:w-[160px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
              <SelectValue placeholder="Destaque" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os destaques</SelectItem>
              <SelectItem value="true">Apenas em destaque</SelectItem>
              <SelectItem value="false">Sem destaque</SelectItem>
            </SelectContent>
          </Select>

          {/* Select de Acervo / Coleções Vinculadas */}
          <Select
            value={currentHasCollections || 'ALL'}
            onValueChange={(val) =>
              updateFilters({ hasCollections: val === 'ALL' ? null : val })
            }
          >
            <SelectTrigger className="w-full sm:w-[180px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
              <SelectValue placeholder="Coleções vinculadas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todas as coleções</SelectItem>
              <SelectItem value="true">Com coleções vinculadas</SelectItem>
              <SelectItem value="false">Sem coleções (vazios)</SelectItem>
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
              <SelectItem value="antigos">Mais antigos</SelectItem>
              <SelectItem value="az">Nome (A–Z)</SelectItem>
              <SelectItem value="za">Nome (Z–A)</SelectItem>
              <SelectItem value="colecoes">Mais coleções</SelectItem>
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
              <SelectItem value="all">Todos os grupos</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 4. Listagem ou Grade de Grupos */}
      {initialGroups.length === 0 ? (
        <div className="overflow-hidden rounded-card border border-dashed border-line bg-raised p-16 text-center flex flex-col items-center shadow-xs">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-ink-muted mb-3">
            <LuLayers size={24} />
          </div>
          <p className="font-semibold text-ink">
            {`Nenhum${vocabulary.group.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : ''} ${vocabulary.group.one.toLowerCase()} encontrad${vocabulary.group.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'}`}
          </p>
          <p className="mt-1 text-xs text-ink-muted max-w-md">
            {hasActiveFilters
              ? 'Tente remover ou ajustar os filtros aplicados para localizar os registros desejados.'
              : `Nenhum${vocabulary.group.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : ''} ${vocabulary.group.one.toLowerCase()} cadastrad${vocabulary.group.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'} no momento. Clique no botão acima para adicionar.`}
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
          {initialGroups.map((group) => {
            const { cleanUrl, style: framingStyle } = parseMediaFraming(group.coverUrl);
            const collectionsCount = group._count.collections;
            const itemsCount = group._count.items ?? 0;
            const childrenCount = group._count.children ?? 0;

            const countParts: string[] = [];
            if (childrenCount > 0) {
              countParts.push(`${childrenCount} ${childrenCount === 1 ? 'subagrupamento' : 'subagrupamentos'}`);
            }
            if (collectionsCount > 0) {
              countParts.push(`${collectionsCount} ${collectionsCount === 1 ? vocabulary.collection.one : vocabulary.collection.many}`);
            }
            if (itemsCount > 0) {
              countParts.push(`${itemsCount} ${itemsCount === 1 ? 'acervo' : 'acervos'}`);
            }
            const countsLabel = countParts.length > 0 ? countParts.join(' · ') : `0 ${vocabulary.collection.many.toLowerCase()}`;

            return (
              <div
                key={group.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-card border border-line-subtle bg-raised shadow-xs hover:border-line hover:shadow-md transition-all"
              >
                <div>
                  {/* Capa com Enquadramento e Selos Sobrepostos */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-sunken">
                    {group.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cleanUrl || group.coverUrl}
                        alt={group.name}
                        style={framingStyle}
                        className="size-full transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-surface-2 text-line-strong">
                        <LuLayers size={32} />
                      </div>
                    )}

                    {/* Selos de Posição e Destaque */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                      <span className="flex size-6 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-page shadow-sm">
                        {group.position}
                      </span>
                      {group.featured && <FeaturedBadge />}
                    </div>
                  </div>

                  {/* Detalhes Textuais */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-2xs font-mono text-ink-muted truncate">
                        /g/{group.slug}
                      </p>
                      {group.parent && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-action/10 text-action truncate" title={`Subagrupamento de ${group.parent.name}`}>
                          {group.parent.name}
                        </span>
                      )}
                    </div>

                    <h3 className="line-clamp-2 text-sm sm:text-base font-bold text-ink leading-snug group-hover:text-action transition-colors">
                      <Link
                        href={`/admin/grupos/${group.id}`}
                        className="focus:outline-none before:absolute before:inset-0"
                      >
                        {group.name}
                      </Link>
                    </h3>

                    {group.description && (
                      <p className="line-clamp-2 text-xs text-ink-muted leading-relaxed">
                        {group.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Rodapé com Quantidade de Coleções e Ações */}
                <div className="relative z-10 flex items-center justify-between border-t border-line-subtle p-3.5 pt-3 text-xs text-ink-muted bg-surface/50">
                  <span className="text-2xs font-semibold text-ink">
                    {countsLabel}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/admin/grupos/${group.id}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink shadow-2xs cursor-pointer"
                      title="Editar grupo"
                    >
                      <LuPencil size={13} />
                      <span className="hidden sm:inline">Editar</span>
                    </Link>

                    <Link
                      href={`/g/${group.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-link/10 hover:text-link shadow-2xs cursor-pointer"
                      title="Ver página pública do grupo"
                    >
                      <LuExternalLink size={13} />
                    </Link>

                    <DeleteForm
                      action={deleteGroup}
                      id={group.id}
                      itemName={withArticle(vocabulary.group, group.name)}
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
          {initialGroups.map((group) => {
            const collectionsCount = group._count.collections;
            const itemsCount = group._count.items ?? 0;
            const childrenCount = group._count.children ?? 0;

            const countParts: string[] = [];
            if (childrenCount > 0) {
              countParts.push(`${childrenCount} ${childrenCount === 1 ? 'subagrupamento' : 'subagrupamentos'}`);
            }
            if (collectionsCount > 0) {
              countParts.push(`${collectionsCount} ${collectionsCount === 1 ? vocabulary.collection.one : vocabulary.collection.many}`);
            }
            if (itemsCount > 0) {
              countParts.push(`${itemsCount} ${itemsCount === 1 ? 'acervo' : 'acervos'}`);
            }
            const countsLabel = countParts.length > 0 ? countParts.join(' · ') : `0 ${vocabulary.collection.many.toLowerCase()}`;

            return (
              <AdminRow
                key={group.id}
                href={`/admin/grupos/${group.id}`}
                title={group.name}
                subtitle={group.parent ? `/g/${group.slug} · Subagrupamento de ${group.parent.name}` : `/g/${group.slug}`}
                badges={
                  <>
                    <span className="flex size-6 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-page shadow-sm">
                      {group.position}
                    </span>
                    {group.featured && <FeaturedBadge />}
                  </>
                }
                thumb={
                  <RowThumb
                    url={group.coverUrl}
                    fallback={<LuLayers size={16} />}
                  />
                }
                meta={countsLabel}
                actions={
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/grupos/${group.id}`}
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink shadow-2xs cursor-pointer"
                    >
                      <LuPencil size={13} />
                      <span className="hidden lg:inline">Editar</span>
                    </Link>
                    <Link
                      href={`/g/${group.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-link/10 hover:text-link shadow-2xs cursor-pointer"
                      title="Ver página pública do grupo"
                    >
                      <LuExternalLink size={13} />
                      <span className="hidden lg:inline">Ver</span>
                    </Link>
                    <DeleteForm
                      action={deleteGroup}
                      id={group.id}
                      itemName={withArticle(vocabulary.group, group.name)}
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
          itemLabelSingular={vocabulary.group.one.toLowerCase()}
          itemLabelPlural={vocabulary.group.many.toLowerCase()}
        />
      )}

      {/* 6. Dica Institucional de Navegação */}
      <p className="text-sm text-ink-muted">
        Depois de criar um {vocabulary.group.one.toLowerCase()}, aponte a navegação para ele em{' '}
        <code className="rounded-sm bg-sunken px-1.5 py-0.5 text-xs font-mono">config/clients/</code> usando o
        endereço <code className="rounded-sm bg-sunken px-1.5 py-0.5 text-xs font-mono">/g/slug</code>.
      </p>
    </div>
  );
}
