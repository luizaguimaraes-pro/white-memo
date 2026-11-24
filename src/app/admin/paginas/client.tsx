'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LuPlus,
  LuSearch,
  LuExternalLink,
  LuLayoutTemplate,
  LuSettings,
  LuCopy,
  LuTrash2,
  LuGlobe,
  LuFilePenLine,
  LuEye,
  LuEyeOff,
  LuLayers,
} from 'react-icons/lu';
import { toast } from 'sonner';
import { PublishStatus } from '@/generated/prisma';
import { ConfirmModal } from '@/components/admin/confirm-modal';
import {
  createPage,
  updatePageMeta,
  publishPage,
  duplicatePage,
  deletePage,
} from './actions';
import { pageFormSchema } from '@/lib/schemas/page';

export interface PageListItem {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  status: PublishStatus;
  publishedAt?: string | null;
  showInNav: boolean;
  position: number;
  hideSiteChrome: boolean;
  coverUrl?: string | null;
  sectionsCount: number;
  updatedAt: string;
}

export interface PageStats {
  all: number;
  rascunho: number;
  publicado: number;
  emRevisao: number;
  aprovado: number;
  arquivado: number;
}

interface PagesClientProps {
  initialPages: PageListItem[];
  total: number;
  currentStatus: PublishStatus | '';
  currentQuery: string;
  stats: PageStats;
}

export function PagesClient({
  initialPages,
  currentStatus,
  currentQuery,
  stats,
}: PagesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(currentQuery);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingMetaPage, setEditingMetaPage] = useState<PageListItem | null>(null);
  const [deletingPage, setDeletingPage] = useState<PageListItem | null>(null);

  // Form states para criação
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newShowInNav, setNewShowInNav] = useState(false);
  const [newHideSiteChrome, setNewHideSiteChrome] = useState(false);

  // Auto-slug a partir do título
  const handleTitleChange = (val: string) => {
    setNewTitle(val);
    const slugified = val
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setNewSlug(slugified);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (currentStatus) params.set('status', currentStatus);
    router.push(`/admin/paginas?${params.toString()}`);
  };

  const handleStatusFilter = (status: PublishStatus | '') => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (status) params.set('status', status);
    router.push(`/admin/paginas?${params.toString()}`);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = pageFormSchema.safeParse({
      title: newTitle,
      slug: newSlug,
      description: newDescription || undefined,
      showInNav: newShowInNav,
      hideSiteChrome: newHideSiteChrome,
      status: PublishStatus.RASCUNHO,
    });

    if (!validation.success) {
      toast.error(validation.error.issues[0]?.message ?? 'Dados inválidos');
      return;
    }

    startTransition(async () => {
      const res = await createPage(validation.data);
      if (res.success && res.data) {
        toast.success('Página criada com sucesso!');
        setIsCreateModalOpen(false);
        router.push(`/admin/paginas/${res.data.id}`);
      } else {
        toast.error(res.error ?? 'Erro ao criar página');
      }
    });
  };

  const handleUpdateMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMetaPage) return;

    const validation = pageFormSchema.safeParse({
      title: editingMetaPage.title,
      slug: editingMetaPage.slug,
      description: editingMetaPage.description || undefined,
      showInNav: editingMetaPage.showInNav,
      hideSiteChrome: editingMetaPage.hideSiteChrome,
      status: editingMetaPage.status,
      position: editingMetaPage.position,
    });

    if (!validation.success) {
      toast.error(validation.error.issues[0]?.message ?? 'Dados inválidos');
      return;
    }

    startTransition(async () => {
      const res = await updatePageMeta(editingMetaPage.id, validation.data);
      if (res.success) {
        toast.success('Configurações da página salvas!');
        setEditingMetaPage(null);
        router.refresh();
      } else {
        toast.error(res.error ?? 'Erro ao atualizar página');
      }
    });
  };

  const handleTogglePublish = (page: PageListItem) => {
    const willPublish = page.status !== PublishStatus.PUBLICADO;
    startTransition(async () => {
      const res = await publishPage(page.id, willPublish);
      if (res.success) {
        toast.success(willPublish ? 'Página publicada com sucesso!' : 'Página convertida para rascunho');
        router.refresh();
      } else {
        toast.error(res.error ?? 'Erro ao alterar status');
      }
    });
  };

  const handleDuplicate = (page: PageListItem) => {
    startTransition(async () => {
      const res = await duplicatePage(page.id);
      if (res.success && res.data) {
        toast.success('Página duplicada com sucesso!');
        router.refresh();
      } else {
        toast.error(res.error ?? 'Erro ao duplicar página');
      }
    });
  };

  const handleDelete = async () => {
    if (!deletingPage) return;
    startTransition(async () => {
      const res = await deletePage(deletingPage.id);
      if (res.success) {
        toast.success('Página e mídias associadas excluídas com sucesso!');
        setDeletingPage(null);
        router.refresh();
      } else {
        toast.error(res.error ?? 'Erro ao excluir página');
      }
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink flex items-center gap-2.5">
            <LuLayers className="text-action" />
            Páginas Personalizáveis
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Construa páginas temáticas, exposições e galerias com blocos visuais flexíveis.
          </p>
        </div>

        <button
          onClick={() => {
            setNewTitle('');
            setNewSlug('');
            setNewDescription('');
            setNewShowInNav(false);
            setNewHideSiteChrome(false);
            setIsCreateModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-pill bg-action px-4 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:bg-action-hover cursor-pointer"
        >
          <LuPlus size={18} />
          Nova Página
        </button>
      </div>

      {/* KPIs de Status */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          onClick={() => handleStatusFilter('')}
          className={`flex flex-col rounded-card border p-4 text-left transition-all ${
            currentStatus === ''
              ? 'border-action bg-action/5 ring-1 ring-action'
              : 'border-line bg-raised hover:border-line-strong'
          }`}
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Todas</span>
          <span className="mt-1 text-2xl font-bold text-ink">{stats.all}</span>
        </button>

        <button
          onClick={() => handleStatusFilter(PublishStatus.PUBLICADO)}
          className={`flex flex-col rounded-card border p-4 text-left transition-all ${
            currentStatus === PublishStatus.PUBLICADO
              ? 'border-success-ink bg-success/10 ring-1 ring-success-ink'
              : 'border-line bg-raised hover:border-line-strong'
          }`}
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-success-ink flex items-center gap-1.5">
            <LuGlobe size={14} />
            Publicadas
          </span>
          <span className="mt-1 text-2xl font-bold text-ink">{stats.publicado}</span>
        </button>

        <button
          onClick={() => handleStatusFilter(PublishStatus.RASCUNHO)}
          className={`flex flex-col rounded-card border p-4 text-left transition-all ${
            currentStatus === PublishStatus.RASCUNHO
              ? 'border-ink-muted bg-surface-2 ring-1 ring-ink-muted'
              : 'border-line bg-raised hover:border-line-strong'
          }`}
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-2 flex items-center gap-1.5">
            <LuFilePenLine size={14} />
            Rascunhos
          </span>
          <span className="mt-1 text-2xl font-bold text-ink">{stats.rascunho}</span>
        </button>
      </div>

      {/* Barra de Busca */}
      <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <LuSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" size={16} />
          <input
            type="text"
            placeholder="Buscar páginas por título, endereço ou descrição..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-pill border border-line bg-surface py-2 pl-10 pr-4 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:border-action focus:ring-2 focus:ring-action/20"
          />
        </div>
        <button
          type="submit"
          className="rounded-pill border border-line bg-raised px-5 py-2 text-sm font-semibold text-ink-2 transition-all hover:bg-surface-2-hover cursor-pointer"
        >
          Filtrar
        </button>
      </form>

      {/* Lista de Páginas */}
      <div className="rounded-card border border-line bg-raised shadow-xs overflow-hidden">
        {initialPages.length === 0 ? (
          <div className="p-12 text-center">
            <LuLayers size={36} className="mx-auto text-ink-muted/50 mb-3" />
            <h3 className="text-base font-bold text-ink">Nenhuma página encontrada</h3>
            <p className="mt-1 text-sm text-ink-muted max-w-sm mx-auto">
              Clique em &ldquo;Nova Página&rdquo; acima para criar uma página personalizada com blocos de conteúdo.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line-subtle">
            {initialPages.map((page) => (
              <div
                key={page.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 gap-4 hover:bg-surface-2/40 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/paginas/${page.id}`}
                      className="text-base font-bold text-ink hover:text-action transition-colors"
                    >
                      {page.title}
                    </Link>
                    <code className="text-xs font-mono bg-surface-2 text-ink-2 px-2 py-0.5 rounded">
                      /{page.slug}
                    </code>
                    <span
                      className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[11px] font-bold ${
                        page.status === PublishStatus.PUBLICADO
                          ? 'bg-success/15 text-success-ink'
                          : 'bg-sunken text-ink-muted'
                      }`}
                    >
                      {page.status === PublishStatus.PUBLICADO ? (
                        <>
                          <LuGlobe size={11} /> Publicada
                        </>
                      ) : (
                        <>
                          <LuFilePenLine size={11} /> Rascunho
                        </>
                      )}
                    </span>
                    {page.showInNav && (
                      <span className="rounded-pill bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-link">
                        No Menu
                      </span>
                    )}
                    {page.hideSiteChrome && (
                      <span className="rounded-pill bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                        Sem Cabeçalho/Rodapé
                      </span>
                    )}
                  </div>

                  {page.description && (
                    <p className="text-xs text-ink-muted line-clamp-1">{page.description}</p>
                  )}

                  <div className="flex items-center gap-4 text-xs text-ink-muted pt-1">
                    <span>{page.sectionsCount} {page.sectionsCount === 1 ? 'bloco' : 'blocos'}</span>
                    <span>•</span>
                    <span>Posição: {page.position}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    href={`/admin/paginas/${page.id}`}
                    className="inline-flex items-center gap-1.5 rounded-pill bg-action/10 px-3.5 py-1.5 text-xs font-bold text-action transition-colors hover:bg-action hover:text-on-action cursor-pointer"
                  >
                    <LuLayoutTemplate size={14} />
                    Editar Blocos
                  </Link>

                  {page.status === PublishStatus.PUBLICADO && (
                    <Link
                      href={`/${page.slug}`}
                      target="_blank"
                      className="rounded-pill p-2 text-ink-muted hover:bg-surface-2-hover hover:text-ink transition-colors"
                      title="Abrir página pública"
                    >
                      <LuExternalLink size={16} />
                    </Link>
                  )}

                  <button
                    onClick={() => handleTogglePublish(page)}
                    disabled={isPending}
                    className="rounded-pill p-2 text-ink-muted hover:bg-surface-2-hover hover:text-ink transition-colors cursor-pointer"
                    title={page.status === PublishStatus.PUBLICADO ? 'Despublicar página' : 'Publicar página'}
                  >
                    {page.status === PublishStatus.PUBLICADO ? <LuEyeOff size={16} /> : <LuEye size={16} />}
                  </button>

                  <button
                    onClick={() => setEditingMetaPage(page)}
                    className="rounded-pill p-2 text-ink-muted hover:bg-surface-2-hover hover:text-ink transition-colors cursor-pointer"
                    title="Configurações da página"
                  >
                    <LuSettings size={16} />
                  </button>

                  <button
                    onClick={() => handleDuplicate(page)}
                    disabled={isPending}
                    className="rounded-pill p-2 text-ink-muted hover:bg-surface-2-hover hover:text-ink transition-colors cursor-pointer"
                    title="Duplicar página"
                  >
                    <LuCopy size={16} />
                  </button>

                  <button
                    onClick={() => setDeletingPage(page)}
                    className="rounded-pill p-2 text-ink-muted hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                    title="Excluir página"
                  >
                    <LuTrash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Criar Nova Página */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-surface border border-line shadow-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-ink">Nova Página Personalizável</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-2 mb-1.5">
                  Título da Página *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Galeria de Presidentes"
                  value={newTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full rounded-lg border border-line bg-page px-3.5 py-2 text-sm text-ink outline-none focus:border-action"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-2 mb-1.5">
                  Endereço na Web (Slug) *
                </label>
                <div className="flex items-center rounded-lg border border-line bg-page px-3.5 py-2 text-sm">
                  <span className="text-ink-muted">/</span>
                  <input
                    type="text"
                    required
                    placeholder="galeria-de-presidentes"
                    value={newSlug}
                    onChange={(e) => setNewSlug(e.target.value)}
                    className="w-full bg-transparent text-ink outline-none pl-1"
                  />
                </div>
                <span className="text-[11px] text-ink-muted mt-1 block">
                  Apenas letras minúsculas, números e hífens.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-2 mb-1.5">
                  Descrição (opcional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Breve resumo da página para busca e redes sociais..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full rounded-lg border border-line bg-page px-3.5 py-2 text-sm text-ink outline-none focus:border-action resize-none"
                />
              </div>

              <div className="space-y-2 pt-1 border-t border-line-subtle">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={newShowInNav}
                    onChange={(e) => setNewShowInNav(e.target.checked)}
                    className="size-4 rounded border-line text-action focus:ring-action"
                  />
                  <span>Exibir no menu principal de navegação do site</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={newHideSiteChrome}
                    onChange={(e) => setNewHideSiteChrome(e.target.checked)}
                    className="size-4 rounded border-line text-action focus:ring-action"
                  />
                  <span>Ocultar cabeçalho e rodapé globais do site nesta página</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink-2 hover:bg-surface-2 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-pill bg-action px-5 py-2 text-sm font-semibold text-on-action shadow-sm hover:bg-action-hover cursor-pointer"
                >
                  {isPending ? 'Criando…' : 'Criar e Abrir Editor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar Metadados */}
      {editingMetaPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-surface border border-line shadow-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-ink">Configurações da Página</h2>
            <form onSubmit={handleUpdateMeta} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-2 mb-1.5">
                  Título da Página *
                </label>
                <input
                  type="text"
                  required
                  value={editingMetaPage.title}
                  onChange={(e) =>
                    setEditingMetaPage({ ...editingMetaPage, title: e.target.value })
                  }
                  className="w-full rounded-lg border border-line bg-page px-3.5 py-2 text-sm text-ink outline-none focus:border-action"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-2 mb-1.5">
                  Endereço na Web (Slug) *
                </label>
                <div className="flex items-center rounded-lg border border-line bg-page px-3.5 py-2 text-sm">
                  <span className="text-ink-muted">/</span>
                  <input
                    type="text"
                    required
                    value={editingMetaPage.slug}
                    onChange={(e) =>
                      setEditingMetaPage({ ...editingMetaPage, slug: e.target.value })
                    }
                    className="w-full bg-transparent text-ink outline-none pl-1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-2 mb-1.5">
                  Descrição
                </label>
                <textarea
                  rows={3}
                  value={editingMetaPage.description ?? ''}
                  onChange={(e) =>
                    setEditingMetaPage({ ...editingMetaPage, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-line bg-page px-3.5 py-2 text-sm text-ink outline-none focus:border-action resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-2 mb-1.5">
                    Posição de Ordenação
                  </label>
                  <input
                    type="number"
                    value={editingMetaPage.position}
                    onChange={(e) =>
                      setEditingMetaPage({
                        ...editingMetaPage,
                        position: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-line bg-page px-3.5 py-2 text-sm text-ink outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-2 mb-1.5">
                    Situação
                  </label>
                  <select
                    value={editingMetaPage.status}
                    onChange={(e) =>
                      setEditingMetaPage({
                        ...editingMetaPage,
                        status: e.target.value as PublishStatus,
                      })
                    }
                    className="w-full rounded-lg border border-line bg-page px-3 py-2 text-sm text-ink outline-none"
                  >
                    <option value={PublishStatus.RASCUNHO}>Rascunho</option>
                    <option value={PublishStatus.PUBLICADO}>Publicado</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-line-subtle">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={editingMetaPage.showInNav}
                    onChange={(e) =>
                      setEditingMetaPage({ ...editingMetaPage, showInNav: e.target.checked })
                    }
                    className="size-4 rounded border-line text-action focus:ring-action"
                  />
                  <span>Exibir no menu principal de navegação do site</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={editingMetaPage.hideSiteChrome}
                    onChange={(e) =>
                      setEditingMetaPage({ ...editingMetaPage, hideSiteChrome: e.target.checked })
                    }
                    className="size-4 rounded border-line text-action focus:ring-action"
                  />
                  <span>Ocultar cabeçalho e rodapé globais do site</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingMetaPage(null)}
                  className="rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink-2 hover:bg-surface-2 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-pill bg-action px-5 py-2 text-sm font-semibold text-on-action shadow-sm hover:bg-action-hover cursor-pointer"
                >
                  {isPending ? 'Salvando…' : 'Salvar Configurações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Exclusão */}
      {deletingPage && (
        <ConfirmModal
          isOpen={!!deletingPage}
          title="Excluir Página"
          description={`Tem certeza que deseja excluir permanentemente a página "${deletingPage.title}" (/${deletingPage.slug}) e todos os arquivos de mídia associados? Esta ação não pode ser desfeita.`}
          confirmText="Excluir Definitivamente"
          cancelText="Cancelar"
          onConfirm={handleDelete}
          onClose={() => setDeletingPage(null)}
        />
      )}
    </div>
  );
}
