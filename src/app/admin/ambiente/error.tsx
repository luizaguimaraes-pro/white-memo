'use client';

import * as React from 'react';
import { useEffect } from 'react';
import { HiOutlineExclamationTriangle, HiOutlineArrowPath } from 'react-icons/hi2';
import { logger } from '@/lib/logger';

export default function AdminAmbienteError({
  error,
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}): React.JSX.Element {
  useEffect(() => {
    logger.error({ error, context: 'AdminAmbienteError' }, 'Falha ao carregar painel de infraestrutura e ambiente');
  }, [error]);

  return (
    <div className="container-memo py-10" data-testid="admin-ambiente-error">
      <div className="rounded-2xl border border-danger-ink/30 bg-danger-bg/10 p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-3 text-danger-ink">
          <HiOutlineExclamationTriangle className="size-8 shrink-0" />
          <div>
            <h2 className="text-lg font-bold text-ink">Erro ao carregar parâmetros de ambiente</h2>
            <p className="text-sm font-medium text-ink-2">
              Não foi possível obter os diagnósticos operacionais ou configurações do servidor.
            </p>
          </div>
        </div>

        <p className="text-xs font-mono text-ink-muted bg-surface-2/60 p-3 rounded-lg border border-line-subtle">
          {error.message || 'Erro inesperado na comunicação interna do servidor.'}
        </p>

        <div className="pt-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-lg bg-action px-5 py-2 text-sm font-bold text-on-action shadow-sm transition-all hover:bg-action-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action cursor-pointer"
          >
            <HiOutlineArrowPath className="size-4" />
            Tentar Novamente
          </button>
        </div>
      </div>
    </div>
  );
}
