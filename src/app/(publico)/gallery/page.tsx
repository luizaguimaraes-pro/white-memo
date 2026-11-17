import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { HiArrowRight } from 'react-icons/hi2';
import { getTenantConfig } from '@/lib/brand/tenant';
import { getPortalCustomConfig, type GalleryCardConfig } from '@/lib/brand/portal-config';
import { DEFAULT_INDEXABLE_ROBOTS, resolvePublicBaseUrl } from '@/lib/seo/url';

const NOISE_BG =
  "url(\"data:image/svg+xml,%3Csvg width='600' height='600' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

export async function generateMetadata(): Promise<Metadata> {
  const [tenantConfig, portalConfig] = await Promise.all([
    getTenantConfig(),
    getPortalCustomConfig(),
  ]);
  const baseUrl = await resolvePublicBaseUrl(tenantConfig.institution.url);
  const canonicalUrl = `${baseUrl}/gallery`;

  return {
    title:
      portalConfig.gallery?.pageTitle ||
      `Galeria de Presidentes | ${tenantConfig.institution.shortName || tenantConfig.institution.name}`,
    description:
      portalConfig.gallery?.pageDescription ||
      'Acervo cronológico dedicado à memória das lideranças institucionais.',
    alternates: { canonical: canonicalUrl },
    robots: DEFAULT_INDEXABLE_ROBOTS,
  };
}

export default async function GallerySelectionPage() {
  const [tenantConfig, portalConfig] = await Promise.all([
    getTenantConfig(),
    getPortalCustomConfig(),
  ]);

  const heroTitle = portalConfig.gallery?.heroTitle || 'Galeria de Presidentes';
  const heroWatermarkUrl =
    portalConfig.gallery?.heroWatermarkUrl || '/brasao-institucional.svg';
  const heroParagraphs =
    portalConfig.gallery?.heroParagraphs && portalConfig.gallery.heroParagraphs.length > 0
      ? portalConfig.gallery.heroParagraphs
      : [
          `Um acervo cronológico dedicado à memória das lideranças que marcaram a trajetória de ${tenantConfig.institution.name}.`,
          'Explore biografias, mandatos e contribuições históricas.',
        ];

  const defaultCards: GalleryCardConfig[] = [
    {
      href: '/g/galeria-de-presidentes',
      badge: 'Institucional',
      headingLines: ['Galeria', 'Institucional'],
      description: 'Conheça a trajetória dos líderes que presidiram a instituição ao longo de sua história.',
      ctaLabel: 'Ver Presidentes',
      watermarkUrl: '/brasao-institucional.svg',
      theme: 'secondary',
    },
  ];

  const cards =
    portalConfig.gallery?.cards && portalConfig.gallery.cards.length > 0
      ? portalConfig.gallery.cards
      : defaultCards;

  return (
    <div className="flex min-h-[75vh] flex-col font-sans">
      {/* ── Hero Section ─────────────────────────────────── */}
      <section
        className="relative overflow-hidden"
        style={{
          background: 'linear-gradient(160deg, #F2E4C8 0%, #EBD5A8 40%, #E0BE7A 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: NOISE_BG,
            backgroundSize: '300px 300px',
          }}
        />

        <div className="pointer-events-none absolute right-0 top-0 hidden h-full w-[45%] items-center justify-end lg:flex">
          <Image
            src={heroWatermarkUrl}
            alt=""
            aria-hidden="true"
            width={320}
            height={320}
            className="absolute right-12 top-1/2 h-64 w-64 -translate-y-1/2 object-contain opacity-[0.35] xl:h-80 xl:w-80"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 md:py-24 lg:py-28">
          <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-[#2B2320] sm:text-5xl md:text-6xl lg:text-7xl break-words [overflow-wrap:anywhere]">
            {heroTitle}
          </h1>

          <div className="mt-4 h-1 w-16 md:mt-6 md:w-20 rounded-full bg-[#A11E1E]" />

          <div className="mt-6 sm:mt-8 max-w-2xl space-y-4 text-sm sm:text-base leading-relaxed text-[#2B2320]/80 md:text-lg break-words">
            {heroParagraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      {/* ── Cards Grid ───────────────────────────────── */}
      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-10 sm:py-12 md:py-16">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
          {cards.map((card) => {
            const isPrimary = card.theme === 'primary';
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-2xl p-6 shadow-lg transition-all duration-500 hover:shadow-2xl md:p-8 hover:-translate-y-1"
                style={{
                  background: isPrimary
                    ? 'linear-gradient(160deg, #BA2222 0%, #A11E1E 50%, #701414 100%)'
                    : 'linear-gradient(160deg, #F2E4C8 0%, #EBD5A8 40%, #E0BE7A 100%)',
                }}
              >
                {isPrimary && (
                  <div
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                      backgroundImage: NOISE_BG,
                      backgroundSize: '300px 300px',
                    }}
                  />
                )}

                <Image
                  src={card.watermarkUrl}
                  alt=""
                  aria-hidden="true"
                  width={220}
                  height={220}
                  className={`pointer-events-none absolute right-4 sm:right-6 top-1/2 h-28 w-28 sm:h-36 sm:w-36 -translate-y-1/2 object-contain transition-transform duration-700 group-hover:scale-110 md:right-8 md:h-44 md:w-44 ${
                    isPrimary ? 'brightness-0 invert opacity-25 sm:opacity-50' : 'opacity-25 sm:opacity-80'
                  }`}
                />

                <div className="relative z-10 max-w-full sm:max-w-[65%] min-w-0">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-widest backdrop-blur-sm ${
                      isPrimary
                        ? 'bg-white/15 text-white/90'
                        : 'bg-[#C89B3C]/20 text-[#2B2320]/80'
                    }`}
                  >
                    <span
                      className={`inline-block h-1.5 w-1.5 rounded-full ${
                        isPrimary ? 'bg-white/60' : 'bg-[#C89B3C]'
                      }`}
                    />
                    {card.badge}
                  </span>

                  <h2
                    className={`mt-5 sm:mt-6 font-serif text-2xl sm:text-3xl font-bold leading-tight md:text-4xl break-words [overflow-wrap:anywhere] ${
                      isPrimary ? 'text-white' : 'text-[#2B2320]'
                    }`}
                  >
                    {card.headingLines[0]}
                    <br />
                    {card.headingLines[1]}
                  </h2>

                  <p
                    className={`mt-4 max-w-xs text-sm leading-relaxed md:text-base ${
                      isPrimary ? 'text-white/75' : 'text-[#2B2320]/65'
                    }`}
                  >
                    {card.description}
                  </p>
                </div>

                <div className="relative z-10 mt-8">
                  <span
                    className={`inline-flex items-center gap-3 rounded-lg px-6 py-3 text-xs font-bold uppercase tracking-wider transition-all duration-300 ${
                      isPrimary
                        ? 'bg-white text-[#A11E1E] shadow-md group-hover:shadow-lg'
                        : 'border-2 border-[#C89B3C] text-[#2B2320] group-hover:bg-[#C89B3C]/10'
                    }`}
                  >
                    {card.ctaLabel}
                    <HiArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
