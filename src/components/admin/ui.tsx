'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useFormStatus, createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FileText, Library, Users, History, User, Home, Palette } from 'lucide-react';
import type { PublishStatus } from '@/generated/prisma';
import { STATUS_LABEL, STATUS_TOKEN } from '@/lib/acervo';
import { itemsOfArchive, type Vocabulary } from '@/lib/brand/vocabulary';
import { DatePicker } from '@/components/ui/date-picker';
import { SmartSelect } from '@/components/ui/smart-select';
import { Checkbox as RadixCheckbox } from '@/components/ui/checkbox';
import { NumberInput } from '@/components/ui/number-input';
import { cn } from '@/lib/utils';

/**
 * O vocabulário chega por prop porque este é componente cliente: importar
 * `@config/index` aqui leria `MEMORIA_CLIENT` no navegador, onde a variável
 * não existe, e toda instalação cairia no cliente padrão sem acusar erro.
 */
function navFor(vocabulary: Vocabulary) {
  return [
    { href: '/admin', label: 'Visão geral', icon: LayoutDashboard, exact: true },
    { href: '/admin/home', label: 'Home (Página Inicial)', icon: Home },
    { href: '/admin/itens', label: itemsOfArchive(vocabulary), icon: FileText },
    { href: '/admin/colecoes', label: vocabulary.collection.many, icon: Library },
    { href: '/admin/grupos', label: vocabulary.group.many, icon: Users },
    { href: '/admin/personalidades', label: vocabulary.person.many, icon: User },
    { href: '/admin/users', label: 'Usuários', icon: Users },
    { href: '/admin/historico', label: 'Histórico', icon: History },
    { href: '/admin/aparencia', label: 'Aparência', icon: Palette },
  ];
}

export function AdminNav({ vocabulary }: { vocabulary: Vocabulary }) {
  const pathname = usePathname();
  const NAV = navFor(vocabulary);

  return (
    <nav aria-label="Navegação da curadoria" className="border-t border-line-subtle">
      <ul className="container-memo flex items-center gap-6 overflow-x-auto">
        {NAV.map((entry) => {
          const isActive = entry.exact
            ? pathname === entry.href
            : pathname.startsWith(entry.href);
          const Icon = entry.icon;
          return (
            <li key={entry.href} className="shrink-0">
              <Link
                href={entry.href}
                className={`flex items-center gap-2 border-b-2 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-ink text-ink'
                    : 'border-transparent text-ink-muted hover:border-line hover:text-ink'
                }`}
              >
                <Icon size={16} />
                {entry.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}



export function StatusBadge({ status }: { status: PublishStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-pill px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${STATUS_TOKEN[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

/** Tamanho legível: "84 KB" em vez de "0.0 MB" para um arquivo pequeno. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const INPUT =
  'w-full rounded-sm border border-line bg-page px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-action focus:ring-1 focus:ring-action/20 disabled:cursor-not-allowed disabled:opacity-50 transition-colors';

export function Field({
  label,
  name,
  defaultValue,
  type = 'text',
  help,
  required,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  type?: string;
  help?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-ink-2">
        {label} {required && <span className="text-danger-ink">*</span>}
      </label>
      {type === 'date' ? (
        <DatePicker
          name={name}
          defaultValue={defaultValue ?? undefined}
          placeholder={placeholder}
          disabled={false}
        />
      ) : type === 'number' ? (
        <NumberInput
          name={name}
          defaultValue={defaultValue ?? ''}
          required={required}
          placeholder={placeholder}
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={defaultValue ?? ''}
          required={required}
          placeholder={placeholder}
          className={cn(INPUT, "h-10")}
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
      )}
      {help && <span className="text-xs text-ink-muted">{help}</span>}
    </div>
  );
}

export function TextArea({
  label,
  name,
  defaultValue,
  rows = 4,
  help,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  rows?: number;
  help?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink-2">{label}</span>
      <textarea
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ''}
        className={INPUT}
        style={{ borderWidth: 'var(--t-border-width)' }}
      />
      {help && <span className="text-xs text-ink-muted">{help}</span>}
    </label>
  );
}

export function Select({
  label,
  name,
  defaultValue,
  options,
  help,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  options: Array<{ value: string; label: string }>;
  help?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink-2">{label}</span>
      <SmartSelect
        name={name}
        defaultValue={defaultValue ?? undefined}
        options={options}
      />
      {help && <span className="text-xs text-ink-muted">{help}</span>}
    </div>
  );
}

export function Checkbox({
  label,
  name,
  defaultChecked,
  help,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
  help?: string;
}) {
  return (
    <label className="flex items-start gap-3 cursor-pointer">
      <RadixCheckbox
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5"
      />
      <span className="cursor-pointer">
        <span className="block text-sm font-semibold text-ink-2">{label}</span>
        {help && <span className="block text-xs text-ink-muted">{help}</span>}
      </span>
    </label>
  );
}

export function SubmitButton({ children = 'Salvar' }: { children?: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action transition-colors hover:bg-action-hover disabled:bg-action-disabled"
    >
      {pending ? 'Salvando…' : children}
    </button>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-sm border border-danger-ink/20 bg-danger px-3 py-2 text-sm font-medium text-danger-ink"
    >
      {message}
    </p>
  );
}

export function Fieldset({
  legend,
  description,
  children,
}: {
  legend: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="rounded-card border border-line-subtle bg-raised p-6">
      <legend className="px-2 text-xs font-bold tracking-widest text-ink-muted uppercase">
        {legend}
      </legend>
      {description && <p className="mb-4 text-sm text-ink-muted">{description}</p>}
      <div className="flex flex-col gap-4">{children}</div>
    </fieldset>
  );
}

export function AdminLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium text-link underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}

export function DeleteForm({
  action,
  id,
  itemName,
}: {
  action: (formData: FormData) => void;
  id: string;
  itemName?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="grid place-items-center rounded-sm p-1.5 text-ink-muted transition-colors hover:bg-danger-ink/10 hover:text-danger-ink"
        title="Excluir"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
          <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5Zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5Zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6Z" />
          <path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1ZM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118ZM2.5 3V2h11v1h-11Z" />
        </svg>
      </button>

      {isOpen && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-card border border-line-subtle bg-page p-6 shadow-xl">
            <h3 className="mb-2 text-lg font-bold text-ink">Confirmar exclusão</h3>
            <p className="mb-6 text-sm text-ink-2">
              Tem certeza que deseja excluir {itemName ?? 'este item'}?
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-pill px-4 py-2 text-sm font-semibold text-ink-2 transition-colors hover:bg-raised"
              >
                Cancelar
              </button>
              <form action={action}>
                <input type="hidden" name="id" value={id} />
                <button
                  type="submit"
                  className="rounded-pill bg-danger px-4 py-2 text-sm font-semibold text-danger-ink transition-colors hover:bg-danger/80"
                >
                  Excluir
                </button>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
