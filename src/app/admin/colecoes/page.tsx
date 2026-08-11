import Link from 'next/link';
import { Plus, ImageIcon, Pencil } from 'lucide-react';
import { prisma } from '@/lib/db';
import { deleteCollection } from '@/app/admin/actions';
import { DeleteForm, StatusBadge } from '@/components/admin/ui';

export const metadata = { title: 'Coleções' };

type Props = { searchParams: Promise<{ salvo?: string }> };

export default async function CollectionsPage({ searchParams }: Props) {
  const { salvo } = await searchParams;

  const collections = await prisma.collection.findMany({
    orderBy: [{ group: { position: 'asc' } }, { position: 'asc' }],
    include: { group: { select: { name: true } }, _count: { select: { items: true } } },
  });

  return (
    <div className="container-memo py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            Coleções
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-muted">
            Conjunto curado de itens. É a unidade que o visitante navega.
          </p>
        </div>
        <Link
          href="/admin/colecoes/nova"
          className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg"
        >
          <Plus size={16} />
          Nova coleção
        </Link>
      </div>

      {salvo && (
        <p className="mt-4 rounded-sm border border-success-ink/20 bg-success px-4 py-2.5 text-sm font-medium text-success-ink">
          Coleção salva.
        </p>
      )}

      {collections.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line bg-raised p-12 text-center text-sm text-ink-muted">
          Nenhuma coleção cadastrada.
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {collections.map((collection) => (
            <div
              key={collection.id}
              className="group relative flex items-center gap-4 rounded-card border border-line-subtle bg-raised p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-line hover:shadow-md"
            >
              <div className="flex w-48 shrink-0 items-center gap-2">
                <StatusBadge status={collection.status} />
                {collection.featured && (
                  <span className="rounded-pill bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-link shadow-sm">
                    Destaque
                  </span>
                )}
              </div>

              <div className="relative size-12 shrink-0 overflow-hidden rounded bg-sunken">
                {collection.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={collection.coverUrl}
                    alt=""
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center bg-surface-2 text-line-strong">
                    <ImageIcon size={16} />
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-center">
                <Link
                  href={`/admin/colecoes/${collection.id}`}
                  className="truncate text-base font-bold text-ink transition-colors group-hover:text-action before:absolute before:inset-0"
                >
                  {collection.title}
                </Link>
                <p className="truncate text-sm font-medium text-ink-muted">
                  {collection.group?.name ?? 'Sem grupo'}
                </p>
              </div>

              <div className="relative z-10 flex shrink-0 items-center gap-6 px-2">
                <span className="hidden text-xs font-medium text-ink-muted md:block">
                  {collection._count.items} {collection._count.items === 1 ? 'item' : 'itens'}
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/colecoes/${collection.id}`}
                    className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Pencil size={14} />
                    <span className="hidden sm:inline">Editar</span>
                  </Link>
                  <DeleteForm
                    action={deleteCollection}
                    id={collection.id}
                    itemName={`a coleção "${collection.title}"`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
