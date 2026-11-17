import type { Metadata } from 'next';
import { getTenantConfig } from '@/lib/brand/tenant';
import { acervoRepository } from '@/lib/home/repository';
import { Timeline } from '@/components/home/sections/timeline';
import { DEFAULT_INDEXABLE_ROBOTS, resolvePublicBaseUrl } from '@/lib/seo/url';

export async function generateMetadata(): Promise<Metadata> {
  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  return {
    title: `Linha do Tempo | ${config.institution.name}`,
    description: `Conheça a trajetória histórica e os marcos do ${config.institution.name} em ordem cronológica.`,
    alternates: { canonical: `${baseUrl}/linha-do-tempo` },
    robots: DEFAULT_INDEXABLE_ROBOTS,
  };
}

export const revalidate = 60;

export default async function LinhaDoTempoPage() {
  return (
    <div className="min-h-screen py-4 sm:py-6 md:py-10">
      <Timeline
        section={{
          type: 'timeline',
          id: 'linha-do-tempo',
          title: 'Linha do Tempo Histórica',
          description:
            'Navegue pelos marcos, acontecimentos e conjuntos documentais que construíram nossa história.',
          order: 'asc',
        }}
        ctx={{
          first: true,
          repo: acervoRepository,
        }}
      />
    </div>
  );
}
