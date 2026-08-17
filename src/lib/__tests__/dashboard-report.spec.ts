// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  exportDashboardData,
  generateDashboardPDFReport,
  type DashboardStatsData,
  type ExportItem,
} from '../dashboard-report';

const mockStats: DashboardStatsData = {
  total: 100,
  publicados: 80,
  emRevisao: 10,
  rascunhos: 10,
  colecoes: 5,
  grupos: 2,
  institutionName: 'Centro de Memória Teste',
  distribuicaoData: [{ name: 'Imagens', value: 50, fill: '#0ea5e9' }],
  statusData: [{ name: 'Publicado', value: 80, fill: '#10b981' }],
  crescimentoData: [{ name: 'Jan.', value: 10 }],
  topCollections: [{ title: 'Coleção 1', _count: { items: 25 } }],
  recentes: [],
};

const mockActivityItems: ExportItem[] = [
  {
    id: 'item-1',
    title: 'Fotografia Histórica',
    type: 'Acervo (IMAGEM)',
    status: 'PUBLICADO',
    createdAt: new Date().toISOString(),
    createdBy: { name: 'Curador Teste' },
  },
  {
    id: 'col-1',
    title: 'Coleção Arquitetura',
    type: 'Coleção',
    status: 'PUBLICADO',
    createdAt: new Date().toISOString(),
    createdBy: { name: 'Admin Teste' },
  },
];

describe('dashboard-report export functions', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn().mockReturnValue('blob:mock-url'),
      revokeObjectURL: vi.fn(),
    });
  });

  it('exporta dados da visão geral para CSV sem erros', () => {
    const clickSpy = vi.fn();
    const mockLink = {
      href: '',
      setAttribute: vi.fn(),
      click: clickSpy,
    };
    vi.spyOn(document, 'createElement').mockReturnValue(mockLink as unknown as HTMLAnchorElement);
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockLink as unknown as HTMLElement);
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockLink as unknown as HTMLElement);

    expect(() => exportDashboardData(mockActivityItems, 'day', 'csv')).not.toThrow();
    expect(clickSpy).toHaveBeenCalled();
  });

  it('exporta dados da visão geral para XLSX sem erros', () => {
    const clickSpy = vi.fn();
    const mockLink = {
      href: '',
      setAttribute: vi.fn(),
      click: clickSpy,
    };
    vi.spyOn(document, 'createElement').mockReturnValue(mockLink as unknown as HTMLAnchorElement);
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockLink as unknown as HTMLElement);
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockLink as unknown as HTMLElement);

    expect(() => exportDashboardData(mockActivityItems, 'month', 'xlsx')).not.toThrow();
    expect(clickSpy).toHaveBeenCalled();
  });

  it('gera relatório PDF da visão geral via janela de impressão sem erros', () => {
    const mockWindow = {
      document: {
        write: vi.fn(),
        close: vi.fn(),
      },
    };
    vi.spyOn(window, 'open').mockReturnValue(mockWindow as unknown as Window);

    expect(() =>
      generateDashboardPDFReport(mockStats, mockActivityItems, {
        period: 'all',
        includeRecent: true,
        includeTopCollections: true,
      }),
    ).not.toThrow();
    expect(mockWindow.document.write).toHaveBeenCalled();
    expect(mockWindow.document.close).toHaveBeenCalled();
  });
});
