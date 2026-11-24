'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@/lib/schemas';
import { sanitizeRedirectUrl } from '@/lib/utils/navigation';
import { CSRF_HEADER_NAME } from '@/lib/security/csrf-constants';

export interface UseLoginViewModelParams {
  readonly next?: string;
  readonly defaultEmail?: string;
  readonly defaultError?: string | null;
  readonly csrfToken?: string;
}

/**
 * ViewModel (MVVM) do formulário de autenticação (`/entrar`).
 * Isola validação Zod, estado de submissão, envio do token anti-CSRF e sanitização de redirecionamento.
 */
export function useLoginViewModel({
  next,
  defaultEmail,
  defaultError,
  csrfToken,
}: UseLoginViewModelParams) {
  const safeInitialNext = sanitizeRedirectUrl(next, '/admin');
  const [serverError, setServerError] = useState<string | null>(defaultError ?? null);
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: defaultEmail ?? '',
      senha: '',
      proximo: safeInitialNext,
    },
  });

  const onSubmit = (data: LoginInput): void => {
    setServerError(null);
    startTransition(async () => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (csrfToken) {
          headers[CSRF_HEADER_NAME] = csrfToken;
        }

        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            email: data.email,
            senha: data.senha,
            proximo: sanitizeRedirectUrl(data.proximo ?? safeInitialNext, '/admin'),
            ...(csrfToken ? { csrfToken } : {}),
          }),
        });
        const result = (await res.json()) as { error?: string; redirect?: string };
        if (!res.ok || result.error) {
          setServerError(result.error || 'E-mail ou senha incorretos.');
        } else if (result.redirect) {
          window.location.href = sanitizeRedirectUrl(result.redirect, '/admin');
        }
      } catch {
        setServerError('Falha na comunicação com o servidor.');
      }
    });
  };

  return {
    register,
    errors,
    serverError,
    showPassword,
    isLoading: isPending || isSubmitting,
    toggleShowPassword: () => setShowPassword((prev) => !prev),
    submitForm: handleSubmit(onSubmit),
  };
}
