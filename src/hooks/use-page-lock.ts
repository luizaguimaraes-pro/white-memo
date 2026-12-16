'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface PageLockState {
  readonly isLocked: boolean;
  readonly lockedBy: string | null;
  readonly pingLock: () => Promise<void>;
  readonly releaseLock: () => Promise<void>;
}

/**
 * Gerencia a trava de edição simultânea (Page Lock) no construtor visual.
 *
 * - Ao abrir o editor, envia um POST para adquirir/renovar a trava do escopo (`home` ou `pages/<slug>`).
 * - Renova a trava a cada 30 segundos enquanto o editor estiver aberto.
 * - Ao fechar a aba (`beforeunload`) ou desmontar o componente, libera a trava via DELETE.
 */
export function usePageLock(scope: string, enabled = true): PageLockState {
  const [isLocked, setIsLocked] = useState(false);
  const [lockedBy, setLockedBy] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const pingLock = useCallback(async () => {
    if (!enabled || !scope || typeof fetch !== 'function') return;
    try {
      const res = await fetch(`/api/admin/page-lock?scope=${encodeURIComponent(scope)}`, {
        method: 'POST',
      });
      if (!res || typeof res.ok !== 'boolean' || !res.ok || !mountedRef.current) {
        return;
      }
      const contentType = res.headers?.get?.('content-type') || '';
      if (contentType && !contentType.includes('application/json')) {
        return;
      }
      const data = (await res.json()) as {
        locked?: boolean;
        lockedBy?: string | null;
      };
      if (!mountedRef.current) return;

      const nextLocked = Boolean(data.locked);
      const nextLockedBy = data.lockedBy ?? null;

      setIsLocked((prev) => (prev === nextLocked ? prev : nextLocked));
      setLockedBy((prev) => (prev === nextLockedBy ? prev : nextLockedBy));
    } catch {
      // Silencioso caso offline ou em ambiente de teste sem mock de rede
    }
  }, [scope, enabled]);

  const releaseLock = useCallback(async () => {
    if (!enabled || !scope || typeof fetch !== 'function') return;
    try {
      await fetch(`/api/admin/page-lock?scope=${encodeURIComponent(scope)}`, {
        method: 'DELETE',
        keepalive: true,
      });
    } catch {
      // Silencioso ao desmontar/fechar aba
    }
  }, [scope, enabled]);

  useEffect(() => {
    mountedRef.current = true;
    if (!enabled || !scope) return;

    const initialTimer = setTimeout(() => {
      void pingLock();
    }, 0);

    const interval = setInterval(() => {
      const initialTimer = setTimeout(() => {
      void pingLock();
    }, 0);
    }, 30_000);

    const handleBeforeUnload = () => {
      void releaseLock();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearTimeout(initialTimer);
      mountedRef.current = false;
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      void releaseLock();
    };
  }, [enabled, scope, pingLock, releaseLock]);

  return { isLocked, lockedBy, pingLock, releaseLock };
}
