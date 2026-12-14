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
import { Download, FileText } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';
import { exportEventLogsCSV, exportStatisticsCSV } from '../../utils/exportCSV';
import { openEngineeringPdfReport } from '../../utils/exportReport';

export const StatisticsPanel: React.FC = () => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const language = useSimulationStore((s) => s.language);
  const p = UI_TEXT[language].panels;
  const { stats, logs, metrics } = snapshot;

  const chartData = stats.history.map((c) => ({
    name: `#${c.cycleNumber} ${c.partSerial}`,
    Yuma: Number(c.washTime.toFixed(1)),
    Durulama: Number(c.rinseTime.toFixed(1)),
    Qurutma: Number(c.dryTime.toFixed(1)),
    Total: Number(c.totalDuration.toFixed(1)),
    PeakDry: Number(c.peakDryTemp.toFixed(1)),
  }));

  return (
    <div className="h-full flex flex-col gap-2 px-3 py-2 overflow-y-auto bg-[#171C22]">
      {/* KPI Strip & Export Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid grid-cols-6 border border-[#394550] divide-x divide-[#394550] bg-[#262F38] flex-1 min-w-[560px]">
          <div className="px-2 py-1">
            <span className="text-[9px] uppercase text-[#9AA7B2] block">OEE</span>
            <span className="font-mono text-xs font-bold text-[#66C792] tabular-nums">
              {stats.oee.oeePct.toFixed(1)} %
            </span>
          </div>

          <div className="px-2 py-1">
            <span className="text-[9px] uppercase text-[#9AA7B2] block">A / P / Q</span>
            <span className="font-mono text-[11px] font-semibold text-[#E0E6EB] tabular-nums">
              {stats.oee.availabilityPct.toFixed(0)}/{stats.oee.performancePct.toFixed(0)}/
              {stats.oee.qualityPct.toFixed(0)}%
            </span>
          </div>

          <div className="px-2 py-1">
            <span className="text-[9px] uppercase text-[#9AA7B2] block">{p.powerEnergy}</span>
            <span className="font-mono text-[11px] font-semibold text-[#E0E6EB] tabular-nums">
              {metrics.energy.currentPowerKw.toFixed(2)} kW | {metrics.energy.totalEnergyKwh.toFixed(3)} kWh
            </span>
          </div>

          <div className="px-2 py-1">
            <span className="text-[9px] uppercase text-[#9AA7B2] block">{p.waterConsumed}</span>
            <span className="font-mono text-xs font-semibold text-[#E0E6EB] tabular-nums">
              {metrics.energy.totalWaterLiters.toFixed(2)} L
            </span>
          </div>

          <div className="px-2 py-1">
            <span className="text-[9px] uppercase text-[#9AA7B2] block">{p.costCo2}</span>
            <span className="font-mono text-[11px] text-[#E0E6EB] tabular-nums">
              {metrics.energy.estimatedCostAzn.toFixed(3)} AZN | {metrics.energy.co2Kg.toFixed(3)} kg
            </span>
          </div>

          <div className="px-2 py-1">
            <span className="text-[9px] uppercase text-[#9AA7B2] block">{p.processedQc}</span>
            <span className="font-mono text-[11px] font-semibold tabular-nums">
              <span className="text-[#E0E6EB]">{stats.processedParts}</span>
              <span className="text-[#6E7D8A]"> | </span>
              <span className="text-[#66C792]">PASS:{stats.qcPassedCount}</span>
              {stats.qcRejectedCount > 0 && (
                <span className="text-[#E87A7A] ml-1">REJ:{stats.qcRejectedCount}</span>
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => openEngineeringPdfReport(snapshot, language)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-[#262F38] hover:bg-[#1C3026] border border-[#394550] hover:border-[#389E68] text-[#E0E6EB] text-[11px] font-semibold transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{p.pdfReport}</span>
          </button>
          <button
            onClick={() => exportStatisticsCSV(stats)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-[#262F38] hover:bg-[#1D2D3D] border border-[#394550] hover:border-[#3E7FB8] text-[#E0E6EB] text-[11px] font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Stats CSV</span>
          </button>
          <button
            onClick={() => exportEventLogsCSV(logs)}
            className="flex items-center gap-1 px-2 py-1.5 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] text-[#E0E6EB] text-[11px] font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Logs CSV</span>
          </button>
        </div>
      </div>

      {/* Charts + Summary */}
      {chartData.length === 0 ? (
        <div className="flex-1 flex items-center justify-center bg-[#222A32] border border-[#394550] text-xs text-[#9AA7B2] px-4">
          No completed production cycles recorded yet. Start the simulation to populate analytics charts.
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-2 flex-1 min-h-[110px]">
          <div className="col-span-5 bg-[#222A32] border border-[#394550] p-2">
            <div className="text-[10px] uppercase tracking-wider text-[#9AA7B2] mb-1 font-semibold">
              Stage Duration Analysis (s)
            </div>
            <div className="h-[104px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 2" stroke="#394550" strokeOpacity={0.5} />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#9AA7B2' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#9AA7B2' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#222A32', border: '1px solid #394550', fontSize: '10px', borderRadius: 0 }}
                  />
                  <Legend wrapperStyle={{ fontSize: '9px' }} />
                  <Bar dataKey="Yuma" stackId="a" fill="#3E7FB8" />
                  <Bar dataKey="Durulama" stackId="a" fill="#68A8DB" />
                  <Bar dataKey="Qurutma" stackId="a" fill="#C98E2C" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="col-span-4 bg-[#222A32] border border-[#394550] p-2">
            <div className="text-[10px] uppercase tracking-wider text-[#9AA7B2] mb-1 font-semibold">
              Cycle Duration (s) & Peak Dry Temp (°C)
            </div>
            <div className="h-[104px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 2" stroke="#394550" strokeOpacity={0.5} />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#9AA7B2' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#9AA7B2' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#222A32', border: '1px solid #394550', fontSize: '10px', borderRadius: 0 }}
                  />
                  <Line type="monotone" dataKey="Total" name="Cycle (s)" stroke="#3E7FB8" strokeWidth={1.8} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="PeakDry" name="Peak Dry (°C)" stroke="#C98E2C" strokeWidth={1.8} dot={{ r: 2.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="col-span-3 bg-[#222A32] border border-[#394550] p-2 overflow-y-auto max-h-[135px]">
            <div className="text-[10px] uppercase tracking-wider text-[#9AA7B2] mb-1 font-semibold">
              Recent Cycles ({stats.history.length})
            </div>
            <div className="divide-y divide-[#394550] border border-[#394550] bg-[#171C22] text-[10px] font-mono tabular-nums">
              {[...stats.history].reverse().slice(0, 8).map((c) => (
                <div key={c.cycleNumber} className="flex items-center justify-between px-2 py-1">
                  <span className="text-[#E0E6EB]">{c.partSerial}</span>
                  <span className={c.status === 'SUCCESS' ? 'text-[#66C792]' : 'text-[#E87A7A]'}>
                    {c.status === 'SUCCESS' ? `${c.totalDuration.toFixed(1)}s` : 'FAULT'}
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
