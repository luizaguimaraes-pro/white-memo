import Link from 'next/link';
import { Plus, ImageIcon, Pencil } from 'lucide-react';
import { prisma } from '@/lib/db';
import { deleteCollection } from '@/app/admin/actions';
import { DeleteForm, StatusBadge } from '@/components/admin/ui';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { agree, newLabel, noneLabel, withArticle } from '@/lib/brand/vocabulary';
import { AdminSearch, ResultCount } from '@/components/admin/search-field';
import { AdminRow, FeaturedBadge, RowThumb } from '@/components/admin/admin-row';
import { ReorderButton } from '@/components/admin/reorder-button';
import { getCollectionsForReorder, reorderCollections } from '@/app/admin/actions';

export async function generateMetadata() {
  const vocabulary = await getTenantVocabulary();
  return { title: vocabulary.collection.many };
}

type Props = { searchParams: Promise<{ salvo?: string; q?: string }> };

/** Teto da listagem. Acima disso o caminho é a busca, não a rolagem. */
const LIMIT = 100;

export default async function CollectionsPage({ searchParams }: Props) {
  const vocabulary = await getTenantVocabulary();
  const { salvo, q } = await searchParams;
  const term = q?.trim() ?? '';

  const collections = await prisma.collection.findMany({
    // `mode: insensitive` basta: filtra uma lista de trabalho, não é a busca
    // pública do acervo. Inclui o nome do grupo porque o curador procura
    // tanto por "Atas" quanto por "Assembleias".
    where: term
      ? {
          OR: [
            { title: { contains: term, mode: 'insensitive' as const } },
            { group: { name: { contains: term, mode: 'insensitive' as const } } },
          ],
        }
      : {},
    orderBy: [{ group: { position: 'asc' } }, { position: 'asc' }],
    take: LIMIT,
    include: { group: { select: { name: true } }, _count: { select: { items: true } } },
  });

  return (
    <div className="container-memo py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
            {vocabulary.collection.many}
          </h1>
          <ResultCount
            shown={collections.length}
            limit={LIMIT}
            term={term}
            singular={vocabulary.collection.one.toLowerCase()}
            plural={vocabulary.collection.many.toLowerCase()}
          />
        </div>
        <div className="flex items-center gap-3">
          <ReorderButton
            label={vocabulary.collection.many.toLowerCase()}
            fetchItems={getCollectionsForReorder}
            onSave={reorderCollections}
          />
          <Link
            href="/admin/colecoes/nova"
            className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg"
          >
            <Plus size={16} />
            {newLabel(vocabulary.collection)}
          </Link>
        </div>
      </div>

      {salvo && (
        <p className="mt-4 rounded-sm border border-success-ink/20 bg-success px-4 py-2.5 text-sm font-medium text-success-ink">
          {agree(vocabulary.collection, 'salv')}.
        </p>
      )}

      <AdminSearch placeholder="Filtrar por título ou grupo…" defaultValue={term} />

      {collections.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line bg-raised p-12 text-center text-sm text-ink-muted">
          {term
            ? `Nada encontrado para “${term}”.`
            : `${noneLabel(vocabulary.collection, 'cadastrad')}.`}
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {collections.map((collection) => (
            <AdminRow
              key={collection.id}
              href={`/admin/colecoes/${collection.id}`}
              title={collection.title}
              subtitle={collection.group?.name ?? `Sem ${vocabulary.group.one.toLowerCase()}`}
              badges={
                <>
                  <StatusBadge status={collection.status} />
                  {collection.featured && <FeaturedBadge />}
                </>
              }
              thumb={<RowThumb url={collection.coverUrl} fallback={<ImageIcon size={16} />} />}
              meta={`${collection._count.items} ${(collection._count.items === 1 ? vocabulary.item.one : vocabulary.item.many).toLowerCase()}`}
              actions={
                <>
                  <Link
                    href={`/admin/colecoes/${collection.id}`}
                    className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Pencil size={14} />
                    <span className="hidden lg:inline">Editar</span>
                  </Link>
                  <DeleteForm
                    action={deleteCollection}
                    id={collection.id}
                    itemName={withArticle(vocabulary.collection, collection.title)}
                  />
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
