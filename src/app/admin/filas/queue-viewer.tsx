'use client';

import * as React from 'react';
import { useState, useEffect, useTransition } from 'react';
import {
  Layers,
  RefreshCw,
  Play,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Cpu,
  FileImage,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  retryQueueJob,
  retryAllFailedJobs,
  clearQueueHistory,
  reprocessAllAcervoMedia,
} from './actions';
import type { QueueDetailedStatus, MediaJob } from '@/lib/storage/contracts';

interface QueueViewerProps {
  initialStatus: QueueDetailedStatus;
}

export function QueueViewer({ initialStatus }: QueueViewerProps) {
  const [status, setStatus] = useState<QueueDetailedStatus>(initialStatus);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'processing' | 'queued' | 'completed' | 'failed'>('all');
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Polling automático
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/admin/queue', { cache: 'no-store' });
        if (res.ok) {
          const data: QueueDetailedStatus = await res.json();
          setStatus(data);
        }
      } catch (err) {
        console.warn('Erro no polling da fila:', err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const handleManualRefresh = async () => {
    try {
      const res = await fetch('/api/admin/queue', { cache: 'no-store' });
      if (res.ok) {
        const data: QueueDetailedStatus = await res.json();
        setStatus(data);
      }
    } catch (err) {
      console.warn('Erro ao atualizar fila:', err);
    }
  };

  const handleRetrySingle = (id: string) => {
    startTransition(async () => {
      const res = await retryQueueJob(id);
      setNotification({ type: res.success ? 'success' : 'error', message: res.message });
      handleManualRefresh();
    });
  };

  const handleRetryAll = () => {
    startTransition(async () => {
      const res = await retryAllFailedJobs();
      setNotification({ type: 'success', message: res.message });
      handleManualRefresh();
    });
  };

  const handleClearHistory = () => {
    if (!confirm('Deseja limpar todo o histórico de processamento?')) return;
    startTransition(async () => {
      await clearQueueHistory();
      setNotification({ type: 'success', message: 'Histórico de processamento limpo com sucesso.' });
      handleManualRefresh();
    });
  };

  const handleReprocessAll = () => {
    if (!confirm('Deseja reprocessar todas as imagens do acervo para gerar as variantes webp/ e thumbs/?')) return;
    startTransition(async () => {
      const res = await reprocessAllAcervoMedia();
      setNotification({ type: 'success', message: res.message });
      handleManualRefresh();
    });
  };

  const allJobs: MediaJob[] = [
    ...status.active,
    ...status.queued,
    ...status.history,
  ];

  const filteredJobs = allJobs.filter((job) => {
    if (activeTab === 'all') return true;
    return job.status === activeTab;
  });

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink flex items-center gap-2.5">
            <Layers className="text-link" size={26} />
            Fila de Processamento de Mídia
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Monitoramento em tempo real do pipeline de geração de derivadas WebP (1920px) e miniaturas (480px) no Storage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-xs font-semibold transition-colors ${
              autoRefresh
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-line bg-surface text-ink-muted hover:bg-surface-2-hover hover:text-ink'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                autoRefresh ? 'bg-emerald-500 animate-pulse' : 'bg-ink-muted'
              }`}
            />
            {autoRefresh ? 'Auto-Refresh Ativo (3s)' : 'Auto-Refresh Pausado'}
          </button>

          <button
            type="button"
            onClick={handleManualRefresh}
            className="flex items-center gap-1.5 rounded-pill border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-2-hover"
          >
            <RefreshCw size={13} className={isPending ? 'animate-spin' : ''} />
            Atualizar
          </button>

          <button
            type="button"
            onClick={handleReprocessAll}
            disabled={isPending}
            className="flex items-center gap-1.5 rounded-pill bg-link px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Sparkles size={13} />
            Reprocessar Todo o Acervo
          </button>
        </div>
      </div>

      {/* Notifications */}
      {notification && (
        <div
          className={`flex items-center justify-between rounded-lg p-3.5 text-sm font-medium border ${
            notification.type === 'success'
              ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          <span>{notification.message}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-xs font-bold underline ml-3"
          >
            Fechar
          </button>
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-line bg-raised p-4">
          <div className="flex items-center justify-between text-ink-muted mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Na Fila</span>
            <Clock size={16} />
          </div>
          <div className="text-2xl font-bold text-ink">{status.stats.pending}</div>
          <p className="text-xs text-ink-muted mt-0.5">aguardando worker</p>
        </div>

        <div className="rounded-xl border border-line bg-raised p-4">
          <div className="flex items-center justify-between text-amber-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">Processando</span>
            <Cpu size={16} className="animate-spin" />
          </div>
          <div className="text-2xl font-bold text-amber-500">{status.stats.activeWorkers}</div>
          <p className="text-xs text-ink-muted mt-0.5">limite: {status.stats.concurrencyLimit} simultâneos</p>
        </div>

        <div className="rounded-xl border border-line bg-raised p-4">
          <div className="flex items-center justify-between text-emerald-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">Concluídos</span>
            <CheckCircle2 size={16} />
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{status.stats.completed}</div>
          <p className="text-xs text-ink-muted mt-0.5">derivadas salvas</p>
        </div>

        <div className="rounded-xl border border-line bg-raised p-4">
          <div className="flex items-center justify-between text-rose-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">Falhas</span>
            <AlertCircle size={16} />
          </div>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{status.stats.failed}</div>
          <p className="text-xs text-ink-muted mt-0.5">com erro definitivo</p>
        </div>

        <div className="rounded-xl border border-line bg-raised p-4">
          <div className="flex items-center justify-between text-ink-muted mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Total Processado</span>
            <FileImage size={16} />
          </div>
          <div className="text-2xl font-bold text-ink">{status.stats.totalProcessed}</div>
          <p className="text-xs text-ink-muted mt-0.5">jobs finalizados</p>
        </div>

        <div className="rounded-xl border border-line bg-raised p-4">
          <div className="flex items-center justify-between text-ink-muted mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Tempo Médio</span>
            <Clock size={16} />
          </div>
          <div className="text-2xl font-bold text-ink">{status.stats.avgDurationMs} ms</div>
          <p className="text-xs text-ink-muted mt-0.5">por job com Sharp</p>
        </div>
      </div>

      {/* Action Bar & Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'all', label: 'Todos', count: allJobs.length },
            { id: 'processing', label: 'Processando', count: status.active.length },
            { id: 'queued', label: 'Na Fila', count: status.queued.length },
            { id: 'completed', label: 'Concluídos', count: status.stats.completed },
            { id: 'failed', label: 'Falhas', count: status.stats.failed },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-surface-2-hover text-ink shadow-sm'
                  : 'text-ink-muted hover:bg-surface-2-hover hover:text-ink'
              }`}
            >
              {tab.label}
              <span className="rounded-full bg-surface px-1.5 py-0.5 text-[10px] text-ink-muted">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {status.stats.failed > 0 && (
            <button
              type="button"
              onClick={handleRetryAll}
              disabled={isPending}
              className="flex items-center gap-1 rounded-pill border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-500/20"
            >
              <RotateCcw size={12} />
              Reenfileirar Todas as Falhas
            </button>
          )}

          {status.history.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              disabled={isPending}
              className="flex items-center gap-1 rounded-pill border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink-muted hover:bg-surface-2-hover hover:text-ink"
            >
              <Trash2 size={12} />
              Limpar Histórico
            </button>
          )}
        </div>
      </div>

      {/* Jobs List */}
      {filteredJobs.length === 0 ? (
        <div className="rounded-xl border border-line bg-raised p-12 text-center">
          <Layers className="mx-auto text-ink-muted mb-3 opacity-40" size={40} />
          <h3 className="text-base font-semibold text-ink">Nenhum job encontrado</h3>
          <p className="text-xs text-ink-muted mt-1">
            Não há jobs correspondentes ao filtro selecionado. Novos uploads aparecerão aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredJobs.map((job) => {
            const isExpanded = expandedJobId === job.id;

            return (
              <div
                key={job.id}
                className="rounded-xl border border-line bg-raised transition-all hover:border-line-subtle"
              >
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5">
                      {job.status === 'processing' && (
                        <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
                          <Cpu size={16} className="animate-spin" />
                        </div>
                      )}
                      {job.status === 'queued' && (
                        <div className="h-8 w-8 rounded-lg bg-surface text-ink-muted flex items-center justify-center">
                          <Clock size={16} />
                        </div>
                      )}
                      {job.status === 'completed' && (
                        <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                          <CheckCircle2 size={16} />
                        </div>
                      )}
                      {job.status === 'failed' && (
                        <div className="h-8 w-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
                          <AlertCircle size={16} />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-ink truncate">
                          {job.originalName}
                        </span>
                        <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-mono text-ink-muted uppercase">
                          {job.folderCategory}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-ink-muted truncate mt-0.5">
                        {job.originalKey}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 self-end sm:self-center">
                    <div className="text-right text-xs">
                      {job.durationMs !== undefined ? (
                        <span className="font-semibold text-ink">{job.durationMs} ms</span>
                      ) : (
                        <span className="text-ink-muted">Tentativa {job.attempts}/{job.maxAttempts}</span>
                      )}
                      <div className="text-[10px] text-ink-muted">
                        {job.sizeBytes ? `${(job.sizeBytes / 1024).toFixed(1)} KB` : ''}
                      </div>
                    </div>

                    {job.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => handleRetrySingle(job.id)}
                        className="flex items-center gap-1 rounded-pill border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-500/20"
                      >
                        <RotateCcw size={11} />
                        Tentar
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setExpandedJobId(isExpanded ? null : job.id)}
                      className="rounded-lg p-1 text-ink-muted hover:bg-surface-2-hover hover:text-ink"
                      aria-label="Ver detalhes do job"
                    >
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-line-subtle bg-surface/50 p-4 text-xs font-mono rounded-b-xl space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-ink-muted">
                      <div>
                        <strong>Job ID:</strong> {job.id}
                      </div>
                      <div>
                        <strong>MIME Type:</strong> {job.mimeType}
                      </div>
                      <div>
                        <strong>Criado em:</strong> {new Date(job.createdAt).toLocaleString('pt-BR')}
                      </div>
                      {job.processedAt && (
                        <div>
                          <strong>Processado em:</strong> {new Date(job.processedAt).toLocaleString('pt-BR')}
                        </div>
                      )}
                    </div>

                    {job.result && (
                      <div className="mt-2 rounded border border-emerald-500/20 bg-emerald-500/5 p-2.5 text-emerald-800 dark:text-emerald-300">
                        <p className="font-bold mb-1">Derivadas Geradas com Sucesso:</p>
                        <p><strong>Thumbnail:</strong> {job.result.thumbnailKey}</p>
                        {job.result.displayKey && <p><strong>Display WebP:</strong> {job.result.displayKey}</p>}
                        {job.result.width && <p><strong>Dimensões:</strong> {job.result.width}x{job.result.height} px</p>}
                      </div>
                    )}

                    {job.error && (
                      <div className="mt-2 rounded border border-rose-500/20 bg-rose-500/5 p-2.5 text-rose-800 dark:text-rose-300">
                        <p className="font-bold mb-1">Erro de Processamento:</p>
                        <p>{job.error}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
