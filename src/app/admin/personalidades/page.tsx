import Link from 'next/link';
import { HiPlus, HiUser, HiPencilSquare } from 'react-icons/hi2';
import { prisma } from '@/lib/db';
import { CAN_EDIT, requireRole } from '@/lib/auth';
import { deletePerson } from '@/app/admin/actions';
import { DeleteForm, StatusBadge } from '@/components/admin/ui';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { newLabel, noneLabel, of, withArticle } from '@/lib/brand/vocabulary';
import { AdminSearch, ResultCount } from '@/components/admin/search-field';
import { AdminRow, RowThumb } from '@/components/admin/admin-row';
import { fuzzyMatchFields, sortByRelevance } from '@/lib/fuzzy-search';

export async function generateMetadata() {
  const vocabulary = await getTenantVocabulary();
  return { title: vocabulary.person.many };
}

type Props = { searchParams: Promise<{ q?: string; salvo?: string; erro?: string }> };

/** Teto da listagem. Acima disso o caminho é a busca, não a rolagem. */
const LIMIT = 100;

export default async function PersonalidadesPage({ searchParams }: Props) {
  await requireRole(CAN_EDIT, '/admin/personalidades');
  const vocabulary = await getTenantVocabulary();
  const { q, salvo, erro } = await searchParams;
  const term = q?.trim() ?? '';

  const rawPeople = await prisma.person.findMany({
    orderBy: { name: 'asc' },
    take: term ? undefined : LIMIT,
    include: { _count: { select: { items: true } } },
  });

  const people = term
    ? sortByRelevance(
        rawPeople.filter((p) => fuzzyMatchFields([p.name, p.role], term)),
        term,
        (p) => p.name,
      ).slice(0, LIMIT)
    : rawPeople;

  return (
    <div className="container-memo py-10 space-y-6">
      {salvo && !erro && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-2xs animate-in fade-in duration-200"
        >
          <span className="inline-block size-2 rounded-full bg-emerald-500" />
          <span>{vocabulary.person.one} salva com sucesso!</span>
        </div>
      )}

      {erro && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-danger-ink/25 bg-danger px-4 py-3 text-sm font-semibold text-danger-ink shadow-2xs animate-in fade-in duration-200"
        >
          <span className="inline-block size-2 rounded-full bg-danger-ink" />
          <span>Não foi possível concluir a operação: {erro}</span>
        </div>
      )}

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
          <HiPlus size={16} />
          {newLabel(vocabulary.person)}
        </Link>
      </div>



      <AdminSearch placeholder="Informe o nome ou cargo para filtrar" defaultValue={term} />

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
              badges={<StatusBadge status={person.status} />}
              thumb={<RowThumb url={person.coverUrl} fallback={<HiUser size={16} />} round />}
              meta={`${person._count.items} ${(person._count.items === 1 ? vocabulary.item.one : vocabulary.item.many).toLowerCase()} ${of(vocabulary.archive)}`}
              actions={
                <>
                  <Link
                    href={`/admin/personalidades/${person.id}`}
                    className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <HiPencilSquare size={14} />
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
