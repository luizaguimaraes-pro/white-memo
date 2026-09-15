'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { HiOutlineClipboardDocument, HiOutlineNoSymbol, HiOutlineCheck } from 'react-icons/hi2';
import { revokeLicenseAction } from '@/app/actions/control-actions';

export interface LicenseActionsProps {
  readonly licenseId: string;
  readonly licenseKey: string;
  readonly isActive: boolean;
}

export function LicenseActions({
  licenseId,
  licenseKey,
  isActive,
}: LicenseActionsProps): React.JSX.Element {
  const [copied, setCopied] = React.useState(false);
  const [revoking, setRevoking] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(licenseKey);
      setCopied(true);
      toast.success('Chave de licença copiada para a área de transferência!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Não foi possível copiar a chave.');
    }
  };

  const handleRevoke = async () => {
    if (!confirm('Deseja realmente revogar esta licença? A instância perderá a validação digital.')) {
      return;
    }

    setRevoking(true);
    try {
      const res = await revokeLicenseAction(licenseId);
      if (res.success) {
        toast.success('Licença revogada com sucesso.');
      } else {
        toast.error(res.error || 'Erro ao revogar licença.');
      }
    } catch {
      toast.error('Erro de conexão ao revogar licença.');
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleCopy}
        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
        title="Copiar Chave"
      >
        {copied ? (
          <HiOutlineCheck className="size-4 text-emerald-400" />
        ) : (
          <HiOutlineClipboardDocument className="size-4" />
        )}
      </button>

      {isActive && (
        <button
          type="button"
          onClick={handleRevoke}
          disabled={revoking}
          className="p-1.5 rounded-lg text-rose-400/80 hover:text-rose-300 hover:bg-rose-950/40 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          title="Revogar Licença"
        >
          <HiOutlineNoSymbol className="size-4" />
        </button>
      )}
    </div>
  );
}
