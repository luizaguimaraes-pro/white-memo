"use client";

import React, { useEffect } from "react";
import { HiOutlineExclamationTriangle, HiXMark } from "react-icons/hi2";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  loading = false,
  title = "Confirmar ação",
  description = "Tem certeza que deseja prosseguir?",
  confirmText = "Confirmar",
  cancelText = "Cancelar",
}: ConfirmModalProps) {
  useBodyScrollLock(isOpen);
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => !loading && onClose()}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-card border border-line-subtle bg-page p-6 shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger-ink">
            <HiOutlineExclamationTriangle size={20} />
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-raised hover:text-ink disabled:opacity-50"
          >
            <HiXMark size={18} />
          </button>
        </div>

        <div className="mt-4">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">{description}</p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-pill border border-line bg-page px-4 py-2.5 text-sm font-semibold text-ink-2 transition-all hover:bg-raised disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex items-center gap-2 rounded-pill bg-danger px-5 py-2.5 text-sm font-semibold text-danger-ink shadow-sm transition-all hover:bg-danger/80 disabled:opacity-50"
          >
            {loading && (
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-danger-ink/30 border-t-danger-ink" />
            )}
            {loading ? "Aguarde..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
