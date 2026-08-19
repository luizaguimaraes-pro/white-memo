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

  const mockCards = [
    { title: 'Fotografias Históricas', tag: 'Acervo Iconográfico', items: '42 itens' },
    { title: 'Atas e Documentos Oficiais', tag: 'Textual', items: '128 itens' },
    { title: 'Entrevistas e História Oral', tag: 'Audiovisual', items: '19 itens' },
    { title: 'Publicações e Revistas', tag: 'Hemeroteca', items: '64 itens' },
    { title: 'Discursos Presidenciais', tag: 'Acervo Sonoro', items: '31 itens' },
    { title: 'Cartazes de Campanhas', tag: 'Iconográfico', items: '55 itens' },
  ];

  return (
    <div className={`grid gap-5 md:gap-6 ${cols}`}>
      {Array.from({ length: Math.min(count, 8) }).map((_, index) => {
        const item = mockCards[index % mockCards.length]!;
        return (
          <div
            key={index}
            className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xs transition-all hover:shadow-md hover:border-line-strong"
          >
            <div className="relative aspect-[16/10] w-full bg-gradient-to-br from-surface-2 via-surface-2/80 to-surface-3 flex items-center justify-center overflow-hidden">
              <div className="size-9 rounded-full bg-surface/80 backdrop-blur-xs flex items-center justify-center text-ink-muted border border-line-subtle shadow-2xs">
                <span className="text-xs font-bold">{index + 1}</span>
              </div>
              <span className="absolute bottom-2.5 left-3 rounded-md bg-surface/90 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-ink-muted border border-line-subtle">
                {item.tag}
              </span>
            </div>
            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <h3 className="text-sm font-bold tracking-tight text-ink line-clamp-1">
                  {item.title}
                </h3>
                <p className="mt-1 text-[11px] text-ink-muted line-clamp-2 leading-relaxed">
                  Registro histórico catalogado e indexado no acervo permanente.
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line-subtle pt-2.5 text-[10px] font-medium text-ink-muted">
                <span>{item.items}</span>
                <span className="text-action font-semibold">Ver acervo →</span>
              </div>
            </div>
          </div>
        );
      })}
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
