"use client";

import { useState } from "react";
import {
  HiXMark,
  HiClipboardDocument,
  HiClipboardDocumentCheck,
  HiShieldCheck,
  HiClock,
  HiPaperAirplane,
} from "react-icons/hi2";
import { toast } from "sonner";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";

interface ActionLinkModalProps {
  readonly title: string;
  readonly description: string;
  readonly link: string | null;
  readonly expiresInText: string;
  readonly onClose: () => void;
}

export function ActionLinkModal({
  title,
  description,
  link,
  expiresInText,
  onClose,
}: ActionLinkModalProps) {
  useBodyScrollLock(Boolean(link));
  const [copied, setCopied] = useState(false);

  if (!link) return null;

  // Resolve URL completa caso seja relativa
  const fullUrl =
    typeof window !== "undefined" && link.startsWith("/")
      ? `${window.location.origin}${link}`
      : link;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success("Link copiado para a área de transferência!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-page shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line-subtle px-6 py-5 bg-raised">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-ink border border-line-subtle shadow-2xs">
              <HiShieldCheck size={26} className="text-action" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-ink">{title}</h2>
              <p className="text-xs text-ink-muted">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Fechar modal"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink-muted transition-all hover:bg-raised hover:text-ink hover:border-line"
          >
            <HiXMark size={22} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center gap-3 text-xs text-warning-ink bg-warning/15 border border-warning-ink/30 rounded-xl p-3.5">
            <HiClock size={20} className="shrink-0 text-warning-ink" />
            <span>
              Este link possui token criptográfico de uso único com validade de{" "}
              <strong>{expiresInText}</strong>.
            </span>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-muted">
              Link de Acesso Criptografado
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  readOnly
                  value={fullUrl}
                  className="h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 text-xs text-ink font-mono select-all focus:outline-none focus:border-action focus:ring-2 focus:ring-action/15"
                />
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="flex h-11 items-center gap-2 rounded-xl bg-action px-5 text-xs font-bold text-on-action shadow-xs hover:bg-action-hover transition-all shrink-0"
              >
                {copied ? <HiClipboardDocumentCheck size={20} /> : <HiClipboardDocument size={20} />}
                <span>{copied ? "Copiado!" : "Copiar"}</span>
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-line-subtle bg-surface-2/40 p-3.5 text-xs text-ink-muted leading-relaxed">
            <HiPaperAirplane size={20} className="text-action shrink-0 mt-0.5" />
            <div>
              <strong className="text-ink">Instrução Institucional:</strong> Envie este link diretamente ao colaborador por e-mail corporativo autenticado ou canal institucional seguro.
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-line-subtle bg-raised px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl bg-action px-6 text-xs font-bold text-on-action hover:bg-action-hover shadow-xs transition-colors"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
