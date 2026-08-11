'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { login, type LoginState } from './actions';

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="proximo" value={next ?? '/admin'} />

      <Field label="E-mail" name="email" type="email" autoComplete="username" autoFocus />
      <Field label="Senha" name="senha" type="password" autoComplete="current-password" />

      {state.error && (
        <p
          role="alert"
          className="rounded-sm border border-danger-ink/20 bg-danger px-3 py-2 text-sm font-medium text-danger-ink"
        >
          {state.error}
        </p>
      )}

      <Submit />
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
      {pending ? 'Entrando…' : 'Entrar'}
    </button>
  );
}
