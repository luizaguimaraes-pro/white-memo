"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  HiUserPlus,
  HiUsers,
  HiCheckCircle,
  HiClock,
  HiShieldExclamation,
  HiShieldCheck,
  HiArchiveBox,
  HiDocumentCheck,
  HiPencilSquare,
  HiEye,
  HiMagnifyingGlass,
  HiXMark,
  HiFunnel,
  HiArrowPath,
  HiEnvelope,
  HiBriefcase,
  HiBuildingOffice2,
  HiPhone,
  HiLockOpen,
  HiKey,
  HiTrash,
  HiDocumentMagnifyingGlass,
  HiCheck,
  HiNoSymbol,
} from "react-icons/hi2";
import { toast } from "sonner";
import { Role } from "@/generated/prisma";
import { ROLE_MAP } from "@/lib/constants";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type UserSummary,
  toggleUserStatusAction,
  deleteUserAction,
  generatePasswordResetLinkAction,
  resendConfirmationLinkAction,
  unlockUserAction,
} from "@/app/admin/actions/users";
import { UserModal } from "./user-modal";
import { UserAuditDrawer } from "./user-audit-drawer";
import { ActionLinkModal } from "./action-link-modal";

// ─── Metadados de Papéis de Governança Institucional ─────────────────────────
const ROLE_CONFIG: Record<
  string,
  {
    readonly label: string;
    readonly description: string;
    readonly icon: React.ComponentType<{ className?: string; size?: number }>;
  }
> = {
  [Role.ADMIN]: {
    label: "Administrador",
    description: "Controle Total e Governança",
    icon: HiShieldCheck,
  },
  [Role.CURADOR]: {
    label: "Curador",
    description: "Gestão do Acervo",
    icon: HiArchiveBox,
  },
  [Role.REVISOR]: {
    label: "Revisor",
    description: "Moderação de Conteúdo",
    icon: HiDocumentCheck,
  },
  [Role.COLABORADOR]: {
    label: "Colaborador",
    description: "Edição e Catalogação",
    icon: HiPencilSquare,
  },
  [Role.CONSULTA]: {
    label: "Consulta",
    description: "Somente Leitura",
    icon: HiEye,
  },
};

function initials(name: string | null, email: string | null): string {
  if (name) {
    const parts = name.trim().split(" ").filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return parts[0]?.[0]?.toUpperCase() ?? "?";
  }
  return email?.[0]?.toUpperCase() ?? "?";
}

const ROLES_ORDER: readonly Role[] = [
  Role.ADMIN,
  Role.CURADOR,
  Role.REVISOR,
  Role.COLABORADOR,
  Role.CONSULTA,
];
const VALID_STATUSES = ["ACTIVE", "INACTIVE", "PENDING", "LOCKED"] as const;
type UserStatusFilter = "ALL" | (typeof VALID_STATUSES)[number];

const PAGE_SIZE = 10;

interface UserManagementViewProps {
  readonly initialUsers: readonly UserSummary[];
  readonly currentUserId: string;
}

export function UserManagementView({
  initialUsers,
  currentUserId,
}: UserManagementViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [users, setUsers] = useState<UserSummary[]>([...initialUsers]);

  // ─── URL State Inicial ────────────────────────────────────────────────────────
  const initialQ = searchParams.get("q") ?? "";
  const rawRole = searchParams.get("role") as Role;
  const initialRole: Role | "ALL" =
    rawRole && Object.values(Role).includes(rawRole) ? rawRole : "ALL";
  const rawStatus = searchParams.get("status") as UserStatusFilter;
  const initialStatus: UserStatusFilter =
    rawStatus && VALID_STATUSES.includes(rawStatus as (typeof VALID_STATUSES)[number])
      ? rawStatus
      : "ALL";
  const initialPage = Math.max(1, Number(searchParams.get("page")) || 1);

  // Estados locais com sincronização bidirecional na URL
  const [search, setSearch] = useState(initialQ);
  const [roleFilter, setRoleFilter] = useState<Role | "ALL">(initialRole);
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>(initialStatus);
  const [page, setPage] = useState(initialPage);

  // Modais e gavetas
  const [modalOpen, setModalOpen] = useState(false);
  const [modalUser, setModalUser] = useState<UserSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [auditTarget, setAuditTarget] = useState<UserSummary | null>(null);

  // Modal de link seguro
  const [actionLinkData, setActionLinkData] = useState<{
    readonly title: string;
    readonly description: string;
    readonly link: string;
    readonly expiresInText: string;
  } | null>(null);

  // ─── Helper de Sincronização de URL ──────────────────────────────────────────
  const updateUrlParams = useCallback(
    (updates: {
      q?: string | null;
      role?: Role | "ALL" | null;
      status?: UserStatusFilter | null;
      page?: number | null;
    }) => {
      const params = new URLSearchParams(searchParams.toString());

      if (updates.q !== undefined) {
        if (updates.q && updates.q.trim()) {
          params.set("q", updates.q.trim());
        } else {
          params.delete("q");
        }
      }

      if (updates.role !== undefined) {
        if (updates.role && updates.role !== "ALL") {
          params.set("role", updates.role);
        } else {
          params.delete("role");
        }
      }

      if (updates.status !== undefined) {
        if (updates.status && updates.status !== "ALL") {
          params.set("status", updates.status);
        } else {
          params.delete("status");
        }
      }

      if (updates.page !== undefined) {
        if (updates.page && updates.page > 1) {
          params.set("page", String(updates.page));
        } else {
          params.delete("page");
        }
      }

      const queryString = params.toString();
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
      router.replace(targetUrl, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  // ─── Sincronização Reversa: Atualizações da URL refletem no estado local ────────
  // Suporta navegação voltar/avançar (popstate) nativa do navegador
  const searchParamsKey = searchParams.toString();
  const [prevSearchParamsKey, setPrevSearchParamsKey] = useState(searchParamsKey);
  if (searchParamsKey !== prevSearchParamsKey) {
    setPrevSearchParamsKey(searchParamsKey);
    const urlQ = searchParams.get("q") ?? "";
    const rRole = searchParams.get("role") as Role;
    const urlRole: Role | "ALL" = rRole && Object.values(Role).includes(rRole) ? rRole : "ALL";
    const rStatus = searchParams.get("status") as UserStatusFilter;
    const urlStatus: UserStatusFilter =
      rStatus && VALID_STATUSES.includes(rStatus as (typeof VALID_STATUSES)[number])
        ? rStatus
        : "ALL";
    const urlPage = Math.max(1, Number(searchParams.get("page")) || 1);

    setSearch((prev) => (prev !== urlQ ? urlQ : prev));
    setRoleFilter((prev) => (prev !== urlRole ? urlRole : prev));
    setStatusFilter((prev) => (prev !== urlStatus ? urlStatus : prev));
    setPage((prev) => (prev !== urlPage ? urlPage : prev));
  }

  // ─── Debounce de 300ms para Atualização da URL na Busca Textual ──────────────
  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    const timer = setTimeout(() => {
      const currentUrlQ = searchParams.get("q") ?? "";
      if (search.trim() !== currentUrlQ) {
        updateUrlParams({ q: search, page: 1 });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search, searchParams, updateUrlParams]);

  // ─── Handlers de Interação de Filtros com Sincronização de URL ────────────────
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
    if (!value.trim()) {
      updateUrlParams({ q: null, page: 1 });
    }
  };

  const handleClearSearch = () => {
    setSearch("");
    setPage(1);
    updateUrlParams({ q: null, page: 1 });
  };

  const handleRoleChange = (newRole: Role | "ALL") => {
    setRoleFilter(newRole);
    setPage(1);
    updateUrlParams({ role: newRole, page: 1 });
  };

  const handleStatusChange = (newStatus: UserStatusFilter) => {
    setStatusFilter(newStatus);
    setPage(1);
    updateUrlParams({ status: newStatus, page: 1 });
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    updateUrlParams({ page: newPage });
  };

  const handleClearAllFilters = () => {
    setSearch("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
    router.replace(pathname, { scroll: false });
  };

  // ─── Estatísticas Agregadas (KPIs) ───────────────────────────────────────────
  const stats = useMemo(() => {
    const total = users.length;
    let activeCount = 0;
    let pendingCount = 0;
    let lockedCount = 0;
    const roleCounts: Record<string, number> = {
      ADMIN: 0,
      CURADOR: 0,
      REVISOR: 0,
      COLABORADOR: 0,
      CONSULTA: 0,
    };

    const now = new Date();
    for (const u of users) {
      if (u.active) activeCount++;
      if (!u.emailVerifiedAt) pendingCount++;
      if (u.lockedUntil && new Date(u.lockedUntil) > now) lockedCount++;
      roleCounts[u.role] = (roleCounts[u.role] ?? 0) + 1;
    }

    return { total, activeCount, pendingCount, lockedCount, roleCounts };
  }, [users]);

  // ─── Filtragem Reativa de Usuários ───────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const now = new Date();

    return users.filter((u) => {
      const matchSearch =
        !q ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.title || "").toLowerCase().includes(q) ||
        (u.department || "").toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q);

      const matchRole = roleFilter === "ALL" || u.role === roleFilter;

      let matchStatus = true;
      if (statusFilter === "ACTIVE") matchStatus = u.active;
      else if (statusFilter === "INACTIVE") matchStatus = !u.active;
      else if (statusFilter === "PENDING") matchStatus = !u.emailVerifiedAt;
      else if (statusFilter === "LOCKED")
        matchStatus = Boolean(u.lockedUntil && new Date(u.lockedUntil) > now);

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // ─── Handlers de Operações CRUD e Governança ─────────────────────────────────
  const handleUserSaved = (saved: UserSummary, inviteUrl?: string) => {
    setUsers((prev) => {
      const exists = prev.some((u) => u.id === saved.id);
      if (exists) {
        return prev.map((u) => (u.id === saved.id ? saved : u));
      }
      return [saved, ...prev];
    });

    if (inviteUrl) {
      setActionLinkData({
        title: "Convite Institucional Emitido",
        description: `Link seguro de ativação para ${saved.name} (${saved.email})`,
        link: inviteUrl,
        expiresInText: "24 horas",
      });
    }
  };

  const handleToggleStatus = async (user: UserSummary) => {
    const res = await toggleUserStatusAction(user.id);
    if (res.success) {
      toast.success(`Conta ${res.data.active ? "ativada" : "desativada"} com sucesso.`);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, active: res.data.active } : u))
      );
    } else {
      toast.error(res.error);
    }
  };

  const handleGenerateResetLink = async (user: UserSummary) => {
    const res = await generatePasswordResetLinkAction(user.id);
    if (res.success) {
      setActionLinkData({
        title: "Redefinição de Senha Gerada",
        description: `Link temporário de segurança para ${user.name || user.email}`,
        link: res.data.resetUrl,
        expiresInText: "1 hora",
      });
    } else {
      toast.error(res.error);
    }
  };

  const handleResendConfirmation = async (user: UserSummary) => {
    const res = await resendConfirmationLinkAction(user.id);
    if (res.success) {
      setActionLinkData({
        title: "Confirmação de Conta Emitida",
        description: `Link de confirmação e ativação para ${user.name || user.email}`,
        link: res.data.confirmUrl,
        expiresInText: "24 horas",
      });
    } else {
      toast.error(res.error);
    }
  };

  const handleUnlockUser = async (user: UserSummary) => {
    const res = await unlockUserAction(user.id);
    if (res.success) {
      toast.success("Conta desbloqueada com sucesso!");
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, lockedUntil: null, failedLoginAttempts: 0 } : u
        )
      );
    } else {
      toast.error(res.error);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteUserAction(deleteTarget.id);
      if (res.success) {
        toast.success(`Usuário ${deleteTarget.name || deleteTarget.email} excluído.`);
        setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
        setDeleteTarget(null);
      } else {
        toast.error(res.error);
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container-memo py-10 space-y-8">
      {/* ─── Cabeçalho Principal ─── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
            Gerenciamento de Usuários
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Governança institucional, papéis de acesso, segurança criptográfica e auditoria
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setModalUser(null);
            setModalOpen(true);
          }}
          className="flex h-11 items-center gap-2.5 rounded-pill bg-action px-6 text-sm font-bold text-on-action shadow-sm transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-md"
        >
          <HiUserPlus size={20} />
          <span>Novo Usuário</span>
        </button>
      </div>

      {/* ─── KPIs Executivos — Sincronizados com URL State ─── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
        {/* Total Cadastrado */}
        <button
          type="button"
          onClick={() => {
            setRoleFilter("ALL");
            setStatusFilter("ALL");
            setPage(1);
            updateUrlParams({ role: "ALL", status: "ALL", page: 1 });
          }}
          className={`group rounded-card border p-4 sm:p-5 text-left transition-all duration-200 ${
            roleFilter === "ALL" && statusFilter === "ALL"
              ? "border-action bg-raised ring-2 ring-action/20 shadow-sm"
              : "border-line-subtle bg-raised hover:border-line hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Total Cadastrado
            </span>
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-ink border border-line-subtle shadow-2xs transition-transform group-hover:scale-105">
              <HiUsers size={22} />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-ink">{stats.total}</div>
          <p className="text-xs text-ink-muted mt-1 font-medium">Membros da equipe</p>
        </button>

        {/* Contas Ativas */}
        <button
          type="button"
          onClick={() => {
            const next = statusFilter === "ACTIVE" ? "ALL" : "ACTIVE";
            handleStatusChange(next);
          }}
          className={`group rounded-card border p-4 sm:p-5 text-left transition-all duration-200 ${
            statusFilter === "ACTIVE"
              ? "border-action bg-raised ring-2 ring-action/20 shadow-sm"
              : "border-line-subtle bg-raised hover:border-line hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-success-ink">
              Contas Ativas
            </span>
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-success-ink border border-line-subtle shadow-2xs transition-transform group-hover:scale-105">
              <HiCheckCircle size={22} />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-ink">{stats.activeCount}</div>
          <p className="text-xs text-ink-muted mt-1 font-medium">Com permissão de acesso</p>
        </button>

        {/* Pendentes de Confirmação */}
        <button
          type="button"
          onClick={() => {
            const next = statusFilter === "PENDING" ? "ALL" : "PENDING";
            handleStatusChange(next);
          }}
          className={`group rounded-card border p-4 sm:p-5 text-left transition-all duration-200 ${
            statusFilter === "PENDING"
              ? "border-action bg-raised ring-2 ring-action/20 shadow-sm"
              : "border-line-subtle bg-raised hover:border-line hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-warning-ink">
              E-mail Pendente
            </span>
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-warning-ink border border-line-subtle shadow-2xs transition-transform group-hover:scale-105">
              <HiClock size={22} />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-ink">{stats.pendingCount}</div>
          <p className="text-xs text-ink-muted mt-1 font-medium">Aguardando confirmação</p>
        </button>

        {/* Bloqueados por Lockout */}
        <button
          type="button"
          onClick={() => {
            const next = statusFilter === "LOCKED" ? "ALL" : "LOCKED";
            handleStatusChange(next);
          }}
          className={`group rounded-card border p-4 sm:p-5 text-left transition-all duration-200 ${
            statusFilter === "LOCKED"
              ? "border-action bg-raised ring-2 ring-action/20 shadow-sm"
              : "border-line-subtle bg-raised hover:border-line hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-danger-ink">
              Lockout / Bloqueados
            </span>
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-danger-ink border border-line-subtle shadow-2xs transition-transform group-hover:scale-105">
              <HiShieldExclamation size={22} />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-ink">{stats.lockedCount}</div>
          <p className="text-xs text-ink-muted mt-1 font-medium">Protegidos contra invasão</p>
        </button>
      </div>

      {/* ─── Abas de Papéis — Sincronizadas com URL State ─── */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {ROLES_ORDER.map((roleKey) => {
          const cfg = ROLE_CONFIG[roleKey];
          const isSelected = roleFilter === roleKey;
          const IconComponent = cfg.icon;
          return (
            <button
              key={roleKey}
              type="button"
              onClick={() => handleRoleChange(isSelected ? "ALL" : roleKey)}
              className={`group flex items-center justify-between rounded-card border p-3 text-left transition-all duration-200 ${
                isSelected
                  ? "border-action bg-surface-2/40 ring-2 ring-action/15 shadow-xs"
                  : "border-line-subtle bg-raised hover:border-line hover:bg-page"
              }`}
            >
              <div className="flex items-center gap-3 truncate">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isSelected
                      ? "bg-action text-on-action border-action shadow-2xs"
                      : "bg-surface-2 text-ink-muted border-line-subtle group-hover:text-ink"
                  }`}
                >
                  <IconComponent size={20} />
                </div>
                <div className="truncate">
                  <p className="text-xs font-bold text-ink truncate">{cfg.label}</p>
                  <p className="text-[10px] text-ink-muted truncate">{cfg.description}</p>
                </div>
              </div>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ml-1 transition-colors ${
                  isSelected
                    ? "bg-action text-on-action"
                    : "bg-surface-2 text-ink-muted"
                }`}
              >
                {stats.roleCounts[roleKey] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* ─── Barra de Busca & Filtros com URL State ─── */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Campo de Busca com debounce de 300ms na URL */}
        <div className="relative w-full min-w-0 sm:min-w-72 flex-1">
          <HiMagnifyingGlass className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={20} />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Informe o nome, e-mail, cargo ou termo para buscar"
            className="h-10 w-full rounded-pill border border-line bg-page pr-9 pl-11 text-sm text-ink outline-none transition-all placeholder:text-ink-muted/60 focus:border-action focus:ring-1 focus:ring-action/20"
          />
          {search && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted hover:text-ink p-1"
              title="Limpar busca"
            >
              <HiXMark size={16} />
            </button>
          )}
        </div>

        {/* Filtro por Papel */}
        <Select
          value={roleFilter}
          onValueChange={(val) => handleRoleChange(val as Role | "ALL")}
        >
          <SelectTrigger className="h-10 w-full sm:w-[190px] rounded-pill border-line bg-page text-sm text-ink focus:border-action focus:ring-1 focus:ring-action/20">
            <div className="flex items-center gap-2">
              <HiFunnel size={18} className="text-ink-muted" />
              <SelectValue placeholder="Todos os papéis" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os papéis</SelectItem>
            {ROLES_ORDER.map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_MAP[r] ?? r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Filtro por Status */}
        <Select
          value={statusFilter}
          onValueChange={(val) => handleStatusChange(val as UserStatusFilter)}
        >
          <SelectTrigger className="h-10 w-full sm:w-[190px] rounded-pill border-line bg-page text-sm text-ink focus:border-action focus:ring-1 focus:ring-action/20">
            <div className="flex items-center gap-2">
              <HiShieldCheck size={18} className="text-ink-muted" />
              <SelectValue placeholder="Todos os status" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os status</SelectItem>
            <SelectItem value="ACTIVE">Apenas Ativos</SelectItem>
            <SelectItem value="INACTIVE">Apenas Inativos</SelectItem>
            <SelectItem value="PENDING">E-mail Pendente</SelectItem>
            <SelectItem value="LOCKED">Bloqueados por Lockout</SelectItem>
          </SelectContent>
        </Select>

        {(search || roleFilter !== "ALL" || statusFilter !== "ALL" || page > 1) && (
          <button
            type="button"
            onClick={handleClearAllFilters}
            className="flex h-10 items-center gap-1.5 rounded-pill border border-line bg-page px-4 text-xs font-semibold text-ink-muted transition-all hover:bg-raised hover:text-ink"
          >
            <HiArrowPath size={16} />
            <span>Limpar filtros</span>
          </button>
        )}

        <span className="ml-auto whitespace-nowrap text-xs font-medium text-ink-muted">
          {filtered.length} {filtered.length === 1 ? "usuário encontrado" : "usuários encontrados"}
        </span>
      </div>

      {/* ─── Tabela de Usuários — Estilo Elegante e Coeso ─── */}
      <div className="overflow-hidden rounded-card border border-line-subtle bg-raised shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-line-subtle bg-surface-2/60">
                <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Usuário & Perfil
                </th>
                <th className="hidden px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-ink-muted md:table-cell">
                  Função Institucional
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Status & Segurança
                </th>
                <th className="hidden px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-ink-muted lg:table-cell">
                  Último Acesso
                </th>
                <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Ações de Governança
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-ink-muted shadow-2xs">
                        <HiUsers size={24} />
                      </div>
                      <div>
                        <p className="font-bold text-sm text-ink">Nenhum usuário encontrado</p>
                        <p className="mt-1 text-xs text-ink-muted">
                          Ajuste os filtros de busca para encontrar outros membros ou cadastre um novo.
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                paged.map((u) => {
                  const isSelf = u.id === currentUserId;
                  const isLocked = Boolean(u.lockedUntil && new Date(u.lockedUntil) > new Date());
                  const roleCfg = ROLE_CONFIG[u.role] ?? {
                    label: ROLE_MAP[u.role] ?? u.role,
                    description: "",
                    icon: HiUsers,
                  };
                  const RoleIcon = roleCfg.icon;

                  return (
                    <tr key={u.id} className="group transition-colors hover:bg-page/60">
                      {/* Usuário & Perfil */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3.5">
                          {/* Avatar Elegante com Cor do Sistema */}
                          <div className="relative shrink-0">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-action text-on-action font-black text-sm shadow-2xs">
                              {initials(u.name, u.email)}
                            </div>
                            <span
                              title={isLocked ? "Bloqueado por tentativas" : u.active ? "Conta Ativa" : "Conta Inativa"}
                              className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-raised ${
                                isLocked
                                  ? "bg-danger animate-pulse"
                                  : u.active
                                  ? "bg-success-ink"
                                  : "bg-ink-muted/40"
                              }`}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm text-ink truncate">
                                {u.name || "Sem nome cadastrado"}
                              </span>
                              {isSelf && (
                                <span className="rounded-full bg-action/10 px-2 py-0.2 text-[10px] font-bold text-action">
                                  você
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-ink-muted truncate mt-0.5">
                              <HiEnvelope size={15} className="shrink-0 text-ink-muted" />
                              <span className="truncate">{u.email}</span>
                            </div>

                            {/* Cargo, Departamento e Telefone */}
                            <div className="flex items-center gap-2 text-[11px] text-ink-2 mt-1.5 flex-wrap">
                              {u.title ? (
                                <span className="flex items-center gap-1 font-medium text-ink bg-surface-2 px-2 py-0.5 rounded-md border border-line-subtle">
                                  <HiBriefcase size={14} className="text-ink-muted shrink-0" />
                                  <span>{u.title}</span>
                                </span>
                              ) : (
                                <span className="text-ink-muted/50 text-[10px] italic">Cargo não atribuído</span>
                              )}

                              {u.department && (
                                <span className="flex items-center gap-1 text-ink-muted bg-surface-2/60 px-2 py-0.5 rounded-md border border-line-subtle">
                                  <HiBuildingOffice2 size={14} className="shrink-0" />
                                  <span>{u.department}</span>
                                </span>
                              )}

                              {u.phone && (
                                <span className="flex items-center gap-1 text-ink-muted bg-surface-2/60 px-2 py-0.5 rounded-md border border-line-subtle">
                                  <HiPhone size={14} className="shrink-0" />
                                  <span>{u.phone}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Função Institucional — Elegante e sem cores estridentes */}
                      <td className="hidden px-5 py-4 md:table-cell">
                        <span className="inline-flex items-center gap-2 rounded-pill border border-line-subtle bg-surface-2/80 px-3 py-1.5 text-xs font-semibold text-ink shadow-2xs">
                          <RoleIcon size={17} className="text-action shrink-0" />
                          <span>{roleCfg.label}</span>
                        </span>
                      </td>

                      {/* Status & Segurança */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1 items-start">
                          {isLocked ? (
                            <span className="inline-flex items-center gap-1.5 rounded-pill bg-danger/15 px-2.5 py-1 text-[11px] font-bold text-danger-ink border border-danger-ink/30 animate-pulse">
                              <HiShieldExclamation size={15} />
                              Lockout Ativo
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[11px] font-semibold border ${
                                u.active
                                  ? "bg-success/15 text-success-ink border-success-ink/20"
                                  : "bg-surface-2 text-ink-muted border-line-subtle"
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${u.active ? "bg-success-ink" : "bg-ink-muted/40"}`} />
                              <span>{u.active ? "Conta Ativa" : "Conta Inativa"}</span>
                            </span>
                          )}

                          {u.emailVerifiedAt ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-success-ink font-medium">
                              <HiCheckCircle size={14} />
                              <span>E-mail verificado</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-warning-ink font-medium">
                              <HiClock size={14} />
                              <span>Confirmação pendente</span>
                            </span>
                          )}

                          {u.forcePasswordChange && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-warning/15 px-1.5 py-0.5 text-[10px] font-bold text-warning-ink border border-warning-ink/30">
                              <HiKey size={13} />
                              <span>Troca obrigatória</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Último Acesso */}
                      <td className="hidden px-5 py-4 lg:table-cell">
                        {u.lastLoginAt ? (
                          <div className="text-xs text-ink-2">
                            <p className="font-semibold text-ink">
                              {new Date(u.lastLoginAt).toLocaleDateString("pt-BR", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                            <p className="text-[11px] text-ink-muted mt-0.5">
                              às{" "}
                              {new Date(u.lastLoginAt).toLocaleTimeString("pt-BR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-md bg-surface-2 px-2 py-0.5 text-xs text-ink-muted italic border border-line-subtle">
                            Nunca acessou
                          </span>
                        )}
                      </td>

                      {/* Ações de Governança */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Desbloquear Conta (em caso de lockout) */}
                          {isLocked && (
                            <button
                              type="button"
                              onClick={() => handleUnlockUser(u)}
                              title="Desbloquear conta imediatamente"
                              className="flex h-9 w-9 items-center justify-center rounded-xl border border-danger-ink/40 bg-danger/15 text-danger-ink hover:bg-danger/25 transition-all shadow-2xs animate-pulse"
                            >
                              <HiLockOpen size={20} />
                            </button>
                          )}

                          {/* Reenviar Confirmação / Convite */}
                          {!u.emailVerifiedAt && (
                            <button
                              type="button"
                              onClick={() => handleResendConfirmation(u)}
                              title="Gerar e copiar link de ativação por e-mail"
                              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink-muted hover:text-warning-ink hover:border-warning-ink/40 hover:bg-warning/10 transition-all shadow-2xs"
                            >
                              <HiEnvelope size={20} />
                            </button>
                          )}

                          {/* Redefinir Senha */}
                          <button
                            type="button"
                            onClick={() => handleGenerateResetLink(u)}
                            title="Gerar link criptográfico de redefinição de senha"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink-muted hover:text-ink hover:border-line hover:bg-surface-2 transition-all shadow-2xs"
                          >
                            <HiKey size={20} />
                          </button>

                          {/* Trilha de Auditoria */}
                          <button
                            type="button"
                            onClick={() => setAuditTarget(u)}
                            title="Visualizar histórico de auditoria deste usuário"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink-muted hover:text-ink hover:border-line hover:bg-surface-2 transition-all shadow-2xs"
                          >
                            <HiDocumentMagnifyingGlass size={20} />
                          </button>

                          {/* Alternar Status (Ativo / Inativo) */}
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(u)}
                              title={u.active ? "Desativar conta do usuário" : "Ativar conta do usuário"}
                              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink-muted hover:text-ink hover:border-line hover:bg-surface-2 transition-all shadow-2xs"
                            >
                              {u.active ? (
                                <HiCheck size={20} className="text-success-ink" />
                              ) : (
                                <HiNoSymbol size={20} className="text-ink-muted/50" />
                              )}
                            </button>
                          )}

                          {/* Editar Cadastro & Governança */}
                          <button
                            type="button"
                            onClick={() => {
                              setModalUser(u);
                              setModalOpen(true);
                            }}
                            title="Editar dados, cargo, função e parâmetros de segurança"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink-muted hover:text-ink hover:border-action/60 hover:bg-action/5 transition-all shadow-2xs"
                          >
                            <HiPencilSquare size={20} />
                          </button>

                          {/* Excluir Usuário */}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            disabled={isSelf}
                            title={isSelf ? "Você não pode excluir sua própria conta institucional" : "Excluir usuário"}
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink-muted hover:text-danger-ink hover:border-danger-ink/40 hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-30 transition-all shadow-2xs"
                          >
                            <HiTrash size={20} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação Sincronizada com a URL */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-line-subtle bg-page/50 px-5 py-3.5">
            <p className="text-xs font-medium text-ink-muted">
              Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} de {filtered.length} usuários
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handlePageChange(Math.max(1, safePage - 1))}
                disabled={safePage <= 1}
                className="h-8 rounded-pill border border-line bg-raised px-3 text-xs font-semibold text-ink transition-colors hover:bg-page disabled:opacity-40"
              >
                ← Anterior
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handlePageChange(item)}
                  className={`h-8 w-8 rounded-pill text-xs font-bold transition-all ${
                    item === safePage
                      ? "bg-action text-on-action shadow-2xs"
                      : "border border-line bg-raised text-ink hover:bg-page"
                  }`}
                >
                  {item}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handlePageChange(Math.min(totalPages, safePage + 1))}
                disabled={safePage >= totalPages}
                className="h-8 rounded-pill border border-line bg-raised px-3 text-xs font-semibold text-ink transition-colors hover:bg-page disabled:opacity-40"
              >
                Próxima →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ─── Modais & Drawers ─── */}
      <UserModal
        isOpen={modalOpen}
        user={modalUser}
        onClose={() => {
          setModalOpen(false);
          setModalUser(null);
        }}
        onSuccess={handleUserSaved}
      />

      <ActionLinkModal
        title={actionLinkData?.title ?? ""}
        description={actionLinkData?.description ?? ""}
        link={actionLinkData?.link ?? null}
        expiresInText={actionLinkData?.expiresInText ?? ""}
        onClose={() => setActionLinkData(null)}
      />

      <UserAuditDrawer
        userId={auditTarget?.id ?? null}
        userName={auditTarget?.name ?? null}
        userEmail={auditTarget?.email ?? null}
        onClose={() => setAuditTarget(null)}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Excluir Usuário Institucional"
        description={`Deseja realmente remover permanentemente o usuário ${
          deleteTarget?.name || deleteTarget?.email
        }? Esta ação é irreversível e será auditada.`}
        confirmText={deleting ? "Excluindo..." : "Excluir Definitivamente"}
        cancelText="Cancelar"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
