// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NumberInput } from '../number-input';

describe('NumberInput Component (Input de texto que aceita apenas números)', () => {
  it('renderiza como input de texto com inputMode="numeric" e pattern="[0-9]*"', () => {
    render(<NumberInput placeholder="Porta" />);
    const input = screen.getByPlaceholderText('Porta') as HTMLInputElement;
    expect(input).toBeDefined();
    expect(input.type).toBe('text');
    expect(input.getAttribute('inputmode')).toBe('numeric');
    expect(input.getAttribute('pattern')).toBe('[0-9]*');
  });

  it('remove caracteres não numéricos durante a digitação', () => {
    const handleChange = vi.fn();
    render(<NumberInput placeholder="Porta" onChange={handleChange} />);
    const input = screen.getByPlaceholderText('Porta') as HTMLInputElement;

    fireEvent.change(input, { target: { value: 'abc587xyz' } });
    expect(input.value).toBe('587');
    expect(handleChange).toHaveBeenCalled();
  });

  it('impede a digitação de letras no evento onKeyDown', () => {
    render(<NumberInput placeholder="Porta" />);
    const input = screen.getByPlaceholderText('Porta') as HTMLInputElement;

    const letterEvent = fireEvent.keyDown(input, { key: 'a' });
    // fireEvent retorna false se preventDefault foi chamado
    expect(letterEvent).toBe(false);

    const digitEvent = fireEvent.keyDown(input, { key: '5' });
    expect(digitEvent).toBe(true);

    const backspaceEvent = fireEvent.keyDown(input, { key: 'Backspace' });
    expect(backspaceEvent).toBe(true);
  });

  it('higieniza conteúdo colado (onPaste) removendo caracteres não numéricos', () => {
    const handleChange = vi.fn();
    render(<NumberInput placeholder="Porta" onChange={handleChange} />);
    const input = screen.getByPlaceholderText('Porta') as HTMLInputElement;

    fireEvent.paste(input, {
      clipboardData: {
        getData: () => 'porta: 8080!',
      },
    });

    expect(input.value).toBe('8080');
    expect(handleChange).toHaveBeenCalled();
  });

  it('suporta valor controlado passado como número ou string', () => {
    const { rerender } = render(<NumberInput value={587} readOnly />);
    const input = screen.getByDisplayValue('587') as HTMLInputElement;
    expect(input.value).toBe('587');

    rerender(<NumberInput value="465" readOnly />);
    expect(input.value).toBe('465');
  });
});
