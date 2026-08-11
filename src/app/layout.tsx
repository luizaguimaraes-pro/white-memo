import type { Metadata, Viewport } from 'next';
import { config, theme, skin } from '@config/index';
import './globals.css';

const { institution, brand, typography } = config;

export const metadata: Metadata = {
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

export const viewport: Viewport = {
  // A cor da barra do navegador também é superfície de marca. Quando o cliente
  // fixa a aparência, ela não pode variar com a preferência do sistema.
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const appearance = config.appearance ?? 'light';

  return (
    <html
      lang={institution.locale}
      data-skin={config.skin}
      /*
        `data-theme` fixa a decisão do cliente. Sem ele, o CSS cai na consulta
        `prefers-color-scheme` e um visitante com o sistema em modo escuro vê a
        identidade invertida — mesmo quando a instituição aprovou a versão clara.
      */
      data-theme={appearance === 'system' ? undefined : appearance}
      /*
        `color-scheme` é o que informa o próprio navegador: sem isso, campos de
        formulário, barra de rolagem e menus nativos continuam escuros por cima
        de uma página clara.
      */
      style={{ colorScheme: appearance === 'system' ? 'light dark' : appearance }}
    >
      <head>
        {/*
          Os tokens do cliente entram como bloco inline no <head>: chegam antes
          da primeira pintura, então não existe flash de tema padrão.
        */}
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
      {/*
        O layout raiz cuida apenas do documento e do tema. Cabeçalho e rodapé
        pertencem ao grupo `(publico)`: a área de curadoria tem navegação
        própria e não deve herdar a do acervo.
      */}
      <body className="flex min-h-screen flex-col">{children}</body>
    </html>
  );
}
