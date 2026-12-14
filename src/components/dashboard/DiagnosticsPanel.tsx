import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';
import { SensorHealthMode, SensorReading } from '../../types/simulation';
import { formatSimTime } from '../../utils/calculations';

const HEALTH_OPTIONS: Array<{ value: SensorHealthMode; label: string }> = [
  { value: 'NORMAL', label: 'NORMAL' },
  { value: 'SIGNAL_LOSS', label: 'SIGNAL_LOSS' },
  { value: 'STUCK_SIGNAL', label: 'STUCK_SIGNAL' },
  { value: 'OUT_OF_RANGE', label: 'OUT_OF_RANGE' },
  { value: 'DELAYED_SIGNAL', label: 'DELAYED_SIGNAL' },
];

function healthBadgeStyle(mode: SensorHealthMode): string {
  switch (mode) {
    case 'NORMAL':
      return 'bg-[#1C3026] text-[#66C792] border-[#389E68]';
    case 'DELAYED_SIGNAL':
      return 'bg-[#332818] text-[#E6B55C] border-[#C98E2C]';
    default:
      return 'bg-[#361E20] text-[#E87A7A] border-[#C94444]';
  }
}

export const DiagnosticsPanel: React.FC = () => {
  const sensors = useSimulationStore((s) => s.snapshot.sensors);
  const setSensorHealth = useSimulationStore((s) => s.setSensorHealth);
  const resetAllSensorHealth = useSimulationStore((s) => s.resetAllSensorHealth);
  const language = useSimulationStore((s) => s.language);

  const list = Object.values(sensors) as SensorReading[];
  const degradedCount = list.filter((s) => s.health !== 'NORMAL').length;

  const formatValue = (s: SensorReading): string => {
    if (s.value === null) return 'SIGNAL_LOSS';
    if (typeof s.value === 'boolean') return s.value ? 'HIGH (1)' : 'LOW (0)';
    return `${s.value}${s.unit ?? ''}`;
  };

  return (
    <div className="h-full flex flex-col gap-1.5 px-3 py-2 overflow-hidden bg-[#171C22] text-xs">
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E0E6EB]">
            {UI_TEXT[language].panels.diagnosticsTitle}
          </span>
          <span
            className={`px-2 py-0.5 font-mono text-[10px] border ${
              degradedCount > 0
                ? 'bg-[#361E20] text-[#E87A7A] border-[#C94444]'
                : 'bg-[#1C3026] text-[#66C792] border-[#389E68]'
            }`}
          >
            {degradedCount > 0 ? `DEGRADED: ${degradedCount}` : 'ALL CHANNELS NORMAL'}
          </span>
        </div>

        <button
          onClick={resetAllSensorHealth}
          className="flex items-center gap-1 px-2.5 py-0.5 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] text-[#E0E6EB] text-[10px] font-semibold"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset All Sensors</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto border border-[#394550] bg-[#1C232A]">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className="sticky top-0 bg-[#262F38] text-[#9AA7B2] text-[10px] uppercase">
            <tr>
              <th className="py-1.5 px-2.5 border-b border-[#394550]">Sensor Tag</th>
              <th className="py-1.5 px-2 border-b border-[#394550]">Measured Value</th>
              <th className="py-1.5 px-2 border-b border-[#394550]">Last Update</th>
              <th className="py-1.5 px-2 border-b border-[#394550]">Status</th>
              <th className="py-1.5 px-2 border-b border-[#394550]">Diagnostic Detail</th>
              <th className="py-1.5 px-2.5 border-b border-[#394550]">Inject Mode</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#394550]">
            {list.map((sensor) => (
              <tr key={sensor.id} className="hover:bg-[#222A32]">
                <td className="py-1 px-2.5 font-medium text-[#E0E6EB]">{sensor.shortName}</td>
                <td className="py-1 px-2 font-mono text-[#7CB5E8] tabular-nums">
                  {formatValue(sensor)}
                </td>
                <td className="py-1 px-2 font-mono text-[#9AA7B2] tabular-nums">
                  {formatSimTime(sensor.lastUpdateSimTime)}
                </td>
                <td className="py-1 px-2">
                  <span
                    className={`px-1.5 py-0.5 font-mono text-[9px] font-semibold border ${healthBadgeStyle(
                      sensor.health
                    )}`}
                  >
                    {sensor.status}
                  </span>
                </td>
                <td
                  className="py-1 px-2 text-[#9AA7B2] max-w-[220px] truncate"
                  title={sensor.diagnosticMessage}
                >
                  {sensor.diagnosticMessage}
                </td>
                <td className="py-1 px-2.5">
                  <select
                    value={sensor.health}
                    onChange={(e) => setSensorHealth(sensor.id, e.target.value as SensorHealthMode)}
                    className="bg-[#171C22] border border-[#394550] px-1.5 py-0.5 font-mono text-[10px] text-[#E0E6EB] focus:outline-none focus:border-[#3E7FB8]"
                  >
                    {HEALTH_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
