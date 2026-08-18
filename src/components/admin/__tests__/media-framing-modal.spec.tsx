// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MediaFramingModal } from '../media-framing-modal';

vi.mock('@/hooks/use-body-scroll-lock', () => ({
  useBodyScrollLock: () => {},
  lockBodyScroll: () => {},
  unlockBodyScroll: () => {},
}));

describe('MediaFramingModal Component', () => {
  it('renderiza título e botões de enquadramento quando aberto', () => {
    const handleClose = vi.fn();
    const handleSave = vi.fn();

    render(
      <MediaFramingModal
        isOpen={true}
        onClose={handleClose}
        onSave={handleSave}
        imageUrl="https://example.com/imagem.jpg"
        fileName="foto-historica.jpg"
      />
    );

    expect(screen.getByText('Ajustar Área de Exibição')).toBeDefined();
    expect(screen.getByText('foto-historica.jpg')).toBeDefined();
    expect(screen.getByText('Preencher (Cover)')).toBeDefined();
    expect(screen.getByText('Conter Inteira')).toBeDefined();
  });

  it('permite alternar para o modo Conter Inteira e salvar', () => {
    const handleClose = vi.fn();
    const handleSave = vi.fn();

    render(
      <MediaFramingModal
        isOpen={true}
        onClose={handleClose}
        onSave={handleSave}
        imageUrl="https://example.com/imagem.jpg"
        fileName="foto-historica.jpg"
      />
    );

    const containBtn = screen.getByText('Conter Inteira');
    fireEvent.click(containBtn);

    const confirmBtn = screen.getByText('Confirmar Enquadramento');
    fireEvent.click(confirmBtn);

    expect(handleSave).toHaveBeenCalledWith({ x: 50, y: 50 }, 'contain');
    expect(handleClose).toHaveBeenCalled();
  });
});
