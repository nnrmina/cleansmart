import React, { useState } from 'react';
import { Droplets, Gauge, Thermometer } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { ActuatorPanel } from './ActuatorPanel';
import { SensorPanel } from './SensorPanel';

export const TelemetrySidebar: React.FC = () => {
  const { metrics, config, faults, actuators } = useSimulationStore((s) => s.snapshot);
  const [section, setSection] = useState<'actuators' | 'sensors'>('actuators');

  const waterBarColor =
    metrics.waterLevel < 20
      ? 'bg-red-500'
      : metrics.waterLevel < 35
        ? 'bg-amber-400'
        : 'bg-sky-400';

  return (
    <aside className="w-72 shrink-0 bg-[#10161f] border-l border-slate-800 flex flex-col overflow-hidden">
      {/* Live Process Telemetry Header Cards */}
      <div className="p-3 border-b border-slate-800 space-y-2.5 shrink-0">
        <div>
          <h2 className="text-xs font-bold text-white">Canlı Ölçülər</h2>
          <p className="text-[11px] text-slate-400">Su səviyyəsi, istilik və avadanlıq statusu</p>
        </div>

        {/* Water Level Bar */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-md p-2">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="flex items-center gap-1 text-slate-300 font-medium">
              <Droplets className="w-3.5 h-3.5 text-sky-400" />
              Su Çəni Səviyyəsi
            </span>
            <span
              className={`font-mono font-bold ${
                metrics.waterLevel < 20
                  ? 'text-red-400'
                  : metrics.waterLevel < 35
                    ? 'text-amber-300'
                    : 'text-sky-300'
              }`}
            >
              {metrics.waterLevel.toFixed(0)}%
            </span>
          </div>
          <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${waterBarColor}`}
              style={{ width: `${Math.max(0, Math.min(100, metrics.waterLevel))}%` }}
            />
          </div>
        </div>

        {/* Temperatures & Conveyor Speed Grid */}
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          <div className="bg-slate-900/90 border border-slate-800 rounded p-2">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Thermometer className="w-3 h-3 text-sky-400" />
              Yuma İstiliyi
            </div>
            <div className="font-mono font-semibold text-sm text-sky-300 mt-0.5">
              {faults.tempSensorFailure ? 'XƏTA' : `${metrics.washTemp.toFixed(1)}°C`}
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded p-2">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Thermometer className="w-3 h-3 text-cyan-400" />
              Yaxalama İstiliyi
            </div>
            <div className="font-mono font-semibold text-sm text-cyan-300 mt-0.5">
              {faults.tempSensorFailure ? 'XƏTA' : `${metrics.rinseTemp.toFixed(1)}°C`}
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded p-2">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Thermometer className="w-3 h-3 text-orange-400" />
              Qurutma İstiliyi
            </div>
            <div
              className={`font-mono font-semibold text-sm mt-0.5 ${
                faults.heaterOverheating || metrics.dryTemp >= 90
                  ? 'text-red-400'
                  : 'text-orange-300'
              }`}
            >
              {faults.tempSensorFailure ? 'XƏTA' : `${metrics.dryTemp.toFixed(1)}°C`}
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded p-2">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Gauge className="w-3 h-3 text-emerald-400" />
              Konveyer Sürəti
            </div>
            <div className="font-mono font-semibold text-sm text-emerald-300 mt-0.5">
              {actuators.conveyorMotor ? `${config.conveyorSpeed.toFixed(1)} m/s` : 'Dayanıb'}
            </div>
          </div>
        </div>

        {/* Clean 2-Tab Switch (No clutter!) */}
        <div className="grid grid-cols-2 gap-1 bg-slate-900/90 p-1 rounded-md border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setSection('actuators')}
            className={`py-1.5 rounded transition-colors ${
              section === 'actuators'
                ? 'bg-cyan-500/20 text-cyan-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Mexanizmlər (8)
          </button>
          <button
            onClick={() => setSection('sensors')}
            className={`py-1.5 rounded transition-colors ${
              section === 'sensors'
                ? 'bg-cyan-500/20 text-cyan-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sensorlar (13)
          </button>
        </div>
      </div>

      {/* Scrollable I/O Telemetry Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {section === 'actuators' ? <ActuatorPanel /> : <SensorPanel />}
      </div>
    </aside>
  );
};
