'use client';

import type { ComponentType } from 'react';
import type { PageSection } from '@/lib/brand/contract';
import { HOME_BLOCKS } from '@/app/admin/home/blocks/registry';

/**
 * Prévia das seções no construtor visual.
 *
 * Não renderiza as seções reais de propósito: elas são componentes de servidor
 * que consultam o acervo pelo Prisma, e trazê-las para cá levaria o cliente
 * Prisma para o pacote do navegador. Cada bloco traz a própria aproximação —
 * ver `blocks/registry.ts`.
 */
export function MockPageSections({ sections }: { sections: PageSection[] }) {
  return (
    <div className="flex flex-col">
      {sections.map((section, index) => (
        <SectionPreview key={`${section.type}-${index}`} section={section} />
      ))}
    </div>
  );
}

export const MockHomeSections = MockPageSections;

function SectionPreview({ section }: { section: PageSection }) {
  const block = HOME_BLOCKS[section.type];

  if (!block) {
    return (
      <div className="container-memo my-8 rounded-card border border-line-subtle bg-surface-2 p-8 text-center text-sm text-ink-muted">
        Bloco “{section.type}” não tem prévia neste editor.
      </div>
    );
  }

  const Preview = block.Preview as ComponentType<{ section: PageSection }>;
  return <Preview section={section} />;
}
