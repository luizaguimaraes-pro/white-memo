import { Suspense } from 'react';
import Link from 'next/link';
import { config, skin } from '@config/index';
import type { HomeSection } from '@/lib/brand/contract';
import { SearchBar } from '@/components/search-bar';
import { CollectionCard, ItemCard, SectionHeading, EmptyState } from '@/components/acervo';
import { getFeaturedCollections, getCollectionsOfGroup, getRecentItems } from '@/lib/queries';
import { formatItemDate } from '@/lib/acervo';

/**
 * A home consulta o banco, então não pode ficar congelada no build: um item
 * aprovado pela curadoria precisa aparecer sem novo deploy. Um minuto é
 * suficiente para um acervo — a carga de leitura é alta, a de escrita não.
 */
export const revalidate = 60;

/**
 * Home montada a partir da configuração.
 *
 * A ordem e a composição das seções são dados, não código: um arquivo público
 * põe a busca acima de tudo, uma fundação de memória abre com narrativa. Nenhum
 * dos dois exige um fork da home.
 */
export default function HomePage() {
  return (
    <div className="flex flex-col">
      {config.home.map((section, index) => (
        <Section key={`${section.type}-${index}`} section={section} first={index === 0} />
      ))}
    </div>
  );
}

function Section({ section, first }: { section: HomeSection; first: boolean }) {
  switch (section.type) {
    case 'hero':
      return <Hero section={section} />;

    case 'intro':
      return (
        <section className="container-memo py-12">
          {section.title && <h2 className="mb-4 text-2xl font-bold">{section.title}</h2>}
          <p className="prose-memo text-lg">{section.body}</p>
        </section>
      );

    case 'search':
      return (
        // Alinhada à esquerda como todo o resto da página. Centralizar só a
        // busca quebra o eixo de leitura e faz o bloco parecer solto.
        <section className={`container-memo ${first ? 'pt-12' : 'pt-2'} pb-10`}>
          <div className="max-w-2xl">
            <Suspense fallback={null}>
              <SearchBar size="lg" placeholder={section.placeholder} autoFocus={first} />
            </Suspense>
          </div>
        </section>
      );

    case 'featured-collections':
      return <FeaturedCollections section={section} />;

    case 'group-showcase':
      return <GroupShowcase section={section} />;

    case 'recent-items':
      return <RecentItems section={section} />;

    case 'rich-text':
      return (
        <section className="container-memo py-12">
          {section.title && <h2 className="mb-4 text-2xl font-bold">{section.title}</h2>}
          <div className="prose-memo">{section.body}</div>
        </section>
      );

    // 'timeline' depende do elemento-assinatura da skin e entra na próxima
    // etapa; ignorar em silêncio é melhor que renderizar um bloco quebrado.
    default:
      return null;
  }
}

function Hero({ section }: { section: Extract<HomeSection, { type: 'hero' }> }) {
  const fullBleed = skin.layout.hero === 'full-bleed';
  const compact = skin.layout.hero === 'compact';

  return (
    <section
      className={
        fullBleed
          ? 'relative isolate flex min-h-[60vh] items-end overflow-hidden bg-inverse py-16 text-on-inverse'
          : `relative isolate overflow-hidden border-b border-line-subtle ${compact ? 'py-12' : 'py-20 md:py-24'}`
      }
    >
      {!fullBleed && (
        <>
          {/* Degradê de superfície: a marca aparece sem ocupar a tela inteira. */}
          <div
            aria-hidden
            className="absolute inset-0 -z-20"
            style={{
              background:
                'linear-gradient(180deg, var(--t-hero-from) 0%, var(--t-surface-page) 78%)',
            }}
          />
          {/* Malha de pontos, recortada por máscara para desaparecer na base.
              Sem a máscara a textura briga com o texto do bloco seguinte. */}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 opacity-70"
            style={{
              backgroundImage: 'radial-gradient(var(--t-hero-dot) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              maskImage: 'radial-gradient(ellipse 65% 70% at 50% 0%, #000 30%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 65% 70% at 50% 0%, #000 30%, transparent 100%)',
            }}
          />
        </>
      )}

      <div className="container-memo">
        {!fullBleed && (
          <span className="inline-flex items-center gap-2 rounded-pill border border-line-subtle bg-raised/70 px-3 py-1 text-xs font-semibold tracking-wide text-ink-2 backdrop-blur">
            <span aria-hidden className="size-1.5 rounded-pill bg-accent" />
            {config.institution.organization}
          </span>
        )}

        <h1
          className={`mt-5 font-display font-extrabold tracking-tight text-balance ${
            compact ? 'text-3xl' : 'text-4xl'
          }`}
        >
          {section.title ?? config.institution.name}
        </h1>

        {(section.subtitle ?? config.institution.tagline) && (
          <p
            className={`mt-4 max-w-2xl text-lg leading-relaxed ${
              fullBleed ? 'text-on-inverse/85' : 'text-ink-2'
            }`}
          >
            {section.subtitle ?? config.institution.tagline}
          </p>
        )}

        {section.cta && (
          <Link
            href={section.cta.href}
            className="mt-8 inline-flex items-center rounded-pill bg-action px-6 py-3 font-semibold text-on-action shadow-raised transition-colors hover:bg-action-hover"
          >
            {section.cta.label}
          </Link>
        )}
      </div>
    </section>
  );
}

async function FeaturedCollections({
  section,
}: {
  section: Extract<HomeSection, { type: 'featured-collections' }>;
}) {
  const collections = await getFeaturedCollections(section.limit ?? 6, section.slugs);
  if (collections.length === 0) return null;

  return (
    <section className="container-memo py-12">
      <SectionHeading title={section.title} />
      <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((collection) => (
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
    </section>
  );
}

async function GroupShowcase({
  section,
}: {
  section: Extract<HomeSection, { type: 'group-showcase' }>;
}) {
  const collections = await getCollectionsOfGroup(section.groupSlug, section.limit ?? 6);
  if (collections.length === 0) return null;

  return (
    <section className="container-memo py-12">
      <SectionHeading
        title={section.title}
        action={{ label: 'Ver tudo', href: `/g/${section.groupSlug}` }}
      />
      <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((collection) => (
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
    </section>
  );
}

async function RecentItems({ section }: { section: Extract<HomeSection, { type: 'recent-items' }> }) {
  const items = await getRecentItems(section.limit ?? 8);

  return (
    <section className="container-memo py-12">
      <SectionHeading title={section.title} action={{ label: 'Buscar no acervo', href: '/busca' }} />
      {items.length === 0 ? (
        <EmptyState
          title="O acervo ainda está sendo catalogado"
          description="Os primeiros itens aparecem aqui assim que a curadoria publicar."
        />
      ) : (
        <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <ItemCard
              key={item.id}
              slug={item.slug}
              title={item.title}
              description={item.description}
              type={item.type}
              dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
              coverUrl={item.files[0]?.thumbnailUrl ?? item.files[0]?.url}
            />
          ))}
        </div>
      )}
    </section>
  );
}
