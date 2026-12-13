import React from 'react';
import { Radio } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { SensorReading, SensorStatus } from '../../types/simulation';
import { SENSOR_STATUS_AZ } from '../../utils/i18nAz';

function badgeClass(status: SensorStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    case 'WARNING':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'FAULT':
      return 'bg-red-500/25 text-red-300 border-red-500/60';
    case 'INACTIVE':
    default:
      return 'bg-slate-800/80 text-slate-400 border-slate-700/70';
  }
}

function dotClass(status: SensorStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-400 shadow-[0_0_6px_#10b981]';
    case 'WARNING':
      return 'bg-amber-400 shadow-[0_0_6px_#f59e0b]';
    case 'FAULT':
      return 'bg-red-500 shadow-[0_0_6px_#ef4444] animate-pulse';
    default:
      return 'bg-slate-600';
  }
}

export const SensorPanel: React.FC = () => {
  const sensors = useSimulationStore((s) => s.snapshot.sensors);
  const list = Object.values(sensors) as SensorReading[];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
          <Radio className="w-3.5 h-3.5 text-cyan-400" />
          Virtual Sensorlar (13)
        </span>
        <span className="text-[10px] text-slate-500">Üzərinə gəlin — izah</span>
      </div>

      <div className="space-y-1.5">
        {list.map((sensor) => (
          <div
            key={sensor.id}
            title={sensor.description}
            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-slate-900/70 border border-slate-800/80 text-[11px]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass(sensor.status)}`} />
              <span className="text-slate-200 truncate">{sensor.shortName}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {typeof sensor.value === 'number' && (
                <span className="font-mono text-[10px] text-cyan-300">
                  {sensor.value === -99.9 ? 'XƏTA' : `${sensor.value}${sensor.unit ?? ''}`}
                </span>
              )}
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border ${badgeClass(
                  sensor.status
                )}`}
              >
                {SENSOR_STATUS_AZ[sensor.status]}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
