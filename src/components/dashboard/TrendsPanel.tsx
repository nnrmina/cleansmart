import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';

const TIME_WINDOWS = [
  { label: '30 s', seconds: 30 },
  { label: '60 s', seconds: 60 },
  { label: '120 s', seconds: 120 },
  { label: '300 s', seconds: 300 },
] as const;

export const TrendsPanel: React.FC = () => {
  const trends = useSimulationStore((s) => s.snapshot.trends);
  const currentSimTime = useSimulationStore((s) => s.snapshot.timers.totalSimTime);
  const language = useSimulationStore((s) => s.language);
  const p = UI_TEXT[language].panels;
  const [windowSec, setWindowSec] = useState<number>(60);

  const visibleData = useMemo(() => {
    const cutoff = Math.max(0, currentSimTime - windowSec);
    return trends
      .filter((t) => t.simTime >= cutoff)
      .map((t) => ({
        ...t,
        timeLabel: `${t.simTime.toFixed(0)}s`,
      }));
  }, [trends, currentSimTime, windowSec]);

  return (
    <div className="h-full flex flex-col gap-1.5 px-3 py-2 overflow-hidden bg-[#171C22]">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="font-semibold uppercase tracking-wider text-[10px] text-[#E0E6EB]">
            {p.trendsTitle}
          </span>
          <span className="font-mono text-[10px] text-[#9AA7B2]">
            {p.samples}: {visibleData.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider text-[#9AA7B2]">{p.window}</span>
          <div className="flex border border-[#394550] divide-x divide-[#394550]">
            {TIME_WINDOWS.map((w) => (
              <button
                key={w.seconds}
                onClick={() => setWindowSec(w.seconds)}
                className={`px-2 py-0.5 text-[10px] font-mono font-semibold transition-colors ${
                  windowSec === w.seconds
                    ? 'bg-[#1D2D3D] text-[#7CB5E8]'
                    : 'bg-[#222A32] text-[#9AA7B2] hover:text-[#E0E6EB]'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-3 gap-2 overflow-y-auto md:overflow-hidden">
        <div className="bg-[#222A32] border border-[#394550] p-2 flex flex-col min-h-0">
          <div className="text-[10px] font-semibold text-[#E0E6EB] mb-1 flex justify-between">
            <span>{p.stationTemps}</span>
            <span className="font-mono text-[#9AA7B2]">Unit: °C</span>
          </div>
          <div className="flex-1 min-h-[115px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={visibleData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="#394550" strokeOpacity={0.5} />
                <XAxis dataKey="timeLabel" tick={{ fontSize: 9, fill: '#9AA7B2' }} minTickGap={18} />
                <YAxis tick={{ fontSize: 9, fill: '#9AA7B2' }} domain={[15, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#222A32', border: '1px solid #394550', fontSize: '10px', borderRadius: 0 }}
                  formatter={(val: number, name: string) => [`${val.toFixed(1)} °C`, name]}
                />
                <Legend wrapperStyle={{ fontSize: '9px' }} />
                <Line type="monotone" dataKey="washTemp" name="Yuma (°C)" stroke="#3E7FB8" dot={false} strokeWidth={1.6} isAnimationActive={false} />
                <Line type="monotone" dataKey="rinseTemp" name="Durulama (°C)" stroke="#68A8DB" dot={false} strokeWidth={1.6} isAnimationActive={false} />
                <Line type="monotone" dataKey="dryTemp" name="Qurutma (°C)" stroke="#C98E2C" dot={false} strokeWidth={1.6} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#222A32] border border-[#394550] p-2 flex flex-col min-h-0">
          <div className="text-[10px] font-semibold text-[#E0E6EB] mb-1 flex justify-between">
            <span>TK-101 Level, P-101 Pressure, SV-201 Flow</span>
            <span className="font-mono text-[#9AA7B2]">% / bar / L/min</span>
          </div>
          <div className="flex-1 min-h-[115px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={visibleData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="#394550" strokeOpacity={0.5} />
                <XAxis dataKey="timeLabel" tick={{ fontSize: 9, fill: '#9AA7B2' }} minTickGap={18} />
                <YAxis yAxisId="left" tick={{ fontSize: 9, fill: '#9AA7B2' }} domain={[0, 100]} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9, fill: '#9AA7B2' }} domain={[0, 25]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#222A32', border: '1px solid #394550', fontSize: '10px', borderRadius: 0 }}
                />
                <Legend wrapperStyle={{ fontSize: '9px' }} />
                <Line yAxisId="left" type="monotone" dataKey="waterLevel" name="TK-101 (%)" stroke="#3E7FB8" dot={false} strokeWidth={1.6} isAnimationActive={false} />
                <Line yAxisId="right" type="monotone" dataKey="pumpPressureBar" name="P-101 (bar)" stroke="#C98E2C" dot={false} strokeWidth={1.6} isAnimationActive={false} />
                <Line yAxisId="right" type="monotone" dataKey="rinseFlowLpm" name="SV-201 (L/min)" stroke="#389E68" dot={false} strokeWidth={1.6} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#222A32] border border-[#394550] p-2 flex flex-col min-h-0">
          <div className="text-[10px] font-semibold text-[#E0E6EB] mb-1 flex justify-between">
            <span>FN-301 Airflow & Part Wetness</span>
            <span className="font-mono text-[#9AA7B2]">m³/h / %</span>
          </div>
          <div className="flex-1 min-h-[115px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={visibleData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="#394550" strokeOpacity={0.5} />
                <XAxis dataKey="timeLabel" tick={{ fontSize: 9, fill: '#9AA7B2' }} minTickGap={18} />
                <YAxis yAxisId="left" tick={{ fontSize: 9, fill: '#9AA7B2' }} domain={[0, 480]} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9, fill: '#9AA7B2' }} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#222A32', border: '1px solid #394550', fontSize: '10px', borderRadius: 0 }}
                />
                <Legend wrapperStyle={{ fontSize: '9px' }} />
                <Line yAxisId="left" type="monotone" dataKey="airflowM3h" name="FN-301 (m³/h)" stroke="#C98E2C" dot={false} strokeWidth={1.6} isAnimationActive={false} />
                <Line yAxisId="right" type="monotone" dataKey="partWetness" name="Wetness (%)" stroke="#559CD6" dot={false} strokeWidth={1.6} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
