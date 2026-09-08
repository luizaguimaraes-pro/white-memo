// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SlugField } from '../slug-field';

// Mock clipboard
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn().mockResolvedValue(undefined),
  },
});

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('SlugField Component', () => {
  it('renderiza o prefixo de rota e o badge de modo automático por padrão', () => {
    render(
      <SlugField
        value="declaracao-exclusividade"
        onChange={vi.fn()}
        isManual={false}
        onManualChange={vi.fn()}
        prefix="/item/"
      />
    );

    expect(screen.getByText('/item/')).toBeInTheDocument();
    expect(screen.getByText('Automático')).toBeInTheDocument();
    const input = screen.getByLabelText(/endereço \(slug\)/i) as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expect(input.value).toBe('declaracao-exclusividade');
  });

  it('alterna para modo manual e atualiza o badge ao clicar no checkbox', () => {
    const handleManualChange = vi.fn();
    render(
      <SlugField
        value="declaracao-exclusividade"
        onChange={vi.fn()}
        isManual={false}
        onManualChange={handleManualChange}
      />
    );

    const checkbox = screen.getByLabelText(/definir manualmente o slug/i);
    fireEvent.click(checkbox);

    expect(handleManualChange).toHaveBeenCalledWith(true);
  });

  it('exibe badge de modo manual e input habilitado quando isManual for true', () => {
    render(
      <SlugField
        value="declaracao-exclusividade"
        onChange={vi.fn()}
        isManual={true}
        onManualChange={vi.fn()}
      />
    );

    expect(screen.getByText('Manual')).toBeInTheDocument();
    const input = screen.getByLabelText(/endereço \(slug\)/i) as HTMLInputElement;
    expect(input.disabled).toBe(false);
  });

  it('permite copiar o valor do slug para a área de transferência', async () => {
    render(
      <SlugField
        value="meu-slug-de-teste"
        onChange={vi.fn()}
        isManual={false}
        onManualChange={vi.fn()}
      />
    );

    const copyBtn = screen.getByRole('button', { name: /copiar slug/i });
    expect(copyBtn).toBeInTheDocument();
    
    await React.act(async () => {
      fireEvent.click(copyBtn);
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('meu-slug-de-teste');
  });
});
