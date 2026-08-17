// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  filterEntriesByPeriod,
  exportToCSV,
  exportToXLSX,
  exportToPDF,
  PERIOD_LABELS,
} from '../export-utils';
import type { SerializedAuditEntry } from '../audit-log-viewer';

const mockEntries: SerializedAuditEntry[] = [
  {
    id: 'e1',
    action: 'HOME_ATUALIZADA',
    entity: 'SystemSetting',
    entityId: 'home_sections',
    before: null,
    after: { test: 1 },
    createdAt: new Date().toISOString(), // Hoje
    user: { name: 'Admin Teste', email: 'admin@teste.com' },
  },
  {
    id: 'e2',
    action: 'ITEM_CRIADO',
    entity: 'Item',
    entityId: 'item12345',
    before: null,
    after: { title: 'Livro' },
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 dias atrás
    user: { name: 'Curador Teste', email: 'curador@teste.com' },
  },
  {
    id: 'e3',
    action: 'USUARIO_CRIADO',
    entity: 'User',
    entityId: 'user999',
    before: null,
    after: null,
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 dias atrás
    user: { name: 'Admin Teste', email: 'admin@teste.com' },
  },
  {
    id: 'e4',
    action: 'COLECAO_EXCLUIDA',
    entity: 'Collection',
    entityId: 'col456',
    before: null,
    after: null,
    createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(), // 40 dias atrás
    user: { name: 'Admin Teste', email: 'admin@teste.com' },
  },
];

describe('export-utils / filterEntriesByPeriod', () => {
  it('filtra apenas os registros de Hoje', () => {
    const result = filterEntriesByPeriod(mockEntries, 'hoje');
    expect(result.length).toBe(1);
    expect(result[0].id).toBe('e1');
  });

  it('filtra registros dos Últimos 7 dias', () => {
    const result = filterEntriesByPeriod(mockEntries, '7dias');
    expect(result.length).toBe(2); // e1 e e2
    expect(result.map((e) => e.id)).toEqual(['e1', 'e2']);
  });

  it('filtra registros dos Últimos 30 dias', () => {
    const result = filterEntriesByPeriod(mockEntries, '30dias');
    expect(result.length).toBe(3); // e1, e2, e3
    expect(result.map((e) => e.id)).toEqual(['e1', 'e2', 'e3']);
  });

  it('retorna tudo ao escolher o filtro tudo', () => {
    const result = filterEntriesByPeriod(mockEntries, 'tudo');
    expect(result.length).toBe(4);
  });
});

describe('exportToCSV / exportToXLSX / exportToPDF', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn().mockReturnValue('blob:mock-url'),
      revokeObjectURL: vi.fn(),
    });
  });

  it('gera arquivo CSV sem lançar exceção', () => {
    const clickSpy = vi.fn();
    const mockLink = {
      href: '',
      setAttribute: vi.fn(),
      click: clickSpy,
    };
    vi.spyOn(document, 'createElement').mockReturnValue(mockLink as unknown as HTMLAnchorElement);
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockLink as unknown as HTMLElement);
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockLink as unknown as HTMLElement);

    expect(() => exportToCSV(mockEntries, 'hoje')).not.toThrow();
    expect(clickSpy).toHaveBeenCalled();
  });

  it('gera arquivo XLSX sem lançar exceção', () => {
    const clickSpy = vi.fn();
    const mockLink = {
      href: '',
      setAttribute: vi.fn(),
      click: clickSpy,
    };
    vi.spyOn(document, 'createElement').mockReturnValue(mockLink as unknown as HTMLAnchorElement);
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockLink as unknown as HTMLElement);
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockLink as unknown as HTMLElement);

    expect(() => exportToXLSX(mockEntries, '7dias')).not.toThrow();
    expect(clickSpy).toHaveBeenCalled();
  });

  it('abre janela de impressão para PDF sem lançar exceção', () => {
    const mockWindow = {
      document: {
        write: vi.fn(),
        close: vi.fn(),
      },
    };
    vi.spyOn(window, 'open').mockReturnValue(mockWindow as unknown as Window);

    expect(() => exportToPDF(mockEntries, '30dias')).not.toThrow();
    expect(mockWindow.document.write).toHaveBeenCalled();
    expect(mockWindow.document.close).toHaveBeenCalled();
  });
});
