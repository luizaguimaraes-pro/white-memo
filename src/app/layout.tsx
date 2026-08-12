import type { Metadata, Viewport } from 'next';
import { getTenantConfig, getTenantTheme, getTenantSkin } from '@/lib/brand/tenant';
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
        {children}
      </body>
    </html>
  );
}

