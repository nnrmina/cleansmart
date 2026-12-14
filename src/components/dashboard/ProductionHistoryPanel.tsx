import React from 'react';
import { Download, Trash2 } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';
import { exportProductionHistoryCSV } from '../../utils/exportCSV';

export const ProductionHistoryPanel: React.FC = () => {
  const history = useSimulationStore((s) => s.snapshot.stats.history);
  const clearProductionHistory = useSimulationStore((s) => s.clearProductionHistory);
  const language = useSimulationStore((s) => s.language);
  const p = UI_TEXT[language].panels;

  return (
    <div className="h-full flex flex-col gap-1.5 px-3 py-2 overflow-hidden bg-[#171C22] text-xs">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E0E6EB]">
            {p.historyTitle} ({history.length} {p.recordsLabel})
          </span>
          <span className="px-1.5 py-0.5 bg-[#222A32] border border-[#394550] font-mono text-[9px] text-[#9AA7B2]">
            PERSISTENT: LOCALSTORAGE
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => exportProductionHistoryCSV(history)}
            disabled={history.length === 0}
            className="flex items-center gap-1 px-2.5 py-0.5 bg-[#262F38] hover:bg-[#1D2D3D] border border-[#394550] hover:border-[#3E7FB8] disabled:opacity-40 text-[#E0E6EB] text-[10px] font-semibold"
          >
            <Download className="w-3 h-3" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={clearProductionHistory}
            disabled={history.length === 0}
            className="flex items-center gap-1 px-2 py-0.5 bg-[#262F38] hover:bg-[#361E20] border border-[#394550] hover:border-[#C94444] disabled:opacity-40 text-[#9AA7B2] hover:text-[#E87A7A] text-[10px] font-semibold"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto border border-[#394550] bg-[#1C232A]">
        {history.length === 0 ? (
          <div className="h-full flex items-center justify-center text-[#9AA7B2] text-xs">
            No production history recorded yet. Completed and failed cycles persist automatically across refreshes.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-[11px] font-mono tabular-nums">
            <thead className="sticky top-0 bg-[#262F38] text-[#9AA7B2] text-[10px] uppercase font-sans">
              <tr>
                <th className="py-1.5 px-2 border-b border-[#394550]">#</th>
                <th className="py-1.5 px-2 border-b border-[#394550]">Serial</th>
                <th className="py-1.5 px-2 border-b border-[#394550]">Recipe</th>
                <th className="py-1.5 px-2 border-b border-[#394550]">W / R / D (s)</th>
                <th className="py-1.5 px-2 border-b border-[#394550]">Peak Temp (°C)</th>
                <th className="py-1.5 px-2 border-b border-[#394550]">Clean</th>
                <th className="py-1.5 px-2 border-b border-[#394550]">Wet</th>
                <th className="py-1.5 px-2 border-b border-[#394550]">Cycle (s)</th>
                <th className="py-1.5 px-2 border-b border-[#394550]">Status</th>
                <th className="py-1.5 px-2 border-b border-[#394550]">Fault Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#394550]">
              {[...history].reverse().map((c) => (
                <tr key={`${c.cycleNumber}-${c.partSerial}`} className="hover:bg-[#222A32]">
                  <td className="py-1 px-2 text-[#9AA7B2]">{c.cycleNumber}</td>
                  <td className="py-1 px-2 text-[#7CB5E8] font-semibold">{c.partSerial}</td>
                  <td className="py-1 px-2 font-sans text-[#E0E6EB]">{c.recipeName}</td>
                  <td className="py-1 px-2 text-[#E0E6EB]">
                    {c.washTime.toFixed(1)} / {c.rinseTime.toFixed(1)} / {c.dryTime.toFixed(1)}
                  </td>
                  <td className="py-1 px-2 text-[#E6B55C]">
                    {(c.peakWashTemp ?? 0).toFixed(0)} / {(c.peakRinseTemp ?? 0).toFixed(0)} /{' '}
                    {c.peakDryTemp.toFixed(0)}
                  </td>
                  <td className="py-1 px-2 text-[#66C792]">
                    {(c.finalCleanliness ?? 100).toFixed(0)}%
                  </td>
                  <td className="py-1 px-2 text-[#E0E6EB]">{(c.finalWetness ?? 0).toFixed(0)}%</td>
                  <td className="py-1 px-2 text-[#E0E6EB]">{c.totalDuration.toFixed(1)}</td>
                  <td className="py-1 px-2">
                    <span
                      className={`px-1.5 py-0.5 text-[9px] font-bold border ${
                        c.status === 'SUCCESS'
                          ? 'bg-[#1C3026] text-[#66C792] border-[#389E68]'
                          : 'bg-[#361E20] text-[#E87A7A] border-[#C94444]'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="py-1 px-2 font-sans text-[#E87A7A]">{c.faultReason ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
