import { CycleRecord, OeeMetrics, ProductionStats } from '../types/simulation';

export function formatSimTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function formatSeconds(seconds: number, decimals = 1): string {
  return `${Math.max(0, seconds).toFixed(decimals)}s`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function approach(current: number, target: number, ratePerSecond: number, dt: number): number {
  const diff = target - current;
  const maxStep = ratePerSecond * dt;
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

export function computeProductionStats(
  history: CycleRecord[],
  batchCompleted: number,
  totalProductionTime: number,
  downtimeSeconds: number,
  idealCycleSeconds = 36
): ProductionStats {
  const successful = history.filter((c) => c.status === 'SUCCESS');
  const failed = history.filter((c) => c.status === 'FAILED');
  const qcPassedCount = successful.filter((c) => c.qcPassed !== false).length;
  const qcRejectedCount = successful.filter((c) => c.qcPassed === false).length + failed.length;

  const avg = (values: number[]) =>
    values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;

  const averageCycleDuration = avg(successful.map((c) => c.totalDuration));
  const averageWashTime = avg(successful.map((c) => c.washTime));
  const averageRinseTime = avg(successful.map((c) => c.rinseTime));
  const averageDryTime = avg(successful.map((c) => c.dryTime));

  const totalRunWindow = totalProductionTime + downtimeSeconds;
  const availability = totalRunWindow > 0 ? totalProductionTime / totalRunWindow : 1;
  const quality = history.length > 0 ? qcPassedCount / history.length : 1;
  const performance =
    successful.length > 0 && totalProductionTime > 0
      ? clamp((successful.length * idealCycleSeconds) / totalProductionTime, 0, 1)
      : 1;

  const oee: OeeMetrics = {
    availabilityPct: clamp(availability * 100, 0, 100),
    performancePct: clamp(performance * 100, 0, 100),
    qualityPct: clamp(quality * 100, 0, 100),
    oeePct:
      history.length === 0 && totalRunWindow === 0
        ? 100
        : clamp(availability * performance * quality * 100, 0, 100),
  };

  const efficiencyPercent =
    history.length === 0 && totalRunWindow === 0
      ? 100
      : clamp(availability * quality * 100, 0, 100);

  return {
    processedParts: successful.length,
    successfulCycles: successful.length,
    failedCycles: failed.length,
    qcPassedCount,
    qcRejectedCount,
    batchCompleted,
    totalProductionTime,
    averageCycleDuration,
    averageWashTime,
    averageRinseTime,
    averageDryTime,
    efficiencyPercent,
    downtimeSeconds,
    oee,
    history,
  };
}
