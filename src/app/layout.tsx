import type { Metadata, Viewport } from 'next';
import { headers, cookies } from 'next/headers';
import { getTenantConfig, getTenantTheme, getTenantSkin } from '@/lib/brand/tenant';
import { Providers } from '@/components/providers';
import { AccessibilityWidget } from '@/components/accessibility/AccessibilityWidget';
import { RouteChangeFocusManager } from '@/components/accessibility/RouteChangeFocusManager';
import { StructuredData } from '@/components/seo/structured-data';
import './globals.css';

/**
 * Metadata completo e otimizado para motores de busca (SEO/SSO), indexadores culturais e redes sociais.
 */
export async function generateMetadata(): Promise<Metadata> {
  const config = await getTenantConfig();
  const { institution, brand, contact } = config;

  let siteUrl: URL | undefined;
  if (institution.url?.startsWith('http://') || institution.url?.startsWith('https://')) {
    try {
      siteUrl = new URL(institution.url);
    } catch (_) {}
  }

  if (!siteUrl) {
    try {
      const headerList = await headers();
      const host = headerList.get('x-forwarded-host') || headerList.get('host');
      const proto = headerList.get('x-forwarded-proto') || 'https';
      if (host) {
        siteUrl = new URL(`${proto}://${host}`);
      }
    } catch (_) {}
  }

  if (!siteUrl) {
    siteUrl = new URL(process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');
  }

  const ogImage = brand.logo?.header?.src || brand.logo?.mark?.src || '/favicon.png';
  const ogImageUrl = ogImage.startsWith('http')
    ? ogImage
    : `${siteUrl.origin}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`;

  const description =
    institution.description ||
    institution.tagline ||
    'Centro de Memória digital com acervo de documentos, fotografias, vídeos e registros históricos.';

  const keywords = [
    institution.name,
    institution.shortName,
    institution.organization,
    institution.legalName,
    'Centro de Memória',
    'Acervo Histórico',
    'Memória Institucional',
    'Documentos Históricos',
    'Fotografias de Acervo',
    'Patrimônio Cultural e Histórico',
    'Arquivos Digitais',
  ].filter(Boolean) as string[];

  const twitterHandle = contact?.social?.find((s) => s.href?.includes('twitter.com') || s.href?.includes('x.com'))?.label;

  return {
    metadataBase: siteUrl,
    title: {
      default: `${institution.name} — ${institution.organization || 'Memória Institucional'}`,
      template: `%s | ${institution.shortName || institution.name}`,
    },
    description,
    keywords,
    applicationName: institution.name,
    generator: 'WhiteMemo - Sistema de Gestão de Centros de Memória',
    category: 'Cultural Heritage & Historical Archives',
    classification: 'Institucional, Cultural e Histórico',
    referrer: 'origin-when-cross-origin',
    manifest: '/manifest.webmanifest',
    authors: [{ name: institution.organization || institution.name, url: siteUrl.toString() }],
    creator: institution.name,
    publisher: institution.organization || institution.name,
    formatDetection: {
      telephone: false,
      date: false,
      address: false,
      email: false,
    },
    alternates: {
      canonical: siteUrl.toString(),
    },
    robots: {
      index: true,
      follow: true,
      nocache: false,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      title: `${institution.name} — ${institution.organization || 'Acervo Histórico'}`,
      description,
      url: siteUrl.toString(),
      siteName: institution.name,
      locale: institution.locale ? institution.locale.replace('-', '_') : 'pt_BR',
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: institution.name,
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${institution.name} — ${institution.organization || 'Acervo Histórico'}`,
      description,
      images: [ogImageUrl],
      creator: twitterHandle || institution.shortName || institution.name,
      site: twitterHandle || institution.shortName || institution.name,
    },
    icons: {
      icon: [
        { url: brand.favicon || brand.logo?.mark?.src || '/favicon.ico', sizes: 'any' },
        { url: brand.favicon || brand.logo?.mark?.src || '/icon.png', type: 'image/png' },
      ],
      apple: [
        { url: brand.favicon || brand.logo?.mark?.src || '/icon.png', sizes: '180x180', type: 'image/png' },
      ],
      shortcut: brand.favicon || brand.logo?.mark?.src || '/favicon.ico',
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: institution.shortName || institution.name,
    },
    other: {
      'DC.title': institution.name,
      'DC.creator': institution.organization || institution.name,
      'DC.subject': keywords.join(', '),
      'DC.description': description,
      'DC.publisher': institution.organization || institution.name,
      'DC.type': 'Collection',
      'DC.format': 'text/html',
      'DC.language': institution.locale || 'pt-BR',
      'DC.rights': institution.legalName || institution.organization || institution.name,
      'DC.identifier': siteUrl.toString(),
      'DC.date': new Date().getFullYear().toString(),
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const config = await getTenantConfig();
  const theme = await getTenantTheme();
  const appearance = config.appearance ?? 'light';

  return {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
    userScalable: true,
    viewportFit: 'cover',
    themeColor:
      appearance === 'system'
        ? [
            { media: '(prefers-color-scheme: light)', color: theme.brandScale[600] },
            { media: '(prefers-color-scheme: dark)', color: theme.neutralScale[950] },
          ]
        : appearance === 'dark'
          ? theme.neutralScale[950]
          : theme.brandScale[600],
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const config = await getTenantConfig();
  const theme = await getTenantTheme();
  const skin = await getTenantSkin();
  const { institution, typography } = config;
  const appearance = config.appearance ?? 'light';

  // Anti-FOUC: lê preferências de acessibilidade no SSR diretamente do cookie,
  // injetando os atributos no HTML inicial antes do primeiro paint sem depender de scripts externos.
  let a11yPrefs: {
    fontScale?: number;
    highContrast?: boolean;
    reduceMotion?: boolean;
    enhancedFocus?: boolean;
    dyslexiaFont?: boolean;
    textSpacing?: boolean;
    underlineLinks?: boolean;
  } | null = null;

  try {
    const cookieStore = await cookies();
    const a11yRaw = cookieStore.get('a11y_prefs')?.value;
    if (a11yRaw) {
      a11yPrefs = JSON.parse(decodeURIComponent(a11yRaw));
    }
  } catch (_) {}

  return (
    <html
      lang={institution.locale}
      data-skin={config.skin}
      data-theme={appearance === 'system' ? undefined : appearance}
      data-high-contrast={a11yPrefs?.highContrast ? 'true' : undefined}
      data-reduce-motion={a11yPrefs?.reduceMotion ? 'true' : undefined}
      data-enhanced-focus={a11yPrefs?.enhancedFocus ? 'true' : undefined}
      data-dyslexia-font={a11yPrefs?.dyslexiaFont ? 'true' : undefined}
      data-text-spacing={a11yPrefs?.textSpacing ? 'true' : undefined}
      data-underline-links={a11yPrefs?.underlineLinks ? 'true' : undefined}
      style={{
        colorScheme: appearance === 'system' ? 'light dark' : appearance,
        ...(a11yPrefs?.fontScale && a11yPrefs.fontScale !== 1
          ? { ['--a11y-font-scale' as string]: String(a11yPrefs.fontScale) }
          : {}),
      }}
      suppressHydrationWarning
    >
      <head>
        {/* Resource Hints para otimização de renderização e fontes */}
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* Variáveis de estilo de tema e layout do tenant */}
        <style id="tenant-theme" dangerouslySetInnerHTML={{ __html: theme.cssVars }} />
        <style
          dangerouslySetInnerHTML={{
            __html: `:root { --skin-prose-width: ${skin.layout.proseWidth}ch; }`,
          }}
        />
        {typography.stylesheet && (
          <link rel="stylesheet" href={typography.stylesheet} />
        )}

        {/* Metadados Estruturados Schema.org JSON-LD para indexadores e buscadores de IA */}
        <StructuredData config={config} />
      </head>
      <body className="flex min-h-screen flex-col" suppressHydrationWarning>

        <Providers>
          {/* Anunciador de mudança de rota para leitores de tela */}
          <RouteChangeFocusManager />

          {/* Wrapper de conteúdo — escopo do alto contraste (data-high-contrast) */}
          <div id="page-content-wrapper" className="flex min-h-screen flex-col flex-1">
            {children}
          </div>

          {/* Widget flutuante de acessibilidade — fora do wrapper para não ser afetado pelo HC */}
          <AccessibilityWidget />
        </Providers>
      </body>
    </html>
  );
}
