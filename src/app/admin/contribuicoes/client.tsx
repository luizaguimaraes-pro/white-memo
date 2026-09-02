"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { approveContribution, rejectContribution, deleteContribution } from "./actions";
import { Check, X, Trash2, MessageSquare, ExternalLink, Clock, CheckCircle } from "lucide-react";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { ContributionStatus } from "@/generated/prisma";

export function ContributionsClient({ 
  initialData, 
  total, 
  currentPage, 
  perPage, 
  currentStatus, 
  currentSort 
}: { 
  initialData: any[]; 
  total: number;
  currentPage: number;
  perPage: number;
  currentStatus: string;
  currentSort: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [contributions, setContributions] = useState(initialData);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  useEffect(() => {
    setContributions(initialData);
  }, [initialData]);

  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    // Ao mudar filtros, volta pra página 1
    if (key !== 'page') {
      params.delete('page');
    }
    router.push(`/admin/contribuicoes?${params.toString()}`);
  };

  const handleApprove = async (id: string) => {
    setLoadingAction(`approve-${id}`);
    try {
      await approveContribution(id);
      setContributions(prev => prev.map(c => c.id === id ? { ...c, status: ContributionStatus.APROVADO } : c));
      toast.success("Contribuição aprovada!");
    } catch {
      toast.error("Erro ao aprovar");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleReject = async (id: string) => {
    setLoadingAction(`reject-${id}`);
    try {
      await rejectContribution(id);
      setContributions(prev => prev.map(c => c.id === id ? { ...c, status: ContributionStatus.REJEITADO } : c));
      toast.success("Contribuição rejeitada");
    } catch {
      toast.error("Erro ao rejeitar");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setLoadingAction(`delete-${deleteTarget}`);
    try {
      await deleteContribution(deleteTarget);
      setContributions(prev => prev.filter(c => c.id !== deleteTarget));
      toast.success("Contribuição excluída");
      setDeleteTarget(null);
    } catch {
      toast.error("Erro ao excluir");
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <>
      <div className="container-memo py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
              Contribuições dos Usuários
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {total} {total === 1 ? "sugestão" : "sugestões"} no total
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={currentStatus}
              onChange={(e) => updateFilters('status', e.target.value)}
              className="rounded-lg border border-line-subtle bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors hover:border-line focus:border-focus"
            >
              <option value="">Todos os Status</option>
              <option value="PENDENTE">Pendentes</option>
              <option value="APROVADO">Aprovados</option>
              <option value="REJEITADO">Rejeitados</option>
            </select>
            <select
              value={currentSort}
              onChange={(e) => updateFilters('sort', e.target.value)}
              className="rounded-lg border border-line-subtle bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors hover:border-line focus:border-focus"
            >
              <option value="desc">Mais recentes</option>
              <option value="asc">Mais antigas</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-card border border-line-subtle bg-raised shadow-sm">
          {contributions.length === 0 ? (
            <div className="p-20 text-center flex flex-col items-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-ink-muted mb-3">
                <MessageSquare size={24} />
              </div>
              <p className="font-semibold text-ink">Nenhuma contribuição recebida</p>
            </div>
          ) : (
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-line-subtle bg-surface-2/60">
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">Conteúdo</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">Autor</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">Acervo Relacionado</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">Status</th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-ink-muted">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {contributions.map((c) => (
                  <tr key={c.id} className="group transition-colors hover:bg-page/50">
                    <td className="px-5 py-4">
                      <p className="text-sm text-ink max-w-sm break-words whitespace-pre-wrap">{c.content}</p>
                      <span className="text-xs text-ink-muted block mt-2">
                        {new Date(c.createdAt).toLocaleDateString('pt-BR', { dateStyle: 'long' })}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-ink">{c.user?.name || c.authorName}</p>
                      <p className="text-xs text-ink-muted">{c.user?.email || c.authorEmail}</p>
                    </td>
                    <td className="px-5 py-4">
                      <Link 
                        href={`/item/${c.item.slug}`} 
                        target="_blank"
                        className="inline-flex items-center gap-1.5 text-sm text-action hover:underline"
                      >
                        <ExternalLink size={14} />
                        <span className="truncate max-w-[150px] inline-block align-bottom">{c.item.title}</span>
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      {c.status === 'PENDENTE' && (
                        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 bg-amber-50 ring-amber-200 text-amber-700">
                          <Clock size={11} /> Pendente
                        </span>
                      )}
                      {c.status === 'APROVADO' && (
                        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 bg-emerald-50 ring-emerald-200 text-emerald-700">
                          <CheckCircle size={11} /> Aprovado
                        </span>
                      )}
                      {c.status === 'REJEITADO' && (
                        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 bg-red-50 ring-red-200 text-red-700">
                          <X size={11} /> Rejeitado
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        {c.status === 'PENDENTE' && (
                          <>
                            <button
                              onClick={() => handleApprove(c.id)}
                              disabled={loadingAction !== null}
                              title="Aprovar"
                              className="rounded-lg p-2 text-emerald-600 transition-colors hover:bg-emerald-50 disabled:opacity-30"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              onClick={() => handleReject(c.id)}
                              disabled={loadingAction !== null}
                              title="Rejeitar"
                              className="rounded-lg p-2 text-red-600 transition-colors hover:bg-red-50 disabled:opacity-30"
                            >
                              <X size={16} />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => setDeleteTarget(c.id)}
                          disabled={loadingAction !== null}
                          title="Excluir"
                          className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-danger-ink/10 hover:text-danger-ink disabled:opacity-30"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {total > perPage && (
          <div className="flex items-center justify-between border-t border-line-subtle pt-6">
            <p className="text-sm text-ink-muted">
              Mostrando <span className="font-medium text-ink">{(currentPage - 1) * perPage + 1}</span> até{' '}
              <span className="font-medium text-ink">{Math.min(currentPage * perPage, total)}</span> de{' '}
              <span className="font-medium text-ink">{total}</span>
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateFilters('page', String(currentPage - 1))}
                disabled={currentPage <= 1}
                className="rounded-lg border border-line-subtle px-3 py-1.5 text-sm font-medium transition-colors hover:bg-surface-2 disabled:opacity-50"
              >
                Anterior
              </button>
              <button
                onClick={() => updateFilters('page', String(currentPage + 1))}
                disabled={currentPage * perPage >= total}
                className="rounded-lg border border-line-subtle px-3 py-1.5 text-sm font-medium transition-colors hover:bg-surface-2 disabled:opacity-50"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={loadingAction?.startsWith('delete')}
        title="Excluir Contribuição"
        description="Tem certeza que deseja excluir esta contribuição permanentemente?"
        confirmText="Excluir"
      />
    </>
  );
}
