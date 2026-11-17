'use client';

import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  HiOutlineExclamationTriangle as AlertCircle,
  HiCheckCircle as CheckCircle2,
  HiArrowPath as Loader2,
  HiPaperAirplane as Send,
} from 'react-icons/hi2';
import {
  createContributionSchema,
  type ContributionFormValues,
} from '@/lib/schemas/contribution';
import { submitContribution } from '@/app/admin/contribuicoes/actions';

export interface GeneralContributionFormProps {
  readonly userId?: string;
  readonly onSuccess?: () => void;
}

/**
 * Formulário de contribuição geral ao Centro de Memória.
 *
 * Permite que visitantes e pesquisadores colaborem com relatos, memórias,
 * identificações e doações documentais para a curadoria institucional.
 */
export function GeneralContributionForm({
  userId,
  onSuccess,
}: GeneralContributionFormProps): React.JSX.Element {
  const isAnonymous = !userId;
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const schema = useMemo(() => createContributionSchema(isAnonymous), [isAnonymous]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ContributionFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      content: '',
      authorName: '',
      authorEmail: '',
    },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const contentValue = watch('content') || '';
  const charCount = contentValue.length;
  const maxChars = 600;

  const onSubmit = async (data: ContributionFormValues) => {
    setServerError(null);
    try {
      await submitContribution(
        undefined,
        userId,
        data.content.trim(),
        data.authorName?.trim() || undefined,
        data.authorEmail?.trim() || undefined,
      );
      setIsSuccess(true);
      reset();
      onSuccess?.();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Ocorreu um erro ao enviar sua contribuição. Tente novamente.';
      setServerError(message);
    }
  };

  const resetSuccess = () => {
    setIsSuccess(false);
    setServerError(null);
    reset();
  };

  if (isSuccess) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-card border border-success-ink/20 bg-success p-5 sm:p-8 text-center shadow-xs transition-all animate-in fade-in-50 duration-200"
      >
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-success-ink/10 text-success-ink">
          <CheckCircle2 className="size-7 text-success-ink" />
        </div>
        <h3 className="text-xl font-bold text-success-ink">Contribuição enviada com sucesso!</h3>
        <p className="mt-2 text-sm text-ink-2 max-w-md mx-auto leading-relaxed">
          Agradecemos imensamente por colaborar com a preservação de nossa memória histórica. Sua contribuição foi encaminhada para análise da equipe de curadoria.
        </p>
        <button
          type="button"
          onClick={resetSuccess}
          className="mt-6 inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-action shadow-2xs transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-action cursor-pointer"
        >
          Enviar outro relato ou documento
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-card border border-line bg-raised p-4 sm:p-6 md:p-8 shadow-xs">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-ink">Formulário de Contribuição</h2>
        <p className="mt-1 text-sm text-ink-2">
          Preencha os campos abaixo com as informações que deseja compartilhar com o Centro de Memória.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {isAnonymous && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="gen-contrib-name"
                className="mb-1.5 block text-sm font-semibold text-ink-2"
              >
                Seu Nome Completo <span className="text-danger-ink font-bold" aria-hidden="true">*</span>
              </label>
              <input
                id="gen-contrib-name"
                type="text"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.authorName)}
                aria-describedby={errors.authorName ? 'gen-contrib-name-error' : undefined}
                aria-required="true"
                placeholder="Informe seu nome completo"
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-ink transition-all placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 ${
                  errors.authorName
                    ? 'border-danger-ink/80 bg-danger/20 focus:border-danger-ink focus:ring-danger-ink/20'
                    : 'border-line bg-page hover:border-line-strong focus:border-action focus:ring-action/20 focus:bg-surface'
                }`}
                {...register('authorName')}
              />
              {errors.authorName ? (
                <p
                  id="gen-contrib-name-error"
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150"
                >
                  <AlertCircle className="size-3.5 shrink-0 text-danger-ink" aria-hidden="true" />
                  <span>{errors.authorName.message}</span>
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                  Informe o seu nome completo para fins de registro e catalogação.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="gen-contrib-email"
                className="mb-1.5 block text-sm font-semibold text-ink-2"
              >
                Seu E-mail <span className="text-danger-ink font-bold" aria-hidden="true">*</span>
              </label>
              <input
                id="gen-contrib-email"
                type="email"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.authorEmail)}
                aria-describedby={errors.authorEmail ? 'gen-contrib-email-error' : undefined}
                aria-required="true"
                placeholder="Informe seu e-mail"
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-ink transition-all placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 ${
                  errors.authorEmail
                    ? 'border-danger-ink/80 bg-danger/20 focus:border-danger-ink focus:ring-danger-ink/20'
                    : 'border-line bg-page hover:border-line-strong focus:border-action focus:ring-action/20 focus:bg-surface'
                }`}
                {...register('authorEmail')}
              />
              {errors.authorEmail ? (
                <p
                  id="gen-contrib-email-error"
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150"
                >
                  <AlertCircle className="size-3.5 shrink-0 text-danger-ink" aria-hidden="true" />
                  <span>{errors.authorEmail.message}</span>
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                  Informe o seu e-mail para receber retorno da instituição sobre a proposta de contribuição.
                </p>
              )}
            </div>
          </div>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="gen-contrib-content"
              className="text-sm font-semibold text-ink-2"
            >
              Relato, Memória ou Proposta de Doação <span className="text-danger-ink font-bold" aria-hidden="true">*</span>
            </label>
            <span
              className={`text-xs ${
                charCount > maxChars ? 'font-bold text-danger-ink' : 'text-ink-muted'
              }`}
            >
              {charCount}/{maxChars}
            </span>
          </div>

          <textarea
            id="gen-contrib-content"
            rows={5}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.content)}
            aria-describedby={errors.content ? 'gen-contrib-content-error' : 'gen-contrib-content-help'}
            aria-required="true"
            placeholder="Informe o relato ou descrição do material"
            className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-ink transition-all placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 resize-y ${
              errors.content
                ? 'border-danger-ink/80 bg-danger/20 focus:border-danger-ink focus:ring-danger-ink/20'
                : 'border-line bg-page hover:border-line-strong focus:border-action focus:ring-action/20 focus:bg-surface'
            }`}
            {...register('content')}
          />

          {errors.content ? (
            <p
              id="gen-contrib-content-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150"
            >
              <AlertCircle className="size-3.5 shrink-0 text-danger-ink" aria-hidden="true" />
              <span>{errors.content.message}</span>
            </p>
          ) : (
            <p id="gen-contrib-content-help" className="mt-1.5 text-xs text-ink-muted">
              Informe o relato histórico ou descrição detalhada do material a ser doado ou catalogado. Sua contribuição será analisada pela equipe de curadoria.
            </p>
          )}
        </div>

        {serverError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-danger-ink/30 bg-danger/15 p-3 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150"
          >
            <AlertCircle className="size-4 shrink-0 text-danger-ink" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSubmitting || charCount > maxChars}
            className="inline-flex items-center justify-center gap-2 rounded-pill bg-action px-6 py-2.5 text-sm font-semibold text-on-action shadow-xs transition-all hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-action disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin text-on-action" aria-hidden="true" />
                <span>Enviando contribuição…</span>
              </>
            ) : (
              <>
                <Send className="size-4 text-on-action" aria-hidden="true" />
                <span>Enviar Contribuição</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
