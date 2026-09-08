import type { SerializedAuditEntry } from './audit-log-viewer';
import { resolveBrandColor } from '@/lib/brand/color-utils';
import { AuditEntity } from '@/lib/constants';

export const PERIOD_FILTER = {
  HOJE: 'hoje',
  SETE_DIAS: '7dias',
  TRINTA_DIAS: '30dias',
  TUDO: 'tudo',
} as const;

export type PeriodFilter = (typeof PERIOD_FILTER)[keyof typeof PERIOD_FILTER];

export const SYSTEM_SETTING_SUBKEYS = {
  HOME_SECTIONS: 'home_sections',
  HOME_IMAGES: 'home_images',
  BRAND_CONFIG: 'brand_config',
} as const;

export interface AuditExportOptions {
  brandColor?: string;
  institutionName?: string;
}

export const PERIOD_LABELS: Record<PeriodFilter, string> = {
  [PERIOD_FILTER.HOJE]: 'Hoje',
  [PERIOD_FILTER.SETE_DIAS]: 'Últimos 7 dias',
  [PERIOD_FILTER.TRINTA_DIAS]: 'Últimos 30 dias',
  [PERIOD_FILTER.TUDO]: 'Todo o Histórico',
};

const ACTION_LABELS: Record<string, string> = {
  HOME_ATUALIZADA: 'Home atualizada',
  HOME_IMAGEM_ENVIADA: 'Imagem enviada para a Home',
  HOME_IMAGEM_REMOVIDA: 'Imagem da Home removida',
  HOME_RESTAURADA: 'Home restaurada do arquivo',
  APARENCIA_ATUALIZADA: 'Aparência alterada',
  ITEM_CRIADO: 'Item de acervo criado',
  ITEM_ATUALIZADO: 'Item de acervo alterado',
  ITEM_EXCLUIDO: 'Item de acervo excluído',
  COLECAO_CRIADA: 'Coleção criada',
  COLECAO_ATUALIZADA: 'Coleção alterada',
  COLECAO_EXCLUIDA: 'Coleção excluída',
  GRUPO_CRIADO: 'Grupo criado',
  GRUPO_ATUALIZADO: 'Grupo alterado',
  GRUPO_EXCLUIDO: 'Grupo excluído',
  PESSOA_CRIADA: 'Personalidade criada',
  PESSOA_EDITADA: 'Personalidade alterada',
  PESSOA_EXCLUIDA: 'Personalidade excluída',
  USUARIO_CRIADO: 'Novo usuário cadastrado',
  USUARIO_ATUALIZADO: 'Usuário alterado',
  USUARIO_EXCLUIDO: 'Usuário excluído',
  SENHA_ALTERADA: 'Senha alterada',
  LOGIN: 'Login efetuado',
  CADASTRO: 'Conta cadastrada',
};

function getActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

function getEntityLabel(entity: string, entityId: string): string {
  if (entity === AuditEntity.SystemSetting) {
    if (entityId === SYSTEM_SETTING_SUBKEYS.HOME_SECTIONS) return 'Home: Seções da Página';
    if (entityId === SYSTEM_SETTING_SUBKEYS.HOME_IMAGES) return 'Home: Mídias & Imagens';
    if (entityId === SYSTEM_SETTING_SUBKEYS.BRAND_CONFIG) return 'Configuração da Marca';
    return `Configuração (${entityId})`;
  }
  const map: Record<string, string> = {
    [AuditEntity.Item]: 'Acervo (Item)',
    [AuditEntity.Collection]: 'Coleção',
    [AuditEntity.Group]: 'Grupo',
    [AuditEntity.Person]: 'Personalidade',
    [AuditEntity.User]: 'Usuário',
  };
  const label = map[entity] ?? entity;
  return `${label} #${entityId.slice(0, 8)}`;
}

export function filterEntriesByPeriod(
  entries: SerializedAuditEntry[],
  period: PeriodFilter,
): SerializedAuditEntry[] {
  if (period === PERIOD_FILTER.TUDO) return entries;

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === PERIOD_FILTER.HOJE) {
    return entries.filter((e) => new Date(e.createdAt) >= startOfDay);
  }

  if (period === PERIOD_FILTER.SETE_DIAS) {
    const sevenDaysAgo = new Date(startOfDay);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return entries.filter((e) => new Date(e.createdAt) >= sevenDaysAgo);
  }

  if (period === PERIOD_FILTER.TRINTA_DIAS) {
    const thirtyDaysAgo = new Date(startOfDay);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return entries.filter((e) => new Date(e.createdAt) >= thirtyDaysAgo);
  }

  return entries;
}

/** Exporta para arquivo CSV codificado em UTF-8 com BOM */
export function exportToCSV(
  entries: SerializedAuditEntry[],
  period: PeriodFilter,
  _options?: AuditExportOptions,
) {
  const periodLabel = PERIOD_LABELS[period];
  const headers = [
    'Data e Hora',
    'Ação',
    'Código da Ação',
    'Autor',
    'E-mail do Autor',
    'Entidade',
    'ID da Entidade',
  ];

  const rows = entries.map((entry) => {
    const dateStr = new Date(entry.createdAt).toLocaleString('pt-BR');
    const actionLabel = getActionLabel(entry.action);
    const authorName = entry.user?.name ?? 'Sistema';
    const authorEmail = entry.user?.email ?? 'N/A';
    const entityName = getEntityLabel(entry.entity, entry.entityId);

    return [
      dateStr,
      actionLabel,
      entry.action,
      authorName,
      authorEmail,
      entityName,
      entry.entityId,
    ].map((val) => `"${String(val).replace(/"/g, '""')}"`);
  });

  const csvContent =
    '\uFEFF' +
    [headers.map((h) => `"${h}"`).join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const fileName = `historico-de-alteracoes-${periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Exporta para planilha nativa Excel (.xlsx / Spreadsheet XML) com cores dinâmicas */
export function exportToXLSX(
  entries: SerializedAuditEntry[],
  period: PeriodFilter,
  options?: AuditExportOptions,
) {
  const periodLabel = PERIOD_LABELS[period];
  const headerColor = resolveBrandColor(options?.brandColor);

  const sanitizeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const rowsXml = entries
    .map((entry) => {
      const dateStr = new Date(entry.createdAt).toLocaleString('pt-BR');
      const actionLabel = getActionLabel(entry.action);
      const authorName = entry.user?.name ?? 'Sistema';
      const authorEmail = entry.user?.email ?? 'N/A';
      const entityName = getEntityLabel(entry.entity, entry.entityId);

      return `<Row>
        <Cell><Data ss:Type="String">${sanitizeXml(dateStr)}</Data></Cell>
        <Cell><Data ss:Type="String">${sanitizeXml(actionLabel)}</Data></Cell>
        <Cell><Data ss:Type="String">${sanitizeXml(entry.action)}</Data></Cell>
        <Cell><Data ss:Type="String">${sanitizeXml(authorName)}</Data></Cell>
        <Cell><Data ss:Type="String">${sanitizeXml(authorEmail)}</Data></Cell>
        <Cell><Data ss:Type="String">${sanitizeXml(entityName)}</Data></Cell>
        <Cell><Data ss:Type="String">${sanitizeXml(entry.entityId)}</Data></Cell>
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
 <Worksheet ss:Name="Histórico">
  <Table>
   <Column ss:Width="130"/>
   <Column ss:Width="160"/>
   <Column ss:Width="140"/>
   <Column ss:Width="150"/>
   <Column ss:Width="180"/>
   <Column ss:Width="180"/>
   <Column ss:Width="150"/>
   <Row ss:StyleID="Header">
    <Cell><Data ss:Type="String">Data e Hora</Data></Cell>
    <Cell><Data ss:Type="String">Ação</Data></Cell>
    <Cell><Data ss:Type="String">Código da Ação</Data></Cell>
    <Cell><Data ss:Type="String">Autor</Data></Cell>
    <Cell><Data ss:Type="String">E-mail do Autor</Data></Cell>
    <Cell><Data ss:Type="String">Entidade</Data></Cell>
    <Cell><Data ss:Type="String">ID da Entidade</Data></Cell>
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
  const fileName = `historico-de-alteracoes-${periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Gerador de relatório PDF / Impressão com cores e instituição dinâmicas */
export function exportToPDF(
  entries: SerializedAuditEntry[],
  period: PeriodFilter,
  options?: AuditExportOptions,
) {
  const periodLabel = PERIOD_LABELS[period];
  const brandColor = resolveBrandColor(options?.brandColor);
  const institutionName = options?.institutionName || 'Centro de Memória Digital';

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const rowsHtml = entries
    .map(
      (entry) => `
    <tr>
      <td style="padding: 8px 12px; font-family: monospace; font-size: 11px; border-bottom: 1px solid #e2e8f0;">${new Date(entry.createdAt).toLocaleString('pt-BR')}</td>
      <td style="padding: 8px 12px; font-size: 12px; font-weight: 600; border-bottom: 1px solid #e2e8f0;">${getActionLabel(entry.action)}</td>
      <td style="padding: 8px 12px; font-size: 12px; border-bottom: 1px solid #e2e8f0;">${entry.user?.name ?? 'Sistema'}<br/><span style="font-size: 10px; color: #64748b;">${entry.user?.email ?? ''}</span></td>
      <td style="padding: 8px 12px; font-size: 11px; font-family: monospace; border-bottom: 1px solid #e2e8f0;">${getEntityLabel(entry.entity, entry.entityId)}</td>
    </tr>
  `,
    )
    .join('');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Relatório de Histórico de Alterações — ${institutionName}</title>
        <style>
          @page { size: A4 landscape; margin: 15mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid ${brandColor}; padding-bottom: 12px; margin-bottom: 20px; }
          .title { font-size: 20px; font-weight: 800; color: #1e293b; margin: 0; }
          .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; }
          .meta { font-size: 11px; text-align: right; color: #475569; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th { background-color: #f1f5f9; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: #475569; border-bottom: 2px solid #cbd5e1; }
          .footer { margin-top: 24px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 8px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="title">Histórico de Alterações — ${institutionName}</h1>
            <div class="subtitle">Relatório Oficial de Auditoria do Acervo</div>
          </div>
          <div class="meta">
            <div><strong>Período:</strong> ${periodLabel}</div>
            <div><strong>Total de Registros:</strong> ${entries.length}</div>
            <div><strong>Gerado em:</strong> ${new Date().toLocaleString('pt-BR')}</div>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Data & Hora</th>
              <th>Ação Realizada</th>
              <th>Autor / Usuário</th>
              <th>Recurso / Entidade</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
        <div class="footer">
          Documento gerado automaticamente pelo Sistema ${institutionName} em ${new Date().toLocaleString('pt-BR')}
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
