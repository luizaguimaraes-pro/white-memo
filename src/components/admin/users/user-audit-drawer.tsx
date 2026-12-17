"use client";

import { useEffect, useState } from "react";
import {
  HiXMark,
  HiClock,
  HiShieldCheck,
  HiShieldExclamation,
  HiCheckCircle,
  HiKey,
  HiDocumentText,
  HiDocumentMagnifyingGlass,
} from "react-icons/hi2";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";
import { getUserAuditLogsAction, type AuditLogSummary } from "@/app/admin/actions/users";

interface UserAuditDrawerProps {
  readonly userId: string | null;
  readonly userName: string | null;
  readonly userEmail: string | null;
  readonly onClose: () => void;
}

function getActionBadge(action: string) {
  if (action.includes("BLOQUEADA") || action.includes("FALHOU") || action.includes("EXCLUIDO")) {
    return {
      bg: "bg-danger/15 text-danger-ink border-danger-ink/30",
      icon: HiShieldExclamation,
    };
  }
  if (action.includes("DESBLOQUEADA") || action.includes("CONFIRMADA") || action.includes("CRIADO")) {
    return {
      bg: "bg-success/15 text-success-ink border-success-ink/30",
      icon: HiCheckCircle,
    };
  }
  if (action.includes("SENHA") || action.includes("RECUPERACAO")) {
    return {
      bg: "bg-action/10 text-action border-action/30",
      icon: HiKey,
    };
  }
  return {
    bg: "bg-surface-2 text-ink border-line-subtle",
    icon: HiDocumentText,
  };
}

export function UserAuditDrawer({
  userId,
  userName,
  userEmail,
  onClose,
}: UserAuditDrawerProps) {
  useBodyScrollLock(Boolean(userId));
  const [logs, setLogs] = useState<AuditLogSummary[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const loading = Boolean(userId) && loadedUserId !== userId;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    getUserAuditLogsAction(userId)
      .then((res) => {
        if (!cancelled && res.success) setLogs(res.data);
      })
      .finally(() => {
        if (!cancelled) setLoadedUserId(userId);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!userId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs transition-opacity"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-page border-l border-line shadow-2xl flex flex-col h-full animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line-subtle px-6 py-5 bg-raised">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-ink border border-line-subtle shadow-2xs">
              <HiDocumentMagnifyingGlass size={26} className="text-action" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-ink">Histórico de Auditoria</h2>
              <p className="text-xs text-ink-muted truncate max-w-[260px]">
                {userName || userEmail}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Fechar auditoria"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink-muted hover:bg-raised hover:text-ink hover:border-line transition-all"
          >
            <HiXMark size={22} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-surface-2" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center text-ink-muted">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-2 text-ink-muted/50 mb-3 shadow-xs">
                <HiShieldCheck size={36} />
              </div>
              <p className="font-bold text-base text-ink">Nenhum evento registrado</p>
              <p className="text-xs mt-1 max-w-xs leading-relaxed">
                Este usuário ainda não possui registros na trilha imutável de auditoria.
              </p>
            </div>
          ) : (
            <div className="relative border-l-2 border-line ml-3.5 pl-5 space-y-5">
              {logs.map((log) => {
                const date = new Date(log.createdAt);
                const badge = getActionBadge(log.action);
                const BadgeIcon = badge.icon;

                return (
                  <div key={log.id} className="relative group">
                    <div className="absolute -left-[27px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-page bg-action shadow-xs" />
                    <div className="rounded-2xl border border-line-subtle bg-raised p-4 shadow-xs transition-all hover:border-line hover:shadow-sm">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${badge.bg}`}>
                          <BadgeIcon size={16} />
                          <span>{log.action}</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                          <HiClock size={14} />
                          <span>
                            {date.toLocaleDateString("pt-BR", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </span>
                      </div>
                      <div className="mt-2.5 text-xs text-ink-2 flex items-center gap-2">
                        <HiDocumentText size={16} className="text-action shrink-0" />
                        <span>
                          Entidade: <strong className="text-ink">{log.entity}</strong> (ID: {log.entityId.slice(0, 8)}…)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-line-subtle p-4 bg-raised text-center text-xs font-medium text-ink-muted">
          Trilha imutável de conformidade criptográfica auditada pelo White Memo
        </div>
      </div>
    </div>
  );
}
