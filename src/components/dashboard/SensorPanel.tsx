import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { SensorReading, SensorStatus } from '../../types/simulation';

function badgeClass(status: SensorStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'bg-[#1C3026] text-[#66C792] border-[#389E68]';
    case 'WARNING':
      return 'bg-[#332818] text-[#E6B55C] border-[#C98E2C]';
    case 'FAULT':
      return 'bg-[#361E20] text-[#E87A7A] border-[#C94444]';
    case 'INACTIVE':
    default:
      return 'bg-[#222A32] text-[#9AA7B2] border-[#394550]';
  }
}

export const SensorPanel: React.FC = () => {
  const sensors = useSimulationStore((s) => s.snapshot.sensors);
  const list = Object.values(sensors) as SensorReading[];

  return (
    <div className="border border-[#394550] bg-[#171C22]">
      <table className="w-full text-left border-collapse text-[11px]">
        <thead>
          <tr className="bg-[#262F38] text-[#9AA7B2] border-b border-[#394550] text-[10px] uppercase">
            <th className="py-1.5 px-2 font-semibold">Sensor</th>
            <th className="py-1.5 px-1.5 font-semibold text-right">Val</th>
            <th className="py-1.5 px-2 font-semibold text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#394550]">
          {list.map((sensor) => (
            <tr key={sensor.id} title={sensor.description} className="hover:bg-[#222A32]">
              <td className="py-1 px-2 text-[#E0E6EB] truncate max-w-[130px]">
                {sensor.shortName}
              </td>
              <td className="py-1 px-1.5 font-mono text-[10px] text-[#9AA7B2] text-right tabular-nums whitespace-nowrap">
                {sensor.value === null
                  ? 'N/A'
                  : typeof sensor.value === 'number'
                    ? sensor.value === -99.9
                      ? 'ERR'
                      : `${sensor.value}${sensor.unit ?? ''}`
                    : sensor.value
                      ? '1'
                      : '0'}
              </td>
              <td className="py-1 px-2 text-right whitespace-nowrap">
                <span
                  className={`inline-block px-1.5 py-0.5 border font-mono text-[9px] font-semibold ${badgeClass(
                    sensor.status
                  )}`}
                >
                  {sensor.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
