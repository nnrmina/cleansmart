import React, { useState } from 'react';
import { Download, Filter } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { LogCategory } from '../../types/simulation';
import { formatSimTime } from '../../utils/calculations';
import { exportEventLogsCSV } from '../../utils/exportCSV';
import { LOG_CATEGORY_AZ } from '../../utils/i18nAz';

const CATEGORIES: Array<'ALL' | LogCategory> = ['ALL', 'INFO', 'SUCCESS', 'WARNING', 'ERROR'];

function categoryStyle(cat: LogCategory): string {
  switch (cat) {
    case 'SUCCESS':
      return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40';
    case 'WARNING':
      return 'text-amber-300 bg-amber-500/15 border-amber-500/40';
    case 'ERROR':
      return 'text-red-300 bg-red-500/20 border-red-500/50';
    case 'INFO':
    default:
      return 'text-cyan-300 bg-cyan-500/15 border-cyan-500/40';
  }
}

export const EventLog: React.FC = () => {
  const logs = useSimulationStore((s) => s.snapshot.logs);
  const [filter, setFilter] = useState<'ALL' | LogCategory>('ALL');

  const filtered = filter === 'ALL' ? logs : logs.filter((l) => l.category === filter);

  return (
    <div className="h-full flex flex-col gap-2 px-4 py-2 overflow-hidden">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                filter === cat
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {cat === 'ALL' ? 'HAMISI' : LOG_CATEGORY_AZ[cat]}
            </button>
          ))}
          <span className="text-[10px] font-mono text-slate-500 ml-2">
            {filtered.length} qeyd
          </span>
        </div>

        <button
          onClick={() => exportEventLogsCSV(filtered)}
          className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold"
        >
          <Download className="w-3 h-3" />
          CSV Yüklə
        </button>
      </div>

      <div className="flex-1 overflow-y-auto bg-[#0a0e14] border border-slate-800 rounded-md p-2 font-mono text-[11px] space-y-1">
        {filtered.length === 0 ? (
          <div className="text-slate-500 text-center py-6">Bu filtrə uyğun qeyd yoxdur.</div>
        ) : (
          filtered.map((entry) => (
            <div
              key={entry.id}
              className="flex items-start gap-2 leading-snug border-b border-slate-900 pb-1 last:border-0"
            >
              <span className="text-slate-500 shrink-0">[{formatSimTime(entry.simTime)}]</span>
              <span
                className={`px-1.5 py-0 rounded text-[9px] font-bold border shrink-0 ${categoryStyle(
                  entry.category
                )}`}
              >
                {LOG_CATEGORY_AZ[entry.category]}
              </span>
              <span className="text-slate-400 shrink-0">[{entry.source}]</span>
              <span className="text-slate-200">{entry.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
