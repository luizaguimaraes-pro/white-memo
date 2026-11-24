'use client';

import * as React from 'react';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import {
  HiOutlineServerStack,
  HiOutlineCircleStack,
  HiOutlineCloudArrowUp,
  HiOutlineArrowPath,
  HiOutlineTrash,
  HiOutlineCheckCircle,
  HiOutlineExclamationTriangle,
  HiOutlineInformationCircle,
  HiOutlineSparkles,
  HiOutlineCommandLine,
  HiOutlineClipboardDocument,
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlineArrowDownCircle,
  HiOutlineShieldCheck,
  HiOutlineXMark,
} from 'react-icons/hi2';
import {
  formatBytes,
  type StorageDiagnostics,
  type StorageCleanupResult,
} from '@/lib/storage/types';
import {
  getStorageDiagnosticsAction,
  runStorageCleanupAction,
} from '@/app/admin/actions/storage-management';
import { cn } from '@/lib/utils';

export interface StorageHealthCardProps {
  readonly initialDiagnostics: StorageDiagnostics;
}

interface ServerCommand {
  readonly id: string;
  readonly title: string;
  readonly category: 'diagnostico' | 'docker' | 'limpeza' | 'portas';
  readonly description: string;
  readonly command: string;
}

const SERVER_COMMANDS: readonly ServerCommand[] = [
  {
    id: 'df',
    title: 'Auditoria de Partição de Disco',
    category: 'diagnostico',
    description: 'Exibe a ocupação física real da partição montada no host.',
    command: 'df -h /',
  },
  {
    id: 'docker-df',
    title: 'Mapeamento de Armazenamento Docker',
    category: 'docker',
    description: 'Mapeia o consumo de espaço em containers, imagens, volumes e build cache.',
    command: 'docker system df',
  },
  {
    id: 'ports-overview',
    title: 'Auditoria de Portas em Uso no Servidor',
    category: 'portas',
    description: 'Lista todas as portas TCP escutando conexões para identificar conflitos com MinIO (9000) e Web (3000).',
    command: 'sudo ss -tulpn | grep -E ":(3000|9000|9001|5432)"',
  },
  {
    id: 'port-inspect-9000',
    title: 'Identificar Processo na Porta 9000 (MinIO)',
    category: 'portas',
    description: 'Descobre exatamente qual programa ou container está ocupando a porta 9000 do storage.',
    command: 'sudo lsof -i :9000 || sudo fuser 9000/tcp',
  },
  {
    id: 'port-kill-9000',
    title: 'Liberar Porta 9000 Ocupada',
    category: 'portas',
    description: 'Encerra o processo conflitante que está travando a porta do MinIO.',
    command: 'sudo fuser -k 9000/tcp',
  },
  {
    id: 'docker-ports',
    title: 'Mapeamento de Portas de Containers Docker',
    category: 'docker',
    description: 'Exibe todas as portas vinculadas aos containers em execução na VPS.',
    command: 'docker ps --format "table {{.Names}}\t{{.Ports}}"',
  },
  {
    id: 'docker-prune',
    title: 'Purga de Imagens & Cache do Docker',
    category: 'docker',
    description: 'Remove imagens antigas e camadas de build não utilizadas na VPS.',
    command: 'docker image prune -af && docker builder prune -f',
  },
  {
    id: 'journal-clean',
    title: 'Limpeza de Logs do Systemd / Linux',
    category: 'limpeza',
    description: 'Elimina logs acumulados do sistema operacional mantendo apenas os últimos 7 dias.',
    command: 'sudo journalctl --vacuum-time=7d',
  },
  {
    id: 'cleanup-storage',
    title: 'Coletor de Lixo White Memo (CLI)',
    category: 'limpeza',
    description: 'Dispara a mesma higienização de arquivos temporários e órfãos via terminal.',
    command: 'pnpm tsx scripts/cleanup-orphan-storage.ts',
  },
  {
    id: 'backup-rotation',
    title: 'Rotação de Backups Físicos do Banco',
    category: 'limpeza',
    description: 'Exclui automaticamente dumps SQL gerados há mais de 7 dias.',
    command: 'find /backups -name "*.sql" -mtime +7 -delete',
  },
];

export function StorageHealthCard({
  initialDiagnostics,
}: StorageHealthCardProps): React.JSX.Element {
  const [diagnostics, setDiagnostics] = useState<StorageDiagnostics>(initialDiagnostics);
  const [lastCleanup, setLastCleanup] = useState<StorageCleanupResult | null>(null);
  const [dismissCleanup, setDismissCleanup] = useState(false);
  const [showCommands, setShowCommands] = useState(false);
  const [activeTab, setActiveTab] = useState<'todos' | 'diagnostico' | 'docker' | 'limpeza' | 'portas'>('todos');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isRefreshing, startRefresh] = useTransition();
  const [isCleaning, startCleaning] = useTransition();

  const disk = diagnostics.disk;
  const db = diagnostics.database;
  const storage = diagnostics.storage;

  const getStatusVisuals = (status: 'healthy' | 'warning' | 'critical') => {
    switch (status) {
      case 'critical':
        return {
          barGradient: 'from-rose-500 to-red-600',
          badgeBg: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
          pingColor: 'bg-rose-500',
          dotColor: 'bg-rose-600',
          label: 'Capacidade Crítica',
          icon: HiOutlineExclamationTriangle,
        };
      case 'warning':
        return {
          barGradient: 'from-amber-500 to-orange-500',
          badgeBg: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
          pingColor: 'bg-amber-400',
          dotColor: 'bg-amber-500',
          label: 'Atenção Necessária',
          icon: HiOutlineExclamationTriangle,
        };
      case 'healthy':
      default:
        return {
          barGradient: 'from-emerald-500 to-teal-500',
          badgeBg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
          pingColor: 'bg-emerald-400',
          dotColor: 'bg-emerald-500',
          label: 'Operacional & Saudável',
          icon: HiOutlineCheckCircle,
        };
    }
  };

  const statusVisuals = getStatusVisuals(disk.status);
  const StatusIcon = statusVisuals.icon;

  const handleRefresh = () => {
    startRefresh(async () => {
      const res = await getStorageDiagnosticsAction();
      if (res.success) {
        setDiagnostics(res.data);
        toast.success('Métricas de infraestrutura atualizadas em tempo real.');
      } else {
        toast.error(res.error || 'Falha ao atualizar diagnóstico.');
      }
    });
  };

  const handleCleanup = (dryRun = false) => {
    startCleaning(async () => {
      const res = await runStorageCleanupAction({ dryRun });
      if (res.success) {
        setLastCleanup(res.data);
        setDismissCleanup(false);
        const freedFormatted = formatBytes(res.data.freedBytes);
        if (dryRun) {
          toast.info(
            `Simulação concluída: ${res.data.deletedCount} arquivos seriam eliminados, liberando ${freedFormatted}.`
          );
        } else {
          toast.success(
            `Higienização concluída: ${res.data.deletedCount} arquivos órfãos eliminados. ${freedFormatted} recuperados.`
          );
          const freshDiag = await getStorageDiagnosticsAction();
          if (freshDiag.success) {
            setDiagnostics(freshDiag.data);
          }
        }
      } else {
        toast.error(res.error || 'Erro ao executar higienização do armazenamento.');
      }
    });
  };

  const handleCopyCommand = async (id: string, commandText: string) => {
    try {
      await navigator.clipboard.writeText(commandText);
      setCopiedId(id);
      toast.success('Comando copiado para a área de transferência!');
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      toast.error('Não foi possível copiar o comando.');
    }
  };

  const scrollToStorageForm = () => {
    const el = document.getElementById('s3Endpoint');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  };

  const filteredCommands =
    activeTab === 'todos'
      ? SERVER_COMMANDS
      : SERVER_COMMANDS.filter((cmd) => cmd.category === activeTab);

  return (
    <div className="relative mb-8 overflow-hidden rounded-2xl border border-border/90 bg-surface shadow-xs transition-all duration-300">
      {/* Barra de Acento Superior Dinâmica */}
      <div
        className={cn(
          'h-1 w-full bg-gradient-to-r',
          statusVisuals.barGradient
        )}
      />

      <div className="p-4 sm:p-6 lg:p-7">
        {/* Cabeçalho do Dashboard */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-border/80 pb-5">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-2 text-ink shadow-2xs">
              <HiOutlineServerStack className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-ink">
                  Saúde da Infraestrutura & Armazenamento da VPS
                </h2>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-2xs',
                    statusVisuals.badgeBg
                  )}
                >
                  <span className="relative flex h-2 w-2 items-center justify-center">
                    <span
                      className={cn(
                        'absolute inline-flex h-full w-full rounded-full animate-ping opacity-75',
                        statusVisuals.pingColor
                      )}
                    />
                    <span
                      className={cn(
                        'relative inline-flex h-1.5 w-1.5 rounded-full',
                        statusVisuals.dotColor
                      )}
                    />
                  </span>
                  <StatusIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>{statusVisuals.label}</span>
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-ink-2">
                Diagnóstico de disco via syscall nativa POSIX, métricas do PostgreSQL e repositório de mídias.
              </p>
            </div>
          </div>

          {/* Ações do Topo Responsivas */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing || isCleaning}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink shadow-2xs transition-all hover:bg-surface-2 disabled:opacity-50"
              title="Atualizar métricas de disco e banco de dados"
            >
              <HiOutlineArrowPath
                className={cn('h-3.5 w-3.5 text-ink-2', isRefreshing && 'animate-spin')}
              />
              <span>{isRefreshing ? 'Atualizando...' : 'Atualizar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCommands(!showCommands)}
              className={cn(
                'flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold shadow-2xs transition-all',
                showCommands
                  ? 'border-ink bg-surface-2 text-ink font-bold'
                  : 'border-border bg-surface text-ink hover:bg-surface-2'
              )}
              title="Ver comandos de manutenção do terminal para a VPS"
            >
              <HiOutlineCommandLine className="h-3.5 w-3.5 text-ink-2" />
              <span>Comandos VPS</span>
              {showCommands ? (
                <HiOutlineChevronUp className="h-3.5 w-3.5 text-ink-2" />
              ) : (
                <HiOutlineChevronDown className="h-3.5 w-3.5 text-ink-2" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleCleanup(true)}
              disabled={isCleaning || isRefreshing}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink shadow-2xs transition-all hover:bg-surface-2 disabled:opacity-50"
              title="Executar simulação sem excluir arquivos"
            >
              <HiOutlineShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Simular</span>
            </button>

            <button
              type="button"
              onClick={() => handleCleanup(false)}
              disabled={isCleaning || isRefreshing}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-transparent bg-ink px-4 py-2 text-xs font-bold text-surface shadow-xs transition-all hover:bg-ink/90 disabled:opacity-50"
              title="Limpar arquivos temporários expirados e órfãos"
            >
              <HiOutlineTrash
                className={cn('h-3.5 w-3.5 text-surface', isCleaning && 'animate-pulse')}
              />
              <span>{isCleaning ? 'Higienizando...' : 'Higienizar Armazenamento'}</span>
            </button>
          </div>
        </div>

        {/* Grid de KPIs & Visualizador Unificado (3 Colunas) */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Card 1: Disco Principal da VPS com Gauge Integrado */}
          <div className="flex flex-col justify-between rounded-xl border border-border bg-surface-2/30 p-4 sm:p-5 transition-all hover:border-ink/20">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-2">
                  Partição Root (/)
                </span>
                <span className="rounded-md border border-border/80 bg-surface px-2 py-0.5 font-mono text-xs font-bold text-ink shadow-2xs">
                  {disk.usagePercent}%
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl sm:text-3xl font-black tracking-tight text-ink">
                  {formatBytes(disk.freeBytes)}
                </span>
                <span className="text-xs font-semibold text-ink-2">livres</span>
              </div>

              <p className="mt-1 text-xs font-medium text-ink-2">
                {formatBytes(disk.usedBytes)} usados de {formatBytes(disk.totalBytes)}
              </p>
            </div>

            {/* Barra de Progresso Integrada no Card */}
            <div className="mt-4 pt-3 border-t border-border/60">
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface border border-border/80 shadow-inner">
                <div
                  className={cn(
                    'h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out',
                    statusVisuals.barGradient
                  )}
                  style={{
                    width: `${Math.min(100, Math.max(0, disk.usagePercent))}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-[11px] font-medium text-ink-2">
                {disk.usagePercent < 70
                  ? 'Margem segura para acervo e logs.'
                  : disk.usagePercent < 85
                  ? 'Aproximando-se do limiar de atenção.'
                  : 'Espaço em nível crítico. Ação necessária.'}
              </p>
            </div>
          </div>

          {/* Card 2: Banco PostgreSQL */}
          <div className="flex flex-col justify-between rounded-xl border border-border bg-surface-2/30 p-4 sm:p-5 transition-all hover:border-ink/20">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-2">
                  PostgreSQL
                </span>
                <div className="rounded-lg bg-surface p-1.5 text-ink shadow-2xs border border-border/80">
                  <HiOutlineCircleStack className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl sm:text-3xl font-black tracking-tight text-ink">
                  {formatBytes(db.databaseSizeBytes)}
                </span>
                <span className="text-xs font-semibold text-ink-2">em dados</span>
              </div>

              <p className="mt-1 text-xs font-medium text-ink-2">
                <strong className="text-ink font-bold">{db.mediaCount}</strong> mídias cadastradas em <strong className="text-ink font-bold">{db.itemCount}</strong> itens.
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-border/60">
              <span className="inline-flex items-center gap-1 rounded bg-surface px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                <HiOutlineCheckCircle className="h-3 w-3" />
                Índices GIN Trigram Ativos
              </span>
            </div>
          </div>

          {/* Card 3: Repositório de Mídias */}
          <div className="flex flex-col justify-between rounded-xl border border-border bg-surface-2/30 p-4 sm:p-5 transition-all hover:border-ink/20">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-2">
                  Storage Ativo
                </span>
                <div className="rounded-lg bg-surface p-1.5 text-ink shadow-2xs border border-border/80">
                  <HiOutlineCloudArrowUp className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-3">
                <p className="text-xl sm:text-2xl font-bold tracking-tight text-ink truncate">
                  {storage.isLocalMinio ? 'MinIO Local (na VPS)' : 'Nuvem Externa (S3 / R2)'}
                </p>
              </div>

              <p className="mt-1 text-xs font-medium text-ink-2 truncate">
                Bucket: <code className="font-mono font-bold text-ink bg-surface px-1.5 py-0.5 rounded border border-border/80">{storage.bucketName}</code>
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between">
              <span className="text-[11px] font-medium text-ink-2">
                {storage.isLocalMinio ? 'Armazenamento interno na máquina' : 'Desacoplado em nuvem'}
              </span>
              {storage.isLocalMinio && (
                <button
                  type="button"
                  onClick={scrollToStorageForm}
                  className="text-[11px] font-bold text-action hover:underline"
                >
                  Alterar ➔
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Resumo da Última Higienização Realizada (Descartável) */}
        {lastCleanup && !dismissCleanup && (
          <div className="mt-5 rounded-xl border-l-4 border-l-emerald-600 border border-border bg-surface p-4 text-xs shadow-xs animate-in fade-in duration-300">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                  <HiOutlineSparkles className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="font-bold text-ink text-sm">
                    Resultado da Higienização do Repositório:
                  </p>
                  <p className="text-ink-2 font-medium leading-relaxed">
                    Inspecionados <strong className="font-bold text-ink">{lastCleanup.scannedCount}</strong> objetos no bucket.
                    Identificados e expurgados <strong className="font-bold text-ink">{lastCleanup.deletedCount}</strong> arquivos órfãos / temporários.
                    Espaço total recuperado:{' '}
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {formatBytes(lastCleanup.freedBytes)}
                    </span>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDismissCleanup(true)}
                className="rounded-lg p-1 text-ink-2 hover:bg-surface-2 hover:text-ink transition-colors"
                title="Fechar resumo"
              >
                <HiOutlineXMark className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Alerta Preditivo com Ação Direta (Totalmente Responsivo) */}
        {(disk.usagePercent >= 70 || (storage.isLocalMinio && disk.usagePercent >= 60)) && (
          <div className="mt-5 rounded-xl border-l-4 border-l-amber-500 border border-border/80 bg-amber-500/[0.04] p-4 sm:p-5 text-xs shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 mt-0.5">
                  <HiOutlineInformationCircle className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-ink text-sm">
                    Recomendação de Escalabilidade & Arquitetura:
                  </p>
                  <p className="text-ink-2 font-medium leading-relaxed max-w-2xl">
                    {storage.isLocalMinio ? (
                      <>
                        O acervo está sendo armazenado no disco local da VPS e atingiu{' '}
                        <strong className="font-bold text-ink">{disk.usagePercent}%</strong> de ocupação. Para garantir crescimento
                        ilimitado sem sobrecarregar a máquina, conecte um bucket na nuvem (como{' '}
                        <strong className="font-bold text-ink">Cloudflare R2</strong> com tráfego gratuito ou <strong className="font-bold text-ink">AWS S3</strong>)
                        pelos campos de <em>Armazenamento de Mídia</em> abaixo.
                      </>
                    ) : (
                      <>
                        O disco raiz da máquina está em <strong className="font-bold text-ink">{disk.usagePercent}%</strong>. Recomendamos
                        executar a higienização de arquivos temporários ou liberar espaço via comandos de terminal.
                      </>
                    )}
                  </p>
                </div>
              </div>

              {storage.isLocalMinio && (
                <button
                  type="button"
                  onClick={scrollToStorageForm}
                  className="w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-surface px-4 py-2 text-xs font-bold text-ink shadow-2xs transition-all hover:bg-amber-500/10"
                >
                  <HiOutlineArrowDownCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span>Configurar S3 / Nuvem</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Console Retrátil de Comandos VPS (Estilo Terminal Moderno) */}
        {showCommands && (
          <div className="mt-5 rounded-xl border border-border bg-neutral-950 p-4 sm:p-5 text-neutral-100 shadow-sm animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </div>
                <span className="font-mono text-xs font-bold text-neutral-300">
                  Guia Rápido de Comandos de Manutenção (Terminal SSH)
                </span>
              </div>

              {/* Filtros em Pílulas */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                {(['todos', 'diagnostico', 'docker', 'limpeza', 'portas'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors',
                      activeTab === tab
                        ? 'bg-neutral-800 text-white font-bold'
                        : 'text-neutral-400 hover:text-white'
                    )}
                  >
                    {tab === 'todos'
                      ? 'Todos'
                      : tab === 'diagnostico'
                      ? 'Diagnóstico'
                      : tab === 'docker'
                      ? 'Docker'
                      : tab === 'limpeza'
                      ? 'Limpeza'
                      : 'Portas & Rede'}
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-2 text-xs text-neutral-400">
              Execute diretamente no terminal SSH da VPS com permissões de administrador.
            </p>

            <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
              {filteredCommands.map((cmd) => (
                <div
                  key={cmd.id}
                  className="flex flex-col justify-between rounded-lg border border-neutral-800/80 bg-neutral-900/90 p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-neutral-200">
                        {cmd.title}
                      </span>
                      <span className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400 uppercase">
                        {cmd.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-400">
                      {cmd.description}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md bg-black/70 p-2.5 border border-neutral-800">
                    <code className="font-mono text-xs font-bold text-emerald-400 truncate overflow-x-auto">
                      $ {cmd.command}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopyCommand(cmd.id, cmd.command)}
                      className="self-end sm:self-center inline-flex shrink-0 items-center gap-1 rounded bg-neutral-800 px-2.5 py-1 text-xs font-bold text-neutral-200 transition-colors hover:bg-neutral-700"
                      title="Copiar comando"
                    >
                      {copiedId === cmd.id ? (
                        <>
                          <HiOutlineCheck className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copiado</span>
                        </>
                      ) : (
                        <>
                          <HiOutlineClipboardDocument className="h-3.5 w-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function StorageHealthCardSkeleton(): React.JSX.Element {
  return (
    <div
      data-testid="storage-health-skeleton"
      className="relative mb-8 overflow-hidden rounded-2xl border border-border/90 bg-surface shadow-xs animate-in fade-in duration-200"
    >
      <div className="h-1 w-full bg-surface-2 animate-pulse" />
      <div className="p-4 sm:p-6 lg:p-7 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-border/80 pb-5">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-xl bg-surface-2 animate-pulse" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="h-5 w-64 max-w-full rounded bg-surface-2 animate-pulse" />
                <div className="h-5 w-28 rounded-full bg-surface-2 animate-pulse" />
              </div>
              <div className="h-3 w-80 max-w-full rounded bg-surface-2/60 animate-pulse" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-8 w-24 rounded-lg bg-surface-2 animate-pulse" />
            <div className="h-8 w-28 rounded-lg bg-surface-2 animate-pulse" />
            <div className="h-8 w-20 rounded-lg bg-surface-2 animate-pulse" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 rounded-xl border border-border bg-surface-2/30 p-4 sm:p-5 space-y-4 animate-pulse"
            >
              <div className="flex justify-between">
                <div className="h-3 w-28 rounded bg-surface-2" />
                <div className="h-4 w-12 rounded bg-surface-2" />
              </div>
              <div className="h-8 w-36 rounded bg-surface-2" />
              <div className="h-3 w-44 rounded bg-surface-2/60" />
              <div className="h-2 w-full rounded-full bg-surface-2 mt-4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
