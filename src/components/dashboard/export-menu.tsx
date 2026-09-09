'use client';

import { useState, useRef, useEffect } from 'react';
import {
  HiArrowDownTray,
  HiTableCells,
  HiDocumentText,
  HiChevronDown,
  HiXMark,
} from 'react-icons/hi2';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import {
  type DashboardStatsData,
  exportDashboardData,
  generateDashboardPDFReport,
} from '@/lib/dashboard-report';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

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
  useBodyScrollLock(showPdfModal);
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

      generateDashboardPDFReport(stats, fetchedItems, {
        ...pdfOptions,
        brandColor: stats.brandColor,
      });
      toast.success('Relatório PDF gerado com sucesso!', { id: toastId });
    } catch (e) {
      logger.error({ error: e, context: 'generateDashboardPDFReport' }, 'Erro ao gerar relatório PDF');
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

      exportDashboardData(items, period, format, {
        brandColor: stats.brandColor,
        institutionName: stats.institutionName,
      });
      toast.success(`Exportação ${formatName} concluída! (${items.length} registros)`, { id: toastId });
    } catch (error) {
      logger.error({ error, format, context: 'handleDataExport' }, 'Falha ao exportar dados');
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
        className="inline-flex items-center gap-2 rounded-pill border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition-all hover:bg-slate-50 cursor-pointer"
      >
        <HiArrowDownTray className="h-4 w-4 text-action" />
        Exportar
        <HiChevronDown
          className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && !showPdfModal && (
        <div className="animate-in fade-in zoom-in-95 absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl py-1.5 duration-150">
          <button
            onClick={() => setShowPdfModal(true)}
            className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <HiDocumentText className="h-4 w-4 text-rose-600 shrink-0" />
            <div className="flex flex-col">
              <span>Relatório PDF Executivo</span>
              <span className="text-[10px] font-normal text-slate-500">PDF com métricas e gráficos</span>
            </div>
          </button>

          <div className="border-t border-slate-200">
            <button
              onClick={() => setShowExcelOptions(!showExcelOptions)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <HiTableCells className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Exportar Dados Brutos</span>
              </div>
              <HiChevronDown
                className={`h-3 w-3 transition-transform ${showExcelOptions ? 'rotate-180' : '-rotate-90'}`}
              />
            </button>

            {showExcelOptions && (
              <div className="border-t border-slate-200 bg-slate-50 py-2">
                <div className="px-4 py-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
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
                    className="group relative flex w-full items-center px-4 py-1.5 text-xs text-slate-700"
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
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 shadow-2xs hover:bg-emerald-50 hover:text-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="animate-in zoom-in-95 duration-150 w-full max-w-md rounded-2xl border border-slate-200 bg-white text-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Configurar Relatório PDF Executivo</h3>
              <button
                onClick={() => setShowPdfModal(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <HiXMark className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700">
                  Período da Atividade Recente
                </label>
                <select
                  className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-xs text-slate-800 font-medium focus:border-action focus:outline-none shadow-2xs"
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
                    className="rounded border-slate-300 text-action focus:ring-action"
                    checked={pdfOptions.includeRecent}
                    onChange={(e) =>
                      setPdfOptions({ ...pdfOptions, includeRecent: e.target.checked })
                    }
                  />
                  <span className="text-xs font-medium text-slate-700">
                    Incluir tabela de Adições e Atividades Recentes
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded border-slate-300 text-action focus:ring-action"
                    checked={pdfOptions.includeTopCollections}
                    onChange={(e) =>
                      setPdfOptions({
                        ...pdfOptions,
                        includeTopCollections: e.target.checked,
                      })
                    }
                  />
                  <span className="text-xs font-medium text-slate-700">
                    Incluir Ranking de Coleções em Destaque
                  </span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                onClick={() => setShowPdfModal(false)}
                className="rounded-pill border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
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
