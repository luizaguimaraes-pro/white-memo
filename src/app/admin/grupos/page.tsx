import Link from 'next/link';
import { Plus, ImageIcon, Pencil } from 'lucide-react';
import { prisma } from '@/lib/db';
import { deleteGroup } from '@/app/admin/actions';
import { DeleteForm } from '@/components/admin/ui';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { agree, newLabel, noneLabel, withArticle } from '@/lib/brand/vocabulary';
import { AdminSearch, ResultCount } from '@/components/admin/search-field';
import { AdminRow, FeaturedBadge, RowThumb } from '@/components/admin/admin-row';
import { ReorderButton } from '@/components/admin/reorder-button';
import { getGroupsForReorder, reorderGroups } from '@/app/admin/actions';

export async function generateMetadata() {
  const vocabulary = await getTenantVocabulary();
  return { title: vocabulary.group.many };
}

type Props = { searchParams: Promise<{ salvo?: string; q?: string }> };

/** Teto da listagem. Acima disso o caminho é a busca, não a rolagem. */
const LIMIT = 100;

export default async function GroupsPage({ searchParams }: Props) {
  const vocabulary = await getTenantVocabulary();
  const { salvo, q } = await searchParams;
  const term = q?.trim() ?? '';

  const groups = await prisma.group.findMany({
    where: term ? { name: { contains: term, mode: 'insensitive' as const } } : {},
    orderBy: { position: 'asc' },
    take: LIMIT,
    include: { _count: { select: { collections: true } } },
  });

  return (
    <div className="container-memo py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
            {vocabulary.group.many}
          </h1>
          <ResultCount
            shown={groups.length}
            limit={LIMIT}
            term={term}
            singular={vocabulary.group.one.toLowerCase()}
            plural={vocabulary.group.many.toLowerCase()}
          />
        </div>
        <div className="flex items-center gap-3">
          <ReorderButton
            label={vocabulary.group.many.toLowerCase()}
            fetchItems={getGroupsForReorder}
            onSave={reorderGroups}
          />
          <Link
            href="/admin/grupos/novo"
            className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg"
          >
            <Plus size={16} />
            {newLabel(vocabulary.group)}
          </Link>
        </div>
      </div>

      {salvo && (
        <p className="mt-4 rounded-sm border border-success-ink/20 bg-success px-4 py-2.5 text-sm font-medium text-success-ink">
          {agree(vocabulary.group, 'salv')}.
        </p>
      )}

      <AdminSearch placeholder="Filtrar por nome…" defaultValue={term} />

      {groups.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line bg-raised p-12 text-center text-sm text-ink-muted">
          {term
            ? `Nada encontrado para “${term}”.`
            : `${noneLabel(vocabulary.group, 'cadastrad')}.`}
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {groups.map((group) => (
            <AdminRow
              key={group.id}
              href={`/admin/grupos/${group.id}`}
              title={group.name}
              subtitle={`/g/${group.slug}`}
              badges={
                <>
                  <span className="flex size-6 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-page shadow-sm">
                    {group.position}
                  </span>
                  {group.featured && <FeaturedBadge />}
                </>
              }
              thumb={<RowThumb url={group.coverUrl} fallback={<ImageIcon size={16} />} />}
              meta={`${group._count.collections} ${(group._count.collections === 1 ? vocabulary.collection.one : vocabulary.collection.many).toLowerCase()}`}
              actions={
                <>
                  <Link
                    href={`/admin/grupos/${group.id}`}
                    className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Pencil size={14} />
                    <span className="hidden lg:inline">Editar</span>
                  </Link>
                  <DeleteForm
                    action={deleteGroup}
                    id={group.id}
                    itemName={withArticle(vocabulary.group, group.name)}
                  />
                </>
              }
            />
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
