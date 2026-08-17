export interface ExportItem {
  id: string;
  title: string;
  type: string;
  status: string;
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
  distribuicaoData: { name: string; value: number; fill: string }[];
  statusData: { name: string; value: number; fill: string }[];
  crescimentoData: { name: string; value: number }[];
  topCollections: { title: string; _count: { items: number } }[];
  recentes: {
    id: string;
    title: string;
    type: string;
    status: string;
    createdAt: Date | string;
  }[];
}

export interface PdfReportOptions {
  period: string; // 'day' | 'week' | 'month' | 'all'
  includeRecent: boolean;
  includeTopCollections: boolean;
}

export const PERIOD_LABELS_MAP: Record<string, string> = {
  day: 'Hoje',
  week: 'Últimos 7 dias',
  month: 'Últimos 30 dias',
  all: 'Todo o Histórico',
};

const STATUS_LABELS_MAP: Record<string, string> = {
  PUBLICADO: 'Publicado',
  EM_REVISAO: 'Em Revisão',
  RASCUNHO: 'Incompleto (Rascunho)',
  APROVADO: 'Aprovado',
  ARQUIVADO: 'Arquivado',
};

export function exportDashboardData(
  items: ExportItem[],
  period: string,
  format: 'csv' | 'xlsx',
) {
  const periodLabel = PERIOD_LABELS_MAP[period] || 'Exportação';
  const currentDateStr = new Date().toLocaleDateString('pt-BR');

  if (format === 'csv') {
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
  } else if (format === 'xlsx') {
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
   <Interior ss:Color="#2563EB" ss:Pattern="Solid"/>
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

export function generateDashboardPDFReport(
  stats: DashboardStatsData,
  activityItems: ExportItem[],
  options: PdfReportOptions,
) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const periodText = PERIOD_LABELS_MAP[options.period] || 'Todo o Histórico';
  const currentDateStr = new Date().toLocaleString('pt-BR');

  const distribuicaoRows = stats.distribuicaoData
    .map(
      (d) => `
    <tr>
      <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${d.name}</td>
      <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700;">${d.value.toLocaleString('pt-BR')}</td>
    </tr>
  `,
    )
    .join('');

  const statusRows = stats.statusData
    .map(
      (d) => `
    <tr>
      <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${d.name}</td>
      <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700;">${d.value.toLocaleString('pt-BR')}</td>
    </tr>
  `,
    )
    .join('');

  const topCollectionsRows = options.includeTopCollections
    ? stats.topCollections
        .map(
          (c) => `
      <tr>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${c.title}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700;">${c._count.items.toLocaleString('pt-BR')} itens</td>
      </tr>
    `,
        )
        .join('')
    : '';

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
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #2563eb; padding-bottom: 12px; margin-bottom: 20px; }
          .title { font-size: 22px; font-weight: 800; color: #1e293b; margin: 0; }
          .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
          .meta { font-size: 11px; text-align: right; color: #475569; }
          .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
          .kpi-card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 16px; background: #f8fafc; }
          .kpi-title { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; }
          .kpi-value { font-size: 22px; font-weight: 800; color: #2563eb; margin-top: 4px; }
          .section-title { font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 24px; margin-bottom: 10px; border-left: 4px solid #2563eb; padding-left: 8px; }
          .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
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

        <div class="grid-2">
          <div>
            <div class="section-title">Distribuição por Tipo</div>
            <table>
              <thead>
                <tr>
                  <th>Tipo / Mídia</th>
                  <th style="text-align: right;">Quantidade</th>
                </tr>
              </thead>
              <tbody>
                ${distribuicaoRows}
              </tbody>
            </table>
          </div>

          <div>
            <div class="section-title">Status do Acervo</div>
            <table>
              <thead>
                <tr>
                  <th>Status</th>
                  <th style="text-align: right;">Quantidade</th>
                </tr>
              </thead>
              <tbody>
                ${statusRows}
              </tbody>
            </table>
          </div>
        </div>

        ${
          options.includeTopCollections && stats.topCollections.length > 0
            ? `
          <div class="section-title">Top Coleções por Volume</div>
          <table>
            <thead>
              <tr>
                <th>Nome da Coleção</th>
                <th style="text-align: right;">Volume de Itens</th>
              </tr>
            </thead>
            <tbody>
              ${topCollectionsRows}
            </tbody>
          </table>
        `
            : ''
        }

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
            window.print();
            setTimeout(function() { window.close(); }, 500);
          };
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
