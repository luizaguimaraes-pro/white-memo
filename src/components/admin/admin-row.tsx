'use client';

import { useState } from 'react';
import Link from 'next/link';

/**
 * Linha das listagens da curadoria.
 *
 * As quatro telas — itens, coleções, grupos, personalidades — repetiam a mesma
 * linha com pequenas variações, e as quatro transbordavam a tela do telefone
 * pelo mesmo motivo: uma coluna de estado com `w-48` fixa (192px) que não cede
 * espaço nenhum. Num visor de 375px ela sozinha come metade da largura.
 *
 * Aqui a forma muda com a tela, e não o conteúdo:
 *
 *   telefone            largura ≥ sm
 *   ┌──────┬─────────┐  ┌────────┬──────┬─────────┬─────────┐
 *   │ capa │ título  │  │ estado │ capa │ título  │  ações  │
 *   ├──────┴─────────┤  └────────┴──────┴─────────┴─────────┘
 *   │ estado   ações │
 *   └────────────────┘
 *
 * A grade no telefone e o flex a partir de `sm` — daí o `order` só valer no
 * segundo caso, onde ele funciona.
 */
export function AdminRow({
  href,
  title,
  subtitle,
  badges,
  thumb,
  meta,
  actions,
}: {
  href: string;
  title: string;
  subtitle?: string | null;
  /** Estado, destaque, tipo de mídia — o que qualifica a linha. */
  badges?: React.ReactNode;
  thumb: React.ReactNode;
  /** Informação secundária, escondida no telefone por falta de espaço. */
  meta?: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <div className="group relative grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 rounded-card border border-line-subtle bg-raised p-3 shadow-sm transition-all hover:border-line hover:shadow-md sm:flex sm:gap-4 sm:hover:-translate-y-0.5">
      {/*
        A largura fixa dos selos só entra em `lg`. Entre `sm` e `lg` ela roubava
        quase 200px de uma linha de 750px e o título sobrava com oitenta —
        "Registro fotográfico da assembleia" virava "Registro …", que não
        identifica nada numa lista de dezessete.
      */}
      {badges && (
        <div className="order-1 col-span-2 flex items-center gap-2 sm:col-span-1 sm:shrink-0 lg:min-w-48 lg:w-56">
          {badges}
        </div>
      )}

      <div className="order-2 row-start-1 shrink-0">{thumb}</div>

      <div className="order-3 row-start-1 col-start-2 flex min-w-0 flex-col justify-center sm:flex-1">
        <Link
          href={href}
          // O pseudo-elemento faz a linha inteira ser clicável sem aninhar um
          // link dentro de outro, o que seria HTML inválido.
          className="truncate text-base font-bold text-ink transition-colors before:absolute before:inset-0 group-hover:text-action"
        >
          {title}
        </Link>
        {subtitle && <p className="truncate text-sm font-medium text-ink-muted">{subtitle}</p>}
      </div>

      {/* `z-10` para ficar acima do pseudo-elemento do título. */}
      <div className="relative z-10 order-4 col-start-2 flex shrink-0 items-center justify-end gap-4 sm:col-span-1 sm:gap-6 sm:px-2">
        {meta && <span className="hidden text-xs font-medium text-ink-muted md:block">{meta}</span>}
        <div className="flex items-center gap-2">{actions}</div>
      </div>
    </div>
  );
}

/** Miniatura quadrada da linha. `round` serve ao retrato de personalidade. */
import { parseMediaFraming } from '@/lib/media/framing';

export function RowThumb({
  url,
  fallback,
  round = false,
}: {
  url?: string | null;
  fallback: React.ReactNode;
  round?: boolean;
}) {
  const [hasError, setHasError] = useState(false);
  const { cleanUrl, style: framingStyle } = parseMediaFraming(url);
  return (
    <div
      className={`relative size-12 overflow-hidden bg-sunken ${round ? 'rounded-full' : 'rounded'}`}
    >
      {url && !hasError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cleanUrl || url}
          alt=""
          style={framingStyle}
          onError={() => setHasError(true)}
          className="size-full transition-transform duration-500 group-hover:scale-110"
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-surface-2 text-line-strong">
          {fallback}
        </div>
      )}
    </div>
  );
}

/** Selo de destaque, igual nas três listagens que o têm. */
export function FeaturedBadge() {
  return (
    <span className="rounded-pill bg-brand-soft px-2 py-0.5 text-[10px] font-bold tracking-wide text-link uppercase shadow-sm">
      Destaque
    </span>
  );
}
