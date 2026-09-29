import type { ComponentType } from 'react';
import type { IconType } from 'react-icons';
import type { HomeSection } from '@/lib/brand/contract';

/**
 * Contrato de um bloco no editor da home.
 *
 * Espelha `src/components/home/registry.ts`, que faz o mesmo do lado público:
 * um tipo de seção é um arquivo, e acrescentá-lo é registrar uma linha. Aqui
 * cada bloco reúne as três coisas que o editor precisa saber sobre ele — como
 * chamar, como criar e como editar — em vez de espalhá-las por um `switch` de
 * paleta, um de formulário e um de prévia.
 */

/** A seção daquele tipo, extraída da união do contrato. */
export type SectionOf<K extends HomeSection['type']> = Extract<HomeSection, { type: K }>;

export interface BlockEditorProps<K extends HomeSection['type']> {
  section: SectionOf<K>;
  /**
   * Aplica uma alteração parcial.
   *
   * É parcial de propósito: um editor que remontasse a seção inteira apagaria
   * silenciosamente os campos que ele não conhece — e o contrato tem campos
   * (`id`, `tone`) que nenhum formulário específico edita.
   */
  onChange: (patch: Partial<SectionOf<K>>) => void;
}

export interface BlockDefinition<K extends HomeSection['type']> {
  /** Rótulo na paleta e no cabeçalho do painel de propriedades. */
  label: string;
  icon: IconType | ComponentType<{ size?: number | string; className?: string }>;
  /**
   * Bloco novo já utilizável.
   *
   * Vem preenchido porque um bloco recém-arrastado precisa aparecer na prévia:
   * um bloco vazio some na tela e o curador acha que o arrastar-e-soltar
   * falhou.
   */
  create: () => SectionOf<K>;
  Editor: ComponentType<BlockEditorProps<K>>;
  Preview: ComponentType<{ section: SectionOf<K> }>;
  /** Onde o bloco é oferecido na paleta. Padrão: 'both'. */
  scope?: 'both' | 'page-only';
}

/**
 * Parcial: um tipo declarado no contrato pode ainda não ter bloco. O editor
 * trata a ausência como "não oferecível", do mesmo jeito que a home pública
 * ignora um tipo sem renderizador — em vez de quebrar.
 */
export type BlockRegistry = { [K in HomeSection['type']]?: BlockDefinition<K> };
