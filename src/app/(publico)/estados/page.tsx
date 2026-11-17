import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { PublishStatus } from '@/generated/prisma';
import { Breadcrumbs } from '@/components/acervo';
import { PageSections } from '@/components/home/home-sections';
import { acervoRepository } from '@/lib/home/repository';
import type { PageSection } from '@/lib/brand/contract';
import { getTenantConfig } from '@/lib/brand/tenant';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';
import { DEFAULT_INDEXABLE_ROBOTS, resolvePublicBaseUrl } from '@/lib/seo/url';
import {
  LuMapPin as MapPin,
  LuChevronRight as ChevronRight,
  LuUsers as Users,
} from 'react-icons/lu';

export async function generateMetadata(): Promise<Metadata> {
  const [tenantConfig, portalConfig] = await Promise.all([
    getTenantConfig(),
    getPortalCustomConfig(),
  ]);
  const baseUrl = await resolvePublicBaseUrl(tenantConfig.institution.url);
  const routeBase = portalConfig.states?.routeBase || '/estados';

  return {
    title:
      portalConfig.states?.pageTitle ||
      `Gestões Estaduais | ${tenantConfig.institution.shortName || tenantConfig.institution.name}`,
    description:
      portalConfig.states?.pageDescription ||
      'Conheça os estados e a história de cada gestão estadual.',
    alternates: { canonical: `${baseUrl}${routeBase}` },
    robots: DEFAULT_INDEXABLE_ROBOTS,
  };
}

export default async function EstadosPage() {
  const portalConfig = await getPortalCustomConfig();
  const groupSlug = portalConfig.states?.groupSlug || 'estados-governados';
  const routeBase = portalConfig.states?.routeBase || '/estados';
  const heading = portalConfig.states?.heading || 'Gestões Estaduais';
  const defaultIntro =
    portalConfig.states?.defaultIntro ||
    'Conheça os estados brasileiros e explore a história de cada gestão estadual.';

  const customPage = await prisma.page.findFirst({
    where: {
      slug: routeBase.replace(/^\//, ''),
      status: PublishStatus.PUBLICADO,
    },
  });

  const customSections = (Array.isArray(customPage?.sections)
    ? customPage.sections
    : []) as unknown as PageSection[];

  const breadcrumbTrail = [
    { label: 'Início', href: '/', kind: 'home' as const },
    { label: heading, kind: 'group' as const },
  ];

  if (customSections.length > 0) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F8F9FA] font-sans selection:bg-[#E7000B]/20">
        {!customPage?.hideSiteChrome && (
          <div className="container mx-auto px-6 pt-6 pb-2 max-w-7xl">
            <Breadcrumbs trail={breadcrumbTrail} />
          </div>
        )}
        <PageSections sections={customSections} repo={acervoRepository} />
      </div>
    );
  }

  const group = await prisma.group.findUnique({
    where: { slug: groupSlug },
    include: {
      collections: {
        where: {
          status: PublishStatus.PUBLICADO,
        },
        orderBy: { position: 'asc' },
        include: {
          people: {
            include: {
              person: {
                select: { id: true, name: true, slug: true },
              },
            },
          },
        },
      },
    },
  });

  if (!group) {
    notFound();
  }

  const collections = group.collections;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FA] font-sans selection:bg-[#E7000B]/20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-gray-100 bg-white">
        <div className="relative z-10 container mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-10 sm:pb-14 max-w-7xl">
          <div className="mb-6 flex flex-col items-start text-left">
            <div className="mb-4 w-full">
              <Breadcrumbs trail={breadcrumbTrail} />
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-red-100 bg-red-50 px-3 py-1 text-xs font-bold tracking-widest text-red-600 uppercase">
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E7000B]"></div>
              Gestões Estaduais
            </span>
          </div>

          <div className="mx-auto flex max-w-4xl flex-col items-center text-center min-w-0">
            <h1 className="mb-4 sm:mb-6 font-serif text-3xl leading-tight font-bold tracking-tight text-gray-900 sm:text-5xl md:text-7xl break-words [overflow-wrap:anywhere]">
              {heading}
            </h1>

            {group.description ? (
              <div
                className="w-full min-w-0 text-left text-base sm:text-xl leading-relaxed font-light text-gray-600 md:text-2xl [&_p]:text-inherit [&_p]:font-inherit [&>p]:mb-4 break-words [overflow-wrap:anywhere]"
                dangerouslySetInnerHTML={{ __html: group.description }}
              />
            ) : (
              <p className="w-full text-left text-base sm:text-xl leading-relaxed font-light text-gray-600 md:text-2xl break-words">
                {defaultIntro}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* States Grid */}
      <main className="relative z-20 container mx-auto px-4 sm:px-6 py-8 sm:py-10 max-w-7xl">
        <div className="mb-10 flex items-center gap-4">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full w-[100px] bg-[#E7000B]"></div>
          </div>
          <span className="text-sm font-bold tracking-widest whitespace-nowrap text-gray-400 uppercase">
            {collections.length} Estados
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 md:gap-8 xl:gap-10">
          {collections.map((collection, index) => {
            const governorCount = collection.people.length;

            return (
              <Link
                key={collection.id}
                href={`${routeBase}/${collection.slug}`}
                className="group animate-in fade-in slide-in-from-bottom-8 fill-mode-backwards flex flex-col items-center overflow-hidden rounded-2xl border border-gray-100 bg-white p-8 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-red-200 hover:shadow-2xl"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <div className="relative mb-6 flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl bg-gray-50 p-3 transition-transform duration-700 ease-out group-hover:scale-110 sm:h-40 sm:w-40 md:h-48 md:w-48">
                  {collection.coverUrl ? (
                    <Image
                      src={collection.coverUrl}
                      alt={`Bandeira de ${collection.title}`}
                      fill
                      className="object-contain p-2"
                      sizes="192px"
                    />
                  ) : (
                    <MapPin size={48} className="text-gray-300" strokeWidth={1} />
                  )}
                </div>

                <h2 className="mb-1 text-center text-sm font-bold text-gray-900 transition-colors group-hover:text-[#E7000B] sm:text-base">
                  {collection.title}
                </h2>

                {governorCount > 0 && (
                  <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold tracking-wider text-gray-400 uppercase">
                    <Users size={10} />
                    <span>
                      {governorCount}{' '}
                      {governorCount === 1 ? 'Governador' : 'Governadores'}
                    </span>
                  </div>
                )}

                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#E7000B] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <span>Explorar</span>
                  <ChevronRight size={14} />
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}

