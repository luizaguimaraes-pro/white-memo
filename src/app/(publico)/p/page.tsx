import type { Metadata } from 'next';
import Link from 'next/link';
import { getFeaturedPeople } from '@/lib/queries';
import { Breadcrumbs, EmptyState, Eyebrow } from '@/components/acervo';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { parseMediaFraming } from '@/lib/media/framing';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const vocabulary = await getTenantVocabulary();
  return {
    title: `Vitrine de ${vocabulary.person.many}`,
    description: `Conheça as ${vocabulary.person.many.toLowerCase()} em destaque no acervo.`,
  };
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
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
          {people.map((person) => {
            const { cleanUrl, style: framingStyle } = parseMediaFraming(person.coverUrl);
            return (
              <Link
                key={person.id}
                href={`/p/${person.slug}`}
                className="group relative flex flex-col overflow-hidden rounded-3xl bg-raised p-5 shadow-sm ring-1 ring-black/5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:ring-black/10"
              >
                {/* Foto ou Iniciais */}
                <div className="relative mb-4 aspect-square w-full overflow-hidden rounded-2xl bg-sunken">
                  {person.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cleanUrl || person.coverUrl}
                      alt={person.name}
                      loading="lazy"
                      style={framingStyle}
                      className="size-full transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-surface-2 text-2xl font-bold text-ink-muted">
                      {initials(person.name)}
                    </div>
                  )}
                  {person.featured && (
                    <span className="absolute top-2 right-2 rounded-pill bg-action/90 px-2.5 py-0.5 text-[10px] font-bold text-on-action backdrop-blur-xs shadow-xs">
                      Destaque
                    </span>
                  )}
                </div>

                {/* Informações da Personalidade */}
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <h2 className="text-base font-bold leading-snug text-ink transition-colors group-hover:text-link">
                      {person.name}
                    </h2>
                    {person.role && (
                      <p className="mt-1 text-xs font-medium text-ink-muted">{person.role}</p>
                    )}
                    {person.biography && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                        {person.biography}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line-subtle pt-3 text-[11px] font-semibold text-ink-muted">
                    <span>
                      {person._count.items} {person._count.items === 1 ? 'item' : 'itens'} no acervo
                    </span>
                    <span className="text-link group-hover:underline">Ver perfil →</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
