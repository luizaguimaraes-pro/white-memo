import { PublishStatus, type MediaType } from '@/generated/prisma';
import { resolveBrandColor } from '@/lib/brand/color-utils';

export interface ExportItem {
  id: string;
  title: string;
  type: MediaType | string;
  status: PublishStatus | string;
  createdAt: string;
  createdBy?: { name: string };
}

export interface DashboardStatsData {
  total: number;
  publicados: number;
  emRevisao: number;
  rascunhos: number;
  colecoes: number;
  grupos: number;
  institutionName: string;
  brandColor?: string;
  distribuicaoData: { name: string; value: number; fill: string }[];
  statusData: { name: string; value: number; fill: string }[];
  crescimentoData: { name: string; value: number }[];
  topCollections: { title: string; _count: { items: number } }[];
  recentes: {
    id: string;
    title: string;
    type: MediaType | string;
    status: PublishStatus | string;
    createdAt: Date | string;
  }[];
}

export interface PdfReportOptions {
  period: string; // 'day' | 'week' | 'month' | 'all'
  includeRecent: boolean;
  includeTopCollections: boolean;
  brandColor?: string;
}

export const REPORT_PERIOD = {
  DAY: 'day',
  WEEK: 'week',
  MONTH: 'month',
  ALL: 'all',
} as const;

export const REPORT_PERIODS = [
  REPORT_PERIOD.DAY,
  REPORT_PERIOD.WEEK,
  REPORT_PERIOD.MONTH,
  REPORT_PERIOD.ALL,
] as const;

export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export const PERIOD_LABELS_MAP: Record<string, string> = {
  [REPORT_PERIOD.DAY]: 'Hoje',
  [REPORT_PERIOD.WEEK]: 'Últimos 7 dias',
  [REPORT_PERIOD.MONTH]: 'Últimos 30 dias',
  [REPORT_PERIOD.ALL]: 'Todo o Histórico',
};

export const REPORT_FORMAT = {
  CSV: 'csv',
  XLSX: 'xlsx',
} as const;

export const REPORT_FORMATS = [
  REPORT_FORMAT.CSV,
  REPORT_FORMAT.XLSX,
] as const;

export type ReportFormat = (typeof REPORT_FORMATS)[number];

const STATUS_LABELS_MAP: Record<string, string> = {
  [PublishStatus.PUBLICADO]: 'Publicado',
  [PublishStatus.EM_REVISAO]: 'Em Revisão',
  [PublishStatus.RASCUNHO]: 'Incompleto (Rascunho)',
  [PublishStatus.APROVADO]: 'Aprovado',
  [PublishStatus.ARQUIVADO]: 'Arquivado',
};

export function exportDashboardData(
  items: ExportItem[],
  period: string,
  format: ReportFormat,
  options?: { brandColor?: string; institutionName?: string },
) {
  const currentDateStr = new Date().toLocaleDateString('pt-BR');
  const headerColor = resolveBrandColor(options?.brandColor);

  if (format === REPORT_FORMAT.CSV) {
    const headers = [
      'ID',
      'Título',
      'Tipo / Recurso',
      'Status',
      'Data Atual',
      'Data de Criação',
      'Criado Por',
    ];

    const rows = items.map((item) => {
      const createdDateStr = new Date(item.createdAt).toLocaleDateString('pt-BR');
      const author = item.createdBy?.name || 'Sistema';
      const statusLabel = STATUS_LABELS_MAP[item.status] || item.status;

      return [
        item.id,
        `"${item.title.replace(/"/g, '""')}"`,
        item.type,
        statusLabel,
        currentDateStr,
        createdDateStr,
        `"${author.replace(/"/g, '""')}"`,
      ];
    });

    const csvContent =
      '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const fileName = `relatorio_visao_geral_${period}_${new Date().toISOString().split('T')[0]}.csv`;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } else if (format === REPORT_FORMAT.XLSX) {
    const sanitizeXml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    const rowsXml = items
      .map((item) => {
        const createdDateStr = new Date(item.createdAt).toLocaleDateString('pt-BR');
        const author = item.createdBy?.name || 'Sistema';
        const statusLabel = STATUS_LABELS_MAP[item.status] || item.status;

        return `<Row>
          <Cell><Data ss:Type="String">${sanitizeXml(item.id)}</Data></Cell>
          <Cell><Data ss:Type="String">${sanitizeXml(item.title)}</Data></Cell>
          <Cell><Data ss:Type="String">${sanitizeXml(item.type)}</Data></Cell>
          <Cell><Data ss:Type="String">${sanitizeXml(statusLabel)}</Data></Cell>
          <Cell><Data ss:Type="String">${sanitizeXml(currentDateStr)}</Data></Cell>
          <Cell><Data ss:Type="String">${sanitizeXml(createdDateStr)}</Data></Cell>
          <Cell><Data ss:Type="String">${sanitizeXml(author)}</Data></Cell>
        </Row>`;
      })
      .join('');

    const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="${headerColor}" ss:Pattern="Solid"/>
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Adições no Acervo">
  <Table>
   <Column ss:Width="160"/>
   <Column ss:Width="220"/>
   <Column ss:Width="140"/>
   <Column ss:Width="120"/>
   <Column ss:Width="110"/>
   <Column ss:Width="120"/>
   <Column ss:Width="160"/>
   <Row ss:StyleID="Header">
    <Cell><Data ss:Type="String">ID</Data></Cell>
    <Cell><Data ss:Type="String">Título</Data></Cell>
    <Cell><Data ss:Type="String">Tipo / Recurso</Data></Cell>
    <Cell><Data ss:Type="String">Status</Data></Cell>
    <Cell><Data ss:Type="String">Data Atual</Data></Cell>
    <Cell><Data ss:Type="String">Data de Criação</Data></Cell>
    <Cell><Data ss:Type="String">Criado Por</Data></Cell>
   </Row>
   ${rowsXml}
  </Table>
 </Worksheet>
</Workbook>`;

    const blob = new Blob([xmlContent], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const fileName = `relatorio_visao_geral_${period}_${new Date().toISOString().split('T')[0]}.xlsx`;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

/** Gerador de Gráfico de Pizza em Canvas HTML5 */
export function generatePieChartImage(
  chartData: { label: string; value: number; color: string }[],
  title: string,
): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 500;
  canvas.height = 280;
  const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 500, 280);

  const total = chartData.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return '';

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 250, 30);

  let startAngle = -0.5 * Math.PI;
  const centerX = 140;
  const centerY = 155;
  const radius = 95;

  chartData.forEach((item) => {
    const sliceAngle = (item.value / total) * 2 * Math.PI;
    if (sliceAngle <= 0) return;

    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = item.color;
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    if (sliceAngle > 0.3) {
      const textAngle = startAngle + sliceAngle / 2;
      const textX = centerX + Math.cos(textAngle) * (radius * 0.65);
      const textY = centerY + Math.sin(textAngle) * (radius * 0.65);

      const percentage = Math.round((item.value / total) * 100);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Helvetica, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${percentage}%`, textX, textY);
    }
    startAngle += sliceAngle;
  });

  let legendY = 65;
  const legendX = 275;
  chartData.forEach((item) => {
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(legendX + 8, legendY - 4, 7, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.font = '13px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    let labelText = item.label;
    if (labelText.length > 18) labelText = labelText.substring(0, 15) + '...';
    ctx.fillText(labelText, legendX + 22, legendY);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(item.value.toLocaleString('pt-BR'), legendX + 205, legendY);

    legendY += 26;
  });

  return canvas.toDataURL('image/png');
}

/** Gerador de Gráfico de Barras em Canvas HTML5 */
export function generateBarChartImage(
  data: { name: string; value: number }[],
  title: string,
  brandColor?: string,
): string {
  if (typeof document === 'undefined') return '';
  const fillBrand = resolveBrandColor(brandColor);
  const canvas = document.createElement('canvas');
  canvas.width = 500;
  canvas.height = 280;
  const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 500, 280);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 250, 30);

  if (data.length === 0) return canvas.toDataURL('image/png');

  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const chartLeft = 50;
  const chartRight = 460;
  const chartBottom = 230;
  const chartTop = 60;
  const chartHeight = chartBottom - chartTop;
  const barWidth = Math.min(45, (chartRight - chartLeft) / data.length - 15);
  const gap = (chartRight - chartLeft - data.length * barWidth) / (data.length + 1);

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = chartBottom - (chartHeight / 4) * i;
    const gridValue = Math.round((maxValue / 4) * i);
    ctx.beginPath();
    ctx.moveTo(chartLeft, y);
    ctx.lineTo(chartRight, y);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '10px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(gridValue.toString(), chartLeft - 8, y + 3);
  }

  data.forEach((item, index) => {
    const x = chartLeft + gap + index * (barWidth + gap);
    const barHeight = (item.value / maxValue) * chartHeight;
    const y = chartBottom - barHeight;

    ctx.fillStyle = fillBrand;
    ctx.beginPath();
    const r = Math.min(6, barHeight / 2);
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, barWidth, barHeight, [r, r, 0, 0]);
    } else {
      ctx.rect(x, y, barWidth, barHeight);
    }
    ctx.fill();

    if (item.value > 0) {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px Helvetica, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.value.toString(), x + barWidth / 2, y - 6);
    }

    ctx.fillStyle = '#475569';
    ctx.font = '12px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.name, x + barWidth / 2, chartBottom + 20);
  });

  return canvas.toDataURL('image/png');
}

/** Gerador de Gráfico de Progresso (Top Coleções) em Canvas HTML5 */
export function generateTopCollectionsChartImage(
  collections: { title: string; _count: { items: number } }[],
  title: string,
  brandColor?: string,
): string {
  if (typeof document === 'undefined') return '';
  const fillBrand = resolveBrandColor(brandColor);
  const canvas = document.createElement('canvas');
  canvas.width = 500;
  canvas.height = 280;
  const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 500, 280);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 250, 30);

  if (collections.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px Helvetica, Arial, sans-serif';
    ctx.fillText('Nenhuma coleção cadastrada', 250, 150);
    return canvas.toDataURL('image/png');
  }

  const maxCount = Math.max(...collections.map((c) => c._count.items), 1);
  let startY = 65;

  collections.slice(0, 5).forEach((col) => {
    const percentage = (col._count.items / maxCount) * 100;
    const barWidth = Math.max(6, (percentage / 100) * 440);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'left';

    let displayTitle = col.title;
    if (displayTitle.length > 42) displayTitle = displayTitle.substring(0, 40) + '...';
    ctx.fillText(displayTitle, 30, startY);

    ctx.fillStyle = fillBrand;
    ctx.textAlign = 'right';
    ctx.fillText(`${col._count.items.toLocaleString('pt-BR')} itens`, 470, startY);

    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(30, startY + 8, 440, 10, 5);
    } else {
      ctx.rect(30, startY + 8, 440, 10);
    }
    ctx.fill();

    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(30, startY + 8, barWidth, 10, 5);
    } else {
      ctx.rect(30, startY + 8, barWidth, 10);
    }
    ctx.fill();

    startY += 40;
  });

  return canvas.toDataURL('image/png');
}

export function generateDashboardPDFReport(
  stats: DashboardStatsData,
  activityItems: ExportItem[],
  options: PdfReportOptions,
) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const periodText = PERIOD_LABELS_MAP[options.period] || 'Todo o Histórico';
  const currentDateStr = new Date().toLocaleString('pt-BR');
  const brandColor = resolveBrandColor(options.brandColor || stats.brandColor);

  // Gerar Todos os Gráficos em Imagem Base64
  const distribuicaoChartData = stats.distribuicaoData.map((d) => ({
    label: d.name,
    value: d.value,
    color: d.fill || brandColor,
  }));

  const statusChartData = stats.statusData.map((d) => ({
    label: d.name,
    value: d.value,
    color: d.fill || '#10b981',
  }));

  const distribuicaoPieImg = generatePieChartImage(
    distribuicaoChartData,
    'Distribuição por Tipo',
  );
  const statusPieImg = generatePieChartImage(statusChartData, 'Status do Acervo');

  const crescimentoBarImg = generateBarChartImage(
    stats.crescimentoData,
    'Crescimento (Últimos 6 Meses)',
    brandColor,
  );

  const topCollectionsImg = generateTopCollectionsChartImage(
    stats.topCollections,
    'Top 5 Coleções (Por Volume)',
    brandColor,
  );

  const recentRows = options.includeRecent
    ? activityItems
        .slice(0, 100)
        .map((item) => {
          const createdDateStr = new Date(item.createdAt).toLocaleDateString('pt-BR');
          const author = item.createdBy?.name || 'Sistema';
          const statusLabel = STATUS_LABELS_MAP[item.status] || item.status;

          return `
      <tr>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-family: monospace; font-size: 11px;">${item.id.slice(0, 12)}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${item.title}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${item.type}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><span style="background: #f1f5f9; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600;">${statusLabel}</span></td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${createdDateStr}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${author}</td>
      </tr>
    `;
        })
        .join('')
    : '';

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Relatório Executivo da Visão Geral - ${stats.institutionName}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 15px; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid ${brandColor}; padding-bottom: 12px; margin-bottom: 20px; }
          .title { font-size: 22px; font-weight: 800; color: #1e293b; margin: 0; }
          .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
          .meta { font-size: 11px; text-align: right; color: #475569; }
          .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
          .kpi-card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 16px; background: #f8fafc; }
          .kpi-title { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; }
          .kpi-value { font-size: 22px; font-weight: 800; color: ${brandColor}; margin-top: 4px; }
          .section-title { font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 20px; margin-bottom: 12px; border-left: 4px solid ${brandColor}; padding-left: 8px; }
          .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; }
          .chart-card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 10px; background: #ffffff; text-align: center; }
          .chart-img { width: 100%; height: auto; max-height: 220px; object-fit: contain; }
          table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 12px; }
          th { background-color: #f1f5f9; text-align: left; padding: 8px 12px; font-size: 11px; text-transform: uppercase; color: #475569; border-bottom: 2px solid #cbd5e1; }
          .footer { margin-top: 30px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="title">Relatório Executivo da Visão Geral</h1>
            <div class="subtitle">${stats.institutionName}</div>
          </div>
          <div class="meta">
            <div><strong>Período Analisado:</strong> ${periodText}</div>
            <div><strong>Data de Emissão:</strong> ${currentDateStr}</div>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-title">Itens no Acervo</div>
            <div class="kpi-value">${stats.total.toLocaleString('pt-BR')}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-title">Itens Publicados</div>
            <div class="kpi-value" style="color: #10b981;">${stats.publicados.toLocaleString('pt-BR')}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-title">Aguardando Revisão</div>
            <div class="kpi-value" style="color: #f59e0b;">${stats.emRevisao.toLocaleString('pt-BR')}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-title">Itens Incompletos</div>
            <div class="kpi-value" style="color: #64748b;">${stats.rascunhos.toLocaleString('pt-BR')}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-title">Coleções Cadastradas</div>
            <div class="kpi-value" style="color: #0ea5e9;">${stats.colecoes.toLocaleString('pt-BR')}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-title">Grupos Temáticos</div>
            <div class="kpi-value" style="color: #8b5cf6;">${stats.grupos.toLocaleString('pt-BR')}</div>
          </div>
        </div>

        <div class="section-title">Gráficos de Distribuição do Acervo</div>
        <div class="grid-2">
          <div class="chart-card">
            ${
              distribuicaoPieImg
                ? `<img src="${distribuicaoPieImg}" class="chart-img" alt="Distribuição por Tipo" />`
                : '<p style="color: #94a3b8; padding: 20px;">Sem dados de distribuição por tipo</p>'
            }
          </div>
          <div class="chart-card">
            ${
              statusPieImg
                ? `<img src="${statusPieImg}" class="chart-img" alt="Status do Acervo" />`
                : '<p style="color: #94a3b8; padding: 20px;">Sem dados de status do acervo</p>'
            }
          </div>
        </div>

        <div class="section-title">Análise de Crescimento e Principais Coleções</div>
        <div class="grid-2">
          <div class="chart-card">
            ${
              crescimentoBarImg
                ? `<img src="${crescimentoBarImg}" class="chart-img" alt="Crescimento (Últimos 6 Meses)" />`
                : '<p style="color: #94a3b8; padding: 20px;">Sem dados de crescimento</p>'
            }
          </div>
          <div class="chart-card">
            ${
              options.includeTopCollections && topCollectionsImg
                ? `<img src="${topCollectionsImg}" class="chart-img" alt="Top 5 Coleções" />`
                : '<p style="color: #94a3b8; padding: 20px;">Sem dados de coleções</p>'
            }
          </div>
        </div>

        ${
          options.includeRecent && activityItems.length > 0
            ? `
          <div class="section-title">Adições e Atividades no Período (${activityItems.length} registros)</div>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Título / Nome</th>
                <th>Tipo</th>
                <th>Status</th>
                <th>Data de Criação</th>
                <th>Criado Por</th>
              </tr>
            </thead>
            <tbody>
              ${recentRows}
            </tbody>
          </table>
        `
            : ''
        }

        <div class="footer">
          Relatório Executivo Oficial gerado automaticamente pelo Sistema Centro de Memória em ${currentDateStr}
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            }, 300);
          };
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
