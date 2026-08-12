'use client';

import type { ComponentType } from 'react';
import type { HomeSection } from '@/lib/brand/contract';
import { HOME_BLOCKS } from './blocks/registry';

/**
 * Prévia das seções no construtor.
 *
 * Não renderiza as seções reais de propósito: elas são componentes de servidor
 * que consultam o acervo pelo Prisma, e trazê-las para cá levaria o cliente
 * Prisma para o pacote do navegador. Cada bloco traz a própria aproximação —
 * ver `blocks/registry.ts`.
 */

export function MockHomeSections({ sections }: { sections: HomeSection[] }) {
  return (
    <div className="flex flex-col">
      {sections.map((section, index) => (
        <SectionPreview key={`${section.type}-${index}`} section={section} />
      ))}
    </div>
  );
}

function SectionPreview({ section }: { section: HomeSection }) {
  const block = HOME_BLOCKS[section.type];

  if (!block) {
    return (
      <div className="container-memo my-8 rounded-card border border-line-subtle bg-surface-2 p-8 text-center text-sm text-ink-muted">
        Bloco “{section.type}” não tem prévia neste editor.
      </div>
    );
  }

  // A conversão acontece só aqui, num ponto único: o registro é indexado pelo
  // tipo, mas o TypeScript não consegue provar sozinho que `HOME_BLOCKS[t]`
  // aceita exatamente a variante `t` da união. A garantia vem da forma do
  // `BlockRegistry`, que casa chave e tipo.
  const Preview = block.Preview as ComponentType<{ section: HomeSection }>;
  return <Preview section={section} />;
}
