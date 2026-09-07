// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EnvironmentSettingsForm, EnvironmentSettingsFormSkeleton } from '../environment-settings-form';
import type { SafeEnvironmentConfig } from '@/lib/schemas/environment';

const mockUpdateEnvironmentSettingsAction = vi.fn();
const mockTestStorageConnectionAction = vi.fn();
const mockCreateStorageBucketAction = vi.fn();
const mockCheckPortAvailabilityAction = vi.fn();

vi.mock('@/app/admin/actions/environment', () => ({
  updateEnvironmentSettingsAction: (...args: unknown[]) => mockUpdateEnvironmentSettingsAction(...args),
  testStorageConnectionAction: (...args: unknown[]) => mockTestStorageConnectionAction(...args),
  createStorageBucketAction: (...args: unknown[]) => mockCreateStorageBucketAction(...args),
  checkPortAvailabilityAction: (...args: unknown[]) => mockCheckPortAvailabilityAction(...args),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

const sampleConfig: SafeEnvironmentConfig = {
  siteUrl: 'https://memoria.instituicao.gov.br',
  port: 3000,
  logLevel: 'info',
  s3Endpoint: 'http://localhost:9000',
  s3Region: 'us-east-1',
  s3BucketName: 'whitememo-local',
  s3AccessKey: 'admin',
  hasS3SecretKey: false,
  clientId: 'acervo-demo',
  activeClient: 'arquivo-demo',
  hasEncryptionKey: true,
  isDiskWritable: true,
  envFilePath: '.env',
};

describe('EnvironmentSettingsForm (React Hook Form + Zod + Validation Colors)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza todos os campos de configuração com os valores iniciais e rótulos institucionais', () => {
    render(<EnvironmentSettingsForm initialConfig={sampleConfig} />);

    expect(screen.getByLabelText(/Endereço Web Oficial do Portal/i)).toBeDefined();
    expect(screen.getByLabelText(/Porta de Comunicação do Serviço/i)).toBeDefined();
    expect(screen.getByText(/Nível de Detalhamento de Auditoria e Logs/i)).toBeDefined();
    expect(screen.getByLabelText(/Ponto de Conexão do Armazenamento/i)).toBeDefined();
    expect(screen.getByLabelText(/Nome do Compartimento de Mídia/i)).toBeDefined();
    expect(screen.getByLabelText(/Região de Hospedagem do Centro de Dados/i)).toBeDefined();
    expect(screen.getByLabelText(/Chave de Identificação de Acesso/i)).toBeDefined();
    expect(screen.getByLabelText(/Chave Secreta de Segurança/i)).toBeDefined();
  });

  it('valida campos com erros via Zod e aplica classes de erro no DOM quando valor for inválido', async () => {
    render(<EnvironmentSettingsForm initialConfig={sampleConfig} />);

    const siteUrlInput = screen.getByLabelText(/Endereço Web Oficial do Portal/i) as HTMLInputElement;

    // Altera para uma URL inválida e dispara blur para ativar o mode 'onTouched'
    fireEvent.change(siteUrlInput, { target: { value: 'url-invalida' } });
    fireEvent.blur(siteUrlInput);

    await waitFor(() => {
      const alert = screen.getByRole('alert');
      expect(alert).toBeDefined();
      expect(siteUrlInput.className).toContain('border-danger-ink');
    });
  });

  it('aplica classes de validação positiva (verde) quando campo estiver preenchido corretamente', async () => {
    render(<EnvironmentSettingsForm initialConfig={sampleConfig} />);

    const siteUrlInput = screen.getByLabelText(/Endereço Web Oficial do Portal/i) as HTMLInputElement;

    fireEvent.change(siteUrlInput, { target: { value: 'https://acervo.instituicao.org.br' } });
    fireEvent.blur(siteUrlInput);

    await waitFor(() => {
      expect(siteUrlInput.className).toContain('border-emerald-500');
    });
  });

  it('submete dados válidos para a Server Action com sucesso', async () => {
    mockUpdateEnvironmentSettingsAction.mockResolvedValue({
      success: true,
      data: { ...sampleConfig, isDiskWritable: true },
    });

    render(<EnvironmentSettingsForm initialConfig={sampleConfig} />);

    const submitBtn = screen.getByRole('button', { name: /Salvar Parâmetros de Infraestrutura/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockUpdateEnvironmentSettingsAction).toHaveBeenCalledTimes(1);
    });
  });

  it('exibe erros retornados pelo servidor mapeando fieldErrors do backend', async () => {
    mockUpdateEnvironmentSettingsAction.mockResolvedValue({
      success: false,
      error: 'Erro de validação no servidor',
      fieldErrors: {
        siteUrl: ['A URL informada não pode ser acessada externamente.'],
      },
    });

    render(<EnvironmentSettingsForm initialConfig={sampleConfig} />);

    const submitBtn = screen.getByRole('button', { name: /Salvar Parâmetros de Infraestrutura/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('A URL informada não pode ser acessada externamente.')).toBeDefined();
      const siteUrlInput = screen.getByLabelText(/Endereço Web Oficial do Portal/i) as HTMLInputElement;
      expect(siteUrlInput.className).toContain('border-danger-ink');
    });
  });

  it('executa checagem de disponibilidade de porta e renderiza feedback inline', async () => {
    mockCheckPortAvailabilityAction.mockResolvedValue({
      success: true,
      data: {
        port: 3000,
        available: true,
        isCurrentAppPort: false,
        message: 'A porta 3000 está totalmente livre e disponível para uso.',
      },
    });

    render(<EnvironmentSettingsForm initialConfig={sampleConfig} />);

    const checkPortBtn = screen.getByRole('button', { name: /Checar Porta/i });
    fireEvent.click(checkPortBtn);

    await waitFor(() => {
      expect(mockCheckPortAvailabilityAction).toHaveBeenCalledWith(3000);
      expect(screen.getByText('A porta 3000 está totalmente livre e disponível para uso.')).toBeDefined();
    });
  });

  it('executa teste de conectividade S3 e renderiza painel de feedback de sucesso', async () => {
    mockTestStorageConnectionAction.mockResolvedValue({
      success: true,
      data: {
        success: true,
        status: 'CONNECTED',
        latencyMs: 14,
        message: 'Conexão estabelecida com sucesso! O bucket "whitememo-local" respondeu em 14ms.',
        endpoint: 'http://localhost:9000',
        bucketName: 'whitememo-local',
        host: 'localhost',
        port: 9000,
      },
    });

    render(<EnvironmentSettingsForm initialConfig={sampleConfig} />);

    const testBtn = screen.getByRole('button', { name: /Testar Conexão do Storage/i });
    fireEvent.click(testBtn);

    await waitFor(() => {
      expect(mockTestStorageConnectionAction).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getAllByText(/Conexão Estabelecida com Sucesso/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('identifica bucket não encontrado e permite criar bucket automaticamente', async () => {
    mockTestStorageConnectionAction.mockResolvedValue({
      success: true,
      data: {
        success: false,
        status: 'BUCKET_NOT_FOUND',
        latencyMs: 10,
        canCreateBucket: true,
        message: 'O servidor respondeu, mas o bucket "whitememo-local" ainda não foi criado.',
        endpoint: 'http://localhost:9000',
        bucketName: 'whitememo-local',
        host: 'localhost',
        port: 9000,
      },
    });

    mockCreateStorageBucketAction.mockResolvedValue({
      success: true,
      data: { message: 'Bucket criado com sucesso!' },
    });

    render(<EnvironmentSettingsForm initialConfig={sampleConfig} />);

    const testBtn = screen.getByRole('button', { name: /Testar Conexão do Storage/i });
    fireEvent.click(testBtn);

    await waitFor(() => {
      expect(screen.getByText(/Servidor Ativo, mas Compartimento \(Bucket\) Inexistente/i)).toBeDefined();
    });

    const createBucketBtn = screen.getByRole('button', { name: /Criar Bucket "whitememo-local" Agora/i });
    fireEvent.click(createBucketBtn);

    await waitFor(() => {
      expect(mockCreateStorageBucketAction).toHaveBeenCalledTimes(1);
    });
  });

  it('renderiza skeleton diretamente com todos os skeletons de inputs ativos', () => {
    render(<EnvironmentSettingsFormSkeleton />);

    expect(screen.getByTestId('environment-form-skeleton')).toBeDefined();
    expect(screen.getByTestId('siteUrl-skeleton')).toBeDefined();
    expect(screen.getByTestId('port-skeleton')).toBeDefined();
    expect(screen.getByTestId('logLevel-skeleton')).toBeDefined();
    expect(screen.getByTestId('s3Endpoint-skeleton')).toBeDefined();
    expect(screen.getByTestId('s3BucketName-skeleton')).toBeDefined();
    expect(screen.getByTestId('s3Region-skeleton')).toBeDefined();
    expect(screen.getByTestId('s3AccessKey-skeleton')).toBeDefined();
    expect(screen.getByTestId('s3SecretKey-skeleton')).toBeDefined();
  });

  it('renderiza skeleton quando EnvironmentSettingsForm está em estado isLoading={true}', () => {
    render(<EnvironmentSettingsForm isLoading={true} />);

    expect(screen.getByTestId('environment-form-skeleton')).toBeDefined();
    expect(screen.getByTestId('siteUrl-skeleton')).toBeDefined();
    expect(screen.queryByRole('button', { name: /Salvar Parâmetros de Infraestrutura/i })).toBeNull();
  });

  it('renderiza skeleton quando initialConfig não for fornecido', () => {
    render(<EnvironmentSettingsForm />);

    expect(screen.getByTestId('environment-form-skeleton')).toBeDefined();
  });
});

