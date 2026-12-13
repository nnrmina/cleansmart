import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { formatSeconds, formatSimTime } from '../../utils/calculations';
import { exportEventLogsCSV, exportStatisticsCSV } from '../../utils/exportCSV';

export const StatisticsPanel: React.FC = () => {
  const { stats, logs } = useSimulationStore((s) => s.snapshot);

  const chartData = stats.history.map((c) => ({
    name: `#${c.cycleNumber} ${c.partSerial}`,
    Yuma: Number(c.washTime.toFixed(1)),
    Yaxalama: Number(c.rinseTime.toFixed(1)),
    Qurutma: Number(c.dryTime.toFixed(1)),
    Cəmi: Number(c.totalDuration.toFixed(1)),
    Maksİstilik: Number(c.peakDryTemp.toFixed(1)),
  }));

  return (
    <div className="h-full flex flex-col gap-2.5 px-4 py-2.5 overflow-y-auto">
      {/* KPI Row + CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid grid-cols-6 gap-2 flex-1 min-w-[540px]">
          <div className="bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5">
            <span className="text-[10px] text-slate-400 block">Emal Edilən</span>
            <span className="font-mono text-sm font-bold text-white">{stats.processedParts}</span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5">
            <span className="text-[10px] text-slate-400 block">Uğurlu / Xətalı</span>
            <span className="font-mono text-sm font-bold">
              <span className="text-emerald-400">{stats.successfulCycles}</span>
              <span className="text-slate-600"> / </span>
              <span className="text-red-400">{stats.failedCycles}</span>
            </span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5">
            <span className="text-[10px] text-slate-400 block">Orta Dövr</span>
            <span className="font-mono text-sm font-bold text-cyan-300">
              {formatSeconds(stats.averageCycleDuration)}
            </span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5">
            <span className="text-[10px] text-slate-400 block">Y / Yx / Q Orta</span>
            <span className="font-mono text-xs font-semibold text-slate-200">
              {stats.averageWashTime.toFixed(1)} / {stats.averageRinseTime.toFixed(1)} /{' '}
              {stats.averageDryTime.toFixed(1)}s
            </span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5">
            <span className="text-[10px] text-slate-400 block">Səmərəlilik</span>
            <span className="font-mono text-sm font-bold text-emerald-400">
              {stats.efficiencyPercent.toFixed(1)}%
            </span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5">
            <span className="text-[10px] text-slate-400 block">İş / Dayanma</span>
            <span className="font-mono text-xs font-semibold text-slate-200">
              {formatSimTime(stats.totalProductionTime)} / {formatSimTime(stats.downtimeSeconds)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => exportStatisticsCSV(stats)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/50 text-cyan-200 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Statistika CSV
          </button>
          <button
            onClick={() => exportEventLogsCSV(logs)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Jurnal CSV
          </button>
        </div>
      </div>

      {/* Charts + History */}
      {chartData.length === 0 ? (
        <div className="flex-1 flex items-center justify-center bg-slate-900/60 border border-dashed border-slate-800 rounded-md text-xs text-slate-400 text-center px-4">
          Qrafiklərin görünməsi üçün ən azı 1 istehsal dövrünü tamamlayın (İpucu: solda 5x sürət seçib BAŞLAT düyməsinə basın).
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-3 flex-1 min-h-[115px]">
          <div className="col-span-5 bg-slate-900/80 border border-slate-800 rounded-md p-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1 font-semibold">
              Mərhələlər üzrə Müddət (saniyə)
            </div>
            <div className="h-[100px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      fontSize: '11px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                  <Bar dataKey="Yuma" stackId="a" fill="#0ea5e9" />
                  <Bar dataKey="Yaxalama" stackId="a" fill="#22d3ee" />
                  <Bar dataKey="Qurutma" stackId="a" fill="#f97316" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="col-span-4 bg-slate-900/80 border border-slate-800 rounded-md p-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1 font-semibold">
              Ümumi Müddət (s) və Maks. İstilik (°C)
            </div>
            <div className="h-[100px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      fontSize: '11px',
                    }}
                  />
                  <Line type="monotone" dataKey="Cəmi" stroke="#38bdf8" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Maksİstilik" stroke="#fb923c" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="col-span-3 bg-slate-900/80 border border-slate-800 rounded-md p-2 overflow-y-auto max-h-[128px]">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1 font-semibold">
              İstehsal Tarixçəsi ({stats.history.length})
            </div>
            <div className="space-y-1 text-[11px] font-mono">
              {[...stats.history].reverse().map((c) => (
                <div
                  key={c.cycleNumber}
                  className="flex items-center justify-between px-1.5 py-1 rounded bg-slate-950/70 border border-slate-800/80"
                >
                  <span className="text-slate-200">{c.partSerial}</span>
                  <span className={c.status === 'SUCCESS' ? 'text-emerald-400' : 'text-red-400'}>
                    {c.status === 'SUCCESS' ? `${c.totalDuration.toFixed(1)}s` : c.faultReason ?? 'XƏTA'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
