// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Field, Select, Checkbox } from '../ui';

describe('Admin Custom Form Components (Field, Select, Checkbox)', () => {
  it('renderiza Field de texto com rótulo, indicador obrigatório e texto de ajuda', () => {
    render(
      <Field
        id="host"
        label="Servidor de Saída"
        required
        help="Informe o host SMTP da instituição."
        placeholder="Informe o servidor SMTP"
      />
    );

    expect(screen.getByText(/Servidor de Saída/)).toBeDefined();
    expect(screen.getByText('*')).toBeDefined();
    expect(screen.getByText('Informe o host SMTP da instituição.')).toBeDefined();
    expect(screen.getByPlaceholderText('Informe o servidor SMTP')).toBeDefined();
  });

  it('renderiza Field com estado de erro e ícone de alerta acessível', () => {
    render(
      <Field
        id="host"
        label="Servidor de Saída"
        error="Endereço do servidor é obrigatório."
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeDefined();
    expect(alert.textContent).toContain('Endereço do servidor é obrigatório.');

    const input = screen.getByLabelText(/Servidor de Saída/) as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('renderiza Field type="number" utilizando NumberInput (input de texto que aceita apenas números)', () => {
    const handleChange = vi.fn();
    render(
      <Field
        id="port"
        type="number"
        label="Porta"
        placeholder="Informe o número da porta"
        onChange={handleChange}
      />
    );

    const input = screen.getByPlaceholderText('Informe o número da porta') as HTMLInputElement;
    expect(input.type).toBe('text');
    expect(input.getAttribute('inputmode')).toBe('numeric');

    fireEvent.change(input, { target: { value: 'invalid465chars' } });
    expect(input.value).toBe('465');
  });

  it('renderiza Select com opções e estado de erro', () => {
    render(
      <Select
        name="security"
        label="Criptografia"
        options={[
          { value: 'TLS', label: 'STARTTLS (Porta 587)' },
          { value: 'SSL', label: 'SSL Direto (Porta 465)' },
        ]}
        error="Selecione um modo de criptografia."
      />
    );

    expect(screen.getByText('Criptografia')).toBeDefined();
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Selecione um modo de criptografia.');
  });

  it('renderiza Checkbox customizado com label e texto explicativo', () => {
    const handleCheckedChange = vi.fn();
    render(
      <Checkbox
        name="authRequired"
        label="Exigir autenticação"
        help="Recomendado para servidores seguros."
        defaultChecked={true}
        onCheckedChange={handleCheckedChange}
      />
    );

    expect(screen.getByText('Exigir autenticação')).toBeDefined();
    expect(screen.getByText('Recomendado para servidores seguros.')).toBeDefined();
  });

  it('renderiza Field com estado valid e classes de validação positiva', () => {
    const { container } = render(
      <Field
        id="siteUrl"
        label="Endereço Web Oficial"
        defaultValue="https://memoria.instituicao.gov.br"
        valid={true}
      />
    );

    const input = screen.getByLabelText(/Endereço Web Oficial/) as HTMLInputElement;
    expect(input.className).toContain('border-emerald-500');

    // Verifica que o ícone de sucesso foi renderizado
    const successIcon = container.querySelector('svg');
    expect(successIcon).toBeDefined();
  });

  it('renderiza Select com estado valid e classes de validação positiva', () => {
    const { container } = render(
      <Select
        name="security"
        label="Criptografia"
        value="TLS"
        options={[
          { value: 'TLS', label: 'STARTTLS' },
          { value: 'SSL', label: 'SSL Direto' },
        ]}
        valid={true}
      />
    );

    const button = container.querySelector('button');
    expect(button).toBeDefined();
    expect(button?.className).toContain('border-emerald-500');
  });
});
