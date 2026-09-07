'use client';

import { useActionState, useEffect, useState } from 'react';
import { saveTenantConfig } from './actions';
import {
  HiCheckCircle as CheckCircle2,
  HiOutlineExclamationTriangle as AlertCircle,
  HiXMark as X,
} from 'react-icons/hi2';

export function FormWithToast({ children }: { children: React.ReactNode }) {
  const [state, formAction, isPending] = useActionState(saveTenantConfig, null);
  const [toast, setToast] = useState<{ success: boolean; message: string } | null>(null);
  const [prevSnapshot, setPrevSnapshot] = useState(state);

  if (prevSnapshot !== state) {
    setPrevSnapshot(state);
    if (state) {
      setToast(state);
    }
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <>
      <form action={formAction} className="space-y-10">
        {children}

        {/* ── Submit ── */}
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-pill bg-action px-8 py-3 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg disabled:opacity-50"
          >
            {isPending ? 'Salvando…' : 'Salvar configuração'}
          </button>
          <p className="text-xs text-ink-muted">
            As alterações são aplicadas imediatamente após salvar.
          </p>
        </div>
      </form>

      {/* Pop-up / Toast de Feedback */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div
            className={`flex items-center gap-3 rounded-card p-4 shadow-xl backdrop-blur-md border ${
              toast.success
                ? 'bg-emerald-950/90 text-emerald-100 border-emerald-800'
                : 'bg-red-950/90 text-red-100 border-red-800'
            }`}
          >
            {toast.success ? (
              <CheckCircle2 className="size-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="size-5 text-red-400 shrink-0" />
            )}
            <span className="text-sm font-medium pr-2">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded-pill p-1 hover:bg-white/10 transition-colors"
            >
              <X className="size-4 opacity-70" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
