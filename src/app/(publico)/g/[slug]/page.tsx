import type { Metadata } from 'next';
import { redirect, notFound } from 'next/navigation';
import { getGroupWithCollections } from '@/lib/queries';
import { Breadcrumbs, CollectionCard, EmptyState, Eyebrow } from '@/components/acervo';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (slug === 'personalidades') {
    return { title: 'Personalidades' };
  }
  const group = await getGroupWithCollections(slug);
  if (!group) return {};
  return { title: group.name, description: group.description ?? undefined };
}

export default async function GroupPage({ params }: Props) {
  const { slug } = await params;

  // Se o usuário acessar /g/personalidades (que é a rota do menu padrão), redireciona para a vitrine /p
  if (slug === 'personalidades') {
    redirect('/p');
  }

  const group = await getGroupWithCollections(slug);
  if (!group) notFound();

  return (
    <div className="container-memo py-12">
      <Breadcrumbs trail={[{ label: 'Início', href: '/' }, { label: group.name }]} />

      <header className="mb-10 max-w-3xl">
        {group.eyebrow && <Eyebrow>{group.eyebrow}</Eyebrow>}
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{group.name}</h1>
        {group.description && <p className="prose-memo mt-4">{group.description}</p>}
      </header>

      {group.collections.length === 0 ? (
        <EmptyState
          title="Nenhuma coleção publicada neste conjunto"
          description="As coleções aparecem aqui após a aprovação da curadoria."
        />
      ) : (
        <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
          {group.collections.map((collection) => (
            <CollectionCard
              key={collection.id}
              slug={collection.slug}
              title={collection.title}
              description={collection.description}
              eyebrow={collection.eyebrow}
              coverUrl={collection.coverUrl}
              itemCount={collection._count.items}
            />
          ))}
        </div>
      )}
    </div>
  );
}
