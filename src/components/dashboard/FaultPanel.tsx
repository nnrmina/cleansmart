import React from 'react';
import { AlertTriangle, CheckCheck, RotateCcw, ShieldOff, Zap } from 'lucide-react';
import { FAULT_CATALOG } from '../../simulation/FaultManager';
import { useSimulationStore } from '../../store/simulationStore';
import { FaultType } from '../../types/simulation';
import { formatSimTime } from '../../utils/calculations';
import { FAULT_SHORT_HINT_AZ } from '../../utils/i18nAz';

const FAULT_ORDER: FaultType[] = [
  'lowWaterLevel',
  'missingComponent',
  'washingPumpFailure',
  'rinsingValveFailure',
  'fanFailure',
  'heaterOverheating',
  'tempSensorFailure',
  'conveyorMotorFailure',
  'emergencyStop',
];

export const FaultPanel: React.FC = () => {
  const { faults, faultRecords, state } = useSimulationStore((s) => s.snapshot);
  const injectFault = useSimulationStore((s) => s.injectFault);
  const clearFault = useSimulationStore((s) => s.clearFault);
  const acknowledgeFaults = useSimulationStore((s) => s.acknowledgeFaults);
  const releaseEmergencyStop = useSimulationStore((s) => s.releaseEmergencyStop);
  const reset = useSimulationStore((s) => s.reset);

  const activeRecords = faultRecords.filter((r) => r.active);

  return (
    <div className="h-full grid grid-cols-12 gap-3 px-4 py-2 overflow-y-auto">
      {/* Left: 9 Fault Injection Buttons */}
      <div className="col-span-7 flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <Zap className="w-3.5 h-3.5" />
            Qəza və Nasazlıq Sınaq Laboratoriyası (9 ssenari)
          </span>
          <span className="text-[10px] text-slate-400">
            Sınamaq üçün istənilən qəzaya klikləyin
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {FAULT_ORDER.map((faultKey) => {
            const meta = FAULT_CATALOG[faultKey];
            const isActive = faults[faultKey];

            return (
              <button
                key={faultKey}
                onClick={() => (isActive ? clearFault(faultKey) : injectFault(faultKey))}
                className={`text-left px-2.5 py-1.5 rounded-md border transition-all ${
                  isActive
                    ? 'bg-red-600/25 border-red-500 text-red-100 shadow-sm shadow-red-600/20'
                    : 'bg-slate-900/80 border-slate-800 hover:border-amber-500/60 hover:bg-slate-800/80 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold truncate">{meta.label}</span>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isActive ? 'bg-red-500 animate-pulse' : 'bg-slate-600'
                    }`}
                  />
                </div>
                <div className="text-[9px] text-slate-400 truncate mt-0.5">
                  {FAULT_SHORT_HINT_AZ[faultKey]}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Active Incidents & Recovery */}
      <div className="col-span-5 bg-slate-900/80 border border-slate-800 rounded-md p-2.5 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            Aktiv Xətalar ({activeRecords.length})
          </span>
          <div className="flex items-center gap-1">
            {faults.emergencyStop && (
              <button
                onClick={releaseEmergencyStop}
                className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 text-[10px] font-semibold flex items-center gap-1"
              >
                <ShieldOff className="w-3 h-3" />
                Kilidi Aç
              </button>
            )}
            <button
              onClick={acknowledgeFaults}
              disabled={activeRecords.length === 0}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[10px] font-semibold flex items-center gap-1"
            >
              <CheckCheck className="w-3 h-3" />
              Təsdiqlə
            </button>
            <button
              onClick={() => reset(false)}
              disabled={
                faults.emergencyStop ||
                (state !== 'ERROR' && state !== 'EMERGENCY_STOP' && activeRecords.length === 0)
              }
              className="px-2 py-1 rounded bg-blue-600/80 hover:bg-blue-500 disabled:opacity-40 text-white text-[10px] font-semibold flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Sıfırla
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[108px]">
          {activeRecords.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-emerald-400/90 text-center">
              Bütün təhlükəsizlik sistemləri normaldır — aktiv xəta yoxdur.
            </div>
          ) : (
            activeRecords.map((rec) => (
              <div
                key={rec.id}
                className="p-2 rounded bg-red-950/40 border border-red-500/40 text-[11px]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-red-200">{rec.label}</span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {formatSimTime(rec.timestamp)} • {rec.acknowledged ? 'TƏSDİQLƏNDİ' : 'YENİ'}
                  </span>
                </div>
                <div className="text-[10px] text-amber-300 mt-0.5">
                  Təsir edilən: {rec.affectedComponent}
                </div>
                <div className="text-[10px] text-slate-300 mt-0.5">{rec.message}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
