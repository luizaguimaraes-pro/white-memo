// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RichTextEditor } from '../rich-text-editor';

describe('RichTextEditor Component', () => {
  it('renderiza os botões principais de formatação e alinhamento de texto', () => {
    const onChange = vi.fn();
    render(<RichTextEditor value="<p>Texto inicial</p>" onChange={onChange} />);

    // Botões de estilo inline
    expect(screen.getByRole('button', { name: /Negrito/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Itálico/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Sublinhado/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Riscado/i })).toBeDefined();

    // Botões de tipos de parágrafo / título
    expect(screen.getByRole('button', { name: /Parágrafo normal/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Título Secundário \(H2\)/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Subtítulo \(H3\)/i })).toBeDefined();

    // Botões de alinhamento e centralização
    expect(screen.getByRole('button', { name: /Alinhar à esquerda/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Centralizar texto/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Alinhar à direita/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Justificar texto/i })).toBeDefined();

    // Botões de listas e citação
    expect(screen.getByRole('button', { name: /Lista com marcadores/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Lista numerada/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Citação/i })).toBeDefined();

    // Ações de histórico e limpeza
    expect(screen.getByRole('button', { name: /Desfazer/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Refazer/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Limpar formatação/i })).toBeDefined();
  });

  it('permite clicar nos botões de alinhamento e formatação sem erros', () => {
    const onChange = vi.fn();
    render(<RichTextEditor value="<p>Biografia de teste</p>" onChange={onChange} />);

    const centerBtn = screen.getByRole('button', { name: /Centralizar texto/i });
    const boldBtn = screen.getByRole('button', { name: /Negrito/i });
    const h2Btn = screen.getByRole('button', { name: /Título Secundário \(H2\)/i });

    expect(() => {
      fireEvent.click(centerBtn);
      fireEvent.click(boldBtn);
      fireEvent.click(h2Btn);
    }).not.toThrow();
  });

  describe('normalizeContentToHtml', () => {
    it('retorna string vazia para entrada vazia ou nula', async () => {
      const { normalizeContentToHtml } = await import('../rich-text-editor');
      expect(normalizeContentToHtml('')).toBe('');
      expect(normalizeContentToHtml('   ')).toBe('');
    });

    it('preserva HTML preexistente com tags intactas', async () => {
      const { normalizeContentToHtml } = await import('../rich-text-editor');
      const html = '<p><strong>Carlos</strong> é autor.</p><p>Segundo parágrafo.</p>';
      expect(normalizeContentToHtml(html)).toBe(html);
    });

    it('converte texto puro com quebras de linha duplas em parágrafos separados (<p>)', async () => {
      const { normalizeContentToHtml } = await import('../rich-text-editor');
      const plain = 'Primeiro parágrafo de texto.\n\nSegundo parágrafo independente.\n\nTerceiro parágrafo.';
      const expected = '<p>Primeiro parágrafo de texto.</p><p>Segundo parágrafo independente.</p><p>Terceiro parágrafo.</p>';
      expect(normalizeContentToHtml(plain)).toBe(expected);
    });

    it('converte quebras simples dentro de parágrafos em tags <br />', async () => {
      const { normalizeContentToHtml } = await import('../rich-text-editor');
      const plain = 'Linha 1\nLinha 2\n\nSegundo parágrafo';
      const expected = '<p>Linha 1<br />Linha 2</p><p>Segundo parágrafo</p>';
      expect(normalizeContentToHtml(plain)).toBe(expected);
    });
  });

  it('aplica classes de espaçamento vertical entre parágrafos no editor ProseMirror', () => {
    const onChange = vi.fn();
    const { container } = render(
      <RichTextEditor value="<p>Parágrafo 1</p><p>Parágrafo 2</p>" onChange={onChange} />
    );

    const proseEl = container.querySelector('.ProseMirror');
    expect(proseEl).toBeDefined();
    expect(proseEl?.className).toContain('[&_p]:mb-4');
  });
});
