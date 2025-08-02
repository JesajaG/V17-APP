import type { Signal } from '@shared/schema';

export function exportSignalsToCSV(signals: Signal[], filename?: string) {
  const headers = [
    'Date/Time',
    'Pair',
    'Type',
    'Entry Price',
    'Exit Price',
    'Target Price',
    'Stop Loss',
    'Pips',
    'P&L',
    'Result',
    'Timeframe',
    'Source',
    'Exit Time'
  ];

  const csvContent = [
    headers.join(','),
    ...signals.map(signal => [
      formatDateTime(signal.timestamp),
      signal.pair,
      signal.type,
      signal.entryPrice,
      signal.exitPrice || '',
      signal.targetPrice || '',
      signal.stopLoss || '',
      signal.pips || '',
      signal.pnl || '',
      signal.result || (signal.isActive ? 'ACTIVE' : ''),
      signal.timeframe,
      signal.source,
      signal.exitTimestamp ? formatDateTime(signal.exitTimestamp) : ''
    ].map(field => `"${field}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename || `forex_signals_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function formatDateTime(timestamp: string | Date): string {
  return new Date(timestamp).toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function exportPerformanceStatsToCSV(stats: any[], filename?: string) {
  const headers = [
    'Date',
    'Total Trades',
    'Winning Trades',
    'Losing Trades',
    'Win Rate (%)',
    'Total Pips',
    'Total P&L',
    'Average Pips',
    'Max Drawdown'
  ];

  const csvContent = [
    headers.join(','),
    ...stats.map(stat => [
      new Date(stat.date).toLocaleDateString(),
      stat.totalTrades,
      stat.winningTrades,
      stat.losingTrades,
      parseFloat(stat.winRate).toFixed(2),
      parseFloat(stat.totalPips).toFixed(2),
      parseFloat(stat.totalPnl).toFixed(2),
      parseFloat(stat.avgPips).toFixed(2),
      parseFloat(stat.maxDrawdown).toFixed(2)
    ].map(field => `"${field}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename || `performance_stats_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
