'use client';

import { useState, useRef, useEffect } from 'react';
import { Download, FileSpreadsheet, FileText, ChevronDown, X } from 'lucide-react';
import {
  type DashboardStatsData,
  exportDashboardData,
  generateDashboardPDFReport,
} from '@/lib/dashboard-report';
import { toast } from 'sonner';

interface ExportMenuProps {
  stats: DashboardStatsData;
}

export default function ExportMenu({ stats }: ExportMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [showExcelOptions, setShowExcelOptions] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // PDF Modal State
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfOptions, setPdfOptions] = useState({
    period: 'all',
    includeRecent: true,
    includeTopCollections: true,
  });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowExcelOptions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrint = async () => {
    setIsExporting(true);
    const toastId = toast.loading('Gerando Relatório PDF Executivo...');
    try {
      const res = await fetch(`/api/export-activity?period=${pdfOptions.period}`);
      const json = await res.json();
      const fetchedItems = json.items || [];

      generateDashboardPDFReport(stats, fetchedItems, pdfOptions);
      toast.success('Relatório PDF gerado com sucesso!', { id: toastId });
    } catch (e) {
      console.error(e);
      toast.error('Erro ao gerar relatório PDF', { id: toastId });
    } finally {
      setIsExporting(false);
      setShowPdfModal(false);
      setIsOpen(false);
      setShowExcelOptions(false);
    }
  };

  const handleDataExport = async (
    period: 'day' | 'week' | 'month' | 'all',
    format: 'csv' | 'xlsx',
  ) => {
    setIsExporting(true);
    const formatName = format.toUpperCase();
    const toastId = toast.loading(`Exportando dados em formato ${formatName}...`);
    try {
      const res = await fetch(`/api/export-activity?period=${period}`);
      const json = await res.json();
      const items = json.items || [];

      exportDashboardData(items, period, format);
      toast.success(`Exportação ${formatName} concluída! (${items.length} registros)`, { id: toastId });
    } catch (error) {
      console.error('Export failed', error);
      toast.error(`Falha ao exportar em ${formatName}`, { id: toastId });
    } finally {
      setIsExporting(false);
      setIsOpen(false);
      setShowExcelOptions(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (isOpen) setShowExcelOptions(false);
        }}
        className="inline-flex items-center gap-2 rounded-pill border border-line-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink shadow-xs transition-all hover:bg-surface-hover cursor-pointer"
      >
        <Download className="h-4 w-4 text-action" />
        Exportar
        <ChevronDown
          className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && !showPdfModal && (
        <div className="animate-in fade-in zoom-in-95 absolute right-0 z-30 mt-2 w-64 rounded-2xl border border-line-subtle bg-surface py-1.5 shadow-xl duration-150">
          <button
            onClick={() => setShowPdfModal(true)}
            className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-xs font-semibold text-ink transition-colors hover:bg-surface-hover cursor-pointer"
          >
            <FileText className="h-4 w-4 text-rose-600" />
            <div className="flex flex-col">
              <span>Relatório PDF Executivo</span>
              <span className="text-[10px] font-normal text-ink-muted">PDF com métricas e gráficos</span>
            </div>
          </button>

          <div className="border-t border-line-subtle">
            <button
              onClick={() => setShowExcelOptions(!showExcelOptions)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-ink transition-colors hover:bg-surface-hover cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                <span>Exportar Dados Brutos</span>
              </div>
              <ChevronDown
                className={`h-3 w-3 transition-transform ${showExcelOptions ? 'rotate-180' : '-rotate-90'}`}
              />
            </button>

            {showExcelOptions && (
              <div className="border-t border-line-subtle bg-raised/60 py-2">
                <div className="px-4 py-1 text-[10px] font-semibold text-ink-muted uppercase tracking-wider">
                  Período
                </div>
                {[
                  { id: 'day', label: 'Hoje' },
                  { id: 'week', label: 'Últimos 7 dias' },
                  { id: 'month', label: 'Últimos 30 dias' },
                  { id: 'all', label: 'Tudo' },
                ].map((periodObj) => (
                  <div
                    key={periodObj.id}
                    className="group relative flex w-full items-center px-4 py-1.5 text-xs text-ink-2"
                  >
                    <span className="flex-1 font-medium">{periodObj.label}</span>
                    <div className="flex gap-1">
                      <button
                        disabled={isExporting}
                        onClick={() =>
                          handleDataExport(
                            periodObj.id as 'day' | 'week' | 'month' | 'all',
                            'csv',
                          )
                        }
                        className="rounded-md border border-line-subtle bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink shadow-2xs hover:bg-emerald-50 hover:text-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
                        title="Baixar como CSV (UTF-8 com suporte a Excel)"
                      >
                        CSV
                      </button>
                      <button
                        disabled={isExporting}
                        onClick={() =>
                          handleDataExport(
                            periodObj.id as 'day' | 'week' | 'month' | 'all',
                            'xlsx',
                          )
                        }
                        className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 shadow-2xs hover:bg-emerald-100 transition-colors cursor-pointer disabled:opacity-50"
                        title="Baixar Planilha Excel nativa"
                      >
                        XLSX
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showPdfModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="animate-in zoom-in-95 duration-150 w-full max-w-md rounded-2xl border border-line-subtle bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-line-subtle">
              <h3 className="text-base font-bold text-ink">Configurar Relatório PDF Executivo</h3>
              <button
                onClick={() => setShowPdfModal(false)}
                className="rounded-full p-1 text-ink-muted hover:bg-surface-hover hover:text-ink cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold text-ink-2">
                  Período da Atividade Recente
                </label>
                <select
                  className="w-full rounded-md border border-line-subtle bg-surface p-2.5 text-xs text-ink font-medium focus:border-action focus:outline-none shadow-2xs"
                  value={pdfOptions.period}
                  onChange={(e) =>
                    setPdfOptions({ ...pdfOptions, period: e.target.value })
                  }
                >
                  <option value="all">Todo o Histórico</option>
                  <option value="month">Últimos 30 dias</option>
                  <option value="week">Últimos 7 dias</option>
                  <option value="day">Hoje</option>
                </select>
              </div>

              <div className="space-y-2.5 pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded border-line-subtle text-action focus:ring-action"
                    checked={pdfOptions.includeRecent}
                    onChange={(e) =>
                      setPdfOptions({ ...pdfOptions, includeRecent: e.target.checked })
                    }
                  />
                  <span className="text-xs font-medium text-ink-2">
                    Incluir tabela de Adições e Atividades Recentes
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded border-line-subtle text-action focus:ring-action"
                    checked={pdfOptions.includeTopCollections}
                    onChange={(e) =>
                      setPdfOptions({
                        ...pdfOptions,
                        includeTopCollections: e.target.checked,
                      })
                    }
                  />
                  <span className="text-xs font-medium text-ink-2">
                    Incluir Ranking de Coleções em Destaque
                  </span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-line-subtle pt-4">
              <button
                onClick={() => setShowPdfModal(false)}
                className="rounded-pill border border-line-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink-2 hover:bg-surface-hover cursor-pointer"
              >
                Cancelar
              </button>
              <button
                disabled={isExporting}
                onClick={handlePrint}
                className="flex items-center gap-2 rounded-pill bg-action px-5 py-2 text-xs font-semibold text-on-action hover:bg-action-hover disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {isExporting ? 'Gerando...' : 'Gerar Documento'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
