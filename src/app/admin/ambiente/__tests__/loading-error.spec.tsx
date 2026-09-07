// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AdminAmbienteLoading from '../loading';
import AdminAmbienteError from '../error';

describe('AdminAmbienteLoading & AdminAmbienteError', () => {
  it('renderiza o loading de página inteira com skeletons de storage e formulário', () => {
    render(<AdminAmbienteLoading />);

    expect(screen.getByTestId('admin-ambiente-loading')).toBeDefined();
    expect(screen.getByTestId('storage-health-skeleton')).toBeDefined();
    expect(screen.getByTestId('environment-form-skeleton')).toBeDefined();
    expect(screen.getByTestId('siteUrl-skeleton')).toBeDefined();
  });

  it('renderiza o componente de erro com mensagem institucional e aciona reset ao clicar no botão', () => {
    const mockReset = vi.fn();
    const error = new Error('Falha de conexão com o banco de dados');

    render(<AdminAmbienteError error={error} reset={mockReset} />);

    expect(screen.getByTestId('admin-ambiente-error')).toBeDefined();
    expect(screen.getByText('Falha de conexão com o banco de dados')).toBeDefined();

    const retryBtn = screen.getByRole('button', { name: /Tentar Novamente/i });
    fireEvent.click(retryBtn);

    expect(mockReset).toHaveBeenCalledTimes(1);
  });
});
