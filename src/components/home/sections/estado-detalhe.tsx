import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/db';
import { PublishStatus } from '@/generated/prisma';
import type { SectionOf, SectionContext } from '@/components/home/types';
import { ItemCard } from '@/components/acervo';
import { formatItemDate, getItemCoverUrl } from '@/lib/acervo';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';
import {
  LuUser as User,
  LuCalendar as Calendar,
  LuBuilding2 as Building2,
  LuUsers as Users,
} from 'react-icons/lu';

function formatGovernorRoleTitle(roleTitle: string, personName: string): string {
  const isFemale =
    personName.toLowerCase().includes('rosinha') ||
    personName.toLowerCase().includes('wilma');
  const baseTitle = roleTitle.split('—')[0].split('-')[0].trim().toUpperCase();
  if (baseTitle === 'GOVERNADOR') {
    return isFemale ? 'GOVERNADORA' : 'GOVERNADOR';
  }
  return baseTitle || (isFemale ? 'GOVERNADORA' : 'GOVERNADOR');
}

export async function EstadoDetalhe({
  section,
}: {
  section: SectionOf<'estado-detalhe'>;
  ctx: SectionContext;
}) {
  const slug = section.stateSlug || 'ceara';
  const portalConfig = await getPortalCustomConfig();
  const groupSlug = portalConfig.states?.groupSlug || 'estados-governados';
  const routeBase = portalConfig.states?.routeBase || '/estados';
  const governorSuffix = portalConfig.states?.governorSuffix || '';
  const emblemUrl = portalConfig.states?.emblemUrl || '/brasao-organizacao.svg';
  const emblemAlt = portalConfig.states?.emblemAlt || 'Organização';

  const collection = await prisma.collection.findFirst({
    where: {
      slug,
      status: PublishStatus.PUBLICADO,
      group: { slug: groupSlug },
    },
    include: {
      group: true,
      people: {
        where: {
          person: { status: PublishStatus.PUBLICADO },
        },
        include: {
          person: {
            include: {
              roles: {
                orderBy: { position: 'asc' },
              },
            },
          },
        },
      },
      items: {
        where: {
          item: { status: PublishStatus.PUBLICADO },
        },
        orderBy: { position: 'asc' },
        include: {
          item: {
            include: {
              files: true,
            },
          },
        },
      },
    },
  });

  if (!collection) {
    return null;
  }

  const normState = collection.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const governorsWithRoles = collection.people.map(({ person }) => {
    let stateRoles = person.roles.filter((r) => {
      const normRole = r.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return normRole.includes(normState);
    });

    if (stateRoles.length === 0) {
      stateRoles = person.roles.filter((r) => r.title.toLowerCase().includes('governador'));
    }

    if (stateRoles.length === 0) {
      stateRoles = person.roles;
    }

    return {
      ...person,
      stateRoles,
    };
  });

  const publishedItems = collection.items;

  return (
    <section id={section.id || `estado-${slug}`} className="w-full bg-[#F8F9FA] py-10">
      <div className="container mx-auto px-4 sm:px-6 max-w-7xl">
        {/* Banner with Flag & Title */}
        <div className="mb-8 sm:mb-12 flex flex-col items-center gap-6 md:flex-row md:items-start md:gap-10 border-b border-gray-100 bg-white p-5 sm:p-8 rounded-2xl shadow-xs">
          {collection.coverUrl && (
            <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-2xl bg-gray-50 p-2 shadow-lg ring-1 ring-gray-100 md:h-36 md:w-36">
              <Image
                src={collection.coverUrl}
                alt={`Bandeira de ${collection.title}`}
                fill
                className="object-contain p-2"
                sizes="144px"
              />
            </div>
          )}

          <div className="flex min-w-0 flex-col text-center md:text-left">
            <h2 className="mb-3 font-serif text-2xl sm:text-4xl leading-tight font-bold tracking-tight text-gray-900 md:text-6xl break-words [overflow-wrap:anywhere]">
              {section.title || collection.title}
            </h2>
            {governorsWithRoles.length > 0 && (
              <p className="text-lg font-light text-gray-500">
                {governorsWithRoles.length}{' '}
                {governorsWithRoles.length === 1 ? 'governador' : 'governadores'}
                {governorSuffix ? ` ${governorSuffix}` : ''}
              </p>
            )}
          </div>
        </div>

        {/* Governors (Left) + About State (Right) */}
        <div className="flex flex-col gap-8 sm:gap-10 lg:flex-row lg:gap-14">
          {/* Left Column: Governors */}
          <div className="flex-1 min-w-0">
            <div className="mb-6 sm:mb-8 flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full w-16 sm:w-[100px] bg-[#E7000B]"></div>
              </div>
              <span className="text-xs sm:text-sm font-bold tracking-widest whitespace-nowrap text-gray-400 uppercase">
                <Users size={14} className="mr-1 inline" />
                Governadores
              </span>
            </div>

            <div className="flex flex-col gap-5 sm:gap-6">
              {governorsWithRoles.map((person, index) => (
                <Link
                  key={person.id}
                  href={`/p/${person.slug}?from=${routeBase.replace(/^\//, '')}_${slug}`}
                  className="group animate-in fade-in slide-in-from-bottom-8 fill-mode-backwards flex w-full max-w-2xl min-w-0 flex-col sm:flex-row overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#E7000B]/15"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="relative aspect-[4/3] sm:aspect-[3/4] w-full shrink-0 bg-gray-200 sm:w-44">
                    {person.coverUrl ? (
                      <div className="relative h-full w-full">
                        <Image
                          fill
                          src={person.coverUrl}
                          alt={person.name}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, 176px"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-40 transition-opacity group-hover:opacity-20" />
                      </div>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gray-100 text-gray-300">
                        <User size={40} strokeWidth={1} />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 min-w-0 flex-col justify-center p-4 sm:p-6 md:p-8">
                    <h3 className="line-clamp-2 font-serif text-xl leading-tight font-bold text-gray-900 sm:text-2xl break-words [overflow-wrap:anywhere]">
                      {person.name}
                    </h3>

                    {person.stateRoles.length > 0 && (
                      <div className="mt-4 flex w-full min-w-0 flex-col gap-3">
                        {person.stateRoles.map((role) => (
                          <div
                            key={role.id}
                            className="flex min-w-0 flex-col rounded-xl border border-gray-100 bg-gray-50/50 p-3 sm:p-4"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <Image
                                width={20}
                                height={20}
                                src={emblemUrl}
                                alt={emblemAlt}
                                className="h-5 w-5 shrink-0 object-contain"
                              />
                              <span className="min-w-0 truncate text-xs font-bold text-gray-900 uppercase sm:text-sm">
                                {formatGovernorRoleTitle(role.title, person.name)}
                              </span>
                            </div>
                            {role.period && (
                              <div className="mt-2 ml-8 flex min-w-0 items-center gap-2">
                                <Calendar size={12} className="shrink-0 text-gray-400" />
                                <span className="text-xs font-semibold text-gray-500 sm:text-sm break-words">
                                  {role.period}
                                </span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>

            {governorsWithRoles.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-gray-200 bg-white px-4 py-12 sm:py-20 text-center">
                <div className="mb-6 rounded-full bg-gray-50 p-6">
                  <Users size={48} className="text-gray-300" />
                </div>
                <h4 className="mb-2 text-xl font-bold text-gray-900">
                  Nenhum governador cadastrado
                </h4>
                <p className="mx-auto max-w-sm text-sm sm:text-base text-gray-500">
                  As informações dos governadores deste estado ainda estão sendo adicionadas.
                </p>
              </div>
            )}
          </div>

          {/* Right Column: About State */}
          <div className="w-full min-w-0 shrink-0 lg:w-[380px] xl:w-[420px]">
            <div className="lg:sticky lg:top-32">
              <div className="mb-6 sm:mb-8 flex items-center gap-3 sm:gap-4 min-w-0">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full w-16 sm:w-[100px] bg-[#E7000B]"></div>
                </div>
                <span className="text-xs sm:text-sm font-bold tracking-widest whitespace-nowrap text-gray-400 uppercase">
                  Sobre o Estado
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg">
                {collection.coverUrl && (
                  <div className="w-full border-b border-gray-100 bg-gray-50 flex items-center justify-center p-5 sm:p-6">
                    <Image
                      src={collection.coverUrl}
                      alt={`Bandeira de ${collection.title}`}
                      width={800}
                      height={533}
                      className="h-auto max-h-56 w-auto object-contain"
                      sizes="(max-width: 1024px) 100vw, 420px"
                    />
                  </div>
                )}

                <div className="p-5 sm:p-6 min-w-0">
                  <h3 className="mb-4 font-serif text-xl sm:text-2xl font-bold text-gray-900 break-words [overflow-wrap:anywhere]">
                    {collection.title}
                  </h3>

                  {(section.description || collection.description) && (
                    <div
                      className="prose prose-sm max-w-none leading-relaxed text-gray-600 break-words [overflow-wrap:anywhere] [&_a]:[overflow-wrap:anywhere] [&_img]:max-w-full [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&>h1]:font-serif [&>h2]:font-serif [&>p]:mb-4 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-gray-600"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeRichHtml(section.description || collection.description),
                      }}
                    />
                  )}

                  {governorsWithRoles.length > 0 && (
                    <div className="mt-6 flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3">
                      <Building2 size={16} className="shrink-0 text-[#E7000B]" />
                      <div>
                        <p className="text-xs font-bold tracking-wide text-gray-900 uppercase">
                          {governorsWithRoles.length}{' '}
                          {governorsWithRoles.length === 1 ? 'Governador' : 'Governadores'}
                          {governorSuffix ? ` ${governorSuffix}` : ''}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Historical Items Section */}
        {publishedItems && publishedItems.length > 0 && (
          <div className="mt-16 border-t border-gray-100 pt-10">
            <div className="mb-8 flex items-center gap-4">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full w-[100px] bg-[#E7000B]"></div>
              </div>
              <span className="text-sm font-bold tracking-widest whitespace-nowrap text-gray-400 uppercase">
                Acervo Histórico ({publishedItems.length})
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {publishedItems.map(({ item }) => {
                const coverUrl = getItemCoverUrl(item);

                return (
                  <ItemCard
                    key={item.id}
                    slug={item.slug}
                    title={item.title}
                    description={item.description}
                    type={item.type}
                    files={item.files}
                    dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
                    coverUrl={coverUrl}
                    href={`/item/${item.slug}?c=${collection.slug}&g=${groupSlug}`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
