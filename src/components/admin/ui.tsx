'use client';

import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useFormStatus, createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import {
  HiOutlineSquares2X2,
  HiOutlineHome,
  HiOutlineDocumentText,
  HiOutlineBookmarkSquare,
  HiOutlineUsers,
  HiOutlineUser,
  HiOutlineClock,
  HiOutlinePaintBrush,
  HiOutlineSquare3Stack3D,
  HiOutlineChatBubbleLeftRight,
  HiOutlineEnvelope,
} from 'react-icons/hi2';
import type { PublishStatus } from '@/generated/prisma';
import { STATUS_LABEL, STATUS_TOKEN } from '@/lib/acervo';
import { itemsOfArchive, type Vocabulary } from '@/lib/brand/vocabulary';
import { DatePicker } from '@/components/ui/date-picker';
import { SmartSelect } from '@/components/ui/smart-select';
import { Checkbox as RadixCheckbox } from '@/components/ui/checkbox';
import { NumberInput } from '@/components/ui/number-input';
import { cn } from '@/lib/utils';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import { LoadingStatusCard } from '@/components/navigation-loading-overlay';
import { toast } from 'sonner';

/**
 * O vocabulário chega por prop porque este é componente cliente: importar
 * `@config/index` aqui leria `MEMORIA_CLIENT` no navegador, onde a variável
 * não existe, e toda instalação cairia no cliente padrão sem acusar erro.
 */
function navFor(vocabulary: Vocabulary) {
  return [
    { href: '/admin', label: 'Visão geral', icon: HiOutlineSquares2X2, exact: true },
    { href: '/admin/home', label: 'Construtor de Página Inicial', icon: HiOutlineHome },
    { href: '/admin/itens', label: itemsOfArchive(vocabulary), icon: HiOutlineDocumentText },
    { href: '/admin/colecoes', label: vocabulary.collection.many, icon: HiOutlineBookmarkSquare },
    { href: '/admin/grupos', label: vocabulary.group.many, icon: HiOutlineSquare3Stack3D },
    { href: '/admin/personalidades', label: vocabulary.person.many, icon: HiOutlineUser },
    { href: '/admin/users', label: 'Usuários', icon: HiOutlineUsers },
    { href: '/admin/email', label: 'Servidor de E-mail', icon: HiOutlineEnvelope },
    { href: '/admin/contribuicoes', label: 'Contribuições', icon: HiOutlineChatBubbleLeftRight },
    { href: '/admin/historico', label: 'Histórico', icon: HiOutlineClock },
    { href: '/admin/aparencia', label: 'Aparência', icon: HiOutlinePaintBrush },
  ];
}

export function AdminNav({ vocabulary }: { vocabulary: Vocabulary }) {
  const pathname = usePathname();
  const NAV = navFor(vocabulary);

  return (
    <nav aria-label="Navegação da curadoria" className="px-4">
      <ul className="flex flex-col gap-1">
        {NAV.map((entry) => {
          const isActive = entry.exact
            ? pathname === entry.href
            : pathname.startsWith(entry.href);
          const Icon = entry.icon;
          return (
            <li key={entry.href}>
              <Link
                href={entry.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-action text-on-action shadow-sm'
                    : 'text-ink-muted hover:bg-surface-2 hover:text-ink'
                }`}
              >
                <Icon size={20} className="shrink-0" />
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
  const dotColor =
    status === 'PUBLICADO'
      ? 'bg-emerald-500'
      : status === 'EM_REVISAO'
      ? 'bg-amber-500'
      : status === 'APROVADO'
      ? 'bg-indigo-500'
      : 'bg-gray-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${STATUS_TOKEN[status] ?? 'bg-sunken text-ink-2'}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

/** Tamanho legível: "84 KB" em vez de "0.0 MB" para um arquivo pequeno. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

import { HiOutlineExclamationTriangle, HiArrowPath, HiOutlineCheckCircle } from 'react-icons/hi2';

const INPUT =
  'w-full rounded-sm border border-line bg-page px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-action focus:ring-1 focus:ring-action/20 disabled:cursor-not-allowed disabled:opacity-50 transition-colors';

export interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'defaultValue'> {
  label: string;
  name?: string;
  defaultValue?: string | number | readonly string[] | null;
  type?: string;
  help?: string;
  required?: boolean;
  placeholder?: string;
  error?: string;
  valid?: boolean;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  loading?: boolean;
  badge?: React.ReactNode;
}

export const Field = React.forwardRef<HTMLInputElement, FieldProps>(
  (
    {
      label,
      name,
      defaultValue,
      type = 'text',
      help,
      required,
      placeholder,
      error,
      valid,
      className,
      id,
      icon,
      action,
      loading,
      badge,
      ...props
    },
    ref
  ) => {
    const inputId = id ?? name ?? '';
    const fieldName = name ?? id;
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={inputId} className={cn("text-sm font-semibold transition-colors", error ? "text-danger-ink" : "text-ink-2")}>
            {label} {required && <span className="text-danger-ink">*</span>}
          </label>
          {badge}
        </div>
        {loading ? (
          <div className="relative">
            <div
              data-testid={`${inputId}-skeleton`}
              className={cn(
                "h-10 w-full rounded-sm bg-surface-2 animate-pulse border border-line-subtle",
                className
              )}
            />
          </div>
        ) : type === 'date' ? (
          <DatePicker
            id={inputId}
            name={fieldName}
            defaultValue={
              (defaultValue as string | Date | undefined) ??
              (props.value as string | Date | undefined) ??
              undefined
            }
            placeholder={placeholder}
            disabled={props.disabled}
          />
        ) : type === 'number' ? (
          <div className="relative">
            {icon && (
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
                {icon}
              </div>
            )}
            <NumberInput
              id={inputId}
              ref={ref}
              name={fieldName}
              required={required}
              placeholder={placeholder}
              className={cn(
                INPUT,
                "h-10",
                icon && "pl-9",
                action ? "pr-16" : (error || valid) ? "pr-10" : "",
                error && "border-danger-ink text-ink focus:border-danger-ink focus:ring-danger-ink/20 bg-danger-bg/5",
                valid && !error && "border-emerald-500/70 focus:border-emerald-600 focus:ring-emerald-500/20 bg-emerald-500/[0.02]",
                className
              )}
              style={{ borderWidth: 'var(--t-border-width)' }}
              aria-invalid={!!error}
              {...props}
              {...(props.value !== undefined
                ? { value: props.value }
                : defaultValue !== undefined
                  ? { defaultValue: typeof defaultValue === 'string' || typeof defaultValue === 'number' ? defaultValue : '' }
                  : {})}
            />
            {action ? (
              <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                {action}
              </div>
            ) : error ? (
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-danger-ink animate-in fade-in-50 duration-150">
                <HiOutlineExclamationTriangle className="size-4" />
              </div>
            ) : valid ? (
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-emerald-600 dark:text-emerald-400 animate-in fade-in-50 duration-150">
                <HiOutlineCheckCircle className="size-4" />
              </div>
            ) : null}
          </div>
        ) : (
          <div className="relative">
            {icon && (
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
                {icon}
              </div>
            )}
            <input
              id={inputId}
              ref={ref}
              name={fieldName}
              type={type}
              {...(props.value !== undefined ? {} : { defaultValue: defaultValue ?? '' })}
              required={required}
              placeholder={placeholder}
              className={cn(
                INPUT,
                "h-10",
                icon && "pl-9",
                action ? "pr-16" : (error || valid) ? "pr-10" : "",
                error && "border-danger-ink text-ink focus:border-danger-ink focus:ring-danger-ink/20 bg-danger-bg/5",
                valid && !error && "border-emerald-500/70 focus:border-emerald-600 focus:ring-emerald-500/20 bg-emerald-500/[0.02]",
                className
              )}
              style={{ borderWidth: 'var(--t-border-width)' }}
              aria-invalid={!!error}
              {...props}
            />
            {action ? (
              <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                {action}
              </div>
            ) : error ? (
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-danger-ink animate-in fade-in-50 duration-150">
                <HiOutlineExclamationTriangle className="size-4" />
              </div>
            ) : valid ? (
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-emerald-600 dark:text-emerald-400 animate-in fade-in-50 duration-150">
                <HiOutlineCheckCircle className="size-4" />
              </div>
            ) : null}
          </div>
        )}
        {error ? (
          <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150">
            <HiOutlineExclamationTriangle size={14} className="shrink-0" />
            {error}
          </span>
        ) : help ? (
          <span className="text-xs text-ink-muted leading-relaxed">{help}</span>
        ) : null}
      </div>
    );
  }
);
Field.displayName = 'Field';

export interface TextAreaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'defaultValue'> {
  label: string;
  name: string;
  defaultValue?: string | number | readonly string[] | null;
  rows?: number;
  help?: string;
  error?: string;
  valid?: boolean;
  required?: boolean;
  loading?: boolean;
  badge?: React.ReactNode;
}

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ label, name, defaultValue, rows = 4, help, error, valid, required, className, id, loading, badge, ...props }, ref) => {
    const inputId = id ?? name;
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={inputId} className={cn("text-sm font-semibold transition-colors", error ? "text-danger-ink" : "text-ink-2")}>
            {label} {required && <span className="text-danger-ink">*</span>}
          </label>
          {badge}
        </div>
        {loading ? (
          <div
            data-testid={`${inputId}-skeleton`}
            className={cn(
              "w-full rounded-sm bg-surface-2 animate-pulse border border-line-subtle",
              rows === 4 ? "h-24" : "h-32",
              className
            )}
          />
        ) : (
          <textarea
            id={inputId}
            ref={ref}
            name={name}
            rows={rows}
            defaultValue={defaultValue ?? ''}
            className={cn(
              INPUT,
              error && "border-danger-ink text-ink focus:border-danger-ink focus:ring-danger-ink/20 bg-danger-bg/5",
              valid && !error && "border-emerald-500/70 focus:border-emerald-600 focus:ring-emerald-500/20 bg-emerald-500/[0.02]",
              className
            )}
            style={{ borderWidth: 'var(--t-border-width)' }}
            aria-invalid={!!error}
            {...props}
          />
        )}
        {error ? (
          <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150">
            <HiOutlineExclamationTriangle size={14} className="shrink-0" />
            {error}
          </span>
        ) : help ? (
          <span className="text-xs text-ink-muted leading-relaxed">{help}</span>
        ) : null}
      </div>
    );
  }
);
TextArea.displayName = 'TextArea';

export function Select({
  label,
  name,
  defaultValue,
  value,
  onValueChange,
  options,
  help,
  error,
  valid,
  required,
  placeholder = 'Selecione...',
  disabled = false,
  threshold = 10,
  className,
  loading = false,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  value?: string;
  onValueChange?: (val: string) => void;
  options: Array<{ value: string; label: string }>;
  help?: string;
  error?: string;
  valid?: boolean;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  threshold?: number;
  className?: string;
  loading?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={cn("text-sm font-semibold transition-colors", error ? "text-danger-ink" : "text-ink-2")}>
        {label} {required && <span className="text-danger-ink">*</span>}
      </span>
      {loading ? (
        <div
          data-testid={`${name}-skeleton`}
          className={cn(
            "h-10 w-full rounded-sm bg-surface-2 animate-pulse border border-line-subtle",
            className
          )}
        />
      ) : (
        <SmartSelect
          name={name}
          defaultValue={defaultValue ?? undefined}
          value={value}
          onValueChange={onValueChange}
          options={options}
          placeholder={placeholder}
          disabled={disabled}
          threshold={threshold}
          error={error}
          valid={valid}
          className={className}
        />
      )}
      {error ? (
        <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150">
          <HiOutlineExclamationTriangle size={14} className="shrink-0" />
          {error}
        </span>
      ) : help ? (
        <span className="text-xs text-ink-muted leading-relaxed">{help}</span>
      ) : null}
    </div>
  );
}

export function Checkbox({
  label,
  name,
  defaultChecked,
  checked,
  onCheckedChange,
  help,
  error,
  disabled,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  help?: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className={cn("flex items-start gap-3 cursor-pointer", disabled && "cursor-not-allowed opacity-60")}>
        <RadixCheckbox
          name={name}
          defaultChecked={defaultChecked}
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          className="mt-0.5"
        />
        <span className="cursor-pointer">
          <span className="block text-sm font-semibold text-ink-2">{label}</span>
          {help && <span className="block text-xs text-ink-muted leading-relaxed">{help}</span>}
        </span>
      </label>
      {error && (
        <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150">
          <HiOutlineExclamationTriangle size={14} className="shrink-0" />
          {error}
        </span>
      )}
    </div>
  );
}

export function SubmitButton({
  children = 'Salvar',
  loading,
  disabled,
  loadingTitle = 'Salvando registro...',
  loadingSubtitle = 'Aguarde enquanto os dados e mídias são processados',
}: {
  children?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  loadingTitle?: string;
  loadingSubtitle?: string;
}) {
  const { pending } = useFormStatus();
  const isPending = loading ?? pending;
  return (
    <>
      <button
        type="submit"
        disabled={isPending || disabled}
        className="rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action transition-colors hover:bg-action-hover disabled:bg-action-disabled flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-sm"
      >
        {isPending && <HiArrowPath className="size-4 animate-spin" />}
        {isPending ? 'Salvando…' : children}
      </button>

      {isPending &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            data-testid="submit-loading-overlay"
            className="fixed inset-0 z-[99995] flex items-center justify-center bg-white/55 p-4 backdrop-blur-[2px] animate-in fade-in duration-150"
          >
            <div className="fixed top-0 right-0 left-0 z-[99996] h-1 overflow-hidden bg-[#E5171E]/20">
              <div className="h-full w-2/3 animate-pulse rounded-r-full bg-gradient-to-r from-[#E5171E] via-[#ff4d54] to-[#E5171E] shadow-[0_0_14px_#E5171E]" />
            </div>
            <div className="animate-in zoom-in-95 fade-in duration-200">
              <LoadingStatusCard
                title={loadingTitle}
                subtitle={loadingSubtitle}
                badge="Curadoria"
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-sm border border-danger-ink/20 bg-danger px-3 py-2 text-sm font-medium text-danger-ink flex items-center gap-2"
    >
      <HiOutlineExclamationTriangle size={16} className="shrink-0" />
      <span>{message}</span>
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

export function Card({
  title,
  hint,
  icon,
  badge,
  collapsible,
  children,
  className,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  collapsible?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const body = (
    <div className="flex flex-col gap-5 px-5 sm:px-6 pb-6 pt-5">
      {hint && (
        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed break-words">
          {hint}
        </p>
      )}
      {children}
    </div>
  );

  if (collapsible) {
    return (
      <details className={cn("overflow-hidden rounded-2xl border border-line bg-raised shadow-2xs transition-all", className)}>
        <summary className="flex flex-wrap items-center justify-between gap-3 cursor-pointer list-none px-5 sm:px-6 py-4 text-xs sm:text-sm font-bold tracking-wider text-ink uppercase marker:content-none border-b border-line-subtle/50 bg-surface-1/40 hover:bg-surface-1/70 transition-colors">
          <span className="flex items-center gap-2.5 min-w-0 flex-1 break-words">
            {icon && <span className="text-action shrink-0">{icon}</span>}
            <span className="break-words leading-snug">{title}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {badge}
            <span className="font-normal text-xs text-ink-muted lowercase">(abrir)</span>
          </div>
        </summary>
        <div>{body}</div>
      </details>
    );
  }

  return (
    <section className={cn("overflow-hidden rounded-2xl border border-line bg-raised shadow-2xs transition-all", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-line-subtle/50 bg-surface-1/40">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {icon && <span className="text-action shrink-0">{icon}</span>}
          <h2 className="text-xs sm:text-sm font-bold tracking-wider text-ink uppercase break-words leading-snug min-w-0">
            {title}
          </h2>
        </div>
        {badge && <div className="shrink-0 flex items-center flex-wrap gap-2">{badge}</div>}
      </div>
      {body}
    </section>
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
  useBodyScrollLock(isOpen);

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
              <form
                action={action}
                onSubmit={() => {
                  setIsOpen(false);
                  toast.success(`${itemName ?? 'Item'} excluído com sucesso.`);
                }}
              >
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

export { SlugField } from './slug-field';

