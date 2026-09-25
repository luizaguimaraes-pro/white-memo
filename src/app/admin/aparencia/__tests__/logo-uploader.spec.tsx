// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LogoUploader } from '../logo-uploader';

describe('LogoUploader — Kit de Logos e Identidade Visual em Alta Qualidade', () => {
  const logosMock = {
    header: { src: '/api/media/marca/logos/header.png' },
    headerDark: { src: '/api/media/marca/logos/dark.png' },
    mark: { src: '/api/media/marca/logos/mark.svg' },
    secondary: { src: '/api/media/marca/logos/secondary.png' },
  };

  it('renderiza os 4 slots oficiais do kit de logos', () => {
    render(<LogoUploader logos={logosMock} />);

    expect(screen.getByText('1. Logotipo Principal (Fundo Claro)')).toBeInTheDocument();
    expect(screen.getByText('2. Logotipo Negativo (Fundo Escuro)')).toBeInTheDocument();
    expect(screen.getByText('3. Símbolo / Monograma (Favicon)')).toBeInTheDocument();
    expect(screen.getByText('4. Submarca / Canal Especial')).toBeInTheDocument();
  });

  it('exibe o banner explicativo de garantia de alta resolução e formato vetorial SVG / PNG', () => {
    render(<LogoUploader logos={logosMock} />);

    expect(screen.getByText(/Garantia de Qualidade Máxima e Alta Fidelidade/i)).toBeInTheDocument();
    expect(screen.getByText(/SVG \(vetorial\)/i)).toBeInTheDocument();
  });

  it('renderiza os botões de alternância de fundo (Claro, Escuro e Transparência)', () => {
    render(<LogoUploader logos={logosMock} />);

    const sunButtons = screen.getAllByTitle('Fundo Claro');
    const moonButtons = screen.getAllByTitle('Fundo Escuro');
    const gridButtons = screen.getAllByTitle('Fundo Quadriculado Transparente');

    expect(sunButtons.length).toBe(4);
    expect(moonButtons.length).toBe(4);
    expect(gridButtons.length).toBe(4);
  });

  it('permite alternar o fundo de prévia com um clique', () => {
    const { container } = render(<LogoUploader logos={logosMock} />);

    // Slot 1 começa com fundo claro
    const slot1MoonBtn = screen.getAllByTitle('Fundo Escuro')[0];
    fireEvent.click(slot1MoonBtn);

    // O botão de fundo escuro agora está ativo no slot 1
    expect(slot1MoonBtn.className).toContain('bg-action text-on-action');
  });

  it('identifica e destaca arquivos vetoriais SVG com qualidade infinita', () => {
    render(<LogoUploader logos={logosMock} />);

    expect(screen.getByText(/Vetor SVG • Qualidade Infinita/i)).toBeInTheDocument();
  });

  it('exibe botão de inspeção em alta resolução 100% para cada logo carregada', () => {
    render(<LogoUploader logos={logosMock} />);

    const inspectButtons = screen.getAllByText('Inspecionar (100%)');
    expect(inspectButtons.length).toBe(4);
  });
});
