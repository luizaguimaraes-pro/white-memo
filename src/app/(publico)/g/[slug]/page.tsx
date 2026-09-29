import type { Metadata } from 'next';
import { redirect, notFound } from 'next/navigation';
import { getGroupWithCollections, getGroupWithPaginatedCollections } from '@/lib/queries';
import { Breadcrumbs, CollectionCard, EmptyState, Eyebrow } from '@/components/acervo';
import { Pagination } from '@/components/acervo/pagination';

type Props = { 
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ pagina?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (slug === 'personalidades') {
    return { title: 'Personalidades' };
  }
  const group = await getGroupWithCollections(slug);
  if (!group) return {};
  return { title: group.name, description: group.description ?? undefined };
}

export default async function GroupPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sParams = await searchParams;

  // Se o usuário acessar /g/personalidades (que é a rota do menu padrão), redireciona para a vitrine /p
  if (slug === 'personalidades') {
    redirect('/p');
  }

  const page = Math.max(1, Number(sParams.pagina) || 1);
  const perPage = 24;

  const result = await getGroupWithPaginatedCollections(slug, { page, perPage });
  
  if (!result) notFound();

  const { group, collections, pages } = result;

  return (
    <div className="container-memo max-w-7xl py-12">
      <Breadcrumbs
        trail={[
          { label: 'Início', href: '/', kind: 'home' },
          { label: group.name, kind: 'group' },
        ]}
      />

      <header className="mb-12 max-w-4xl mx-auto flex flex-col items-center text-center">
        {group.eyebrow && <Eyebrow>{group.eyebrow}</Eyebrow>}
        <h1 className="mt-3 mb-6 text-3xl sm:text-5xl font-bold tracking-tight text-center text-balance">{group.name}</h1>
        {group.description && (
          <div className="w-full text-left">
            <p className="w-full text-left text-base sm:text-lg leading-relaxed text-ink-muted">
              {group.description}
            </p>
          </div>
        )}
      </header>

      {collections.length === 0 ? (
        <EmptyState
          title="Nenhuma coleção publicada neste conjunto"
          description="As coleções aparecem aqui após a aprovação da curadoria."
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {collections.map((collection) => (
              <CollectionCard
                key={collection.id}
                slug={collection.slug}
                title={collection.title}
                description={collection.description}
                eyebrow={collection.eyebrow}
                coverUrl={collection.coverUrl}
                itemCount={collection._count.items}
                href={`/c/${collection.slug}?g=${group.slug}`}
              />
            ))}
          </div>

          {pages > 1 && (
            <Pagination
              page={page}
              pages={pages}
              buildHref={(p: number) => (p === 1 ? `/g/${slug}` : `/g/${slug}?pagina=${p}`)}
            />
          )}
        </>
      )}
    </div>
  );
}
