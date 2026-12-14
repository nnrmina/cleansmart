import React from 'react';
import { CheckCheck, RotateCcw, ShieldOff } from 'lucide-react';
import { FAULT_CATALOG } from '../../simulation/FaultManager';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';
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
  const language = useSimulationStore((s) => s.language);
  const acknowledgeFaults = useSimulationStore((s) => s.acknowledgeFaults);
  const releaseEmergencyStop = useSimulationStore((s) => s.releaseEmergencyStop);
  const reset = useSimulationStore((s) => s.reset);
  const triggerQcRejectTest = useSimulationStore((s) => s.triggerQcRejectTest);
  const closeAllDoors = useSimulationStore((s) => s.closeAllDoors);

  const activeRecords = faultRecords.filter((r) => r.active);

  return (
    <div className="h-full grid grid-cols-12 gap-2.5 px-3 py-2 overflow-y-auto bg-[#171C22] text-xs">
      {/* Left: 9 Fault Injection Triggers */}
      <div className="col-span-7 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E0E6EB]">
            {UI_TEXT[language].panels.faultsTitle}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={triggerQcRejectTest}
              className="px-2 py-0.5 bg-[#262F38] hover:bg-[#332818] border border-[#394550] hover:border-[#C98E2C] text-[#E6B55C] text-[10px] font-mono font-semibold"
              title="Force next part to fail QC-401 laser inspection and divert to Reject Bin"
            >
              QC-401 Reject Test
            </button>
            <button
              onClick={closeAllDoors}
              className="px-2 py-0.5 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] text-[#9AA7B2] hover:text-[#E0E6EB] text-[10px] font-mono"
            >
              Close Doors
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {FAULT_ORDER.map((faultKey) => {
            const meta = FAULT_CATALOG[faultKey];
            const isActive = faults[faultKey];

            return (
              <button
                key={faultKey}
                onClick={() => (isActive ? clearFault(faultKey) : injectFault(faultKey))}
                className={`text-left px-2 py-1.5 border transition-colors ${
                  isActive
                    ? 'bg-[#361E20] border-[#C94444] text-[#F5D5D5]'
                    : 'bg-[#262F38] border-[#394550] hover:border-[#C98E2C] text-[#E0E6EB]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold truncate">{meta.label}</span>
                  <span
                    className={`px-1 py-0 font-mono text-[8px] font-bold border ${
                      isActive
                        ? 'bg-[#5A1E22] border-[#E05252] text-white'
                        : 'bg-[#171C22] border-[#394550] text-[#9AA7B2]'
                    }`}
                  >
                    {isActive ? 'FAULT' : 'OK'}
                  </span>
                </div>
                <div className="text-[9px] font-mono text-[#9AA7B2] truncate mt-0.5">
                  {FAULT_SHORT_HINT_AZ[faultKey]}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Alarm Hierarchy & Recovery */}
      <div className="col-span-5 bg-[#222A32] border border-[#394550] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#1C232A] border-b border-[#394550] shrink-0">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E0E6EB]">
            Active Alarms ({activeRecords.length})
          </span>
          <div className="flex items-center gap-1">
            {faults.emergencyStop && (
              <button
                onClick={releaseEmergencyStop}
                className="px-2 py-0.5 bg-[#332818] hover:bg-[#3F311D] border border-[#C98E2C] text-[#E6B55C] text-[10px] font-semibold flex items-center gap-1"
              >
                <ShieldOff className="w-3 h-3" />
                <span>Release E-Stop</span>
              </button>
            )}
            <button
              onClick={acknowledgeFaults}
              disabled={activeRecords.length === 0}
              className="px-2 py-0.5 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] disabled:opacity-40 text-[#E0E6EB] text-[10px] font-semibold flex items-center gap-1"
            >
              <CheckCheck className="w-3 h-3" />
              <span>ACK</span>
            </button>
            <button
              onClick={() => reset(false)}
              disabled={
                faults.emergencyStop ||
                (state !== 'ERROR' && state !== 'EMERGENCY_STOP' && activeRecords.length === 0)
              }
              className="px-2 py-0.5 bg-[#1D2D3D] hover:bg-[#253A4F] border border-[#3E7FB8] disabled:opacity-40 text-[#E0E6EB] text-[10px] font-semibold flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>RESET</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {activeRecords.length === 0 ? (
            <div className="h-full flex items-center justify-center font-mono text-[11px] text-[#66C792]">
              ALL SAFETY INTERLOCKS NOMINAL — NO ACTIVE ALARMS
            </div>
          ) : (
            activeRecords.map((rec) => (
              <div
                key={rec.id}
                className={`p-2 border text-[11px] ${
                  rec.severity === 'CRITICAL'
                    ? 'bg-[#361E20] border-[#C94444]'
                    : 'bg-[#332818] border-[#C98E2C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#E0E6EB]">
                    [{rec.severity}] {rec.label}
                  </span>
                  <span className="font-mono text-[10px] text-[#9AA7B2]">
                    {formatSimTime(rec.timestamp)} | {rec.acknowledged ? 'ACK' : 'UNACK'}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-[#E6B55C] mt-0.5">
                  Equipment: {rec.affectedComponent}
                </div>
                <div className="text-[10px] text-[#E0E6EB]/90 mt-0.5">{rec.message}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
