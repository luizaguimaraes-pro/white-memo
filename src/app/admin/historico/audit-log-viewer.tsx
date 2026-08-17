'use client';

import { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Search,
  Clock,
  User as UserIcon,
  LayoutTemplate,
  Image as ImageIcon,
  Trash2,
  RotateCcw,
  Palette,
  Plus,
  FileEdit,
  FolderPlus,
  FolderEdit,
  Layers,
  UserPlus,
  UserCheck,
  KeyRound,
  LogIn,
  Eye,
  X,
  FileText,
} from 'lucide-react';

export interface SerializedAuditEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  before: unknown;
  after: unknown;
  createdAt: string;
  user: {
    name: string;
    email: string;
  } | null;
}

interface ActionMeta {
  label: string;
  category: 'all' | 'home' | 'acervo' | 'pessoas' | 'usuarios' | 'sistema';
  variant: 'emerald' | 'blue' | 'amber' | 'red' | 'purple' | 'slate';
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const ACTION_CONFIG: Record<string, ActionMeta> = {
  HOME_ATUALIZADA: {
    label: 'Home atualizada',
    category: 'home',
    variant: 'blue',
    icon: LayoutTemplate,
  },
  HOME_IMAGEM_ENVIADA: {
    label: 'Imagem enviada para a Home',
    category: 'home',
    variant: 'emerald',
    icon: ImageIcon,
  },
  HOME_IMAGEM_REMOVIDA: {
    label: 'Imagem da Home removida',
    category: 'home',
    variant: 'amber',
    icon: Trash2,
  },
  HOME_RESTAURADA: {
    label: 'Home restaurada do arquivo',
    category: 'home',
    variant: 'purple',
    icon: RotateCcw,
  },
  APARENCIA_ATUALIZADA: {
    label: 'Aparência alterada',
    category: 'sistema',
    variant: 'purple',
    icon: Palette,
  },
  ITEM_CRIADO: {
    label: 'Item de acervo criado',
    category: 'acervo',
    variant: 'emerald',
    icon: Plus,
  },
  ITEM_ATUALIZADO: {
    label: 'Item de acervo alterado',
    category: 'acervo',
    variant: 'blue',
    icon: FileEdit,
  },
  ITEM_EXCLUIDO: {
    label: 'Item de acervo excluído',
    category: 'acervo',
    variant: 'red',
    icon: Trash2,
  },
  COLECAO_CRIADA: {
    label: 'Coleção criada',
    category: 'pessoas',
    variant: 'emerald',
    icon: FolderPlus,
  },
  COLECAO_ATUALIZADA: {
    label: 'Coleção alterada',
    category: 'pessoas',
    variant: 'blue',
    icon: FolderEdit,
  },
  COLECAO_EXCLUIDA: {
    label: 'Coleção excluída',
    category: 'pessoas',
    variant: 'red',
    icon: Trash2,
  },
  GRUPO_CRIADO: {
    label: 'Grupo criado',
    category: 'pessoas',
    variant: 'emerald',
    icon: Layers,
  },
  GRUPO_ATUALIZADO: {
    label: 'Grupo alterado',
    category: 'pessoas',
    variant: 'blue',
    icon: Layers,
  },
  GRUPO_EXCLUIDO: {
    label: 'Grupo excluído',
    category: 'pessoas',
    variant: 'red',
    icon: Trash2,
  },
  PESSOA_CRIADA: {
    label: 'Personalidade criada',
    category: 'pessoas',
    variant: 'emerald',
    icon: UserPlus,
  },
  PESSOA_EDITADA: {
    label: 'Personalidade alterada',
    category: 'pessoas',
    variant: 'blue',
    icon: UserCheck,
  },
  PESSOA_EXCLUIDA: {
    label: 'Personalidade excluída',
    category: 'pessoas',
    variant: 'red',
    icon: Trash2,
  },
  USUARIO_CRIADO: {
    label: 'Novo usuário cadastrado',
    category: 'usuarios',
    variant: 'emerald',
    icon: UserPlus,
  },
  USUARIO_ATUALIZADO: {
    label: 'Usuário alterado',
    category: 'usuarios',
    variant: 'blue',
    icon: UserCheck,
  },
  USUARIO_EXCLUIDO: {
    label: 'Usuário excluído',
    category: 'usuarios',
    variant: 'red',
    icon: Trash2,
  },
  SENHA_ALTERADA: {
    label: 'Senha alterada',
    category: 'usuarios',
    variant: 'amber',
    icon: KeyRound,
  },
  LOGIN: {
    label: 'Login efetuado',
    category: 'usuarios',
    variant: 'slate',
    icon: LogIn,
  },
  CADASTRO: {
    label: 'Conta cadastrada',
    category: 'usuarios',
    variant: 'emerald',
    icon: UserPlus,
  },
};

const VARIANT_STYLES: Record<string, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  blue: 'bg-blue-50 text-blue-700 border-blue-200/80',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/80',
  red: 'bg-rose-50 text-rose-700 border-rose-200/80',
  purple: 'bg-purple-50 text-purple-700 border-purple-200/80',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

function formatEntityLabel(entity: string, entityId: string): string {
  if (entity === 'SystemSetting') {
    if (entityId === 'home_sections') return 'Home: Seções da Página';
    if (entityId === 'home_images') return 'Home: Mídias & Imagens';
    if (entityId === 'brand_config') return 'Configuração da Marca';
    return `Configuração (${entityId})`;
  }
  const map: Record<string, string> = {
    Item: 'Acervo (Item)',
    Collection: 'Coleção',
    Group: 'Grupo',
    Person: 'Personalidade',
    User: 'Usuário',
  };
  const label = map[entity] ?? entity;
  return `${label} #${entityId.slice(0, 8)}`;
}

function formatDate(isoString: string) {
  const date = new Date(isoString);
  return {
    full: date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    timeOnly: date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function AuditLogViewer({ entries }: { entries: SerializedAuditEntry[] }) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'home' | 'acervo' | 'pessoas' | 'usuarios' | 'sistema'>('all');
  const [inspectingEntry, setInspectingEntry] = useState<SerializedAuditEntry | null>(null);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const meta = ACTION_CONFIG[entry.action];
      if (selectedCategory !== 'all' && meta?.category !== selectedCategory) {
        return false;
      }

      if (!search.trim()) return true;
      const term = search.toLowerCase();
      const actionLabel = (meta?.label ?? entry.action).toLowerCase();
      const userName = (entry.user?.name ?? 'Usuário').toLowerCase();
      const userEmail = (entry.user?.email ?? '').toLowerCase();
      const entityName = entry.entity.toLowerCase();
      const entityId = entry.entityId.toLowerCase();

      return (
        actionLabel.includes(term) ||
        entry.action.toLowerCase().includes(term) ||
        userName.includes(term) ||
        userEmail.includes(term) ||
        entityName.includes(term) ||
        entityId.includes(term)
      );
    });
  }, [entries, search, selectedCategory]);

  const stats = useMemo(() => {
    const today = new Date().toDateString();
    const todayCount = entries.filter((e) => new Date(e.createdAt).toDateString() === today).length;
    return {
      total: entries.length,
      todayCount,
      lastDate: entries[0] ? formatDate(entries[0].createdAt).full : 'Nenhum registro',
    };
  }, [entries]);

  return (
    <div className="space-y-6">
      {/* Cards de Resumo */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-line-subtle bg-surface p-5 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-action/10 text-action">
            <ShieldCheck size={24} />
          </div>
          <div>
            <span className="text-2xl font-bold text-ink">{stats.total}</span>
            <p className="text-xs text-ink-muted">Registros auditados</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line-subtle bg-surface p-5 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Clock size={24} />
          </div>
          <div>
            <span className="text-2xl font-bold text-ink">{stats.todayCount}</span>
            <p className="text-xs text-ink-muted">Alterações hoje</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line-subtle bg-surface p-5 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <UserIcon size={24} />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-xs font-bold text-ink">{stats.lastDate}</span>
            <p className="text-xs text-ink-muted">Último evento registrado</p>
          </div>
        </div>
      </div>

      {/* Barra de Busca e Filtros */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Input de Busca */}
        <div className="relative min-w-0 flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por ação, usuário ou recurso..."
            className="w-full rounded-pill border border-line-subtle bg-surface py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action focus:outline-none shadow-xs"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Categoria / Filtros */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'home', label: 'Home' },
            { id: 'acervo', label: 'Acervo' },
            { id: 'pessoas', label: 'Coleções & Pessoas' },
            { id: 'usuarios', label: 'Usuários' },
            { id: 'sistema', label: 'Sistema' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as typeof selectedCategory)}
              className={`rounded-pill px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-action text-on-action shadow-xs'
                  : 'bg-raised text-ink-2 hover:bg-surface-2-hover'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Registros do Histórico */}
      {filteredEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-subtle bg-surface p-12 text-center">
          <FileText size={32} className="mb-3 text-ink-muted" />
          <h3 className="text-base font-semibold text-ink">Nenhum evento encontrado</h3>
          <p className="mt-1 text-xs text-ink-muted">
            Tente buscar com outros termos ou selecione uma categoria diferente.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line-subtle bg-surface shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line-subtle bg-raised/60 text-xs font-semibold text-ink-muted uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Data & Hora</th>
                  <th className="px-5 py-3.5">Ação Realizada</th>
                  <th className="px-5 py-3.5">Usuário / Autor</th>
                  <th className="px-5 py-3.5">Recurso / Entidade</th>
                  <th className="px-5 py-3.5 text-right">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filteredEntries.map((entry) => {
                  const meta = ACTION_CONFIG[entry.action] ?? {
                    label: entry.action,
                    variant: 'slate',
                    icon: ShieldCheck,
                  };
                  const Icon = meta.icon;
                  const dateInfo = formatDate(entry.createdAt);
                  const hasDetails = Boolean(entry.before || entry.after);

                  return (
                    <tr
                      key={entry.id}
                      className="transition-colors hover:bg-surface-hover/80"
                    >
                      {/* Data & Hora */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                            {dateInfo.full}
                          </span>
                        </div>
                      </td>

                      {/* Ação */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-xs font-semibold shadow-2xs ${
                            VARIANT_STYLES[meta.variant]
                          }`}
                        >
                          <Icon size={14} />
                          {meta.label}
                        </span>
                      </td>

                      {/* Usuário / Autor */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        {entry.user ? (
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-bold text-link shadow-2xs">
                              {getInitials(entry.user.name)}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-ink">
                                {entry.user.name}
                              </span>
                              <span className="text-[11px] text-ink-muted">
                                {entry.user.email}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs italic text-ink-muted">Sistema</span>
                        )}
                      </td>

                      {/* Recurso / Entidade */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md border border-line-subtle bg-sunken px-2.5 py-1 font-mono text-xs text-ink-2">
                          {formatEntityLabel(entry.entity, entry.entityId)}
                        </span>
                      </td>

                      {/* Botão Ver Detalhes */}
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {hasDetails ? (
                          <button
                            onClick={() => setInspectingEntry(entry)}
                            className="inline-flex items-center gap-1 rounded-pill border border-line-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-surface-2-hover hover:text-ink cursor-pointer shadow-2xs"
                          >
                            <Eye size={13} />
                            Ver Dados
                          </button>
                        ) : (
                          <span className="text-xs text-ink-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Inspeção de Dados (Before/After JSON) */}
      {inspectingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-line-subtle bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-line-subtle bg-raised px-6 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-action" />
                <h3 className="text-base font-bold text-ink">
                  Detalhes do Registro #{inspectingEntry.id.slice(0, 8)}
                </h3>
              </div>
              <button
                onClick={() => setInspectingEntry(null)}
                className="rounded-full p-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-xs font-medium text-ink-2 bg-raised/50 p-4 rounded-xl border border-line-subtle">
                <div>
                  <span className="text-ink-muted block text-[11px]">Ação:</span>
                  <span className="font-bold text-ink">
                    {ACTION_CONFIG[inspectingEntry.action]?.label ?? inspectingEntry.action}
                  </span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">Autor:</span>
                  <span className="font-bold text-ink">
                    {inspectingEntry.user?.name ?? 'Sistema'} ({inspectingEntry.user?.email ?? 'N/A'})
                  </span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">Entidade / Recurso:</span>
                  <span className="font-mono text-ink">
                    {inspectingEntry.entity}:{inspectingEntry.entityId}
                  </span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">Data & Hora:</span>
                  <span className="font-mono text-ink">
                    {formatDate(inspectingEntry.createdAt).full}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {Boolean(inspectingEntry.before) && (
                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-ink-2">
                      Estado Anterior (Antes):
                    </span>
                    <pre className="max-h-72 overflow-auto rounded-xl border border-line-subtle bg-slate-950 p-4 text-[11px] font-mono text-emerald-400">
                      {JSON.stringify(inspectingEntry.before, null, 2)}
                    </pre>
                  </div>
                )}
                {Boolean(inspectingEntry.after) && (
                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-ink-2">
                      Estado Novo (Depois):
                    </span>
                    <pre className="max-h-72 overflow-auto rounded-xl border border-line-subtle bg-slate-950 p-4 text-[11px] font-mono text-sky-400">
                      {JSON.stringify(inspectingEntry.after, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-line-subtle bg-raised px-6 py-3 text-right">
              <button
                onClick={() => setInspectingEntry(null)}
                className="rounded-pill bg-action px-5 py-2 text-xs font-semibold text-on-action shadow-xs hover:bg-action-hover cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
