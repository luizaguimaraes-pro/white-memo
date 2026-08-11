import Link from 'next/link';
import { Plus, ImageIcon, Pencil } from 'lucide-react';
import { prisma } from '@/lib/db';
import { deleteGroup } from '@/app/admin/actions';
import { DeleteForm } from '@/components/admin/ui';

export const metadata = { title: 'Grupos' };

type Props = { searchParams: Promise<{ salvo?: string }> };

export default async function GroupsPage({ searchParams }: Props) {
  const { salvo } = await searchParams;

  const groups = await prisma.group.findMany({
    orderBy: { position: 'asc' },
    include: { _count: { select: { collections: true } } },
  });

  return (
    <div className="container-memo py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            Grupos
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-muted">
            Primeiro nível da navegação. É aqui que a taxonomia da instituição é definida — sem
            tocar em código.
          </p>
        </div>
        <Link
          href="/admin/grupos/novo"
          className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg"
        >
          <Plus size={16} />
          Novo grupo
        </Link>
      </div>

      {salvo && (
        <p className="mt-4 rounded-sm border border-success-ink/20 bg-success px-4 py-2.5 text-sm font-medium text-success-ink">
          Grupo salvo.
        </p>
      )}

      {groups.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line bg-raised p-12 text-center text-sm text-ink-muted">
          Nenhum grupo cadastrado.
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {groups.map((group) => (
            <div
              key={group.id}
              className="group relative flex items-center gap-4 rounded-card border border-line-subtle bg-raised p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-line hover:shadow-md"
            >
              <div className="flex w-36 shrink-0 items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-page shadow-sm">
                  {group.position}
                </span>
                {group.featured && (
                  <span className="rounded-pill bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-link shadow-sm">
                    Destaque
                  </span>
                )}
              </div>

              <div className="relative size-12 shrink-0 overflow-hidden rounded bg-sunken">
                {group.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={group.coverUrl}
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
                  href={`/admin/grupos/${group.id}`}
                  className="truncate text-base font-bold text-ink transition-colors group-hover:text-action before:absolute before:inset-0"
                >
                  {group.name}
                </Link>
                <code className="truncate text-[11px] text-ink-muted">/g/{group.slug}</code>
              </div>

              <div className="relative z-10 flex shrink-0 items-center gap-6 px-2">
                <span className="hidden text-xs font-medium text-ink-muted md:block">
                  {group._count.collections}{' '}
                  {group._count.collections === 1 ? 'coleção' : 'coleções'}
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/grupos/${group.id}`}
                    className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Pencil size={14} />
                    <span className="hidden sm:inline">Editar</span>
                  </Link>
                  <DeleteForm
                    action={deleteGroup}
                    id={group.id}
                    itemName={`o grupo "${group.name}"`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="mt-6 text-sm text-ink-muted">
        Depois de criar um grupo, aponte a navegação para ele em{' '}
        <code className="rounded-sm bg-sunken px-1.5 py-0.5 text-xs">config/clients/</code> usando o
        endereço <code className="rounded-sm bg-sunken px-1.5 py-0.5 text-xs">/g/slug</code>.
      </p>
    </div>
  );
}
