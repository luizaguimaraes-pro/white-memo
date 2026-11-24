import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { LuCirclePlay as PlayCircle } from 'react-icons/lu';
import { getGroupWithCollections, getGroupWithPaginatedCollections } from '@/lib/queries';
import { Breadcrumbs, CollectionCard, EmptyState, Eyebrow, GroupCard, ItemCard } from '@/components/acervo';
import { BulkDownloadButton } from '@/components/acervo/bulk-download-button';
import { PersonCard } from '@/components/acervo/person-card';
import { Pagination } from '@/components/acervo/pagination';
import { PageSections } from '@/components/home/home-sections';
import { acervoRepository } from '@/lib/home/repository';
import type { PageSection } from '@/lib/brand/contract';
import { CollectionSearchInput } from '@/app/(publico)/c/[slug]/collection-search';
import { formatItemDate, isImageMedia, getItemCoverUrl } from '@/lib/acervo';
import { stripHtml } from '@/lib/utils/strings';
import { prisma } from '@/lib/db';
import { PublishStatus } from '@/generated/prisma';
import { getPortalCustomConfig, type GalleryGroupConfig } from '@/lib/brand/portal-config';
import { getTenantConfig } from '@/lib/brand/tenant';
import {
  DEFAULT_INDEXABLE_ROBOTS,
  NOINDEX_FOLLOW_ROBOTS,
  resolvePublicBaseUrl,
  toAbsoluteUrl,
} from '@/lib/seo/url';
import { resolveHomeVideoIndexing } from '@/lib/seo/home-videos';
import { HomeVideosStructuredData } from '@/components/seo';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ pagina?: string; q?: string }>;
};

function findGalleryGroup(
  slug: string,
  groups?: Record<string, GalleryGroupConfig>,
): { canonicalSlug: string; config: GalleryGroupConfig } | null {
  if (!groups) return null;
  if (groups[slug]) return { canonicalSlug: slug, config: groups[slug] };
  for (const [canonicalSlug, cfg] of Object.entries(groups)) {
    if (cfg.aliases?.includes(slug)) {
      return { canonicalSlug, config: cfg };
    }
  }
  return null;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, sParams, config, portalConfig] = await Promise.all([
    params,
    searchParams,
    getTenantConfig(),
    getPortalCustomConfig(),
  ]);
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const hasSearchQuery = Boolean(sParams.q?.trim());

  if (slug === 'personalidades') {
    return {
      title: 'Personalidades',
      alternates: { canonical: `${baseUrl}/personalidades` },
      robots: DEFAULT_INDEXABLE_ROBOTS,
    };
  }

  const galleryMatch = findGalleryGroup(slug, portalConfig.gallery?.groups);
  if (galleryMatch) {
    const canonicalUrl = `${baseUrl}/g/${encodeURIComponent(galleryMatch.canonicalSlug)}`;
    return {
      title: galleryMatch.config.title,
      description: galleryMatch.config.description,
      alternates: { canonical: canonicalUrl },
      robots: DEFAULT_INDEXABLE_ROBOTS,
      openGraph: {
        title: galleryMatch.config.title,
        description: galleryMatch.config.description,
        url: canonicalUrl,
        type: 'website',
        siteName: config.institution.name,
      },
    };
  }

  const group = await getGroupWithCollections(slug);
  if (!group) return {};
  const cleanDesc = stripHtml(group.description);
  const canonicalUrl = `${baseUrl}/g/${encodeURIComponent(group.slug)}`;
  const coverAbsolute = group.coverUrl ? toAbsoluteUrl(group.coverUrl, baseUrl) : undefined;

  return {
    title: group.name,
    description: cleanDesc || undefined,
    alternates: { canonical: canonicalUrl },
    robots: hasSearchQuery ? NOINDEX_FOLLOW_ROBOTS : DEFAULT_INDEXABLE_ROBOTS,
    openGraph: {
      title: group.name,
      description: cleanDesc || undefined,
      url: canonicalUrl,
      images: coverAbsolute ? [{ url: coverAbsolute, alt: group.name }] : undefined,
      type: 'website',
      siteName: config.institution.name,
    },
    twitter: {
      card: 'summary_large_image',
      title: group.name,
      description: cleanDesc || undefined,
      images: coverAbsolute ? [coverAbsolute] : undefined,
    },
  };
}

export default async function GroupPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sParams = await searchParams;

  if (slug === 'personalidades') {
    redirect('/personalidades');
  }

  const portalConfig = await getPortalCustomConfig();
  const statesGroupSlug = portalConfig.states?.groupSlug;
  const statesRouteBase = portalConfig.states?.routeBase || '/estados';

  if (statesGroupSlug && slug === statesGroupSlug) {
    redirect(statesRouteBase);
  }

  const galleryMatch = findGalleryGroup(slug, portalConfig.gallery?.groups);
  if (galleryMatch) {
    if (slug !== galleryMatch.canonicalSlug) {
      redirect(`/g/${galleryMatch.canonicalSlug}`);
    }

    const galleryCfg = galleryMatch.config;
    const group = await prisma.group.findUnique({
      where: { slug },
      include: { parent: true },
    });

    if (!group) notFound();

    const expectedSlugs = galleryCfg.members.map((p) => p.slug);
    const dbPersons = await prisma.person.findMany({
      where: {
        slug: { in: expectedSlugs },
        status: PublishStatus.PUBLICADO,
      },
      include: {
        roles: {
          orderBy: { position: 'asc' },
        },
        _count: {
          select: { items: true },
        },
      },
    });

    const includeKw = galleryCfg.roleIncludeKeywords || [];
    const excludeKw = galleryCfg.roleExcludeKeywords || [];

    const orderedPersons = galleryCfg.members
      .map((item) => {
        const found = dbPersons.find((p) => p.slug === item.slug);
        if (!found) return null;

        if (includeKw.length > 0) {
          let matchedRoles = found.roles.filter((r) => {
            const lower = r.title.toLowerCase();
            return includeKw.some((kw) => lower.includes(kw));
          });

          if (matchedRoles.length === 0) {
            matchedRoles = [
              {
                id: `role-${galleryCfg.slug}-${found.id}`,
                personId: found.id,
                title: galleryCfg.roleSuffix ? `${item.role} — ${galleryCfg.roleSuffix}` : item.role,
                period: item.period,
                color: galleryCfg.roleColor,
                position: 0,
                createdAt: new Date(),
              },
            ];
          } else {
            matchedRoles = matchedRoles.map((r) => ({
              ...r,
              title:
                galleryCfg.roleSuffix && !r.title.includes(galleryCfg.roleSuffix)
                  ? `${r.title} — ${galleryCfg.roleSuffix}`
                  : r.title,
              color: galleryCfg.roleColor,
            }));

            if (matchedRoles.length > 1) {
              matchedRoles.sort((a, b) => {
                const pA = a.period || '';
                const pB = b.period || '';
                if (pA.includes('presente') || pA.includes('2025')) return -1;
                if (pB.includes('presente') || pB.includes('2025')) return 1;
                return pB.localeCompare(pA);
              });
            }
          }

          return {
            ...found,
            name: found.name.trim(),
            roles: matchedRoles,
          };
        }

        const matchedRole = found.roles.find((r) => {
          const lower = r.title.toLowerCase();
          const notExcluded = excludeKw.every((kw) => !lower.includes(kw));
          return (
            (lower.includes('presidente') && notExcluded) ||
            (r.period && r.period.toLowerCase().includes(item.period.toLowerCase()))
          );
        });

        const targetRole = matchedRole
          ? {
              ...matchedRole,
              title:
                galleryCfg.roleSuffix && !matchedRole.title.includes(galleryCfg.roleSuffix)
                  ? `${matchedRole.title} — ${galleryCfg.roleSuffix}`
                  : matchedRole.title,
              period: matchedRole.period || item.period,
              color: matchedRole.color || galleryCfg.roleColor,
            }
          : {
              id: `role-${found.id}`,
              title: galleryCfg.roleSuffix ? `${item.role} — ${galleryCfg.roleSuffix}` : item.role,
              period: item.period,
              color: galleryCfg.roleColor,
            };

        return {
          ...found,
          roles: [targetRole],
        };
      })
      .filter(Boolean) as typeof dbPersons;

    const breadcrumbTrail = [
      { label: 'Início', href: '/', kind: 'home' as const },
      { label: 'Galeria de Presidentes', href: '/gallery', kind: 'group' as const },
      { label: galleryCfg.breadcrumbLabel, kind: 'group' as const },
    ];

    return (
      <div className="container-memo max-w-7xl py-8 sm:py-12">
        <Breadcrumbs trail={breadcrumbTrail} />

        <header className="mb-8 sm:mb-12 max-w-4xl mx-auto flex flex-col items-center text-center min-w-0">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-gray-800 shadow-sm">
            <span
              className="size-2 rounded-full animate-pulse"
              style={{ backgroundColor: galleryCfg.badgeColor }}
            />
            Galeria Histórica Oficial
          </div>
          <h1 className="mt-2 text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-center text-balance font-serif break-words [overflow-wrap:anywhere]">
            {galleryCfg.headingLines[0]}
            <br />
            {galleryCfg.headingLines[1]}
          </h1>
        </header>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {orderedPersons.map((person) => (
            <PersonCard
              key={person.id}
              person={person}
              cardStyle="card"
              rolesDisplay={includeKw.length > 0 ? 'all' : undefined}
              descriptionLines={3}
            />
          ))}
        </div>
      </div>
    );
  }

  const query = sParams.q?.trim() ?? '';
  const page = Math.max(1, Number(sParams.pagina) || 1);
  const perPage = 24;

  const result = await getGroupWithPaginatedCollections(slug, { page, perPage, query });

  if (!result) notFound();

  const { group, children, collections, directItems, total, pages } = result;
  const downloadableCollections = [
    ...collections.map((c: any) => ({
      id: c.id,
      title: c.title,
      coverUrl: c.coverUrl,
      items: (c.items || []).map(({ item }: any) => ({
        id: item.id,
        title: item.title,
        type: item.type,
        coverUrl: getItemCoverUrl(item),
        files: (item.files || []).map((f: any, idx: number) => ({
          id: f.id || `${item.id}-${idx}`,
          url: f.url,
          fileName: f.fileName || `${item.title}-${idx + 1}`,
          originalName: f.originalName,
          thumbnailUrl: f.thumbnailUrl,
          caption: f.caption,
          mimeType: f.mimeType,
        })),
      })),
    })),
    ...(directItems.length > 0
      ? [
          {
            id: `direct-${group.id}`,
            title: `${group.name} (Itens avulsos)`,
            coverUrl: null,
            items: directItems.map((item: any) => ({
              id: item.id,
              title: item.title,
              type: item.type,
              coverUrl: getItemCoverUrl(item),
              files: (item.files || []).map((f: any, idx: number) => ({
                id: f.id || `${item.id}-${idx}`,
                url: f.url,
                fileName: f.fileName || `${item.title}-${idx + 1}`,
                originalName: f.originalName,
                thumbnailUrl: f.thumbnailUrl,
                caption: f.caption,
                mimeType: f.mimeType,
              })),
            })),
          },
        ]
      : []),
  ];

  type CardItem =
    | { kind: 'group'; key: string; position: number; data: (typeof children)[number] }
    | { kind: 'collection'; key: string; position: number; data: (typeof collections)[number] }
    | { kind: 'item'; key: string; position: number; data: (typeof directItems)[number] };

  const allCards: CardItem[] = [
    ...children.map((child: any) => ({
      kind: 'group' as const,
      key: `group-${child.id}`,
      position: child.position ?? 0,
      data: child,
    })),
    ...collections.map((collection: any) => ({
      kind: 'collection' as const,
      key: `collection-${collection.id}`,
      position: collection.position ?? 0,
      data: collection,
    })),
    ...directItems.map((item: any) => ({
      kind: 'item' as const,
      key: `item-${item.id}`,
      position: item.position ?? 0,
      data: item,
    })),
  ];

  allCards.sort((a, b) => a.position - b.position);

  const breadcrumbTrail = [
    { label: 'Início', href: '/', kind: 'home' as const },
    ...(group.parent
      ? [{ label: group.parent.name, href: `/g/${group.parent.slug}`, kind: 'group' as const }]
      : []),
    { label: group.name, kind: 'group' as const },
  ];

  const customPage = await prisma.page.findFirst({
    where: {
      slug,
      status: PublishStatus.PUBLICADO,
    },
  });

  const customSections = (Array.isArray(customPage?.sections)
    ? customPage.sections
    : []) as unknown as PageSection[];

  if (customSections.length > 0) {
    const tenantConfig = await getTenantConfig();
    const baseUrl = await resolvePublicBaseUrl(tenantConfig.institution.url);
    const { hrefMap: videoHrefs, videos: indexedVideos } = await resolveHomeVideoIndexing(
      customSections,
      baseUrl,
      `/g/${encodeURIComponent(slug)}`,
    );
    return (
      <div className="flex min-h-screen flex-col">
        {indexedVideos.length > 0 && (
          <HomeVideosStructuredData
            videos={indexedVideos}
            baseUrl={baseUrl}
            institutionName={tenantConfig.institution.name}
          />
        )}
        {!customPage?.hideSiteChrome && (
          <div className="container-memo max-w-7xl pt-6 sm:pt-8 pb-2">
            <Breadcrumbs trail={breadcrumbTrail} className="mb-0" />
          </div>
        )}
        <PageSections sections={customSections} repo={acervoRepository} videoHrefs={videoHrefs} />
      </div>
    );
  }

  const matchedCtas = (portalConfig.groupVideoCtas || []).filter(
    (cta) =>
      group.slug === cta.matchSlugOrName ||
      group.slug?.includes(cta.matchSlugOrName) ||
      group.name?.toLowerCase().includes(cta.matchSlugOrName.toLowerCase()),
  );

  return (
    <div className="container-memo max-w-7xl py-8 sm:py-12">
      <Breadcrumbs trail={breadcrumbTrail} />

      <header className="mb-8 sm:mb-12 max-w-4xl mx-auto flex flex-col items-center text-center min-w-0">
        {group.eyebrow && <Eyebrow>{group.eyebrow}</Eyebrow>}
        <h1 className="mt-3 mb-4 sm:mb-6 text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-center text-balance break-words [overflow-wrap:anywhere]">
          {group.name}
        </h1>
        {group.description && stripHtml(group.description) && (
          <div className="w-full min-w-0 text-left">
            <p className="w-full text-left text-sm sm:text-base md:text-lg leading-relaxed text-ink-muted whitespace-pre-line break-words [overflow-wrap:anywhere]">
              {stripHtml(group.description)}
            </p>
          </div>
        )}
        {matchedCtas.map((cta) => (
          <div key={cta.href} className="mt-6 flex w-full items-center justify-center">
            <Link
              href={cta.href}
              className="flex w-fit items-center gap-2 rounded-full bg-[#E7000B] px-5 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-lg shadow-red-900/20 transition-all hover:-translate-y-0.5 hover:bg-[#c80009] hover:shadow-red-900/40"
            >
              <PlayCircle size={18} strokeWidth={2.5} />
              {cta.label}
            </Link>
          </div>
        ))}
      </header>

      {/* Barra de Busca do Agrupamento */}
      <section aria-label="Busca no agrupamento" className="mb-8 border-b border-line-subtle pb-6">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="w-full sm:w-auto sm:flex-1 sm:max-w-sm min-w-0">
            <Suspense fallback={null}>
              <CollectionSearchInput
                defaultValue={query}
                placeholder="Buscar neste agrupamento…"
                className="w-full"
              />
            </Suspense>
          </div>

          <div className="flex w-full sm:w-auto flex-wrap items-center justify-between sm:justify-end gap-2.5 sm:gap-3">
            <BulkDownloadButton
              mode="group"
              title={group.name}
              groupSlug={group.slug}
              collections={downloadableCollections}
            />
            <span className="text-xs font-medium text-ink-muted whitespace-nowrap">
              {total === 0
                ? 'Nenhum registro encontrado'
                : `${total} ${total === 1 ? 'registro disponível' : 'registros disponíveis'}`}
            </span>
          </div>
        </div>
      </section>

      {allCards.length === 0 ? (
        <EmptyState
          title="Nenhum registro encontrado"
          description={
            query
              ? `Não encontramos coleções ou documentos para "${query}".`
              : 'Os documentos deste agrupamento estão em catalogação.'
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {allCards.map((card) => {
              if (card.kind === 'group') {
                const child = card.data;
                const totalSubCount =
                  (child._count?.collections ?? 0) +
                  (child._count?.items ?? 0) +
                  (child._count?.children ?? 0);
                return (
                  <GroupCard
                    key={card.key}
                    slug={child.slug}
                    title={child.name}
                    eyebrow={child.eyebrow}
                    description={child.description}
                    coverUrl={child.coverUrl}
                    countLabel={
                      totalSubCount > 0
                        ? `${totalSubCount} ${totalSubCount === 1 ? 'registro' : 'registros'}`
                        : null
                    }
                  />
                );
              }

              if (card.kind === 'collection') {
                const collection = card.data;
                const leadFile = collection.items[0]?.item.files[0];
                const rawCover =
                  collection.coverUrl ||
                  leadFile?.thumbnailUrl ||
                  (leadFile && isImageMedia(leadFile.mimeType, leadFile.url) ? leadFile.url : null);
                return (
                  <CollectionCard
                    key={card.key}
                    slug={collection.slug}
                    title={collection.title}
                    eyebrow={collection.eyebrow}
                    description={collection.description}
                    coverUrl={rawCover}
                    itemCount={collection._count.items}
                    href={`/c/${collection.slug}?g=${slug}`}
                  />
                );
              }

              const item = card.data;
              const coverUrl = getItemCoverUrl(item);
              return (
                <ItemCard
                  key={card.key}
                  slug={item.slug}
                  title={item.title}
                  description={item.description}
                  type={item.type}
                  files={item.files}
                  dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
                  coverUrl={coverUrl}
                  href={`/item/${item.slug}?g=${slug}`}
                />
              );
            })}
          </div>

          <div className="mt-10">
            <Pagination
              page={page}
              pages={pages}
              buildHref={(p: number) => {
                const sp = new URLSearchParams();
                if (query) sp.set('q', query);
                if (p > 1) sp.set('pagina', String(p));
                const qs = sp.toString();
                return `/g/${slug}${qs ? `?${qs}` : ''}`;
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
