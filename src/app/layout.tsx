import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { getTenantConfig, getTenantTheme, getTenantSkin } from '@/lib/brand/tenant';
import { Providers } from '@/components/providers';
import { SkipToContent } from '@/components/accessibility/SkipToContent';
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
    const headerList = await headers();
    const host = headerList.get('x-forwarded-host') || headerList.get('host');
    const proto = headerList.get('x-forwarded-proto') || 'https';
    if (host) {
      try {
        siteUrl = new URL(`${proto}://${host}`);
      } catch (_) {}
    }
  }

  const ogImage = brand.logo?.header?.src || brand.logo?.mark?.src || '/favicon.png';
  const ogImageUrl = ogImage.startsWith('http')
    ? ogImage
    : siteUrl
    ? `${siteUrl.origin}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`
    : ogImage;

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
    authors: siteUrl ? [{ name: institution.organization || institution.name, url: siteUrl.toString() }] : [{ name: institution.organization || institution.name }],
    creator: institution.name,
    publisher: institution.organization || institution.name,
    metadataBase: siteUrl ?? null,
    alternates: {
      canonical: siteUrl ? siteUrl.toString() : '/',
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
      url: siteUrl ? siteUrl.toString() : '/',
      siteName: institution.name,
      locale: institution.locale || 'pt_BR',
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: institution.name,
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
    other: {
      'DC.title': institution.name,
      'DC.creator': institution.organization || institution.name,
      'DC.description': description,
      'DC.publisher': institution.organization || institution.name,
      'DC.type': 'Collection',
      'DC.format': 'text/html',
      'DC.language': institution.locale || 'pt-BR',
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const config = await getTenantConfig();
  const theme = await getTenantTheme();

  return {
    width: 'device-width',
    initialScale: 1,
    themeColor:
      (config.appearance ?? 'light') === 'system'
        ? [
            { media: '(prefers-color-scheme: light)', color: theme.brandScale[600] },
            { media: '(prefers-color-scheme: dark)', color: theme.neutralScale[950] },
          ]
        : config.appearance === 'dark'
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

  return (
    <html
      lang={institution.locale}
      data-skin={config.skin}
      data-theme={appearance === 'system' ? undefined : appearance}
      style={{ colorScheme: appearance === 'system' ? 'light dark' : appearance }}
      suppressHydrationWarning
    >
      <head>
        <style id="tenant-theme" dangerouslySetInnerHTML={{ __html: theme.cssVars }} />
        <style
          dangerouslySetInnerHTML={{
            __html: `:root { --skin-prose-width: ${skin.layout.proseWidth}ch; }`,
          }}
        />
        {typography.stylesheet && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
            <link rel="stylesheet" href={typography.stylesheet} />
          </>
        )}
        {/* Metadados Estruturados Schema.org JSON-LD para indexadores e buscadores de IA */}
        <StructuredData config={config} />
        {/* Anti-FOUC: reflete preferências de acessibilidade antes do primeiro paint */}
        <script
          id="anti-fouc"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=document.cookie.split('; ').find(function(r){return r.startsWith('a11y_prefs=');});if(!m)return;var p=JSON.parse(decodeURIComponent(m.slice(11)));var r=document.documentElement;if(p.highContrast)r.setAttribute('data-high-contrast','true');if(p.reduceMotion)r.setAttribute('data-reduce-motion','true');if(p.enhancedFocus)r.setAttribute('data-enhanced-focus','true');if(p.dyslexiaFont)r.setAttribute('data-dyslexia-font','true');if(p.textSpacing)r.setAttribute('data-text-spacing','true');if(p.underlineLinks)r.setAttribute('data-underline-links','true');if(typeof p.fontScale==='number')r.style.setProperty('--a11y-font-scale',String(p.fontScale));}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col" suppressHydrationWarning>

        {/* Skip link — deve ser o primeiro elemento focável da página */}
        <SkipToContent />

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
