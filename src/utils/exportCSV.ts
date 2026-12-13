import { CycleRecord, EventLogEntry, ProductionStats } from '../types/simulation';
import { formatSimTime } from './calculations';

function escapeCSV(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildEventLogsCSV(logs: EventLogEntry[]): string {
  const headers = ['SimTime', 'WallTime', 'Category', 'Source', 'Message'];
  const rows = logs.map((entry) => [
    formatSimTime(entry.simTime),
    entry.wallTime,
    entry.category,
    entry.source,
    entry.message,
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\n');
}

export function buildProductionHistoryCSV(history: CycleRecord[]): string {
  const headers = [
    'Cycle #',
    'Part Serial',
    'Recipe',
    'Status',
    'Wash Time (s)',
    'Rinse Time (s)',
    'Dry Time (s)',
    'Cycle Duration (s)',
    'Peak Wash Temp (C)',
    'Peak Rinse Temp (C)',
    'Peak Dry Temp (C)',
    'Final Cleanliness (%)',
    'Final Wetness (%)',
    'Completed Sim Time',
    'Wall Time',
    'Fault Reason',
  ];

  const rows = history.map((c) => [
    c.cycleNumber,
    c.partSerial,
    c.recipeName,
    c.status,
    c.washTime.toFixed(2),
    c.rinseTime.toFixed(2),
    c.dryTime.toFixed(2),
    c.totalDuration.toFixed(2),
    (c.peakWashTemp ?? 0).toFixed(1),
    (c.peakRinseTemp ?? 0).toFixed(1),
    c.peakDryTemp.toFixed(1),
    (c.finalCleanliness ?? 0).toFixed(1),
    (c.finalWetness ?? 0).toFixed(1),
    formatSimTime(c.completedAtSimTime),
    c.completedAtWallTime ?? '',
    c.faultReason ?? '',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\n');
}

export function buildStatisticsCSV(stats: ProductionStats): string {
  const summaryRows = [
    ['Metric', 'Value'],
    ['Total Processed Parts', stats.processedParts],
    ['Successful Cycles', stats.successfulCycles],
    ['Failed Cycles', stats.failedCycles],
    ['OEE (%)', stats.oee.oeePct.toFixed(1)],
    ['Total Production Time (s)', stats.totalProductionTime.toFixed(2)],
    ['Average Cycle Duration (s)', stats.averageCycleDuration.toFixed(2)],
    ['Average Washing Time (s)', stats.averageWashTime.toFixed(2)],
    ['Average Rinsing Time (s)', stats.averageRinseTime.toFixed(2)],
    ['Average Drying Time (s)', stats.averageDryTime.toFixed(2)],
    ['Production Efficiency (%)', stats.efficiencyPercent.toFixed(1)],
    ['Machine Downtime (s)', stats.downtimeSeconds.toFixed(2)],
  ];

  const summaryCSV = summaryRows.map((row) => row.map(escapeCSV).join(',')).join('\n');
  return `${summaryCSV}\n\n${buildProductionHistoryCSV(stats.history)}`;
}

export function exportEventLogsCSV(logs: EventLogEntry[]): void {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  triggerDownload(`smartclean-event-logs-${stamp}.csv`, buildEventLogsCSV(logs));
}

export function exportStatisticsCSV(stats: ProductionStats): void {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  triggerDownload(`smartclean-production-stats-${stamp}.csv`, buildStatisticsCSV(stats));
}

export function exportProductionHistoryCSV(history: CycleRecord[]): void {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  triggerDownload(`smartclean-production-history-${stamp}.csv`, buildProductionHistoryCSV(history));
}
