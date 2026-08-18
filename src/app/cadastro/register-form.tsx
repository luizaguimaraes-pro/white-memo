'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { register as registerAction, type RegisterState } from './actions';
import { registerSchema, type RegisterInput } from '@/lib/schemas/auth';

export function RegisterForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: {
      nome: '',
      email: '',
      senha: '',
      confirmar: '',
    },
  });

  const onSubmit = (data: RegisterInput) => {
    setServerError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.append('nome', data.nome);
      formData.append('email', data.email);
      formData.append('senha', data.senha);
      formData.append('confirmar', data.confirmar);

      const response = await registerAction({}, formData);
      if (response?.error) {
        setServerError(response.error);
      }
    });
  };

  const isLoading = isPending || isSubmitting;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4" noValidate>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink-2">Nome completo</span>
        <input
          {...register('nome')}
          type="text"
          autoComplete="name"
          autoFocus
          placeholder="Nome completo"
          disabled={isLoading}
          className={`h-11 rounded-sm border bg-page px-3 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:ring-1 ${
            errors.nome
              ? 'border-danger-ink/50 focus:border-danger-ink focus:ring-danger-ink/20'
              : 'border-line focus:border-action focus:ring-action/20'
          }`}
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
        {errors.nome && (
          <span role="alert" className="text-xs font-medium text-danger-ink">
            {errors.nome.message}
          </span>
        )}
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink-2">E-mail</span>
        <input
          {...register('email')}
          type="email"
          autoComplete="email"
          placeholder="usuario@instituicao.org.br"
          disabled={isLoading}
          className={`h-11 rounded-sm border bg-page px-3 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:ring-1 ${
            errors.email
              ? 'border-danger-ink/50 focus:border-danger-ink focus:ring-danger-ink/20'
              : 'border-line focus:border-action focus:ring-action/20'
          }`}
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
        {errors.email && (
          <span role="alert" className="text-xs font-medium text-danger-ink">
            {errors.email.message}
          </span>
        )}
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink-2">Senha</span>
        <input
          {...register('senha')}
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          disabled={isLoading}
          className={`h-11 rounded-sm border bg-page px-3 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:ring-1 ${
            errors.senha
              ? 'border-danger-ink/50 focus:border-danger-ink focus:ring-danger-ink/20'
              : 'border-line focus:border-action focus:ring-action/20'
          }`}
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
        {errors.senha && (
          <span role="alert" className="text-xs font-medium text-danger-ink">
            {errors.senha.message}
          </span>
        )}
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink-2">Confirmar senha</span>
        <input
          {...register('confirmar')}
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          disabled={isLoading}
          className={`h-11 rounded-sm border bg-page px-3 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:ring-1 ${
            errors.confirmar
              ? 'border-danger-ink/50 focus:border-danger-ink focus:ring-danger-ink/20'
              : 'border-line focus:border-action focus:ring-action/20'
          }`}
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
        {errors.confirmar && (
          <span role="alert" className="text-xs font-medium text-danger-ink">
            {errors.confirmar.message}
          </span>
        )}
      </label>

      {serverError && (
        <p
          role="alert"
          className="rounded-sm border border-danger-ink/20 bg-danger px-3 py-2 text-sm font-medium text-danger-ink"
        >
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="mt-1 flex h-11 items-center justify-center gap-2 rounded-pill bg-action font-semibold text-on-action transition-colors hover:bg-action-hover disabled:bg-action-disabled"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Criando conta…</span>
          </>
        ) : (
          'Criar conta'
        )}
      </button>

      <p className="mt-2 text-center text-sm text-ink-muted">
        Já tem uma conta?{' '}
        <Link href="/entrar" className="font-semibold text-link underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}
