'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import Link from 'next/link';
import { register, type RegisterState } from './actions';

export function RegisterForm() {
  const [state, action] = useActionState<RegisterState, FormData>(register, {});

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <Field label="Nome completo" name="nome" type="text" autoComplete="name" autoFocus />
      <Field label="E-mail" name="email" type="email" autoComplete="email" />
      <Field label="Senha" name="senha" type="password" autoComplete="new-password" />
      <Field label="Confirmar senha" name="confirmar" type="password" autoComplete="new-password" />

      {state.error && (
        <p
          role="alert"
          className="rounded-sm border border-danger-ink/20 bg-danger px-3 py-2 text-sm font-medium text-danger-ink"
        >
          {state.error}
        </p>
      )}

      <Submit />

      <p className="mt-2 text-center text-sm text-ink-muted">
        Já tem uma conta?{' '}
        <Link href="/entrar" className="font-semibold text-link underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}

function Field({
  label,
  name,
  type,
  autoComplete,
  autoFocus,
}: {
  label: string;
  name: string;
  type: string;
  autoComplete?: string;
  autoFocus?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink-2">{label}</span>
      <input
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        className="h-11 rounded-sm border border-line bg-page px-3 text-ink"
        style={{ borderWidth: 'var(--t-border-width)' }}
      />
    </label>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-1 h-11 rounded-pill bg-action font-semibold text-on-action transition-colors hover:bg-action-hover disabled:bg-action-disabled"
    >
      {pending ? 'Criando conta…' : 'Criar conta'}
    </button>
  );
}
