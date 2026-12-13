import React, { useState } from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';
import { ActuatorPanel } from './ActuatorPanel';
import { SensorPanel } from './SensorPanel';

export const TelemetrySidebar: React.FC = () => {
  const { metrics, config, faults, actuators } = useSimulationStore((s) => s.snapshot);
  const language = useSimulationStore((s) => s.language);
  const t = UI_TEXT[language];
  const [section, setSection] = useState<'actuators' | 'sensors'>('actuators');

  const waterBarColor =
    metrics.waterLevel < 20
      ? 'bg-[#C94444]'
      : metrics.waterLevel < 35
        ? 'bg-[#C98E2C]'
        : 'bg-[#3E7FB8]';

  return (
    <aside className="w-[292px] shrink-0 bg-[#222A32] border-l border-[#394550] flex flex-col overflow-hidden text-xs select-none">
      {/* Header Strip */}
      <div className="px-3 py-2 bg-[#1C232A] border-b border-[#394550] flex items-center justify-between shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E0E6EB]">
          {t.telemetryTitle}
        </span>
        <span className="font-mono text-[10px] text-[#9AA7B2]">RTU-01</span>
      </div>

      {/* Live Process Values */}
      <div className="p-2.5 border-b border-[#394550] space-y-2 shrink-0">
        {/* Water Tank Level TK-101 */}
        <div className="bg-[#262F38] border border-[#394550] p-2">
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="text-[#9AA7B2] font-medium">{t.waterTank}</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                metrics.waterLevel < 20
                  ? 'text-[#E87A7A]'
                  : metrics.waterLevel < 35
                    ? 'text-[#E6B55C]'
                    : 'text-[#E0E6EB]'
              }`}
            >
              {metrics.waterLevel.toFixed(1)} %
            </span>
          </div>
          <div className="h-2 w-full bg-[#171C22] border border-[#394550]">
            <div
              className={`h-full transition-all duration-150 ${waterBarColor}`}
              style={{ width: `${Math.max(0, Math.min(100, metrics.waterLevel))}%` }}
            />
          </div>
        </div>

        {/* Temperatures & Belt Speed Table Grid */}
        <div className="grid grid-cols-2 border border-[#394550] bg-[#262F38]">
          <div className="p-2 border-b border-r border-[#394550]">
            <div className="text-[10px] text-[#9AA7B2]">{t.washTemp}</div>
            <div className="font-mono text-[13px] font-semibold text-[#E0E6EB] mt-0.5 tabular-nums">
              {faults.tempSensorFailure ? 'FAULT' : `${metrics.washTemp.toFixed(1)} °C`}
            </div>
          </div>

          <div className="p-2 border-b border-[#394550]">
            <div className="text-[10px] text-[#9AA7B2]">{t.rinseTemp}</div>
            <div className="font-mono text-[13px] font-semibold text-[#E0E6EB] mt-0.5 tabular-nums">
              {faults.tempSensorFailure ? 'FAULT' : `${metrics.rinseTemp.toFixed(1)} °C`}
            </div>
          </div>

          <div className="p-2 border-r border-[#394550]">
            <div className="text-[10px] text-[#9AA7B2]">{t.dryTemp}</div>
            <div
              className={`font-mono text-[13px] font-semibold mt-0.5 tabular-nums ${
                faults.heaterOverheating || metrics.dryTemp >= 90
                  ? 'text-[#E87A7A]'
                  : 'text-[#E0E6EB]'
              }`}
            >
              {faults.tempSensorFailure ? 'FAULT' : `${metrics.dryTemp.toFixed(1)} °C`}
            </div>
          </div>

          <div className="p-2">
            <div className="text-[10px] text-[#9AA7B2]">{t.conveyorSpeed}</div>
            <div className="font-mono text-[13px] font-semibold text-[#E0E6EB] mt-0.5 tabular-nums">
              {actuators.conveyorMotor ? `${config.conveyorSpeed.toFixed(2)} m/s` : '0.00 m/s'}
            </div>
          </div>
        </div>

        {/* I/O Table Selector */}
        <div className="grid grid-cols-2 border border-[#394550] divide-x divide-[#394550]">
          <button
            onClick={() => setSection('actuators')}
            className={`py-1.5 text-[11px] font-semibold transition-colors ${
              section === 'actuators'
                ? 'bg-[#1D2D3D] text-[#7CB5E8]'
                : 'bg-[#262F38] text-[#9AA7B2] hover:text-[#E0E6EB]'
            }`}
          >
            {t.actuatorsTab}
          </button>
          <button
            onClick={() => setSection('sensors')}
            className={`py-1.5 text-[11px] font-semibold transition-colors ${
              section === 'sensors'
                ? 'bg-[#1D2D3D] text-[#7CB5E8]'
                : 'bg-[#262F38] text-[#9AA7B2] hover:text-[#E0E6EB]'
            }`}
          >
            {t.sensorsTab}
          </button>
        </div>
      </div>

      {/* Scrollable I/O Table Area */}
      <div className="flex-1 overflow-y-auto p-2.5">
        {section === 'actuators' ? <ActuatorPanel /> : <SensorPanel />}
      </div>
    </aside>
  );
};
