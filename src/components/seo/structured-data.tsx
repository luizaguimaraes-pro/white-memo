import type { MemoriaConfig } from '@/lib/brand/contract';

/**
 * Componente de Dados Estruturados Schema.org (JSON-LD).
 *
 * Fornece metadados semânticos para indexadores de busca (Google, Bing, Yahoo),
 * assistentes de IA (Google Search Generative Experience, ChatGPT, Perplexity)
 * e diretórios internacionais de arquivos, bibliotecas e museus (GLAM / Dublin Core / OAI-PMH).
 * Totalmente agnóstico e derivado dinamicamente das configurações do tenant (White Label).
 */
export function StructuredData({
  config,
  baseUrl: explicitBaseUrl,
}: {
  config: MemoriaConfig;
  baseUrl?: string;
}) {
  const { institution, brand, contact } = config;

  const baseUrl = explicitBaseUrl
    ? explicitBaseUrl.replace(/\/$/, '')
    : institution.url?.startsWith('http')
      ? institution.url.replace(/\/$/, '')
      : '';

  const logoUrl = brand.logo?.header?.src
    ? brand.logo.header.src.startsWith('http')
      ? brand.logo.header.src
      : baseUrl
      ? `${baseUrl}${brand.logo.header.src.startsWith('/') ? '' : '/'}${brand.logo.header.src}`
      : brand.logo.header.src
    : baseUrl
    ? `${baseUrl}/favicon.png`
    : '/favicon.png';

  const sameAsLinks = (contact?.social?.map((s) => s.href) || []).filter(Boolean);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['ArchiveOrganization', 'EducationalOrganization', 'GovernmentOrganization'],
        '@id': baseUrl ? `${baseUrl}/#organization` : undefined,
        name: institution.name,
        alternateName: [institution.shortName, institution.legalName, institution.organization].filter(Boolean),
        legalName: institution.legalName || institution.name,
        url: baseUrl || undefined,
        logo: {
          '@type': 'ImageObject',
          url: logoUrl,
          caption: institution.name,
        },
        image: logoUrl,
        description: institution.description || institution.tagline,
        slogan: institution.tagline,
        parentOrganization: institution.organization
          ? {
              '@type': 'Organization',
              name: institution.organization,
              url: baseUrl || undefined,
            }
          : undefined,
        knowsAbout: [
          'Acervo Histórico e Documental',
          'Memória Institucional',
          'Documentos Históricos e Fotografias de Acervo',
          'Patrimônio Cultural e Histórico',
          institution.name,
          institution.organization,
        ].filter(Boolean),
        contactPoint: contact?.email
          ? {
              '@type': 'ContactPoint',
              contactType: 'Atendimento e Pesquisa do Acervo',
              email: contact.email,
              availableLanguage: ['Portuguese', 'pt-BR'],
            }
          : undefined,
        sameAs: sameAsLinks.length > 0 ? sameAsLinks : undefined,
      },
      {
        '@type': 'WebSite',
        '@id': baseUrl ? `${baseUrl}/#website` : undefined,
        url: baseUrl || undefined,
        name: institution.name,
        description: institution.description || institution.tagline,
        publisher: baseUrl
          ? {
              '@id': `${baseUrl}/#organization`,
            }
          : undefined,
        inLanguage: institution.locale || 'pt-BR',
        potentialAction: baseUrl
          ? {
              '@type': 'SearchAction',
              target: {
                '@type': 'EntryPoint',
                urlTemplate: `${baseUrl}/busca?q={search_term_string}`,
              },
              'query-input': 'required name=search_term_string',
            }
          : undefined,
      },
      {
        '@type': 'DataCatalog',
        '@id': baseUrl ? `${baseUrl}/#catalog` : undefined,
        name: `Acervo do ${institution.name}`,
        description: 'Catálogo público digital de coleções, fotografias, vídeos e documentos históricos.',
        publisher: baseUrl
          ? {
              '@id': `${baseUrl}/#organization`,
            }
          : undefined,
        inLanguage: institution.locale || 'pt-BR',
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      id="structured-data-jsonld"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
