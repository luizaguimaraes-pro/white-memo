'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { HiArrowPath } from 'react-icons/hi2';
import { register as registerAction } from './actions';
import { registerSchema, type RegisterInput } from '@/lib/schemas/auth';
import { Field } from '@/components/admin/ui';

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
      <Field
        label="Nome completo"
        id="nome"
        placeholder="Nome completo"
        autoComplete="name"
        autoFocus
        required
        disabled={isLoading}
        error={errors.nome?.message}
        {...register('nome')}
      />

      <Field
        label="E-mail"
        id="email"
        type="email"
        placeholder="usuario@instituicao.org.br"
        autoComplete="email"
        required
        disabled={isLoading}
        error={errors.email?.message}
        {...register('email')}
      />

      <Field
        label="Senha"
        id="senha"
        type="password"
        placeholder="••••••••"
        autoComplete="new-password"
        required
        disabled={isLoading}
        error={errors.senha?.message}
        {...register('senha')}
      />

      <Field
        label="Confirmar senha"
        id="confirmar"
        type="password"
        placeholder="••••••••"
        autoComplete="new-password"
        required
        disabled={isLoading}
        error={errors.confirmar?.message}
        {...register('confirmar')}
      />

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
            <HiArrowPath className="h-4 w-4 animate-spin" />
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
