import Link from 'next/link';
import { Plus, User, Pencil } from 'lucide-react';
import { prisma } from '@/lib/db';
import { deletePerson } from '@/app/admin/actions';
import { DeleteForm, StatusBadge } from '@/components/admin/ui';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { agree, newLabel, noneLabel, of, withArticle } from '@/lib/brand/vocabulary';
import { AdminSearch, ResultCount } from '@/components/admin/search-field';
import { AdminRow, FeaturedBadge, RowThumb } from '@/components/admin/admin-row';

export async function generateMetadata() {
  const vocabulary = await getTenantVocabulary();
  return { title: vocabulary.person.many };
}

type Props = { searchParams: Promise<{ salvo?: string; q?: string }> };

/** Teto da listagem. Acima disso o caminho é a busca, não a rolagem. */
const LIMIT = 100;

export default async function PersonalidadesPage({ searchParams }: Props) {
  const vocabulary = await getTenantVocabulary();
  const { salvo, q } = await searchParams;
  const term = q?.trim() ?? '';

  const people = await prisma.person.findMany({
    // Nome e cargo: num acervo grande o curador lembra "o fotógrafo" antes de
    // lembrar o sobrenome.
    where: term
      ? {
          OR: [
            { name: { contains: term, mode: 'insensitive' as const } },
            { role: { contains: term, mode: 'insensitive' as const } },
          ],
        }
      : {},
    orderBy: { name: 'asc' },
    take: LIMIT,
    include: { _count: { select: { items: true } } },
  });

  return (
    <div className="container-memo py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
            {vocabulary.person.many}
          </h1>
          <ResultCount
            shown={people.length}
            limit={LIMIT}
            term={term}
            singular={vocabulary.person.one.toLowerCase()}
            plural={vocabulary.person.many.toLowerCase()}
          />
        </div>
        <Link
          href="/admin/personalidades/novo"
          className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg"
        >
          <Plus size={16} />
          {newLabel(vocabulary.person)}
        </Link>
      </div>

      {salvo && (
        <p className="mt-4 rounded-sm border border-success-ink/20 bg-success px-4 py-2.5 text-sm font-medium text-success-ink">
          {agree(vocabulary.person, 'salv')}.
        </p>
      )}

      <AdminSearch placeholder="Filtrar por nome ou cargo…" defaultValue={term} />

      {people.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line bg-raised p-12 text-center text-sm text-ink-muted">
          {term
            ? `Nada encontrado para “${term}”.`
            : `${noneLabel(vocabulary.person, 'cadastrad')}.`}
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {people.map((person) => (
            <AdminRow
              key={person.id}
              href={`/admin/personalidades/${person.id}`}
              title={person.name}
              subtitle={person.role ?? 'Sem cargo informado'}
              badges={
                <>
                  <StatusBadge status={person.status} />
                  {person.featured && <FeaturedBadge />}
                </>
              }
              thumb={<RowThumb url={person.coverUrl} fallback={<User size={16} />} round />}
              meta={`${person._count.items} ${(person._count.items === 1 ? vocabulary.item.one : vocabulary.item.many).toLowerCase()} ${of(vocabulary.archive)}`}
              actions={
                <>
                  <Link
                    href={`/admin/personalidades/${person.id}`}
                    className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Pencil size={14} />
                    <span className="hidden lg:inline">Editar</span>
                  </Link>
                  <DeleteForm
                    action={deletePerson}
                    id={person.id}
                    itemName={withArticle(vocabulary.person, person.name)}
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
