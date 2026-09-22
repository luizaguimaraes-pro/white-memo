'use client';

import { PageEditor } from '@/components/admin/page-editor';
import { saveHomeSections, resetHomeSections } from './actions';
import type { MemoriaConfig, PageSection } from '@/lib/brand/contract';
import type { SkinPreset } from '@/lib/brand/skins';

export function HomeEditor({
  initialSections,
  overridden,
  config,
  skin,
}: {
  initialSections: PageSection[];
  overridden: boolean;
  config: MemoriaConfig;
  skin: SkinPreset;
}) {
  return (
    <PageEditor
      initialSections={initialSections}
      config={config}
      skin={skin}
      onSave={saveHomeSections}
      onReset={resetHomeSections}
      overridden={overridden}
      previewUrl="/"
      mediaScope="home"
      palette="home"
      title="Construtor da Página Inicial"
      backHref="/admin"
      backLabel="Voltar ao painel"
    />
  );
}
