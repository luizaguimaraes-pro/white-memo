import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { getTenantConfig, getTenantTheme, getTenantSkin } from '@/lib/brand/tenant';
import { Providers } from '@/components/providers';
import { SkipToContent } from '@/components/accessibility/SkipToContent';
import { AccessibilityWidget } from '@/components/accessibility/AccessibilityWidget';
import { RouteChangeFocusManager } from '@/components/accessibility/RouteChangeFocusManager';
import './globals.css';

/**
 * Metadata e viewport são gerados dinamicamente porque agora vêm do banco.
 */
export async function generateMetadata(): Promise<Metadata> {
  const config = await getTenantConfig();
  const { institution, brand } = config;

  return {
    title: {
      default: `${institution.name} — ${institution.organization}`,
      template: `%s | ${institution.shortName}`,
    },
    description: institution.description,
    applicationName: institution.name,
    metadataBase: new URL(institution.url),
    openGraph: {
      title: institution.name,
      description: institution.description,
      siteName: institution.name,
      locale: institution.locale,
      type: 'website',
    },
    icons: brand.favicon ? { icon: brand.favicon } : undefined,
  };
}

export async function generateViewport(): Promise<Viewport> {
  const config = await getTenantConfig();
  const theme = await getTenantTheme();

  return {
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

/**
 * Anti-FOUC: lê o cookie `a11y_prefs` e aplica os data-attributes no <html>
 * ANTES do primeiro paint, evitando flash de conteúdo sem acessibilidade.
 * Roda de forma síncrona e bloqueante (~350 bytes) — trade-off aceitável.
 */
const FOUC_PREVENTION_SCRIPT = `
(function() {
  try {
    var match = document.cookie.split('; ').find(function(r){ return r.startsWith('a11y_prefs='); });
    if (!match) return;
    var prefs = JSON.parse(decodeURIComponent(match.slice('a11y_prefs='.length)));
    var root = document.documentElement;
    if (prefs.highContrast)   root.setAttribute('data-high-contrast',   'true');
    if (prefs.reduceMotion)   root.setAttribute('data-reduce-motion',   'true');
    if (prefs.enhancedFocus)  root.setAttribute('data-enhanced-focus',  'true');
    if (prefs.dyslexiaFont)   root.setAttribute('data-dyslexia-font',   'true');
    if (prefs.textSpacing)    root.setAttribute('data-text-spacing',    'true');
    if (prefs.underlineLinks) root.setAttribute('data-underline-links', 'true');
    if (typeof prefs.fontScale === 'number') {
      root.style.setProperty('--a11y-font-scale', String(prefs.fontScale));
    }
  } catch(e) {}
})();
`.trim();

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
      </head>
      <body className="flex min-h-screen flex-col" suppressHydrationWarning>
        {/* Anti-FOUC: reflete preferências de acessibilidade antes do primeiro paint */}
        <Script
          id="anti-fouc"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: FOUC_PREVENTION_SCRIPT }}
        />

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
