"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  UserPlus, Search, X, Users, Shield, Eye, CheckCircle,
  ChevronDown, Pencil, Trash2, Mail, Crown, Filter,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";
import { ROLE_MAP } from "@/lib/constants";
import { Role } from "@/generated/prisma";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ─── Types ────────────────────────────────────────────────────────────────────
interface User {
  id: string;
  name: string | null;
  email: string | null;
  role: Role;
  createdAt: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const ROLES: Role[] = [Role.ADMIN, Role.CURADOR, Role.REVISOR, Role.COLABORADOR, Role.CONSULTA];

const ROLE_CONFIG: Record<
  string,
  { label: string; color: string; bg: string; icon: React.ReactNode }
> = {
  [Role.ADMIN]: { label: "Administrador", color: "text-red-700", bg: "bg-red-50 ring-red-200", icon: <Crown size={11} /> },
  [Role.CURADOR]: { label: "Aprovador", color: "text-violet-700", bg: "bg-violet-50 ring-violet-200", icon: <CheckCircle size={11} /> },
  APPROVER: { label: "Aprovador", color: "text-violet-700", bg: "bg-violet-50 ring-violet-200", icon: <CheckCircle size={11} /> },
  [Role.REVISOR]: { label: "Revisor", color: "text-blue-700", bg: "bg-blue-50 ring-blue-200", icon: <Eye size={11} /> },
  REVIEWER: { label: "Revisor", color: "text-blue-700", bg: "bg-blue-50 ring-blue-200", icon: <Eye size={11} /> },
  [Role.COLABORADOR]: { label: "Editor", color: "text-emerald-700", bg: "bg-emerald-50 ring-emerald-200", icon: <Pencil size={11} /> },
  EDITOR: { label: "Editor", color: "text-emerald-700", bg: "bg-emerald-50 ring-emerald-200", icon: <Pencil size={11} /> },
  [Role.CONSULTA]: { label: "Visitante", color: "text-gray-600", bg: "bg-gray-100 ring-gray-200", icon: <Users size={11} /> },
  VISITOR: { label: "Visitante", color: "text-gray-600", bg: "bg-gray-100 ring-gray-200", icon: <Users size={11} /> },
};

const METRIC_ROLES: {
  key: Role;
  icon: React.ReactNode;
  label: string;
  color: string;
}[] = [
  { key: Role.ADMIN, icon: <Crown size={18} />, label: "Admins", color: "text-action" },
  { key: Role.CURADOR, icon: <CheckCircle size={18} />, label: "Aprovadores", color: "text-action" },
  { key: Role.REVISOR, icon: <Eye size={18} />, label: "Revisores", color: "text-action" },
  { key: Role.COLABORADOR, icon: <Pencil size={18} />, label: "Editores", color: "text-action" },
  { key: Role.CONSULTA, icon: <Users size={18} />, label: "Visitantes", color: "text-ink-muted" },
];

const PAGE_SIZE = 10;

function getPageList(current: number, total: number): Array<number | '...'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const delta = 2;
  const left = Math.max(2, current - delta);
  const right = Math.min(total - 1, current + delta);
  const items: Array<number | '...'> = [1];
  if (left > 2) items.push('...');
  for (let i = left; i <= right; i++) items.push(i);
  if (right < total - 1) items.push('...');
  items.push(total);
  return items;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function initials(name: string | null, email: string | null): string {
  if (name) {
    const parts = name.trim().split(" ").filter(Boolean);
    if (parts.length >= 2)
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return parts[0]?.[0]?.toUpperCase() ?? "?";
  }
  return email?.[0]?.toUpperCase() ?? "?";
}

function avatarColor(id: string): string {
  const colors = [
    "from-red-400 to-red-600",
    "from-violet-400 to-violet-600",
    "from-blue-400 to-blue-600",
    "from-emerald-400 to-emerald-600",
    "from-amber-400 to-amber-600",
    "from-pink-400 to-pink-600",
    "from-indigo-400 to-indigo-600",
    "from-teal-400 to-teal-600",
  ];
  let hash = 0;
  for (let i = 0; i < id.length; i++)
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function RoleBadge({ role }: { role: Role }) {
  const cfg = ROLE_CONFIG[role] ?? { label: ROLE_MAP[role] ?? role, color: "text-ink-muted", bg: "bg-surface-2 ring-line", icon: <Users size={11} /> };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${cfg.bg} ${cfg.color}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

function Avatar({ user }: { user: User }) {
  return (
    <div
      className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${avatarColor(user.id)} text-sm font-bold text-white shadow-sm`}
    >
      {initials(user.name, user.email)}
    </div>
  );
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse border-b border-line-subtle">
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-surface-2" />
          <div className="space-y-1">
            <div className="h-3.5 w-28 rounded bg-surface-2" />
            <div className="h-3 w-20 rounded bg-page" />
          </div>
        </div>
      </td>
      <td className="px-5 py-4">
        <div className="h-3.5 w-40 rounded bg-surface-2" />
      </td>
      <td className="px-5 py-4">
        <div className="h-6 w-24 rounded-full bg-surface-2" />
      </td>
      <td className="px-5 py-4">
        <div className="h-3.5 w-20 rounded bg-surface-2" />
      </td>
      <td className="px-5 py-4">
        <div className="h-8 w-8 rounded-lg bg-surface-2" />
      </td>
    </tr>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────
interface EditModalProps {
  user: User | null;
  onClose: () => void;
  onSaved: (updated: User) => void;
}

function EditModal({ user, onClose, onSaved }: EditModalProps) {
  useBodyScrollLock(Boolean(user));
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<Role>(user?.role ?? "CONSULTA");
  const [loading, setLoading] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setName(user.name ?? "");
      setEmail(user.email ?? "");
      setRole(user.role);
      setTimeout(() => nameRef.current?.focus(), 50);
    }
  }, [user]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao atualizar");
        return;
      }
      toast.success("Usuário atualizado");
      onSaved({ ...user, name, email, role });
      onClose();
    } catch {
      toast.error("Erro de rede");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-card border border-line-subtle bg-page p-0 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line-subtle px-6 py-5">
          <div className="flex items-center gap-3">
            <Avatar user={user} />
            <div>
              <h2 className="text-base font-bold text-ink">
                Editar Usuário
              </h2>
              <p className="text-xs text-ink-muted">
                Atualize nome, e-mail ou função
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-raised hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink-2">
              Nome completo
            </label>
            <input
              ref={nameRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-sm border border-line bg-page px-3.5 py-2.5 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action/20"
              placeholder="Nome completo do usuário"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink-2">
              E-mail
            </label>
            <div className="relative">
              <Mail className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={15} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-sm border border-line bg-page py-2.5 pr-3.5 pl-10 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action/20"
                placeholder="usuario@instituicao.org.br"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink-2">
              Função / Papel
            </label>
            <Select value={role} onValueChange={(val) => setRole(val as Role)}>
              <SelectTrigger className="w-full rounded-sm border-line bg-page py-2.5 text-sm text-ink focus:border-action focus:ring-1 focus:ring-action/20">
                <div className="flex items-center gap-2">
                  <Shield size={15} className="text-ink-muted" />
                  <SelectValue placeholder="Selecione o papel" />
                </div>
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_MAP[r] ?? r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-pill border border-line bg-page px-4 py-2.5 text-sm font-semibold text-ink-2 transition-all hover:bg-raised disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:bg-action-hover disabled:opacity-50"
            >
              {loading && (
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-on-action/30 border-t-on-action" />
              )}
              {loading ? "Salvando..." : "Salvar Alterações"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function UsersPage() {
  const { data: session } = useSession();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (!data.error) setUsers(data);
    } catch {
      toast.error("Erro ao carregar usuários");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Metrics per role
  const metrics = useMemo(() => {
    const counts: Record<string, number> = {
      ADMIN: 0, CURADOR: 0, APPROVER: 0, REVISOR: 0, REVIEWER: 0, COLABORADOR: 0, EDITOR: 0, CONSULTA: 0, VISITOR: 0,
    };
    for (const u of users) counts[u.role] = (counts[u.role] ?? 0) + 1;
    return counts;
  }, [users]);

  // Filtered list
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return users.filter((u) => {
      const matchSearch =
        !q ||
        (u.name ?? "").toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q);
      const matchRole = roleFilter === "ALL" || u.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [users, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [search, roleFilter]);

  // Handlers
  const handleSaved = (updated: User) => {
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao remover");
        return;
      }
      toast.success(`${deleteTarget.name ?? deleteTarget.email} removido`);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      toast.error("Erro de rede");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="container-memo py-10 space-y-8">
        {/* ── Header ── */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
              Gerenciar Usuários
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {users.length}{" "}
              {users.length === 1 ? "usuário cadastrado" : "usuários cadastrados"}{" "}
              no sistema
            </p>
          </div>
          <Link
            href="/admin/users/create"
            className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg"
          >
            <UserPlus size={16} /> Novo Usuário
          </Link>
        </div>

        {/* ── Metrics Cards ── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {METRIC_ROLES.map(({ key, icon, label, color }) => (
            <button
              key={key}
              onClick={() =>
                setRoleFilter((prev) => (prev === key ? "ALL" : key))
              }
              className={`group relative overflow-hidden rounded-card border p-4 text-left transition-all duration-200 hover:shadow-md ${
                roleFilter === key
                  ? "border-action bg-action/10 shadow-sm ring-2 ring-action/20"
                  : "border-line-subtle bg-raised hover:border-line"
              }`}
            >
              <div className={`mb-2 ${color}`}>{icon}</div>
              <div className="text-2xl font-black text-ink">
                {loading ? (
                  <div className="h-7 w-8 animate-pulse rounded bg-surface-2" />
                ) : (
                  metrics[key] ?? 0
                )}
              </div>
              <div className="mt-0.5 text-xs font-medium text-ink-muted">
                {label}
              </div>
              {roleFilter === key && (
                <div className="absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-action text-on-action">
                  <X size={9} />
                </div>
              )}
            </button>
          ))}
        </div>

        {/* ── Filters ── */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={15} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome ou e-mail..."
              className="w-full rounded-sm border border-line bg-page py-2.5 pr-3.5 pl-10 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action/20"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <Select
            value={roleFilter}
            onValueChange={(val) => setRoleFilter(val as Role | "ALL")}
          >
            <SelectTrigger className="w-[190px] rounded-sm border-line bg-page py-2.5 text-sm text-ink focus:border-action focus:ring-1 focus:ring-action/20">
              <div className="flex items-center gap-2">
                <Filter size={14} className="text-ink-muted" />
                <SelectValue placeholder="Todos os papéis" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os papéis</SelectItem>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {ROLE_MAP[r] ?? r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(search || roleFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearch("");
                setRoleFilter("ALL");
              }}
              className="flex items-center gap-1.5 rounded-pill border border-line bg-page px-3.5 py-2.5 text-sm text-ink-muted transition-all hover:bg-raised hover:text-ink"
            >
              <X size={13} /> Limpar filtros
            </button>
          )}

          <span className="ml-auto whitespace-nowrap text-xs text-ink-muted">
            {filtered.length}{" "}
            {filtered.length === 1 ? "resultado" : "resultados"}
          </span>
        </div>

        {/* ── Table ── */}
        <div className="overflow-hidden rounded-card border border-line-subtle bg-raised shadow-sm">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-line-subtle bg-surface-2/60">
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Usuário
                </th>
                <th className="hidden px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted md:table-cell">
                  E-mail
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Função
                </th>
                <th className="hidden px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted sm:table-cell">
                  Cadastro
                </th>
                <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonRow key={i} />
                ))
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-ink-muted">
                        <Users size={24} />
                      </div>
                      <div>
                        <p className="font-semibold text-ink">
                          Nenhum usuário encontrado
                        </p>
                        <p className="mt-1 text-sm text-ink-muted">
                          {search || roleFilter !== "ALL"
                            ? "Tente outros filtros de busca"
                            : "Crie o primeiro usuário do sistema"}
                        </p>
                      </div>
                      {(search || roleFilter !== "ALL") && (
                        <button
                          onClick={() => {
                            setSearch("");
                            setRoleFilter("ALL");
                          }}
                          className="mt-1 rounded-pill border border-line bg-page px-3.5 py-2 text-sm text-ink hover:bg-raised"
                        >
                          Limpar filtros
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paged.map((user) => (
                  <tr
                    key={user.id}
                    className="group transition-colors hover:bg-page/50"
                  >
                    {/* Name + Avatar */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar user={user} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {user.name ?? (
                              <span className="italic text-ink-muted">
                                sem nome
                              </span>
                            )}
                            {session?.user?.email === user.email && (
                              <span className="ml-1.5 rounded-full bg-action/10 px-2 py-0.5 text-[10px] font-semibold text-action">
                                você
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-ink-muted md:hidden">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="hidden px-5 py-4 md:table-cell">
                      <span className="flex items-center gap-1.5 text-sm text-ink-2">
                        <Mail size={13} className="shrink-0 text-ink-muted" />
                        {user.email}
                      </span>
                    </td>

                    {/* Role */}
                    <td className="px-5 py-4">
                      <RoleBadge role={user.role} />
                    </td>

                    {/* Date */}
                    <td className="hidden px-5 py-4 sm:table-cell">
                      <span className="text-sm text-ink-muted">
                        {new Date(user.createdAt).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setEditUser(user)}
                          title="Editar usuário"
                          className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-action/10 hover:text-action"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(user)}
                          disabled={session?.user?.email === user.email}
                          title={
                            session?.user?.email === user.email
                              ? "Você não pode remover sua própria conta"
                              : "Remover usuário"
                          }
                          className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-danger-ink/10 hover:text-danger-ink disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-line-subtle bg-page/50 px-5 py-3.5">
              <p className="text-xs text-ink-muted">
                Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} de{" "}
                {filtered.length}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="rounded-pill border border-line bg-raised px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-page disabled:opacity-40"
                >
                  ← Anterior
                </button>
                {getPageList(safePage, totalPages).map((item, idx) => {
                  if (item === '...') {
                    return (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1 text-xs font-semibold text-ink-muted"
                      >
                        …
                      </span>
                    );
                  }
                  return (
                    <button
                      key={item}
                      onClick={() => setPage(item)}
                      className={`h-7 w-7 rounded-pill text-xs font-semibold transition-colors ${
                        item === safePage
                          ? "bg-action text-on-action"
                          : "border border-line bg-raised text-ink hover:bg-page"
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="rounded-pill border border-line bg-raised px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-page disabled:opacity-40"
                >
                  Próxima →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      <EditModal
        user={editUser}
        onClose={() => setEditUser(null)}
        onSaved={handleSaved}
      />
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remover Usuário"
        description={`Tem certeza que deseja remover permanentemente ${
          deleteTarget?.name ?? deleteTarget?.email
        }? Esta ação não pode ser desfeita.`}
        confirmText="Remover Permanentemente"
      />
    </>
  );
}
