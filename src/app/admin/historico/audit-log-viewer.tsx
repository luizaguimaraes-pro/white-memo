'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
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
  Download,
  FileSpreadsheet,
  FileCode,
  Printer,
  Calendar,
  ChevronDown,
  Sparkles,
  Code,
} from 'lucide-react';
import {
  type PeriodFilter,
  PERIOD_LABELS,
  filterEntriesByPeriod,
  exportToCSV,
  exportToXLSX,
  exportToPDF,
} from './export-utils';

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
    role?: string;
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
  if (typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/'))) {
    const isImg = value.match(/\.(jpeg|jpg|gif|png|webp|svg)($|\?)/i) || value.includes('/api/media/') || value.includes('minio') || key === 'src' || key === 'cover';
    if (isImg) {
      return (
        <div className="flex flex-col gap-1.5 mt-1">
          <div className="relative h-24 w-44 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-2xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Preview" className="h-full w-full object-cover" />
          </div>
          <span className="font-mono text-[10px] text-slate-400 truncate max-w-xs">{value}</span>
        </div>
      );
    }
  }
  if (typeof value === 'object') {
    return (
      <pre className="mt-1 rounded-md bg-slate-50 p-2 text-[11px] font-mono text-slate-700 border border-slate-200 overflow-x-auto">
        {JSON.stringify(value, null, 2)}
      </pre>
    );
  }
  return <span className="font-semibold text-slate-800 break-words">{String(value)}</span>;
}

function FormattedObject({ data }: { data: Record<string, unknown> }) {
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

function FormattedBlockArray({ blocks }: { blocks: Record<string, unknown>[] }) {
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

export function AuditLogViewer({ entries }: { entries: SerializedAuditEntry[] }) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'home' | 'acervo' | 'pessoas' | 'usuarios' | 'sistema'>('all');
  const [period, setPeriod] = useState<PeriodFilter>('tudo');
  const [inspectingEntry, setInspectingEntry] = useState<SerializedAuditEntry | null>(null);
  const [inspectViewMode, setInspectViewMode] = useState<'formatted' | 'json'>('formatted');
  const [exportOpen, setExportOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setExportOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const periodEntries = useMemo(() => {
    return filterEntriesByPeriod(entries, period);
  }, [entries, period]);

  const filteredEntries = useMemo(() => {
    return periodEntries.filter((entry) => {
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
  }, [periodEntries, search, selectedCategory]);

  const stats = useMemo(() => {
    const today = new Date().toDateString();
    const todayCount = periodEntries.filter((e) => new Date(e.createdAt).toDateString() === today).length;
    return {
      total: periodEntries.length,
      todayCount,
      lastDate: periodEntries[0] ? formatDate(periodEntries[0].createdAt).full : 'Nenhum registro no período',
    };
  }, [periodEntries]);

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
            <p className="text-xs text-ink-muted">Registros no período ({PERIOD_LABELS[period]})</p>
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

      {/* Controles Principais: Seletor de Período + Menu de Exportação */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line-subtle bg-surface p-4 shadow-xs md:flex-row md:items-center md:justify-between">
        {/* Seletor de Período */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-ink-2 mr-1">
            <Calendar size={16} className="text-action" />
            <span>Período:</span>
          </div>
          {(['hoje', '7dias', '30dias', 'tudo'] as PeriodFilter[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-pill px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                period === p
                  ? 'bg-action text-on-action shadow-xs scale-102'
                  : 'bg-raised text-ink-2 hover:bg-surface-2-hover'
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>

        {/* Botão de Exportação com Menu Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setExportOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-pill bg-action px-4 py-2 text-xs font-semibold text-on-action shadow-xs hover:bg-action-hover cursor-pointer transition-colors"
          >
            <Download size={15} />
            <span>Exportar Histórico</span>
            <ChevronDown size={14} className={`transition-transform ${exportOpen ? 'rotate-180' : ''}`} />
          </button>

          {exportOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 p-1.5 shadow-2xl animate-in fade-in slide-in-from-top-2">
              <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Formato de Arquivo
              </div>
              <button
                onClick={() => {
                  setExportOpen(false);
                  exportToPDF(filteredEntries, period);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Printer size={16} className="text-rose-500 shrink-0" />
                <div className="flex flex-col text-left">
                  <span className="font-semibold">Relatório PDF</span>
                  <span className="text-[10px] text-slate-500">Imprimir ou Salvar PDF</span>
                </div>
              </button>

              <button
                onClick={() => {
                  setExportOpen(false);
                  exportToXLSX(filteredEntries, period);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <FileSpreadsheet size={16} className="text-emerald-600 shrink-0" />
                <div className="flex flex-col text-left">
                  <span className="font-semibold">Planilha Excel (.xlsx)</span>
                  <span className="text-[10px] text-slate-500">Planilha nativa formatada</span>
                </div>
              </button>

              <button
                onClick={() => {
                  setExportOpen(false);
                  exportToCSV(filteredEntries, period);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <FileCode size={16} className="text-blue-600 shrink-0" />
                <div className="flex flex-col text-left">
                  <span className="font-semibold">Arquivo CSV (.csv)</span>
                  <span className="text-[10px] text-slate-500">Dados UTF-8 com BOM</span>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Barra de Busca e Categorias */}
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
                  ? 'bg-action/15 text-action font-bold'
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
          <h3 className="text-base font-semibold text-ink">Nenhum evento encontrado no período escolhido</h3>
          <p className="mt-1 text-xs text-ink-muted">
            Tente selecionar outro período (ex: {period === 'hoje' ? 'Últimos 7 dias ou Todo o Histórico' : 'Todo o Histórico'}) ou limpe os termos de busca.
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

      {/* Modal de Inspeção de Dados (Formatado vs JSON) */}
      {inspectingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={20} className="text-action shrink-0" />
                <h3 className="text-base font-bold text-slate-900">
                  Detalhes do Registro #{inspectingEntry.id.slice(0, 8)}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs shadow-2xs">
                  <button
                    onClick={() => setInspectViewMode('formatted')}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      inspectViewMode === 'formatted'
                        ? 'bg-action text-on-action shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles size={13} />
                    Visão Formatada
                  </button>
                  <button
                    onClick={() => setInspectViewMode('json')}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      inspectViewMode === 'json'
                        ? 'bg-action text-on-action shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Code size={13} />
                    Código JSON
                  </button>
                </div>
                <button
                  onClick={() => setInspectingEntry(null)}
                  className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-medium bg-slate-50 p-4 rounded-xl border border-slate-200 text-slate-700">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Ação:</span>
                  <span className="font-bold text-slate-900">
                    {ACTION_CONFIG[inspectingEntry.action]?.label ?? inspectingEntry.action}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Autor:</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {inspectingEntry.user?.name ?? 'Sistema'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Recurso / Entidade:</span>
                  <span className="font-mono text-slate-900 truncate block">
                    {formatEntityLabel(inspectingEntry.entity, inspectingEntry.entityId)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Data & Hora:</span>
                  <span className="font-mono text-slate-900 block">
                    {formatDate(inspectingEntry.createdAt).full}
                  </span>
                </div>
              </div>

              {inspectViewMode === 'formatted' ? (
                <div className="grid gap-6 sm:grid-cols-2">
                  {Boolean(inspectingEntry.before) && (
                    <div className="flex flex-col gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/20 p-4">
                      <div className="flex items-center justify-between border-b border-amber-200/60 pb-2.5">
                        <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                          Estado Anterior (Antes)
                        </span>
                        <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                          Original
                        </span>
                      </div>
                      <FormattedDataView data={inspectingEntry.before} />
                    </div>
                  )}
                  {Boolean(inspectingEntry.after) && (
                    <div className="flex flex-col gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/20 p-4">
                      <div className="flex items-center justify-between border-b border-sky-200/60 pb-2.5">
                        <span className="text-xs font-bold text-sky-900 uppercase tracking-wider">
                          Estado Novo (Depois)
                        </span>
                        <span className="rounded-full bg-sky-100 border border-sky-300 px-2.5 py-0.5 text-[10px] font-bold text-sky-800">
                          Atualizado
                        </span>
                      </div>
                      <FormattedDataView data={inspectingEntry.after} />
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {Boolean(inspectingEntry.before) && (
                    <div>
                      <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Estado Anterior (Antes):
                      </span>
                      <pre className="max-h-96 overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-4 text-[11px] font-mono text-emerald-400">
                        {JSON.stringify(inspectingEntry.before, null, 2)}
                      </pre>
                    </div>
                  )}
                  {Boolean(inspectingEntry.after) && (
                    <div>
                      <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Estado Novo (Depois):
                      </span>
                      <pre className="max-h-96 overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-4 text-[11px] font-mono text-sky-400">
                        {JSON.stringify(inspectingEntry.after, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 text-right">
              <button
                onClick={() => setInspectingEntry(null)}
                className="rounded-pill bg-action px-6 py-2 text-xs font-semibold text-on-action shadow-xs hover:bg-action-hover cursor-pointer"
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
