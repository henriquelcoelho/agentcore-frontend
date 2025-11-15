/**
 * Report Exporter Service
 * Handles CSV and PDF export generation for analytics data
 */

interface ExportData {
  headers: string[];
  rows: any[][];
}

/**
 * Generate CSV from data
 */
export function generateCSV(data: ExportData): string {
  const { headers, rows } = data;
  
  // Escape CSV values
  const escapeCSV = (value: any): string => {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  // Build CSV
  const csvLines = [];
  
  // Headers
  csvLines.push(headers.map(escapeCSV).join(','));
  
  // Rows
  for (const row of rows) {
    csvLines.push(row.map(escapeCSV).join(','));
  }
  
  return csvLines.join('\n');
}

/**
 * Format analytics dashboard data for export
 */
export function formatDashboardForExport(
  dashboard: any,
  costsByAgent: any[],
  period: string
): ExportData {
  const rows: any[][] = [];
  
  // Summary section
  rows.push(['RESUMO GERAL', '', '', '']);
  rows.push(['Período', period, '', '']);
  rows.push(['Total de Interações', dashboard?.totalInteractions || 0, '', '']);
  rows.push(['Custo Total (USD)', `$${(dashboard?.totalCost || 0).toFixed(4)}`, '', '']);
  rows.push(['Latência Média (ms)', dashboard?.avgLatency || 0, '', '']);
  rows.push(['Taxa de Sucesso (%)', dashboard?.successRate || 0, '', '']);
  rows.push(['NPS Médio', dashboard?.avgNps || 0, '', '']);
  rows.push(['', '', '', '']);
  
  // Costs by agent section
  rows.push(['CUSTOS POR AGENTE', '', '', '']);
  rows.push(['Agente ID', 'Interações', 'Tokens Totais', 'Custo (USD)']);
  
  for (const cost of costsByAgent || []) {
    rows.push([
      cost.agentId,
      cost.interactions,
      cost.totalTokens,
      `$${cost.totalCostUsd.toFixed(4)}`,
    ]);
  }
  
  return {
    headers: ['Métrica', 'Valor', 'Extra 1', 'Extra 2'],
    rows,
  };
}

/**
 * Format trend data for export
 */
export function formatTrendsForExport(
  costTrends: any[],
  latencyTrends: any[],
  interactionTrends: any[]
): ExportData {
  const rows: any[][] = [];
  
  // Cost trends
  rows.push(['TENDÊNCIAS DE CUSTO', '', '', '']);
  rows.push(['Data', 'Custo Total (USD)', 'Tokens', 'Interações']);
  for (const trend of costTrends || []) {
    rows.push([
      trend.date,
      `$${trend.totalCostUsd.toFixed(4)}`,
      trend.totalTokens,
      trend.interactions,
    ]);
  }
  rows.push(['', '', '', '']);
  
  // Latency trends
  rows.push(['TENDÊNCIAS DE LATÊNCIA', '', '', '']);
  rows.push(['Data', 'Latência Média (ms)', 'Latência Mín (ms)', 'Latência Máx (ms)']);
  for (const trend of latencyTrends || []) {
    rows.push([
      trend.date,
      trend.avgLatency,
      trend.minLatency,
      trend.maxLatency,
    ]);
  }
  rows.push(['', '', '', '']);
  
  // Interaction trends
  rows.push(['TENDÊNCIAS DE INTERAÇÕES', '', '', '']);
  rows.push(['Data', 'Total', 'Bem-sucedidas', 'Falhas']);
  for (const trend of interactionTrends || []) {
    rows.push([
      trend.date,
      trend.total,
      trend.successful,
      trend.failed,
    ]);
  }
  
  return {
    headers: ['Categoria', 'Valor 1', 'Valor 2', 'Valor 3'],
    rows,
  };
}

/**
 * Format agent-specific data for export
 */
export function formatAgentDataForExport(
  agentId: number,
  metrics: any,
  interactions: any[]
): ExportData {
  const rows: any[][] = [];
  
  // Agent summary
  rows.push(['MÉTRICAS DO AGENTE', `#${agentId}`, '', '']);
  rows.push(['Total de Interações', metrics?.totalInteractions || 0, '', '']);
  rows.push(['Custo Total (USD)', `$${(metrics?.totalCost || 0).toFixed(4)}`, '', '']);
  rows.push(['Latência Média (ms)', metrics?.avgLatency || 0, '', '']);
  rows.push(['Taxa de Sucesso (%)', metrics?.successRate || 0, '', '']);
  rows.push(['NPS Médio', metrics?.avgNps || 0, '', '']);
  rows.push(['', '', '', '']);
  
  // Recent interactions
  rows.push(['INTERAÇÕES RECENTES', '', '', '']);
  rows.push(['Data/Hora', 'Status', 'Latência (ms)', 'Custo (USD)']);
  
  for (const interaction of interactions || []) {
    rows.push([
      new Date(interaction.createdAt).toLocaleString('pt-BR'),
      interaction.status,
      interaction.latencyMs || 0,
      `$${((interaction.totalCostUsd || 0) / 1000000).toFixed(6)}`,
    ]);
  }
  
  return {
    headers: ['Campo', 'Valor', 'Extra 1', 'Extra 2'],
    rows,
  };
}
