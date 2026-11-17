'use client';

import {
  HiOutlineExclamationTriangle as AlertCircle,
  HiCheckCircle as CheckCircle2,
  HiArrowPath as Loader2,
  HiPaperAirplane as Send,
} from 'react-icons/hi2';
import { useContributionViewModel } from './use-contribution-view-model';

export interface ContributionFormProps {
  itemId: string;
  userId?: string;
  onSuccess?: () => void;
}

/**
 * View do formulário de contribuição pública ao acervo (Padrão MVVM).
 *
 * Exibe a interface de usuário com tokens semânticos do WhiteMemo,
 * mensagens de erro acessíveis em alto contraste (`text-danger-ink`)
 * e elimina validações nativas do browser (`noValidate`).
 */
export function ContributionForm({ itemId, userId, onSuccess }: ContributionFormProps) {
  const {
    register,
    handleSubmit,
    errors,
    isSubmitting,
    isSuccess,
    serverError,
    charCount,
    maxChars,
    isAnonymous,
    resetSuccess,
  } = useContributionViewModel({ itemId, userId, onSuccess });

  if (isSuccess) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-success-ink/20 bg-success p-6 text-center shadow-xs transition-all animate-in fade-in-50 duration-200"
      >
        <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-full bg-success-ink/10 text-success-ink">
          <CheckCircle2 className="size-6 text-success-ink" />
        </div>
        <p className="text-base font-bold text-success-ink">Contribuição enviada com sucesso!</p>
        <p className="mt-1 text-sm text-ink-2">
          Agradecemos por ajudar a enriquecer e preservar a memória institucional do nosso acervo.
        </p>
        <button
          type="button"
          onClick={resetSuccess}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-action shadow-2xs transition-colors hover:bg-action/10 focus-visible:outline-2 focus-visible:outline-action cursor-pointer"
        >
          Enviar outra contribuição
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-6 shadow-xs">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-ink">Contribuir com o Acervo</h3>
        <p className="mt-1 text-sm text-ink-2">
          Tem informações adicionais sobre este item (nomes, datas, locais)? Compartilhe conosco.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {isAnonymous && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contribution-authorName"
                className="mb-1.5 block text-sm font-semibold text-ink-2"
              >
                Seu Nome <span className="text-danger-ink font-bold" aria-hidden="true">*</span>
              </label>
              <input
                id="contribution-authorName"
                type="text"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.authorName)}
                aria-describedby={errors.authorName ? 'contribution-authorName-error' : undefined}
                aria-required="true"
                placeholder="Informe seu nome completo"
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-ink transition-all placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 ${
                  errors.authorName
                    ? 'border-danger-ink/80 bg-danger/25 focus:border-danger-ink focus:ring-danger-ink/20'
                    : 'border-line bg-page hover:border-line-strong focus:border-action focus:ring-action/20 focus:bg-surface'
                }`}
                {...register('authorName')}
              />
              {errors.authorName ? (
                <p
                  id="contribution-authorName-error"
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150"
                >
                  <AlertCircle className="size-3.5 shrink-0 text-danger-ink" aria-hidden="true" />
                  <span>{errors.authorName.message}</span>
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                  Informe o seu nome completo para registro de autoria da contribuição.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contribution-authorEmail"
                className="mb-1.5 block text-sm font-semibold text-ink-2"
              >
                Seu E-mail <span className="text-danger-ink font-bold" aria-hidden="true">*</span>
              </label>
              <input
                id="contribution-authorEmail"
                type="email"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.authorEmail)}
                aria-describedby={errors.authorEmail ? 'contribution-authorEmail-error' : undefined}
                aria-required="true"
                placeholder="Informe seu e-mail"
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-ink transition-all placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 ${
                  errors.authorEmail
                    ? 'border-danger-ink/80 bg-danger/25 focus:border-danger-ink focus:ring-danger-ink/20'
                    : 'border-line bg-page hover:border-line-strong focus:border-action focus:ring-action/20 focus:bg-surface'
                }`}
                {...register('authorEmail')}
              />
              {errors.authorEmail ? (
                <p
                  id="contribution-authorEmail-error"
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150"
                >
                  <AlertCircle className="size-3.5 shrink-0 text-danger-ink" aria-hidden="true" />
                  <span>{errors.authorEmail.message}</span>
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                  Informe o seu e-mail para contato da equipe de curadoria sobre o material.
                </p>
              )}
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="contribution-content"
            className="mb-1.5 block text-sm font-semibold text-ink-2"
          >
            Detalhes da Contribuição <span className="text-danger-ink font-bold" aria-hidden="true">*</span>
          </label>
          <textarea
            id="contribution-content"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.content)}
            aria-describedby={errors.content ? 'contribution-content-error' : undefined}
            aria-required="true"
            placeholder="Informe os detalhes históricos da contribuição"
            className={`w-full min-h-[120px] rounded-lg border p-3.5 text-sm text-ink transition-all placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 ${
              errors.content
                ? 'border-danger-ink/80 bg-danger/25 focus:border-danger-ink focus:ring-danger-ink/20'
                : 'border-line bg-page hover:border-line-strong focus:border-action focus:ring-action/20 focus:bg-surface'
            }`}
            {...register('content')}
          />
          {errors.content ? (
            <p
              id="contribution-content-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150"
            >
              <AlertCircle className="size-3.5 shrink-0 text-danger-ink" aria-hidden="true" />
              <span>{errors.content.message}</span>
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
              Informe as informações históricas, correções factuais, contexto, datas ou nomes relacionados a este item.
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
          <span
            aria-live="polite"
            className={`text-xs ${
              charCount > maxChars ? 'font-bold text-danger-ink' : 'text-ink-muted'
            }`}
          >
            {charCount}/{maxChars} caracteres
          </span>

          <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-xs transition-all hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-action disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.99] cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Enviando...</span>
              </>
            ) : (
              <>
                <Send className="size-4" aria-hidden="true" />
                <span>Enviar Contribuição</span>
              </>
            )}
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-lg border border-danger-ink/30 bg-danger p-3.5 text-sm font-medium text-danger-ink"
          >
            <AlertCircle className="size-4 shrink-0 text-danger-ink" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}
      </form>
    </div>
  );
}
