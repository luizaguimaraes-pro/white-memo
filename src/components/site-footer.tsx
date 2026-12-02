import Link from 'next/link';
import Image from 'next/image';
import {
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
  FaYoutube,
  FaSoundcloud,
  FaFlickr,
} from 'react-icons/fa6';
import { getTenantConfig } from '@/lib/brand/tenant';
import { getPortalCustomConfig, type FooterColumnConfig, type SocialLinkConfig } from '@/lib/brand/portal-config';

function renderSocialIcon(platform: SocialLinkConfig['platform']) {
  switch (platform) {
    case 'facebook':
      return <FaFacebookF className="h-4 w-4" />;
    case 'instagram':
      return <FaInstagram className="h-4 w-4" />;
    case 'x':
      return <FaXTwitter className="h-4 w-4" />;
    case 'youtube':
      return <FaYoutube className="h-4 w-4" />;
    case 'soundcloud':
      return <FaSoundcloud className="h-4 w-4" />;
    case 'flickr':
      return <FaFlickr className="h-4 w-4" />;
  }
}

export async function SiteFooter() {
  const currentYear = new Date().getFullYear();
  const [tenantConfig, portalConfig] = await Promise.all([
    getTenantConfig(),
    getPortalCustomConfig(),
  ]);

  const defaultColumns: FooterColumnConfig[] = [
    {
      title: tenantConfig.institution.shortName || 'Acervo Institucional',
      links: [
        { label: 'Página Inicial', href: '/' },
        { label: 'Busca Aberta', href: '/busca' },
      ],
    },
    {
      title: 'Navegação',
      links: tenantConfig.navigation.map((item) => ({
        label: item.label,
        href: item.href,
        external: item.external,
      })),
    },
  ];

  const columns =
    portalConfig.footer?.columns && portalConfig.footer.columns.length > 0
      ? portalConfig.footer.columns
      : defaultColumns;

  const organizationName =
    portalConfig.footer?.organizationName ||
    tenantConfig.institution.organization ||
    tenantConfig.institution.name;
  const organizationUrl = portalConfig.footer?.organizationUrl || tenantConfig.institution.url || '/';
  const organizationLogoUrl =
    portalConfig.footer?.organizationLogoUrl ||
    tenantConfig.brand.logo?.headerDark?.src ||
    tenantConfig.brand.logo?.header?.src ||
    '/logo.png';
  const copyrightText =
    portalConfig.footer?.copyrightText ||
    tenantConfig.institution.legalName ||
    organizationName;
  const socialLinks = portalConfig.footer?.socialLinks || [];

  return (
    <footer className="mt-auto bg-[#E5171E] text-white">
      {/* ── 1. Colunas de Navegação Principais ── */}
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((col) => (
            <div key={col.title} className="min-w-0 space-y-4">
              <h2 className="text-[1.05rem] font-bold tracking-wider text-white uppercase break-words [overflow-wrap:anywhere]">
                {col.title}
              </h2>
              <ul className="space-y-2.5 text-sm">
                {col.links.map((link) => (
                  <li key={link.label + link.href} className="min-w-0">
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-white/90 transition-opacity hover:text-white hover:underline break-words [overflow-wrap:anywhere]"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-white/90 transition-opacity hover:text-white hover:underline break-words [overflow-wrap:anywhere]"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* ── 2. Barra Inferior Institucional (#ba0c14) ── */}
      <div className="bg-[#ba0c14] py-8">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-6 lg:flex-row">
            {/* Logotipo Rodapé */}
            <div className="flex-shrink-0">
              <a
                href={organizationUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={organizationName}
              >
                <Image
                  src={organizationLogoUrl}
                  alt={organizationName}
                  width={281}
                  height={85}
                  className="h-16 w-auto object-contain sm:h-20"
                  unoptimized
                />
              </a>
            </div>

            {/* Ícones de Redes Sociais */}
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                {socialLinks.map((social) => (
                  <a
                    key={social.platform + social.href}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#E5171E] shadow-sm transition-transform hover:scale-110 hover:bg-gray-100"
                  >
                    {renderSocialIcon(social.platform)}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Direitos Reservados */}
          <div className="mt-8 text-center text-sm font-medium text-white/90">
            © Copyright {copyrightText} {currentYear}. Todos os Direitos Reservados.
          </div>
        </div>
      </div>
    </footer>
  );
}
