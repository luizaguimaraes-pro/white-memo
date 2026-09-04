'use client';

import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createContributionSchema, type ContributionFormValues } from '@/lib/schemas/contribution';
import { submitContribution } from '@/app/admin/contribuicoes/actions';

export interface UseContributionViewModelProps {
  itemId: string;
  userId?: string;
  onSuccess?: () => void;
}

/**
 * ViewModel para o formulário de contribuição ao acervo público.
 *
 * Responsável por gerenciar o ciclo de vida do formulário (React Hook Form),
 * aplicar o schema Zod condicional (anônimo vs autenticado), controlar os estados
 * de submissão, erros de rede/servidor e métricas de digitação (contagem de caracteres).
 */
export function useContributionViewModel({
  itemId,
  userId,
  onSuccess,
}: UseContributionViewModelProps) {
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
        itemId,
        userId,
        data.content.trim(),
        data.authorName?.trim() || undefined,
        data.authorEmail?.trim() || undefined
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

  return {
    register,
    handleSubmit: handleSubmit(onSubmit),
    errors,
    isSubmitting,
    isSuccess,
    serverError,
    charCount,
    maxChars,
    isAnonymous,
    resetSuccess,
  };
}
