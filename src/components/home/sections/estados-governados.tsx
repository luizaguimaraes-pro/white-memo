import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/db';
import { PublishStatus } from '@/generated/prisma';
import type { SectionOf, SectionContext } from '@/components/home/types';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';
import { LuMapPin as MapPin, LuChevronRight as ChevronRight, LuUsers as Users } from 'react-icons/lu';

export async function EstadosGovernados({
  section,
}: {
  section: SectionOf<'estados-governados'>;
  ctx: SectionContext;
}) {
  const portalConfig = await getPortalCustomConfig();
  const groupSlug = section.groupSlug || portalConfig.states?.groupSlug || 'estados-governados';
  const routeBase = portalConfig.states?.routeBase || '/estados';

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
            where: {
              person: { status: PublishStatus.PUBLICADO },
            },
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

  const collections = group?.collections || [];
  const title = section.title || group?.name || portalConfig.states?.heading || 'Gestões Estaduais';
  const description = section.description || group?.description;

  return (
    <section id={section.id || 'estados-governados'} className="w-full min-w-0 overflow-x-clip bg-[#F8F9FA] py-10 sm:py-12">
      <div className="container mx-auto px-4 sm:px-6 max-w-7xl">
        {/* Header / Intro */}
        <div className="mx-auto mb-8 sm:mb-10 flex max-w-4xl flex-col items-center text-center min-w-0">
          {section.showBadge && (
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-red-100 bg-red-50 px-3.5 py-1 text-xs font-bold tracking-widest text-red-600 uppercase shadow-2xs">
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E7000B]"></div>
              {section.badge || 'Gestões Estaduais'}
            </span>
          )}

          <h2 className="mb-4 sm:mb-6 font-serif text-2xl sm:text-4xl leading-tight font-bold tracking-tight text-gray-900 md:text-6xl break-words [overflow-wrap:anywhere]">
            {title}
          </h2>

          {description && (
            <div
              className="w-full min-w-0 text-left [&_p]:!text-left text-base sm:text-lg leading-relaxed font-light text-gray-600 md:text-xl [&_p]:text-inherit [&_p]:font-inherit [&>p]:mb-4 break-words [overflow-wrap:anywhere]"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(description) }}
            />
          )}
        </div>

        {/* Separator */}
        <div className="mb-8 sm:mb-10 flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full w-16 sm:w-[100px] bg-[#E7000B]"></div>
          </div>
          <span className="text-xs sm:text-sm font-bold tracking-widest whitespace-nowrap text-gray-400 uppercase">
            {collections.length} Estados
          </span>
        </div>

        {/* Grid of States */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 md:gap-8 xl:gap-10">
          {collections.map((collection, index) => {
            const governorCount = collection.people.length;

            return (
              <Link
                key={collection.id}
                href={`${routeBase}/${collection.slug}`}
                className="group animate-in fade-in slide-in-from-bottom-8 fill-mode-backwards flex min-w-0 flex-col items-center overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 sm:p-6 md:p-8 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-red-200 hover:shadow-2xl"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="relative mb-4 sm:mb-6 flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl bg-gray-50 p-3 transition-transform duration-700 ease-out group-hover:scale-110 sm:h-40 sm:w-40 md:h-48 md:w-48">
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

                <h3 className="mb-1 text-center text-sm font-bold text-gray-900 transition-colors group-hover:text-[#E7000B] sm:text-base break-words [overflow-wrap:anywhere]">
                  {collection.title}
                </h3>

                {governorCount > 0 && (
                  <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold tracking-wider text-gray-400 uppercase">
                    <Users size={10} />
                    <span>
                      {governorCount}{' '}
                      {governorCount === 1 ? 'Governador' : 'Governadores'}
                    </span>
                  </div>
                )}

                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#E7000B] opacity-100 sm:opacity-0 transition-opacity duration-300 sm:group-hover:opacity-100">
                  <span>Explorar</span>
                  <ChevronRight size={14} />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
