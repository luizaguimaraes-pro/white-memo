import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublishStatus } from '@/generated/prisma';
import { prisma } from '@/lib/db';
import { getPageBySlug } from '@/lib/pages';
import { PageSections } from '@/components/home/home-sections';
import { acervoRepository } from '@/lib/home/repository';
import type { PageSection } from '@/lib/brand/contract';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { getTenantVocabulary, getTenantConfig } from '@/lib/brand/tenant';
import { Breadcrumbs } from '@/components/acervo';
import { resolvePageBreadcrumbs } from '@/lib/acervo/breadcrumbs';
import { LuFilePenLine as FileEdit } from 'react-icons/lu';
import { DEFAULT_INDEXABLE_ROBOTS, resolvePublicBaseUrl, toAbsoluteUrl } from '@/lib/seo/url';
import { resolveHomeVideoIndexing } from '@/lib/seo/home-videos';
import { HomeVideosStructuredData } from '@/components/seo';

export const revalidate = 60;

interface PageProps {
  readonly params: Promise<{ readonly slug: string }>;
  readonly searchParams?: Promise<{
    readonly g?: string;
    readonly c?: string;
    readonly p?: string;
    readonly from?: string;
    readonly q?: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  if (!page) return {};

  const isPublished = page.status === PublishStatus.PUBLICADO;
  if (!isPublished) {
    const user = await getCurrentUser();
    if (!user || !can(user, CAN_EDIT)) return {};
  }

  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const canonicalUrl = `${baseUrl}/${encodeURIComponent(page.slug)}`;

  const titlePrefix = isPublished ? '' : '[Rascunho] ';
  const pageTitle = `${titlePrefix}${page.title}`;
  const coverAbsolute = page.coverUrl ? toAbsoluteUrl(page.coverUrl, baseUrl) : undefined;

  return {
    title: pageTitle,
    description: page.description ?? undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: isPublished
      ? DEFAULT_INDEXABLE_ROBOTS
      : {
          index: false,
          follow: false,
        },
    openGraph: {
      title: pageTitle,
      description: page.description ?? undefined,
      url: canonicalUrl,
      images: coverAbsolute ? [{ url: coverAbsolute, alt: page.title }] : undefined,
      type: 'website',
      siteName: config.institution.name,
      locale: config.institution.locale ? config.institution.locale.replace('-', '_') : 'pt_BR',
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: page.description ?? undefined,
      images: coverAbsolute ? [coverAbsolute] : undefined,
    },
    other: {
      'DC.title': page.title,
      'DC.description': page.description ?? page.title,
      'DC.identifier': canonicalUrl,
      'DC.type': 'WebPage',
    },
  };
}

/**
 * Rota pública para páginas personalizáveis montadas pela curadoria.
 * Permite que curadores autenticados pré-visualizem páginas em modo RASCUNHO.
 * Renderiza a trilha de navegação (breadcrumb) contextual caso hideSiteChrome seja falso.
 */
export default async function PublicCustomPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const sParams = searchParams ? await searchParams : {};
  const page = await getPageBySlug(slug);

  if (!page) {
    notFound();
  }

  const isPublished = page.status === PublishStatus.PUBLICADO;
  let canPreviewDraft = false;

  if (!isPublished) {
    const user = await getCurrentUser();
    canPreviewDraft = Boolean(user && can(user, CAN_EDIT));
    if (!canPreviewDraft) {
      notFound();
    }
  }

  const sections = (Array.isArray(page.sections) ? page.sections : []) as unknown as PageSection[];

  let trail: ReturnType<typeof resolvePageBreadcrumbs> = [];
  if (!page.hideSiteChrome) {
    const vocabulary = await getTenantVocabulary();

    const contextData: {
      group?: { readonly name: string; readonly slug: string } | null;
      collection?: {
        readonly title: string;
        readonly slug: string;
        readonly group?: { readonly name: string; readonly slug: string } | null;
      } | null;
      person?: { readonly name: string; readonly slug: string } | null;
      fromPage?: { readonly title: string; readonly slug: string } | null;
    } = {};

    if (sParams.p) {
      const person = await prisma.person.findUnique({
        where: { slug: sParams.p },
        select: { name: true, slug: true },
      });
      if (person) contextData.person = person;
    } else if (sParams.c) {
      const collection = await prisma.collection.findUnique({
        where: { slug: sParams.c },
        select: {
          title: true,
          slug: true,
          group: { select: { name: true, slug: true } },
        },
      });
      if (collection) {
        contextData.collection = collection;
        if (collection.group) {
          contextData.group = collection.group;
        } else if (sParams.g) {
          const group = await prisma.group.findUnique({
            where: { slug: sParams.g },
            select: { name: true, slug: true },
          });
          if (group) contextData.group = group;
        }
      }
    } else if (sParams.g) {
      const group = await prisma.group.findUnique({
        where: { slug: sParams.g },
        select: { name: true, slug: true },
      });
      if (group) contextData.group = group;
    } else if (sParams.from) {
      const fromPage = await getPageBySlug(sParams.from);
      if (fromPage) {
        contextData.fromPage = { title: fromPage.title, slug: fromPage.slug };
      }
    }

    trail = resolvePageBreadcrumbs({
      pageTitle: page.title,
      searchParams: sParams,
      contextData,
      vocabulary,
    });
  }

  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const { hrefMap: videoHrefs, videos: indexedVideos } = isPublished
    ? await resolveHomeVideoIndexing(sections, baseUrl, `/${encodeURIComponent(page.slug)}`)
    : { hrefMap: {}, videos: [] };

  return (
    <>
      {indexedVideos.length > 0 && (
        <HomeVideosStructuredData
          videos={indexedVideos}
          baseUrl={baseUrl}
          institutionName={config.institution.name}
        />
      )}
      {!isPublished && (
        <aside
          role="status"
          aria-label="Aviso de pré-visualização de página em rascunho"
          className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 shadow-sm backdrop-blur-md dark:border-amber-700/60 dark:bg-amber-950/80 dark:text-amber-200"
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="rounded-md bg-amber-200/80 px-2 py-0.5 font-bold uppercase tracking-wider text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
              Pré-visualização
            </span>
            <span className="font-medium">
              Esta página está em modo <strong>Rascunho</strong> e visível apenas para a equipe de curadoria.
            </span>
          </div>
          <Link
            href={`/admin/paginas/${page.id}`}
            className="flex items-center gap-1.5 rounded-md bg-amber-200/60 px-2.5 py-1 font-semibold text-amber-950 transition-colors hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-100 dark:hover:bg-amber-900/80 shrink-0"
          >
            <FileEdit size={13} />
            Editar ou Publicar
          </Link>
        </aside>
      )}
      {!page.hideSiteChrome && trail.length > 0 && (
        <div className="container-memo pt-6 pb-2 sm:pt-8 sm:pb-3">
          <Breadcrumbs trail={trail} className="mb-0" />
        </div>
      )}
      <PageSections sections={sections} repo={acervoRepository} isDraft={!isPublished} videoHrefs={videoHrefs} />
    </>
  );
}

