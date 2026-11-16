// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';

import { SECTIONS } from '@/components/home/registry';
import type { HomeSectionBody } from '@/lib/brand/contract';

/* Tipos declarados no contrato. Um por membro da união. */
const TIPOS_DO_CONTRATO: HomeSectionBody['type'][] = [
  'hero', 'banner', 'intro', 'search', 'navigation-bar', 'section-title', 'highlights',
  'featured-collections', 'group-showcase', 'collection-rows', 'video-carousel', 'video-category', 'recent-items',
  'timeline', 'partner-gallery', 'rich-text', 'columns', 'footer',
  'theme-cards', 'people-grid', 'estados-governados', 'estado-detalhe',
];

describe('registro de seções da home', () => {
  it('registra um componente para cada tipo com renderizador', () => {
    for (const [tipo, componente] of Object.entries(SECTIONS)) {
      expect(typeof componente, `seção ${tipo}`).toBe('function');
    }
  });

  it('não registra tipo que não exista no contrato', () => {
    for (const tipo of Object.keys(SECTIONS)) {
      expect(TIPOS_DO_CONTRATO, `tipo ${tipo}`).toContain(tipo);
    }
  });

  it('registra "timeline" com renderizador público oficial', () => {
    expect(SECTIONS).toHaveProperty('timeline');
  });

  it('cobre 100% do contrato — nenhum tipo declarável fica órfão', () => {
    const semRenderizador = TIPOS_DO_CONTRATO.filter((tipo) => !(tipo in SECTIONS));
    expect(semRenderizador).toEqual([]);
  });
});
