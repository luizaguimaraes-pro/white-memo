import type { Metadata } from 'next';
import { getFeaturedPeople } from '@/lib/queries';
import { Breadcrumbs, EmptyState, Eyebrow } from '@/components/acervo';
import { PersonCard } from '@/components/acervo/person-card';
import { getTenantVocabulary } from '@/lib/brand/tenant';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const vocabulary = await getTenantVocabulary();
  return {
    title: `Vitrine de ${vocabulary.person.many}`,
    description: `Conheça as ${vocabulary.person.many.toLowerCase()} em destaque no acervo.`,
  };
}

export default async function PersonalidadesVitrinePage() {
  const vocabulary = await getTenantVocabulary();
  const people = await getFeaturedPeople(100);

  return (
    <div className="container-memo py-12">
      <Breadcrumbs trail={[{ label: 'Início', href: '/' }, { label: vocabulary.person.many }]} />

      <header className="mb-10 max-w-3xl">
        <Eyebrow>Vitrine do Acervo</Eyebrow>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{vocabulary.person.many}</h1>
        <p className="prose-memo mt-4">
          Conheça as trajetórias, biografias e fotografias das {vocabulary.person.many.toLowerCase()} preservadas no centro de memória.
        </p>
      </header>

      {people.length === 0 ? (
        <EmptyState
          title={`Nenhuma ${vocabulary.person.one.toLowerCase()} publicada no momento`}
          description="As personalidades aparecem aqui após serem publicadas pela curadoria."
        />
      ) : (
        <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {people.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </div>
      )}
    </div>
  );
}
