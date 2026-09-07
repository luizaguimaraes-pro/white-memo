// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StorageHealthCard } from '../storage-health-card';
import type { StorageDiagnostics } from '@/lib/storage/diagnostics';
import * as storageActions from '@/app/admin/actions/storage-management';

vi.mock('@/app/admin/actions/storage-management', () => ({
  getStorageDiagnosticsAction: vi.fn(),
  runStorageCleanupAction: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockHealthyDiagnostics: StorageDiagnostics = {
  disk: {
    totalBytes: 100 * 1024 * 1024 * 1024,
    usedBytes: 30 * 1024 * 1024 * 1024,
    freeBytes: 70 * 1024 * 1024 * 1024,
    usagePercent: 30,
    status: 'healthy',
  },
  database: {
    databaseSizeBytes: 50 * 1024 * 1024,
    mediaCount: 150,
    itemCount: 80,
    collectionCount: 8,
  },
  storage: {
    endpoint: 'http://localhost:9000',
    bucketName: 'whitememo-local',
    region: 'us-east-1',
    isLocalMinio: true,
  },
  timestamp: '2026-09-06T12:00:00.000Z',
};

const mockWarningDiagnostics: StorageDiagnostics = {
  ...mockHealthyDiagnostics,
  disk: {
    ...mockHealthyDiagnostics.disk,
    usedBytes: 75 * 1024 * 1024 * 1024,
    freeBytes: 25 * 1024 * 1024 * 1024,
    usagePercent: 75,
    status: 'warning',
  },
};

describe('StorageHealthCard Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza título, porcentagem de uso de disco e status saudável', () => {
    render(<StorageHealthCard initialDiagnostics={mockHealthyDiagnostics} />);

    expect(
      screen.getByText('Saúde da Infraestrutura & Armazenamento da VPS')
    ).toBeInTheDocument();
    expect(screen.getByText('30%')).toBeInTheDocument();
    expect(screen.getByText('Operacional & Saudável')).toBeInTheDocument();
    expect(screen.getByText('50 MB')).toBeInTheDocument(); // Banco
    expect(screen.getByText('MinIO Local (na VPS)')).toBeInTheDocument();
  });

  it('exibe badge de atenção e recomendação preditiva quando o disco está acima de 70%', () => {
    render(<StorageHealthCard initialDiagnostics={mockWarningDiagnostics} />);

    expect(screen.getByText('Atenção Necessária')).toBeInTheDocument();
    expect(screen.getAllByText('75%').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText('Recomendação de Escalabilidade & Arquitetura:')
    ).toBeInTheDocument();
  });

  it('executa a ação de atualizar diagnóstico ao clicar no botão Atualizar', async () => {
    const user = userEvent.setup();
    vi.mocked(storageActions.getStorageDiagnosticsAction).mockResolvedValueOnce({
      success: true,
      data: {
        ...mockHealthyDiagnostics,
        disk: {
          ...mockHealthyDiagnostics.disk,
          usagePercent: 35,
        },
      },
    });

    render(<StorageHealthCard initialDiagnostics={mockHealthyDiagnostics} />);

    const refreshBtn = screen.getByRole('button', { name: /Atualizar/i });
    await user.click(refreshBtn);

    await waitFor(() => {
      expect(storageActions.getStorageDiagnosticsAction).toHaveBeenCalledTimes(1);
      expect(screen.getByText('35%')).toBeInTheDocument();
    });
  });

  it('executa a ação de higienização de armazenamento ao clicar no botão Higienizar', async () => {
    const user = userEvent.setup();
    vi.mocked(storageActions.runStorageCleanupAction).mockResolvedValueOnce({
      success: true,
      data: {
        scannedCount: 40,
        deletedCount: 5,
        preservedCount: 35,
        freedBytes: 15 * 1024 * 1024,
        errors: [],
      },
    });

    vi.mocked(storageActions.getStorageDiagnosticsAction).mockResolvedValueOnce({
      success: true,
      data: mockHealthyDiagnostics,
    });

    render(<StorageHealthCard initialDiagnostics={mockHealthyDiagnostics} />);

    const cleanBtn = screen.getByText('Higienizar Armazenamento');
    await user.click(cleanBtn);

    await waitFor(() => {
      expect(storageActions.runStorageCleanupAction).toHaveBeenCalledWith({ dryRun: false });
      expect(screen.getByText('Resultado da Higienização do Repositório:')).toBeInTheDocument();
    });
  });

  it('alterna exibição do guia de comandos da VPS ao clicar no botão Comandos VPS', async () => {
    const user = userEvent.setup();
    render(<StorageHealthCard initialDiagnostics={mockHealthyDiagnostics} />);

    expect(screen.queryByText('Guia Rápido de Comandos de Manutenção (Terminal SSH)')).not.toBeInTheDocument();

    const commandsBtn = screen.getByText('Comandos VPS');
    await user.click(commandsBtn);

    expect(screen.getByText('Guia Rápido de Comandos de Manutenção (Terminal SSH)')).toBeInTheDocument();
    expect(screen.getByText('Auditoria de Partição de Disco')).toBeInTheDocument();
    expect(screen.getByText('Mapeamento de Armazenamento Docker')).toBeInTheDocument();
  });
});
