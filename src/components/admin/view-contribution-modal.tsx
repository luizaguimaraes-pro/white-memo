'use client';

import { createElement, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  HiXMark,
  HiChatBubbleBottomCenterText,
  HiClock,
  HiCheckCircle,
  HiXCircle,
  HiArrowTopRightOnSquare,
  HiClipboardDocument,
  HiCheck,
  HiCalendarDays,
  HiEnvelope,
  HiUser as UserIcon,
  HiShieldCheck,
  HiArchiveBox,
  HiPencilSquare,
} from 'react-icons/hi2';
import { toast } from 'sonner';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import { ContributionStatus, type MediaType } from '@/generated/prisma';

export interface ContributionItemData {
  id: string;
  title: string;
  slug: string;
  type?: MediaType;
  files?: Array<{ thumbnailUrl?: string | null; url: string }>;
}

export interface ContributionData {
  id: string;
  content: string;
  status: ContributionStatus;
  createdAt: string | Date;
  item?: ContributionItemData | null;
  userId?: string | null;
  user?: {
    id?: string;
    name: string;
    email: string;
    role?: string;
  } | null;
  authorName?: string | null;
  authorEmail?: string | null;
}

interface ViewContributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  contribution: ContributionData | null;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  loading?: boolean;
}

import { getMediaIcon } from '@/components/acervo/media-icons';

export function ViewContributionModal({
  isOpen,
  onClose,
  contribution,
  onApprove,
  onReject,
  loading = false,
}: ViewContributionModalProps) {
  useBodyScrollLock(isOpen);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen || !contribution) return null;

  const handleCopyContent = () => {
    navigator.clipboard.writeText(contribution.content);
    setCopied(true);
    toast.success('Conteúdo copiado para a área de transferência!');
    setTimeout(() => setCopied(false), 2000);
  };

  const authorName = contribution.user?.name || contribution.authorName || 'Anônimo';
  const authorEmail = contribution.user?.email || contribution.authorEmail;
  const isRegisteredUser = !!contribution.user;
  const mediaIconType = getMediaIcon(contribution.item?.type);
  const thumbnail = contribution.item?.files?.[0]?.thumbnailUrl || contribution.item?.files?.[0]?.url;
  const createdDate = new Date(contribution.createdAt);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={() => !loading && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-contribution-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line-subtle bg-surface shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-line-subtle px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-action/10 text-action">
              <HiChatBubbleBottomCenterText size={20} />
            </div>
            <div>
              <h2 id="modal-contribution-title" className="text-lg font-bold text-ink">
                Detalhes da Contribuição
              </h2>
              <p className="text-xs text-ink-muted">
                Registro submetido para moderação do acervo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {contribution.status === ContributionStatus.PENDENTE && (
              <span className="inline-flex items-center gap-1 rounded-full border border-warning-ink/30 bg-warning px-2.5 py-1 text-xs font-semibold text-warning-ink">
                <HiClock size={12} /> Pendente
              </span>
            )}
            {contribution.status === ContributionStatus.APROVADO && (
              <span className="inline-flex items-center gap-1 rounded-full border border-success-ink/30 bg-success px-2.5 py-1 text-xs font-semibold text-success-ink">
                <HiCheckCircle size={12} /> Aprovado
              </span>
            )}
            {contribution.status === ContributionStatus.REJEITADO && (
              <span className="inline-flex items-center gap-1 rounded-full border border-danger-ink/30 bg-danger px-2.5 py-1 text-xs font-semibold text-danger-ink">
                <HiXCircle size={12} /> Rejeitado
              </span>
            )}

            <button
              onClick={onClose}
              disabled={loading}
              aria-label="Fechar modal"
              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-page hover:text-ink disabled:opacity-50 cursor-pointer"
            >
              <HiXMark size={18} />
            </button>
          </div>
        </div>

        {/* Corpo com Scroll */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Card do Acervo Relacionado */}
          <div className="rounded-xl border border-line-subtle bg-page p-4">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-muted">
              Acervo Relacionado
            </span>
            {contribution.item ? (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {thumbnail ? (
                    <img
                      src={thumbnail}
                      alt={contribution.item.title}
                      className="size-11 rounded-lg border border-line-subtle object-cover shrink-0"
                    />
                  ) : (
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface border border-line-subtle text-ink-muted">
                      {createElement(mediaIconType, { size: 20 })}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {contribution.item.title}
                    </p>
                    <p className="text-xs text-ink-muted">
                      ID: {contribution.item.id}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/admin/itens/${contribution.item.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-action/40 bg-action/10 px-3 py-1.5 text-xs font-semibold text-action shadow-2xs transition-colors hover:bg-action hover:text-white"
                    title="Editar item diretamente no Acervo"
                  >
                    <HiPencilSquare size={14} />
                    <span>Editar no Acervo</span>
                  </Link>
                  <Link
                    href={`/item/${contribution.item.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted shadow-2xs transition-colors hover:bg-surface-2 hover:text-ink"
                    title="Ver página pública no Acervo"
                  >
                    <span>Ver no Portal</span>
                    <HiArrowTopRightOnSquare size={13} />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 py-1">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-action/10 border border-action/20 text-action">
                  <HiArchiveBox size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-action">Contribuição Geral ao Acervo</p>
                  <p className="text-xs text-ink-muted">
                    Depoimento histórico ou proposta de doação para a instituição.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Card do Autor e Metadados */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-line-subtle bg-page p-4">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-muted">
                Autor da Contribuição
              </span>
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-action/15 text-sm font-bold text-action">
                  {authorName
                    .split(' ')
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase() || 'U'}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-sm text-ink">{authorName}</p>
                  {authorEmail ? (
                    <a
                      href={`mailto:${authorEmail}`}
                      className="inline-flex items-center gap-1 text-xs text-action hover:underline"
                    >
                      <HiEnvelope size={12} />
                      <span className="truncate">{authorEmail}</span>
                    </a>
                  ) : (
                    <span className="text-xs text-ink-muted">E-mail não informado</span>
                  )}
                  <div className="mt-1.5">
                    {isRegisteredUser ? (
                      <span className="inline-flex items-center gap-1 rounded-sm bg-action/10 px-1.5 py-0.5 text-[10px] font-semibold text-action">
                        <HiShieldCheck size={10} /> Usuário do Sistema
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-sm bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                        <UserIcon size={10} /> Colaborador Externo
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-line-subtle bg-page p-4">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-muted">
                Data e Horário
              </span>
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <HiCalendarDays size={14} className="text-ink-muted" />
                  <span>
                    {createdDate.toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </p>
                <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <HiClock size={13} />
                  <span>
                    Horário: {createdDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Conteúdo da Contribuição com Destaque Editorial */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Relato da Contribuição
              </span>
              <button
                type="button"
                onClick={handleCopyContent}
                className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <HiCheck size={13} className="text-success-ink" />
                    <span className="text-success-ink">Copiado</span>
                  </>
                ) : (
                  <>
                    <HiClipboardDocument size={13} />
                    <span>Copiar Texto</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative rounded-2xl border border-line bg-page p-5 shadow-2xs">
              <p className="text-base font-normal leading-relaxed text-ink whitespace-pre-wrap select-text">
                {contribution.content}
              </p>
              <div className="mt-3 flex justify-end">
                <span className="text-[11px] text-ink-muted font-medium">
                  {contribution.content.length} caracteres
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Rodapé com Ações de Moderação */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-page/60 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-2 shadow-2xs transition-colors hover:bg-raised hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            Fechar
          </button>

          {contribution.status === ContributionStatus.PENDENTE && onApprove && onReject && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onReject(contribution.id)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-danger-ink/30 bg-danger px-4 py-2 text-sm font-semibold text-danger-ink shadow-2xs transition-colors hover:bg-danger/80 disabled:opacity-50 cursor-pointer"
              >
                <HiXCircle size={16} />
                <span>Rejeitar</span>
              </button>

              <button
                type="button"
                onClick={() => onApprove(contribution.id)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                <HiCheckCircle size={16} />
                <span>Aprovar Contribuição</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
