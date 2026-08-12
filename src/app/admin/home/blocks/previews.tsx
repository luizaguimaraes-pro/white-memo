'use client';

/**
 * Peças da prévia do construtor.
 *
 * A prévia é aproximação deliberada, não a home de verdade: as seções reais
 * são componentes de servidor que consultam o acervo pelo Prisma, e arrastá-las
 * para o editor levaria o cliente Prisma para o pacote do navegador.
 *
 * Por isso o conteúdo aparece como esqueleto cinza em vez de itens inventados.
 * Um cartão falso com título plausível faria o curador conferir o layout contra
 * um acervo que não existe — e ele só descobriria a diferença ao publicar.
 */

export function PreviewHeading({
  title,
  description,
  align,
}: {
  title?: string;
  description?: string;
  align?: 'left' | 'center';
}) {
  if (!title && !description) return null;
  const centered = align === 'center';

  return (
    <div className={`mb-8 flex flex-col ${centered ? 'items-center text-center' : ''}`}>
      <span aria-hidden className="mb-3 block h-1 w-10 rounded-pill bg-action" />
      {title && (
        <h2
          className={
            centered
              ? 'font-display text-3xl font-extrabold tracking-tight md:text-4xl'
              : 'text-2xl font-bold tracking-tight'
          }
        >
          {title}
        </h2>
      )}
      {description && (
        <div
          className="prose prose-sm mt-2 max-w-2xl text-ink-muted prose-p:my-1"
          // Mesma origem e mesmo tratamento da home pública: texto de
          // configuração escrito pela curadoria, não conteúdo do acervo.
          dangerouslySetInnerHTML={{ __html: description }}
        />
      )}
    </div>
  );
}

export function CardGridPreview({ count = 4, columns }: { count?: number; columns?: number }) {
  const cols =
    columns === 2
      ? 'sm:grid-cols-2'
      : columns === 3
        ? 'sm:grid-cols-2 lg:grid-cols-3'
        : columns === 5
          ? 'sm:grid-cols-2 lg:grid-cols-5'
          : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className={`grid gap-gutter ${cols}`}>
      {Array.from({ length: Math.min(count, 8) }).map((_, index) => (
        <div
          key={index}
          className="flex h-80 flex-col overflow-hidden rounded-3xl bg-raised shadow-sm ring-1 ring-black/5"
        >
          <div className="h-48 animate-pulse bg-surface-2" />
          <div className="flex flex-col gap-2 p-5">
            <div className="h-4 w-12 rounded bg-line" />
            <div className="mt-2 h-5 w-3/4 rounded bg-line-subtle" />
            <div className="h-4 w-1/2 rounded bg-surface-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PreviewBand({
  children,
  bordered = true,
}: {
  children: React.ReactNode;
  bordered?: boolean;
}) {
  return (
    <section className={`container-memo py-12 ${bordered ? 'border-t border-line-subtle' : ''}`}>
      {children}
    </section>
  );
}

/** Aviso de campo obrigatório em branco, visível na própria prévia. */
export function PreviewMissing({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-memo my-8 rounded-card border border-dashed border-line bg-surface-2 p-8 text-center text-sm text-ink-muted">
      {children}
    </div>
  );
}
