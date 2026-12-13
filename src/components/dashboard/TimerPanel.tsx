import React from 'react';
import { CheckCircle2, Clock, Flame, Sparkles, Waves, XCircle } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { SystemState } from '../../types/simulation';
import { formatSeconds, formatSimTime } from '../../utils/calculations';

interface PipelineStep {
  key: string;
  label: string;
  activeStates: SystemState[];
  completedAfter: SystemState[];
}

const PIPELINE_STEPS: PipelineStep[] = [
  {
    key: 'input',
    label: '1. Giriş',
    activeStates: ['LOADING'],
    completedAfter: ['WASHING', 'TRANSFER_TO_RINSE', 'RINSING', 'TRANSFER_TO_DRY', 'DRYING', 'UNLOADING', 'COMPLETED'],
  },
  {
    key: 'wash',
    label: '2. Yuma',
    activeStates: ['WASHING'],
    completedAfter: ['TRANSFER_TO_RINSE', 'RINSING', 'TRANSFER_TO_DRY', 'DRYING', 'UNLOADING', 'COMPLETED'],
  },
  {
    key: 'rinse',
    label: '3. Yaxalama',
    activeStates: ['TRANSFER_TO_RINSE', 'RINSING'],
    completedAfter: ['TRANSFER_TO_DRY', 'DRYING', 'UNLOADING', 'COMPLETED'],
  },
  {
    key: 'dry',
    label: '4. Qurutma',
    activeStates: ['TRANSFER_TO_DRY', 'DRYING'],
    completedAfter: ['UNLOADING', 'COMPLETED'],
  },
  {
    key: 'output',
    label: '5. Çıxış',
    activeStates: ['UNLOADING'],
    completedAfter: ['COMPLETED'],
  },
];

export const TimerPanel: React.FC = () => {
  const { state, previousState, config, timers, stats, parts, activePartId } = useSimulationStore(
    (s) => s.snapshot
  );

  const effectiveState = state === 'PAUSED' && previousState ? previousState : state;
  const activePart = parts.find((p) => p.id === activePartId) ?? null;

  const washPct = config.washDuration > 0 ? (timers.washElapsed / config.washDuration) * 100 : 0;
  const rinsePct = config.rinseDuration > 0 ? (timers.rinseElapsed / config.rinseDuration) * 100 : 0;
  const dryPct = config.dryDuration > 0 ? (timers.dryElapsed / config.dryDuration) * 100 : 0;

  return (
    <div className="h-full flex flex-col justify-between gap-2.5 px-4 py-2.5 overflow-y-auto">
      {/* 5-Step Pipeline Tracker */}
      <div className="flex items-center gap-2">
        {PIPELINE_STEPS.map((step, idx) => {
          const isCurrent = step.activeStates.includes(effectiveState);
          const isDone = step.completedAfter.includes(effectiveState);

          return (
            <React.Fragment key={step.key}>
              <div
                className={`flex-1 flex items-center justify-between px-3 py-1.5 rounded-md border text-xs transition-all ${
                  isCurrent
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 shadow-sm shadow-cyan-500/20'
                    : isDone
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400'
                }`}
              >
                <span className="font-semibold truncate">{step.label}</span>
                <span className="font-mono text-[10px]">
                  {isCurrent ? 'İNDİ' : isDone ? 'HAZIR' : 'GÖZLƏYİR'}
                </span>
              </div>
              {idx < PIPELINE_STEPS.length - 1 && (
                <div
                  className={`w-4 h-0.5 shrink-0 ${
                    isDone ? 'bg-emerald-500' : isCurrent ? 'bg-cyan-400' : 'bg-slate-700'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Stage Countdown Progress Bars + Cycle KPIs */}
      <div className="grid grid-cols-12 gap-3 items-center">
        {/* Washing Timer */}
        <div className="col-span-3 bg-slate-900/90 border border-slate-800 rounded-md p-2.5">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="flex items-center gap-1.5 font-semibold text-sky-300">
              <Waves className="w-3.5 h-3.5" />
              Yuma
            </span>
            <span className="font-mono font-bold text-white">
              {formatSeconds(timers.washRemaining)}
            </span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-100"
              style={{ width: `${Math.min(100, washPct)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
            <span>Keçib: {formatSeconds(timers.washElapsed)}</span>
            <span>Hədəf: {config.washDuration}s</span>
          </div>
        </div>

        {/* Rinsing Timer */}
        <div className="col-span-3 bg-slate-900/90 border border-slate-800 rounded-md p-2.5">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" />
              Yaxalama
            </span>
            <span className="font-mono font-bold text-white">
              {formatSeconds(timers.rinseRemaining)}
            </span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-teal-300 transition-all duration-100"
              style={{ width: `${Math.min(100, rinsePct)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
            <span>Keçib: {formatSeconds(timers.rinseElapsed)}</span>
            <span>Hədəf: {config.rinseDuration}s</span>
          </div>
        </div>

        {/* Drying Timer */}
        <div className="col-span-3 bg-slate-900/90 border border-slate-800 rounded-md p-2.5">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="flex items-center gap-1.5 font-semibold text-orange-300">
              <Flame className="w-3.5 h-3.5" />
              Qurutma
            </span>
            <span className="font-mono font-bold text-white">
              {formatSeconds(timers.dryRemaining)}
            </span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-100"
              style={{ width: `${Math.min(100, dryPct)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
            <span>Keçib: {formatSeconds(timers.dryElapsed)}</span>
            <span>Hədəf: {config.dryDuration}s</span>
          </div>
        </div>

        {/* Summary Card */}
        <div className="col-span-3 bg-slate-900/90 border border-slate-800 rounded-md p-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
          <div>
            <span className="text-[10px] text-slate-500 block">Aktiv Detal</span>
            <span className="font-mono font-semibold text-cyan-300">
              {activePart ? activePart.serialNumber : '—'}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" /> Dövr vaxtı
            </span>
            <span className="font-mono font-semibold text-white">
              {formatSeconds(timers.cycleElapsed)}
            </span>
          </div>
          <div className="flex items-center gap-1 text-emerald-300 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{stats.successfulCycles} Uğurlu</span>
          </div>
          <div className="flex items-center gap-1 text-red-400 font-mono">
            <XCircle className="w-3.5 h-3.5" />
            <span>{stats.failedCycles} Xətalı</span>
          </div>
          <div className="col-span-2 text-[10px] text-slate-500 border-t border-slate-800 pt-1 flex justify-between font-mono">
            <span>Ümumi: {formatSimTime(timers.totalSimTime)}</span>
            <span>Səmərəlilik: {stats.efficiencyPercent.toFixed(0)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
