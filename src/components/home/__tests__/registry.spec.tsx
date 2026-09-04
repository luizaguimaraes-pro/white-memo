// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { SECTIONS } from '@/components/home/registry';
import type { HomeSection, HomeSectionBody } from '@/lib/brand/contract';
import type { HomeRepository } from '@/lib/home/repository';

/* Tipos declarados no contrato. Um por membro da união. */
const TIPOS_DO_CONTRATO: HomeSectionBody['type'][] = [
  'hero', 'banner', 'intro', 'search', 'navigation-bar', 'section-title', 'highlights',
  'featured-collections', 'group-showcase', 'collection-rows', 'recent-items',
  'timeline', 'partner-gallery', 'rich-text', 'footer',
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

  it('deixa "timeline" deliberadamente sem renderizador — a home ignora, não quebra', () => {
    expect(SECTIONS).not.toHaveProperty('timeline');
  });

  it('cobre todo o resto do contrato — nenhum tipo declarável fica órfão', () => {
    const semRenderizador = TIPOS_DO_CONTRATO.filter((tipo) => !(tipo in SECTIONS));
    expect(semRenderizador).toEqual(['timeline']);
  });
});
