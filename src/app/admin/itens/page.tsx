import Link from 'next/link';
import { Search, Plus, ExternalLink, ImageIcon, Pencil } from 'lucide-react';
import { prisma } from '@/lib/db';
import { deleteItem } from '@/app/admin/actions';
import { DeleteForm, StatusBadge } from '@/components/admin/ui';
import { MediaBadge } from '@/components/acervo';
import type { PublishStatus, MediaType } from '@/generated/prisma';
import { STATUS_LABEL } from '@/lib/acervo';

export const metadata = { title: 'Itens do acervo' };

const STATUSES: PublishStatus[] = ['RASCUNHO', 'EM_REVISAO', 'APROVADO', 'PUBLICADO', 'ARQUIVADO'];

type Props = {
  searchParams: Promise<{ status?: string; q?: string; salvo?: string; excluido?: string }>;
};

export default async function ItemsPage({ searchParams }: Props) {
  const params = await searchParams;
  const status = STATUSES.includes(params.status as PublishStatus)
    ? (params.status as PublishStatus)
    : null;
  const term = params.q?.trim() ?? '';

  const items = await prisma.item.findMany({
    where: {
      ...(status ? { status } : {}),
      // `mode: insensitive` é suficiente aqui: a busca da curadoria filtra uma
      // lista de trabalho, não é a busca pública do acervo.
      ...(term ? { title: { contains: term, mode: 'insensitive' as const } } : {}),
    },
    orderBy: { updatedAt: 'desc' },
    take: 100,
    include: {
      collections: { take: 1, orderBy: { position: 'asc' }, include: { collection: { select: { title: true } } } },
      files: { take: 1, orderBy: { position: 'asc' }, select: { thumbnailUrl: true, url: true, mimeType: true } },
    },
  });

  const counts = await prisma.item.groupBy({ by: ['status'], _count: { _all: true } });
  const countOf = (value: PublishStatus) =>
    counts.find((row) => row.status === value)?._count._all ?? 0;

  return (
    <div className="container-memo py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            Itens do acervo
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-muted">
            {items.length === 100 ? 'Mostrando os 100 mais recentes' : `${items.length} item(ns)`}
          </p>
        </div>
        <Link
          href="/admin/itens/novo"
          className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg"
        >
          <Plus size={16} />
          Novo item
        </Link>
      </div>

      {params.salvo && <Toast>Item salvo.</Toast>}
      {params.excluido && <Toast>Item excluído.</Toast>}

      <form className="mt-8 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
            <Search size={16} />
          </div>
          <input
            name="q"
            defaultValue={term}
            placeholder="Filtrar por título…"
            className="h-10 w-full rounded-pill border border-line bg-page py-2 pl-10 pr-4 text-sm transition-all focus:border-action focus:ring-2 focus:ring-action/20"
            style={{ borderWidth: 'var(--t-border-width)' }}
          />
        </div>
        <button
          type="submit"
          className="h-10 rounded-pill border border-line bg-raised px-5 text-sm font-semibold text-ink-2 transition-all hover:bg-surface-2-hover hover:text-ink"
        >
          Buscar
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-card border border-line-subtle bg-raised p-1 shadow-sm">
        <Chip href="/admin/itens" active={!status}>
          Todos
        </Chip>
        {STATUSES.map((value) => (
          <Chip key={value} href={`/admin/itens?status=${value}`} active={status === value}>
            {STATUS_LABEL[value]} <span className="opacity-60">{countOf(value)}</span>
          </Chip>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line bg-raised p-12 text-center text-sm text-ink-muted">
          Nenhum item encontrado com esse filtro.
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {items.map((item) => {
            const cover = item.files[0];
            return (
              <div
                key={item.id}
                className="group relative flex items-center gap-4 rounded-card border border-line-subtle bg-raised p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-line hover:shadow-md"
              >
                <div className="flex w-48 shrink-0 items-center gap-2">
                  <StatusBadge status={item.status} />
                  <MediaBadge type={item.type as MediaType} />
                </div>

                <div className="relative size-12 shrink-0 overflow-hidden rounded bg-sunken">
                  {cover ? (
                    cover.mimeType.startsWith('image/') ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover.thumbnailUrl || cover.url}
                        alt=""
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-surface-2 text-ink-muted">
                        <span className="text-[10px] font-bold uppercase">{cover.mimeType.split('/')[0]}</span>
                      </div>
                    )
                  ) : (
                    <div className="flex size-full items-center justify-center bg-surface-2 text-line-strong">
                      <ImageIcon size={16} />
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-center">
                  <Link
                    href={`/admin/itens/${item.id}`}
                    className="truncate text-base font-bold text-ink transition-colors group-hover:text-action before:absolute before:inset-0"
                  >
                    {item.title}
                  </Link>
                  <p className="truncate text-sm font-medium text-ink-muted">
                    {item.collections[0]?.collection.title ?? 'Sem coleção'}
                  </p>
                </div>

                <div className="relative z-10 flex shrink-0 items-center gap-6 px-2">
                  <span className="hidden text-xs font-medium text-ink-muted md:block">
                    {item.updatedAt.toLocaleDateString('pt-BR')}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/itens/${item.id}`}
                      className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
                    >
                      <Pencil size={14} />
                      <span className="hidden sm:inline">Editar</span>
                    </Link>
                    {item.status === 'PUBLICADO' && (
                      <Link
                        href={`/item/${item.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-link/10 hover:text-link"
                      >
                        <ExternalLink size={14} />
                        <span className="hidden sm:inline">Ver</span>
                      </Link>
                    )}
                    <DeleteForm action={deleteItem} id={item.id} itemName={`o item "${item.title}"`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Chip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`relative flex items-center gap-1.5 rounded-pill px-4 py-2 text-sm font-bold transition-all ${
        active 
          ? 'bg-page text-ink shadow-sm ring-1 ring-line' 
          : 'text-ink-muted hover:bg-surface-2 hover:text-ink-2'
      }`}
    >
      {children}
    </Link>
  );
}

function Toast({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 rounded-sm border border-success-ink/20 bg-success px-4 py-2.5 text-sm font-medium text-success-ink">
      {children}
    </p>
  );
}
