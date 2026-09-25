"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { approveContribution, rejectContribution, deleteContribution } from "./actions";
import {
  HiCheck as Check,
  HiXMark as X,
  HiTrash as Trash2,
  HiChatBubbleLeftEllipsis as MessageSquare,
  HiArrowTopRightOnSquare as ExternalLink,
  HiClock as Clock,
  HiCheckCircle as CheckCircle2,
  HiXCircle as XCircle,
  HiEye as Eye,
  HiEnvelope as Mail,
  HiCalendarDays as Calendar,
  HiShieldCheck as Shield,
  HiUser as UserIcon,
  HiChatBubbleBottomCenterText as MessageSquareQuote,
  HiChevronLeft as ChevronLeft,
  HiChevronRight as ChevronRight,
  HiChevronDoubleLeft as ChevronsLeft,
  HiChevronDoubleRight as ChevronsRight,
  HiMagnifyingGlass as Search,
  HiArrowPath as RotateCcw,
  HiTableCells as TableIcon,
  HiSquares2X2 as LayoutGrid,
  HiArchiveBox as Archive,
  HiPencilSquare as Pencil,
} from "react-icons/hi2";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import {
  ViewContributionModal,
  type ContributionData,
} from "@/components/admin/view-contribution-modal";
import { ContributionStatus, MediaType } from "@/generated/prisma";
import { getMediaIcon } from "@/components/acervo/media-icons";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { isImageMedia } from "@/lib/acervo";

export const CONTRIBUTION_STATUS_CONFIG = {
  [ContributionStatus.PENDENTE]: {
    label: "Pendente",
    icon: Clock,
    badgeClass: "border-warning-ink/30 bg-warning text-warning-ink",
    activeKpiClass: "border-warning-ink ring-1 ring-warning-ink/20 bg-warning/10",
    textClass: "text-warning-ink",
    description: "Aguardando moderação",
  },
  [ContributionStatus.APROVADO]: {
    label: "Aprovado",
    icon: CheckCircle2,
    badgeClass: "border-success-ink/30 bg-success text-success-ink",
    activeKpiClass: "border-success-ink ring-1 ring-success-ink/20 bg-success/10",
    textClass: "text-success-ink",
    description: "Disponíveis no acervo",
  },
  [ContributionStatus.REJEITADO]: {
    label: "Rejeitado",
    icon: XCircle,
    badgeClass: "border-danger-ink/30 bg-danger text-danger-ink",
    activeKpiClass: "border-danger-ink ring-1 ring-danger-ink/20 bg-danger/10",
    textClass: "text-danger-ink",
    description: "Descartadas",
  },
} as const satisfies Record<
  ContributionStatus,
  {
    label: string;
    icon: typeof Clock;
    badgeClass: string;
    activeKpiClass: string;
    textClass: string;
    description: string;
  }
>;

export const STATUS_OPTIONS = [
  { value: "ALL", label: "Todos os Status" },
  { value: ContributionStatus.PENDENTE, label: "Pendentes" },
  { value: ContributionStatus.APROVADO, label: "Aprovados" },
  { value: ContributionStatus.REJEITADO, label: "Rejeitados" },
] as const;

function getPaginationPages(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [1, "ellipsis", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", totalPages];
}

export interface ContributionsStats {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface ContributionsClientProps {
  initialData: ContributionData[];
  total: number;
  currentPage: number;
  perPage: number;
  currentStatus: string;
  currentSort: string;
  currentQuery?: string;
  stats?: ContributionsStats;
}

export function ContributionsClient({
  initialData,
  total,
  currentPage,
  perPage,
  currentStatus,
  currentSort,
  currentQuery = "",
  stats,
}: ContributionsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [contributions, setContributions] = useState<ContributionData[]>(initialData);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [viewTarget, setViewTarget] = useState<ContributionData | null>(null);
  const [searchQuery, setSearchQuery] = useState(currentQuery);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  useEffect(() => {
    setContributions(initialData);
  }, [initialData]);

  useEffect(() => {
    setSearchQuery(currentQuery);
  }, [currentQuery]);

  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== "page") {
      params.delete("page");
    }
    router.push(`/admin/contribuicoes?${params.toString()}`);
  };

  const handleApprove = async (id: string) => {
    setLoadingAction(`approve-${id}`);
    try {
      await approveContribution(id);
      setContributions((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: ContributionStatus.APROVADO } : c))
      );
      if (viewTarget?.id === id) {
        setViewTarget((prev) => (prev ? { ...prev, status: ContributionStatus.APROVADO } : null));
      }
      toast.success("Contribuição aprovada com sucesso!");
    } catch {
      toast.error("Erro ao aprovar contribuição");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleReject = async (id: string) => {
    setLoadingAction(`reject-${id}`);
    try {
      await rejectContribution(id);
      setContributions((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: ContributionStatus.REJEITADO } : c))
      );
      if (viewTarget?.id === id) {
        setViewTarget((prev) => (prev ? { ...prev, status: ContributionStatus.REJEITADO } : null));
      }
      toast.success("Contribuição rejeitada");
    } catch {
      toast.error("Erro ao rejeitar contribuição");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setLoadingAction(`delete-${deleteTarget}`);
    try {
      await deleteContribution(deleteTarget);
      setContributions((prev) => prev.filter((c) => c.id !== deleteTarget));
      if (viewTarget?.id === deleteTarget) {
        setViewTarget(null);
      }
      toast.success("Contribuição excluída permanentemente");
      setDeleteTarget(null);
    } catch {
      toast.error("Erro ao excluir contribuição");
    } finally {
      setLoadingAction(null);
    }
  };

  const totalPages = Math.ceil(total / perPage);
  const pagesList = getPaginationPages(currentPage, totalPages);

  return (
    <>
      <div className="container-memo py-10 space-y-8">
        {/* Topo com Título e Subtítulo */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
              Contribuições dos Usuários
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {total} {total === 1 ? "relato ou sugestão" : "relatos e sugestões"} para moderação e enriquecimento do acervo
            </p>
          </div>
        </div>

        {/* KPI Summary Cards */}
        {stats && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {/* Card Total */}
            <button
              type="button"
              onClick={() => updateFilters("status", "")}
              className={cn(
                "flex flex-col rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer",
                !currentStatus
                  ? "border-action ring-1 ring-action/20 bg-action/5"
                  : "border-line-subtle"
              )}
            >
              <div className="flex items-center justify-between text-ink-muted">
                <span className="text-xs font-semibold uppercase tracking-wider">Total</span>
                <MessageSquare size={16} className="text-action" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-ink">{stats.all}</p>
              <span className="mt-0.5 text-xs text-ink-muted">Todas as contribuições</span>
            </button>

            {/* Card Pendentes */}
            <button
              type="button"
              onClick={() => updateFilters("status", ContributionStatus.PENDENTE)}
              className={cn(
                "flex flex-col rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer",
                currentStatus === ContributionStatus.PENDENTE
                  ? CONTRIBUTION_STATUS_CONFIG[ContributionStatus.PENDENTE].activeKpiClass
                  : "border-line-subtle"
              )}
            >
              <div className="flex items-center justify-between text-warning-ink">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {CONTRIBUTION_STATUS_CONFIG[ContributionStatus.PENDENTE].label}
                </span>
                <Clock size={16} />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-warning-ink">{stats.pending}</p>
              <span className="mt-0.5 text-xs text-ink-muted">
                {CONTRIBUTION_STATUS_CONFIG[ContributionStatus.PENDENTE].description}
              </span>
            </button>

            {/* Card Aprovadas */}
            <button
              type="button"
              onClick={() => updateFilters("status", ContributionStatus.APROVADO)}
              className={cn(
                "flex flex-col rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer",
                currentStatus === ContributionStatus.APROVADO
                  ? CONTRIBUTION_STATUS_CONFIG[ContributionStatus.APROVADO].activeKpiClass
                  : "border-line-subtle"
              )}
            >
              <div className="flex items-center justify-between text-success-ink">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {CONTRIBUTION_STATUS_CONFIG[ContributionStatus.APROVADO].label}
                </span>
                <CheckCircle2 size={16} />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-success-ink">{stats.approved}</p>
              <span className="mt-0.5 text-xs text-ink-muted">
                {CONTRIBUTION_STATUS_CONFIG[ContributionStatus.APROVADO].description}
              </span>
            </button>

            {/* Card Rejeitadas */}
            <button
              type="button"
              onClick={() => updateFilters("status", ContributionStatus.REJEITADO)}
              className={cn(
                "flex flex-col rounded-card border bg-raised p-4 text-left transition-all hover:border-line hover:shadow-2xs cursor-pointer",
                currentStatus === ContributionStatus.REJEITADO
                  ? CONTRIBUTION_STATUS_CONFIG[ContributionStatus.REJEITADO].activeKpiClass
                  : "border-line-subtle"
              )}
            >
              <div className="flex items-center justify-between text-danger-ink">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {CONTRIBUTION_STATUS_CONFIG[ContributionStatus.REJEITADO].label}
                </span>
                <XCircle size={16} />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-danger-ink">{stats.rejected}</p>
              <span className="mt-0.5 text-xs text-ink-muted">
                {CONTRIBUTION_STATUS_CONFIG[ContributionStatus.REJEITADO].description}
              </span>
            </button>
          </div>
        )}

        {/* Barra de Filtros e Busca */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Busca por Texto */}
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-ink-muted pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  updateFilters("q", searchQuery.trim());
                }
              }}
              placeholder="Informe o relato, autor, e-mail ou termo para buscar"
              className="w-full rounded-lg border border-line-subtle bg-surface pl-9 pr-8 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-action focus:outline-none focus:ring-1 focus:ring-action/20 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  updateFilters("q", "");
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink p-0.5 cursor-pointer"
                title="Limpar busca"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Selects de Filtros */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={currentStatus || "ALL"}
              onValueChange={(val) => updateFilters("status", val === "ALL" ? "" : val)}
            >
              <SelectTrigger className="w-[170px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
                <SelectValue placeholder="Todos os Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={currentSort || "desc"}
              onValueChange={(val) => updateFilters("sort", val)}
            >
              <SelectTrigger className="w-[160px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Mais recentes</SelectItem>
                <SelectItem value="asc">Mais antigas</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={String(perPage)}
              onValueChange={(val) => updateFilters("perPage", val)}
            >
              <SelectTrigger className="w-[140px] rounded-lg border-line-subtle bg-surface text-ink hover:border-line focus:ring-1 focus:ring-action/20">
                <SelectValue placeholder="Por página" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="8">8 por página</SelectItem>
                <SelectItem value="15">15 por página</SelectItem>
                <SelectItem value="25">25 por página</SelectItem>
                <SelectItem value="50">50 por página</SelectItem>
              </SelectContent>
            </Select>

            {/* Seletor de Modo de Visualização */}
            <div className="flex items-center rounded-lg border border-line-subtle bg-surface p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  viewMode === "table"
                    ? "bg-action text-on-action shadow-2xs"
                    : "text-ink-muted hover:text-ink hover:bg-surface-2"
                )}
                title="Visualização em Tabela Larga"
              >
                <TableIcon size={14} />
                <span className="hidden sm:inline">Tabela</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  viewMode === "cards"
                    ? "bg-action text-on-action shadow-2xs"
                    : "text-ink-muted hover:text-ink hover:bg-surface-2"
                )}
                title="Visualização em Cards Detalhados"
              >
                <LayoutGrid size={14} />
                <span className="hidden sm:inline">Cards</span>
              </button>
            </div>

            {(currentStatus || currentQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  const params = new URLSearchParams(searchParams.toString());
                  params.delete("status");
                  params.delete("q");
                  params.delete("page");
                  router.push(`/admin/contribuicoes?${params.toString()}`);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-muted hover:bg-surface-2 hover:text-ink transition-colors cursor-pointer"
              >
                <RotateCcw size={12} />
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Listagem de Contribuições (Tabela ou Cards) */}
        {contributions.length === 0 ? (
          <div className="overflow-hidden rounded-card border border-line-subtle bg-raised p-20 text-center flex flex-col items-center shadow-xs">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-ink-muted mb-3">
              <MessageSquare size={24} />
            </div>
            <p className="font-semibold text-ink">Nenhuma contribuição encontrada</p>
            <p className="mt-1 text-xs text-ink-muted">
              {currentStatus || currentQuery
                ? "Tente ajustar os filtros ou o termo de busca para encontrar registros."
                : "As contribuições enviadas pelos visitantes nos itens públicos aparecerão aqui para moderação."}
            </p>
          </div>
        ) : viewMode === "cards" ? (
          /* Visualização em Cards: Ultra-arejada para leitura editorial */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contributions.map((c) => {
              const author = c.user?.name || c.authorName || "Anônimo";
              const email = c.user?.email || c.authorEmail;
              const isRegistered = Boolean(c.userId || c.user?.id);
              const date = new Date(c.createdAt);
              const MediaIcon = getMediaIcon(c.item?.type);
              const firstFile = c.item?.files?.[0];
              const thumbnail = firstFile?.thumbnailUrl || (firstFile && isImageMedia(undefined, firstFile.url) ? firstFile.url : null);
              const cfg = CONTRIBUTION_STATUS_CONFIG[c.status];
              const StatusIcon = cfg?.icon || Clock;

              return (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-card border border-line-subtle bg-raised p-5 shadow-xs hover:border-line hover:shadow-sm transition-all"
                >
                  <div>
                    {/* Header do Card */}
                    <div className="flex items-start justify-between gap-3 border-b border-line-subtle pb-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-action/10 border border-action/20 text-xs font-bold text-action shadow-2xs">
                          {author
                            .split(" ")
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase() || "U"}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-ink" title={author}>
                              {author}
                            </p>
                            {isRegistered ? (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-action/10 px-2 py-0.5 text-[10px] font-semibold text-action shrink-0">
                                <Shield size={9} /> Sistema
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-muted shrink-0">
                                <UserIcon size={9} /> Externo
                              </span>
                            )}
                          </div>
                          {email && (
                            <p className="truncate text-xs text-ink-muted mt-0.5" title={email}>
                              {email}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Status Pill */}
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold shrink-0",
                          cfg?.badgeClass
                        )}
                      >
                        <StatusIcon size={11} /> {cfg?.label}
                      </span>
                    </div>

                    {/* Conteúdo / Citação do Relato */}
                    <div className="my-3.5 rounded-lg border-l-3 border-action/40 bg-surface/60 p-4">
                      <p className="text-sm font-medium text-ink leading-relaxed line-clamp-4 select-text">
                        &ldquo;{c.content}&rdquo;
                      </p>
                      <div className="mt-2.5 flex items-center justify-between text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1 font-normal">
                          <Calendar size={12} className="opacity-70" />
                          {date.toLocaleDateString("pt-BR", {
                            day: "2-digit",
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => setViewTarget(c)}
                          className="inline-flex items-center gap-1 font-semibold text-action hover:underline cursor-pointer"
                        >
                          Ver completo <ExternalLink size={10} />
                        </button>
                      </div>
                    </div>

                    {/* Acervo Vinculado */}
                    {c.item ? (
                      <div className="flex items-center gap-2.5 rounded-lg border border-line-subtle bg-surface-2/40 p-2.5 mb-4">
                        {thumbnail ? (
                          <img
                            src={thumbnail}
                            alt={c.item.title}
                            className="size-9 rounded-md border border-line-subtle object-cover shrink-0"
                          />
                        ) : (
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface border border-line-subtle text-ink-muted">
                            <MediaIcon size={15} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[10px] uppercase font-bold tracking-wider text-ink-muted">
                              Item do Acervo • {c.item.type || MediaType.DOCUMENTO}
                            </p>
                            <Link
                              href={`/admin/itens/${c.item.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-action hover:underline"
                              title="Editar item diretamente no Acervo"
                            >
                              <Pencil size={10} />
                              Editar
                            </Link>
                          </div>
                          <Link
                            href={`/item/${c.item.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate block text-xs font-semibold text-ink hover:text-action transition-colors"
                          >
                            {c.item.title}
                          </Link>
                        </div>
                        <ExternalLink size={12} className="text-ink-muted shrink-0" />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5 rounded-lg border border-line-subtle bg-action/5 p-2.5 mb-4">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-action/10 border border-action/20 text-action">
                          <Archive size={15} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] uppercase font-bold tracking-wider text-action">
                            Contribuição Geral ao Acervo
                          </p>
                          <span className="text-xs font-semibold text-ink-2">
                            Memória / Proposta de Doação
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Rodapé com Ações Claras */}
                  <div className="flex items-center justify-between gap-2 border-t border-line-subtle pt-3.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewTarget(c)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink hover:bg-surface-2 transition-colors cursor-pointer"
                      >
                        <Eye size={13} />
                        Detalhes
                      </button>
                      {c.item && (
                        <Link
                          href={`/admin/itens/${c.item.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-muted hover:text-action hover:bg-surface-2 transition-colors cursor-pointer"
                          title="Editar item diretamente no Acervo"
                        >
                          <Pencil size={12} />
                          Editar item
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {c.status === ContributionStatus.PENDENTE && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleApprove(c.id)}
                            disabled={loadingAction !== null}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-success-ink/30 bg-success/20 px-3 py-1.5 text-xs font-bold text-success-ink hover:bg-success/30 hover:border-success-ink/50 transition-all disabled:opacity-30 cursor-pointer shadow-2xs active:scale-95"
                          >
                            <Check size={13} />
                            Aprovar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(c.id)}
                            disabled={loadingAction !== null}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-danger-ink/30 bg-danger/20 px-3 py-1.5 text-xs font-bold text-danger-ink hover:bg-danger/30 hover:border-danger-ink/50 transition-all disabled:opacity-30 cursor-pointer shadow-2xs active:scale-95"
                          >
                            <X size={13} />
                            Rejeitar
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c.id)}
                        disabled={loadingAction !== null}
                        title="Excluir contribuição"
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-danger-ink/40 hover:bg-danger/20 hover:text-danger-ink transition-all disabled:opacity-30 cursor-pointer shadow-2xs active:scale-95"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Visualização em Tabela: 100% ajustada à tela, com scroll horizontal seguro e excelente espaçamento */
          <div className="overflow-x-auto rounded-card border border-line-subtle bg-raised shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line-subtle bg-surface-2/60 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3 min-w-[260px]">Relato / Conteúdo</th>
                  <th className="px-3 py-3 w-[22%] min-w-[170px]">Autor</th>
                  <th className="px-3 py-3 w-[20%] min-w-[160px]">Acervo Relacionado</th>
                  <th className="px-3 py-3 w-[120px] min-w-[120px] text-center">Status</th>
                  <th className="px-4 py-3 w-[175px] min-w-[175px] text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle bg-raised">
                {contributions.map((c) => {
                  const author = c.user?.name || c.authorName || "Anônimo";
                  const email = c.user?.email || c.authorEmail;
                  const isRegistered = Boolean(c.userId || c.user?.id);
                  const date = new Date(c.createdAt);
                  const MediaIcon = getMediaIcon(c.item?.type);
                  const firstFile = c.item?.files?.[0];
                  const thumbnail = firstFile?.thumbnailUrl || (firstFile && isImageMedia(undefined, firstFile.url) ? firstFile.url : null);

                  return (
                    <tr key={c.id} className="group transition-colors hover:bg-page/50">
                      {/* Coluna 1: Relato / Conteúdo */}
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-start gap-2.5">
                          <div className="flex size-6 shrink-0 items-center justify-center rounded-md bg-action/10 text-action mt-0.5">
                            <MessageSquareQuote size={13} />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p
                              className="line-clamp-2 text-xs sm:text-sm font-medium text-ink leading-relaxed break-words select-text"
                              title={c.content}
                            >
                              &ldquo;{c.content}&rdquo;
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                              <span className="inline-flex items-center gap-1 font-normal whitespace-nowrap">
                                <Calendar size={11} className="opacity-70 shrink-0" />
                                {date.toLocaleDateString("pt-BR", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </span>
                              <span className="text-line-strong">•</span>
                              <button
                                type="button"
                                onClick={() => setViewTarget(c)}
                                className="inline-flex items-center gap-1 font-semibold text-action hover:underline cursor-pointer whitespace-nowrap"
                              >
                                Ver relato
                                <ExternalLink size={9} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Coluna 2: Autor */}
                      <td className="px-3 py-3.5 align-top">
                        <div className="flex items-start gap-2 min-w-0">
                          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-action/10 border border-action/20 text-[10px] font-bold text-action shadow-2xs mt-0.5">
                            {author
                              .split(" ")
                              .slice(0, 2)
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase() || "U"}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-ink leading-tight" title={author}>
                              {author}
                            </p>
                            {email ? (
                              <a
                                href={`mailto:${email}`}
                                className="mt-0.5 inline-flex items-center gap-1 truncate text-[11px] text-ink-muted hover:text-action hover:underline max-w-full"
                                title={email}
                              >
                                <Mail size={10} className="shrink-0 opacity-60" />
                                <span className="truncate">{email}</span>
                              </a>
                            ) : (
                              <span className="mt-0.5 block text-[11px] text-ink-muted italic">Sem e-mail</span>
                            )}
                            <div className="mt-1">
                              {isRegistered ? (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-action/10 px-1.5 py-0.2 text-[9px] font-semibold text-action">
                                  <Shield size={8} /> Sistema
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-surface-2 px-1.5 py-0.2 text-[9px] font-semibold text-ink-muted">
                                  <UserIcon size={8} /> Externo
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Coluna 3: Acervo Relacionado */}
                      <td className="px-3 py-3.5 align-top">
                        {c.item ? (
                          <div className="flex items-start gap-2 min-w-0">
                            {thumbnail ? (
                              <img
                                src={thumbnail}
                                alt={c.item.title}
                                className="size-8 rounded-md border border-line-subtle object-cover shrink-0 mt-0.5 shadow-2xs"
                              />
                            ) : (
                              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 border border-line-subtle text-ink-muted mt-0.5 shadow-2xs">
                                <MediaIcon size={14} />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/item/${c.item.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={c.item.title}
                                className="truncate block text-xs font-semibold text-ink hover:text-action transition-colors"
                              >
                                {c.item.title}
                              </Link>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="inline-block text-[9px] font-bold text-ink-muted uppercase tracking-wider px-1 py-0.2 rounded bg-surface-2 border border-line-subtle">
                                  {c.item.type || MediaType.DOCUMENTO}
                                </span>
                                <Link
                                  href={`/admin/itens/${c.item.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Editar item diretamente no acervo"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-action hover:underline hover:text-action/80 transition-colors"
                                >
                                  <Pencil size={11} />
                                  <span>Editar no acervo</span>
                                </Link>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start gap-2 min-w-0">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-action/10 border border-action/20 text-action mt-0.5 shadow-2xs">
                              <Archive size={14} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="truncate block text-xs font-semibold text-action">
                                Contribuição Geral
                              </span>
                              <span className="inline-block text-[9px] font-bold text-ink-muted uppercase tracking-wider mt-0.5 px-1 py-0.2 rounded bg-surface-2 border border-line-subtle">
                                ACERVO GERAL
                              </span>
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Coluna 4: Status */}
                      <td className="px-3 py-3.5 align-top text-center whitespace-nowrap">
                        {(() => {
                          const cfg = CONTRIBUTION_STATUS_CONFIG[c.status];
                          if (!cfg) return null;
                          const StatusIcon = cfg.icon;
                          return (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-2xs",
                                cfg.badgeClass
                              )}
                            >
                              <StatusIcon size={11} /> {cfg.label}
                            </span>
                          );
                        })()}
                      </td>

                      {/* Coluna 5: Ações */}
                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewTarget(c)}
                            title="Visualizar relato completo"
                            className="inline-flex size-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-action/40 hover:bg-action/10 hover:text-action transition-all cursor-pointer shadow-2xs active:scale-95"
                          >
                            <Eye size={14} />
                          </button>

                          {c.item && (
                            <Link
                              href={`/admin/itens/${c.item.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Editar item diretamente no acervo"
                              className="inline-flex size-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-action/40 hover:bg-action/10 hover:text-action transition-all cursor-pointer shadow-2xs active:scale-95"
                            >
                              <Pencil size={14} />
                            </Link>
                          )}

                          {c.status === ContributionStatus.PENDENTE && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApprove(c.id)}
                                disabled={loadingAction !== null}
                                title="Aprovar contribuição"
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-success-ink/30 bg-success/20 text-success-ink hover:bg-success/30 hover:border-success-ink/50 transition-all disabled:opacity-30 cursor-pointer shadow-2xs active:scale-95"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReject(c.id)}
                                disabled={loadingAction !== null}
                                title="Rejeitar contribuição"
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-danger-ink/30 bg-danger/20 text-danger-ink hover:bg-danger/30 hover:border-danger-ink/50 transition-all disabled:opacity-30 cursor-pointer shadow-2xs active:scale-95"
                              >
                                <X size={14} />
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c.id)}
                            disabled={loadingAction !== null}
                            title="Excluir contribuição"
                            className="inline-flex size-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-danger-ink/40 hover:bg-danger/20 hover:text-danger-ink transition-all disabled:opacity-30 cursor-pointer shadow-2xs active:scale-95"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginação Completa e Altamente Profissional */}
        {totalPages > 1 ? (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line-subtle pt-6">
            <div className="flex items-center gap-2 text-sm text-ink-muted">
              <span>
                Mostrando <span className="font-semibold text-ink">{(currentPage - 1) * perPage + 1}</span> a{" "}
                <span className="font-semibold text-ink">{Math.min(currentPage * perPage, total)}</span> de{" "}
                <span className="font-semibold text-ink">{total}</span> contribuições
              </span>
              <span className="text-line-strong">•</span>
              <span>
                Página <span className="font-semibold text-ink">{currentPage}</span> de{" "}
                <span className="font-semibold text-ink">{totalPages}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Primeira Página */}
              <button
                type="button"
                onClick={() => updateFilters("page", "1")}
                disabled={currentPage <= 1}
                title="Primeira página"
                aria-label="Ir para a primeira página"
                className="inline-flex size-8 items-center justify-center rounded-lg border border-line-subtle bg-surface text-ink hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35 transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronsLeft size={15} />
              </button>

              {/* Página Anterior */}
              <button
                type="button"
                onClick={() => updateFilters("page", String(currentPage - 1))}
                disabled={currentPage <= 1}
                title="Página anterior"
                aria-label="Ir para a página anterior"
                className="inline-flex size-8 items-center justify-center rounded-lg border border-line-subtle bg-surface text-ink hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35 transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronLeft size={15} />
              </button>

              {/* Números das Páginas */}
              <div className="flex items-center gap-1 mx-1">
                {pagesList.map((p, idx) => {
                  if (p === "ellipsis") {
                    return (
                      <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-ink-muted select-none">
                        …
                      </span>
                    );
                  }
                  const isCurrent = p === currentPage;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => updateFilters("page", String(p))}
                      aria-current={isCurrent ? "page" : undefined}
                      aria-label={`Ir para a página ${p}`}
                      className={cn(
                        "inline-flex size-8 items-center justify-center rounded-lg text-xs font-semibold transition-all cursor-pointer",
                        isCurrent
                          ? "bg-action text-on-action font-bold shadow-xs"
                          : "border border-line-subtle bg-surface text-ink hover:bg-surface-2 shadow-2xs"
                      )}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>

              {/* Próxima Página */}
              <button
                type="button"
                onClick={() => updateFilters("page", String(currentPage + 1))}
                disabled={currentPage >= totalPages}
                title="Próxima página"
                aria-label="Ir para a próxima página"
                className="inline-flex size-8 items-center justify-center rounded-lg border border-line-subtle bg-surface text-ink hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35 transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronRight size={15} />
              </button>

              {/* Última Página */}
              <button
                type="button"
                onClick={() => updateFilters("page", String(totalPages))}
                disabled={currentPage >= totalPages}
                title="Última página"
                aria-label="Ir para a última página"
                className="inline-flex size-8 items-center justify-center rounded-lg border border-line-subtle bg-surface text-ink hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35 transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronsRight size={15} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between border-t border-line-subtle pt-4 text-xs text-ink-muted">
            <span>
              Exibindo <span className="font-semibold text-ink">{total}</span>{" "}
              {total === 1 ? "contribuição" : "contribuições"}
            </span>
            <span>Página única</span>
          </div>
        )}
      </div>

      {/* Modal de Detalhes da Contribuição */}
      <ViewContributionModal
        isOpen={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        contribution={viewTarget}
        onApprove={handleApprove}
        onReject={handleReject}
        loading={loadingAction !== null}
      />

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={loadingAction?.startsWith("delete")}
        title="Excluir Contribuição"
        description="Tem certeza que deseja excluir esta contribuição permanentemente? Esta ação não pode ser desfeita."
        confirmText="Excluir"
      />
    </>
  );
}
