import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { LogCategory } from '../../types/simulation';
import { formatSimTime } from '../../utils/calculations';
import { exportEventLogsCSV } from '../../utils/exportCSV';
import { LOG_CATEGORY_AZ } from '../../utils/i18nAz';

const CATEGORIES: Array<'ALL' | LogCategory> = ['ALL', 'INFO', 'SUCCESS', 'WARNING', 'ERROR'];

function categoryStyle(cat: LogCategory): string {
  switch (cat) {
    case 'SUCCESS':
      return 'text-[#66C792] bg-[#1C3026] border-[#389E68]';
    case 'WARNING':
      return 'text-[#E6B55C] bg-[#332818] border-[#C98E2C]';
    case 'ERROR':
      return 'text-[#E87A7A] bg-[#361E20] border-[#C94444]';
    case 'INFO':
    default:
      return 'text-[#7CB5E8] bg-[#1D2D3D] border-[#3E7FB8]';
  }
}

export const EventLog: React.FC = () => {
  const logs = useSimulationStore((s) => s.snapshot.logs);
  const [filter, setFilter] = useState<'ALL' | LogCategory>('ALL');

  const filtered = filter === 'ALL' ? logs : logs.filter((l) => l.category === filter);

  return (
    <div className="h-full flex flex-col gap-1.5 px-3 py-2 overflow-hidden bg-[#171C22]">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex border border-[#394550] divide-x divide-[#394550]">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-2 py-0.5 text-[10px] font-mono font-semibold transition-colors ${
                  filter === cat
                    ? 'bg-[#1D2D3D] text-[#7CB5E8]'
                    : 'bg-[#222A32] text-[#9AA7B2] hover:text-[#E0E6EB]'
                }`}
              >
                {cat === 'ALL' ? 'ALL' : LOG_CATEGORY_AZ[cat]}
              </button>
            ))}
          </div>
          <span className="text-[10px] font-mono text-[#9AA7B2]">{filtered.length} entries</span>
        </div>

        <button
          onClick={() => exportEventLogsCSV(filtered)}
          className="flex items-center gap-1 px-2.5 py-1 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] text-[#E0E6EB] text-[10px] font-semibold"
        >
          <Download className="w-3 h-3" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto bg-[#1C232A] border border-[#394550] font-mono text-[11px] divide-y divide-[#2A343E]">
        {filtered.length === 0 ? (
          <div className="text-[#9AA7B2] text-center py-6">No event records matching filter.</div>
        ) : (
          filtered.map((entry) => (
            <div key={entry.id} className="flex items-center gap-2 px-2.5 py-1 hover:bg-[#222A32]">
              <span className="text-[#9AA7B2] shrink-0 tabular-nums">
                [{formatSimTime(entry.simTime)}]
              </span>
              <span
                className={`px-1.5 py-0 text-[9px] font-bold border shrink-0 w-12 text-center ${categoryStyle(
                  entry.category
                )}`}
              >
                {LOG_CATEGORY_AZ[entry.category]}
              </span>
              <span className="text-[#7CB5E8] shrink-0">[{entry.source}]</span>
              <span className="text-[#E0E6EB] truncate" title={entry.message}>
                {entry.message}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
