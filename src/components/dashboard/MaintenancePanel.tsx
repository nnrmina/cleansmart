import React from 'react';
import { Check } from 'lucide-react';
import { MAINTENANCE_EQUIPMENT_IDS } from '../../simulation/MaintenanceTracker';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';
import { MaintenanceRecommendation } from '../../types/simulation';

function recLabel(rec: MaintenanceRecommendation): { text: string; style: string } {
  switch (rec) {
    case 'SERVICE_REQUIRED':
      return { text: 'SERVICE_REQ', style: 'bg-[#361E20] text-[#E87A7A] border-[#C94444]' };
    case 'DUE_SOON':
      return { text: 'DUE_SOON', style: 'bg-[#332818] text-[#E6B55C] border-[#C98E2C]' };
    default:
      return { text: 'NOMINAL', style: 'bg-[#1C3026] text-[#66C792] border-[#389E68]' };
  }
}

export const MaintenancePanel: React.FC = () => {
  const maintenance = useSimulationStore((s) => s.snapshot.maintenance);
  const recordMaintenance = useSimulationStore((s) => s.recordMaintenance);
  const language = useSimulationStore((s) => s.language);

  return (
    <div className="h-full flex flex-col gap-1.5 px-3 py-2 overflow-hidden bg-[#171C22] text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E0E6EB]">
          {UI_TEXT[language].panels.maintenanceTitle}
        </span>
        <div className="px-2 py-0.5 bg-[#222A32] border border-[#394550] text-[10px] text-[#9AA7B2]">
          <span className="font-mono text-[#E6B55C]">[SIM]</span> Simulated runtime/service schedule
          {' | '}
          <span className="font-mono text-[#66C792]">[PLC]</span> Live controller fault status
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-5 gap-2 overflow-y-auto">
        {MAINTENANCE_EQUIPMENT_IDS.map((id) => {
          const rec = maintenance[id];
          const totalHours = rec.baselineHours + rec.operatingSeconds / 3600;
          const hoursSince = Math.max(0, totalHours - rec.lastMaintenanceHours);
          const remainingHours = Math.max(0, rec.serviceIntervalHours - hoursSince);
          const wearPct = Math.min(100, (hoursSince / rec.serviceIntervalHours) * 100);
          const badge = recLabel(rec.recommendation);

          return (
            <div
              key={id}
              className="bg-[#222A32] border border-[#394550] p-2 flex flex-col justify-between gap-1.5"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#394550] pb-1">
                  <span className="font-semibold text-[#E0E6EB] truncate text-[11px]">{rec.name}</span>
                  <span className="font-mono text-[10px] text-[#7CB5E8]">{rec.code}</span>
                </div>

                <div className="flex items-center gap-1 mt-1.5">
                  <span
                    className={`px-1 py-0 font-mono text-[8.5px] font-semibold border ${
                      rec.hasActiveFaultNow
                        ? 'bg-[#361E20] text-[#E87A7A] border-[#C94444]'
                        : rec.isActiveNow
                          ? 'bg-[#1C3026] text-[#66C792] border-[#389E68]'
                          : 'bg-[#262F38] text-[#9AA7B2] border-[#394550]'
                    }`}
                  >
                    PLC:{rec.hasActiveFaultNow ? 'FAULT' : rec.isActiveNow ? 'RUN' : 'IDLE'}
                  </span>
                  <span className={`px-1 py-0 font-mono text-[8.5px] font-semibold border ${badge.style}`}>
                    SIM:{badge.text}
                  </span>
                </div>

                <div className="mt-1.5 space-y-0.5 text-[10px] font-mono tabular-nums text-[#E0E6EB]">
                  <div className="flex justify-between">
                    <span className="text-[#9AA7B2]">Hours:</span>
                    <span>{totalHours.toFixed(2)} h</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9AA7B2]">Session:</span>
                    <span>
                      {rec.operatingSeconds.toFixed(1)}s ({rec.activationCount}x)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9AA7B2]">Faults:</span>
                    <span className={rec.faultCount > 0 ? 'text-[#E87A7A] font-bold' : ''}>
                      {rec.faultCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9AA7B2]">Last Svc:</span>
                    <span>{rec.lastMaintenanceDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9AA7B2]">Next Svc:</span>
                    <span className="text-[#7CB5E8]">{remainingHours.toFixed(1)} h</span>
                  </div>
                </div>

                <div className="h-1.5 bg-[#171C22] border border-[#394550] mt-1.5">
                  <div
                    className={`h-full ${
                      wearPct >= 90 ? 'bg-[#C94444]' : wearPct >= 75 ? 'bg-[#C98E2C]' : 'bg-[#3E7FB8]'
                    }`}
                    style={{ width: `${wearPct}%` }}
                  />
                </div>
              </div>

              <button
                onClick={() => recordMaintenance(id)}
                className="w-full py-1 bg-[#262F38] hover:bg-[#1C3026] border border-[#394550] hover:border-[#389E68] text-[#E0E6EB] text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors"
              >
                <Check className="w-3 h-3" />
                <span>Log Service</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
