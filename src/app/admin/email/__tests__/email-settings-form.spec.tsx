// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EmailSettingsForm } from '../email-settings-form';
import type { SafeEmailConfig } from '@/lib/schemas/email-config';

const mockSaveEmailSettingsAction = vi.fn();
const mockTestEmailSettingsAction = vi.fn();
const mockVerifyDomainDnsAction = vi.fn();
const mockEnqueueTestEmailAction = vi.fn();
const mockEnqueueVerifyDnsAction = vi.fn();
const mockGetEmailTaskStatusAction = vi.fn();

vi.mock('@/app/admin/actions/email', () => ({
  saveEmailSettingsAction: (...args: unknown[]) => mockSaveEmailSettingsAction(...args),
  testEmailSettingsAction: (...args: unknown[]) => mockTestEmailSettingsAction(...args),
  verifyDomainDnsAction: (...args: unknown[]) => mockVerifyDomainDnsAction(...args),
  enqueueTestEmailAction: (...args: unknown[]) => mockEnqueueTestEmailAction(...args),
  enqueueVerifyDnsAction: (...args: unknown[]) => mockEnqueueVerifyDnsAction(...args),
  getEmailTaskStatusAction: (...args: unknown[]) => mockGetEmailTaskStatusAction(...args),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

const sampleEmailConfig: SafeEmailConfig = {
  enabled: true,
  host: 'smtp.instituicao.gov.br',
  port: 587,
  security: 'TLS',
  authRequired: true,
  user: 'comunicacao@instituicao.gov.br',
  hasPassword: true,
  ignoreTlsErrors: false,
  fromName: 'Arquivo Histórico',
  fromEmail: 'arquivo@instituicao.gov.br',
  replyTo: 'contato@instituicao.gov.br',
  customAppUrl: 'https://memoria.instituicao.gov.br',
  configSource: 'database',
  updatedAt: '2026-09-06T10:00:00Z',
};

describe('EmailSettingsForm (React Hook Form + Zod + Validation Colors)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza todos os campos de conexão SMTP com rótulos institucionais', () => {
    render(<EmailSettingsForm initialConfig={sampleEmailConfig} />);

    expect(screen.getByLabelText(/Servidor de Saída/i)).toBeDefined();
    expect(screen.getByLabelText(/Porta/i)).toBeDefined();
    expect(screen.getByText(/Criptografia da Conexão/i)).toBeDefined();
    expect(screen.getByLabelText(/Usuário \/ E-mail de Envio/i)).toBeDefined();
    expect(screen.getByLabelText(/Senha ou Chave de Acesso/i)).toBeDefined();
    expect(screen.getByLabelText(/Nome de Exibição/i)).toBeDefined();
    expect(screen.getByLabelText(/E-mail do Remetente/i)).toBeDefined();
  });

  it('valida campos com erros via Zod e aplica classes de erro no DOM quando e-mail for inválido', async () => {
    render(<EmailSettingsForm initialConfig={sampleEmailConfig} />);

    const emailInput = screen.getByLabelText(/E-mail do Remetente/i) as HTMLInputElement;

    fireEvent.change(emailInput, { target: { value: 'email-invalido-sem-arroba' } });
    fireEvent.blur(emailInput);

    await waitFor(() => {
      expect(emailInput.className).toContain('border-danger-ink');
      expect(screen.getByRole('alert')).toBeDefined();
    });
  });

  it('aplica classes de validação positiva (verde) quando campo estiver preenchido corretamente', async () => {
    render(<EmailSettingsForm initialConfig={sampleEmailConfig} />);

    const hostInput = screen.getByLabelText(/Servidor de Saída/i) as HTMLInputElement;

    fireEvent.change(hostInput, { target: { value: 'smtp.camara.leg.br' } });
    fireEvent.blur(hostInput);

    await waitFor(() => {
      expect(hostInput.className).toContain('border-emerald-500');
    });
  });

  it('submete dados válidos para a Server Action com sucesso', async () => {
    mockSaveEmailSettingsAction.mockResolvedValue({
      success: true,
      data: sampleEmailConfig,
    });

    render(<EmailSettingsForm initialConfig={sampleEmailConfig} />);

    const submitBtn = screen.getByRole('button', { name: /Salvar Configurações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockSaveEmailSettingsAction).toHaveBeenCalledTimes(1);
    });
  });

  it('alterna o switch de envio automático e submete enabled: true via Controller', async () => {
    mockSaveEmailSettingsAction.mockResolvedValue({
      success: true,
      data: { ...sampleEmailConfig, enabled: true },
    });

    render(<EmailSettingsForm initialConfig={{ ...sampleEmailConfig, enabled: false }} />);

    const switchBtn = screen.getByRole('switch');
    expect(switchBtn.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(switchBtn);

    await waitFor(() => {
      expect(switchBtn.getAttribute('aria-checked')).toBe('true');
    });

    const submitBtn = screen.getByRole('button', { name: /Salvar Configurações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockSaveEmailSettingsAction).toHaveBeenCalledWith(
        expect.objectContaining({ enabled: true })
      );
    });
  });

  it('exibe erros retornados pelo servidor mapeando fieldErrors do backend', async () => {
    mockSaveEmailSettingsAction.mockResolvedValue({
      success: false,
      error: 'Erro de validação no servidor',
      fieldErrors: {
        host: ['O servidor de saída não pôde ser resolvido via DNS.'],
      },
    });

    render(<EmailSettingsForm initialConfig={sampleEmailConfig} />);

    const submitBtn = screen.getByRole('button', { name: /Salvar Configurações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('O servidor de saída não pôde ser resolvido via DNS.')).toBeDefined();
      const hostInput = screen.getByLabelText(/Servidor de Saída/i) as HTMLInputElement;
      expect(hostInput.className).toContain('border-danger-ink');
    });
  });

  it('enfileira teste de e-mail assincronamente e mantém o botão desbloqueado', async () => {
    mockEnqueueTestEmailAction.mockResolvedValue({
      success: true,
      data: { jobId: 'job_test_1', status: 'QUEUED' },
    });

    render(<EmailSettingsForm initialConfig={sampleEmailConfig} adminEmail="admin@instituicao.gov.br" />);

    const testBtn = screen.getByRole('button', { name: /Enviar E-mail de Teste/i });
    expect(testBtn).toBeDefined();
    expect(testBtn.hasAttribute('disabled')).toBe(false);

    fireEvent.click(testBtn);

    await waitFor(() => {
      expect(mockEnqueueTestEmailAction).toHaveBeenCalledTimes(1);
      // O botão permanece desbloqueado para o usuário não ficar travado
      expect(testBtn.hasAttribute('disabled')).toBe(false);
    });
  });

  it('enfileira verificação de DNS assincronamente e mantém o botão desbloqueado', async () => {
    mockEnqueueVerifyDnsAction.mockResolvedValue({
      success: true,
      data: { jobId: 'job_dns_1', status: 'QUEUED' },
    });

    render(<EmailSettingsForm initialConfig={sampleEmailConfig} />);

    const dnsBtn = screen.getByRole('button', { name: /Verificar Apontamentos \(DNS\)/i });
    expect(dnsBtn).toBeDefined();
    expect(dnsBtn.hasAttribute('disabled')).toBe(false);

    fireEvent.click(dnsBtn);

    await waitFor(() => {
      expect(mockEnqueueVerifyDnsAction).toHaveBeenCalledTimes(1);
      expect(dnsBtn.hasAttribute('disabled')).toBe(false);
    });
  });
});

