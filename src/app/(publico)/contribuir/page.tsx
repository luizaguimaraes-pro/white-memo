import type { Metadata } from 'next';
import { HiSparkles, HiDocumentCheck, HiArchiveBox } from 'react-icons/hi2';
import { getTenantConfig } from '@/lib/brand/tenant';
import { getCurrentUser } from '@/lib/auth';
import { GeneralContributionForm } from '@/components/public/general-contribution-form';
import { DEFAULT_INDEXABLE_ROBOTS, resolvePublicBaseUrl } from '@/lib/seo/url';

export async function generateMetadata(): Promise<Metadata> {
  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const canonicalUrl = `${baseUrl}/contribuir`;

  return {
    title: `Contribuir com o Acervo | ${config.institution.name}`,
    description: `Envie seus relatos, memórias e propostas de doação de documentos para o acervo histórico do ${config.institution.name}.`,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: DEFAULT_INDEXABLE_ROBOTS,
  };
}

export const revalidate = 60;

export default async function ContribuirPage() {
  const config = await getTenantConfig();
  const user = await getCurrentUser();

  return (
    <main id="contribuir" className="container-memo py-8 sm:py-10 md:py-16 scroll-mt-24">
      {/* Cabeçalho */}
      <div className="max-w-3xl mb-8 sm:mb-10 md:mb-12 min-w-0">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-action/10 px-3 py-1 text-xs font-bold text-action mb-3">
          <HiSparkles className="size-3.5" aria-hidden="true" />
          Memória Coletiva
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-ink tracking-tight break-words [overflow-wrap:anywhere]">
          Contribuir com o Acervo
        </h1>
        <p className="mt-4 text-base md:text-lg text-ink-2 leading-relaxed">
          A preservação da trajetória do {config.institution.name} é um esforço contínuo e colaborativo. Se você possui registros fotográficos, documentos históricos ou memórias que ajudam a contar nossa história, compartilhe conosco.
        </p>
      </div>

      {/* Grid de Passos do Processo de Curadoria */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3 mb-8 sm:mb-12">
        <div className="rounded-card border border-line bg-surface p-4 sm:p-6 shadow-2xs">
          <div className="flex size-10 items-center justify-center rounded-xl bg-action/10 text-action mb-4">
            <span className="text-base font-bold">1</span>
          </div>
          <h2 className="text-base font-bold text-ink">1. Envie seu Relato</h2>
          <p className="mt-2 text-sm text-ink-2 leading-relaxed">
            Descreva o contexto, datas aproximadas, pessoas envolvidas ou o material que deseja doar para o acervo.
          </p>
        </div>

        <div className="rounded-card border border-line bg-surface p-4 sm:p-6 shadow-2xs">
          <div className="flex size-10 items-center justify-center rounded-xl bg-action/10 text-action mb-4">
            <HiDocumentCheck className="size-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-ink">2. Curadoria Técnica</h2>
          <p className="mt-2 text-sm text-ink-2 leading-relaxed">
            Nossa equipe de historiadores e arquivistas analisa os dados para verificação e contextualização histórica.
          </p>
        </div>

        <div className="rounded-card border border-line bg-surface p-4 sm:p-6 shadow-2xs">
          <div className="flex size-10 items-center justify-center rounded-xl bg-action/10 text-action mb-4">
            <HiArchiveBox className="size-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-ink">3. Integração ao Acervo</h2>
          <p className="mt-2 text-sm text-ink-2 leading-relaxed">
            A contribuição aprovada é indexada ao patrimônio digital com os devidos créditos de colaboração.
          </p>
        </div>
      </div>

      {/* Formulário */}
      <div className="max-w-3xl">
        <GeneralContributionForm userId={user?.id} />
      </div>
    </main>
  );
}
