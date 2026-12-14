import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { SystemState } from '../../types/simulation';
import { formatSeconds, formatSimTime } from '../../utils/calculations';
import { UI_TEXT } from '../../utils/i18n';

interface PipelineStep {
  key: string;
  label: string;
  tag: string;
  activeStates: SystemState[];
  completedAfter: SystemState[];
}

const PIPELINE_STEPS: PipelineStep[] = [
  {
    key: 'input',
    label: '1. Input / Giriş',
    tag: 'M-001',
    activeStates: ['LOADING'],
    completedAfter: ['WASHING', 'TRANSFER_TO_RINSE', 'RINSING', 'TRANSFER_TO_DRY', 'DRYING', 'UNLOADING', 'COMPLETED'],
  },
  {
    key: 'wash',
    label: '2. Yuma / Washing',
    tag: 'P-101',
    activeStates: ['WASHING'],
    completedAfter: ['TRANSFER_TO_RINSE', 'RINSING', 'TRANSFER_TO_DRY', 'DRYING', 'UNLOADING', 'COMPLETED'],
  },
  {
    key: 'rinse',
    label: '3. Durulama / Rinsing',
    tag: 'SV-201',
    activeStates: ['TRANSFER_TO_RINSE', 'RINSING'],
    completedAfter: ['TRANSFER_TO_DRY', 'DRYING', 'UNLOADING', 'COMPLETED'],
  },
  {
    key: 'dry',
    label: '4. Qurutma / Drying',
    tag: 'FN-301 / HT-301',
    activeStates: ['TRANSFER_TO_DRY', 'DRYING'],
    completedAfter: ['UNLOADING', 'COMPLETED'],
  },
  {
    key: 'output',
    label: '5. Unload / Çıxış',
    tag: 'QC-401',
    activeStates: ['UNLOADING'],
    completedAfter: ['COMPLETED'],
  },
];

export const TimerPanel: React.FC = () => {
  const { state, previousState, config, timers, stats, parts, activePartId } = useSimulationStore(
    (s) => s.snapshot
  );
  const language = useSimulationStore((s) => s.language);
  const p = UI_TEXT[language].panels;

  const effectiveState = state === 'PAUSED' && previousState ? previousState : state;
  const activePart = parts.find((p) => p.id === activePartId) ?? null;

  const washPct = config.washDuration > 0 ? (timers.washElapsed / config.washDuration) * 100 : 0;
  const rinsePct = config.rinseDuration > 0 ? (timers.rinseElapsed / config.rinseDuration) * 100 : 0;
  const dryPct = config.dryDuration > 0 ? (timers.dryElapsed / config.dryDuration) * 100 : 0;

  return (
    <div className="h-full flex flex-col justify-between gap-2.5 px-3 py-2.5 bg-[#171C22] overflow-y-auto text-xs">
      {/* 5-Stage Sequence Bar */}
      <div className="grid grid-cols-5 border border-[#394550] divide-x divide-[#394550] bg-[#222A32]">
        {PIPELINE_STEPS.map((step) => {
          const isCurrent = step.activeStates.includes(effectiveState);
          const isDone = step.completedAfter.includes(effectiveState);

          return (
            <div
              key={step.key}
              className={`px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                isCurrent
                  ? 'bg-[#1D2D3D] text-[#E0E6EB]'
                  : isDone
                    ? 'bg-[#1C3026] text-[#66C792]'
                    : 'bg-[#222A32] text-[#9AA7B2]'
              }`}
            >
              <div className="min-w-0">
                <div className="font-semibold text-[11px] truncate">{step.label}</div>
                <div className="font-mono text-[9px] text-[#9AA7B2]">{step.tag}</div>
              </div>
              <span
                className={`font-mono text-[9px] font-semibold px-1.5 py-0.5 border shrink-0 ${
                  isCurrent
                    ? 'border-[#3E7FB8] text-[#7CB5E8] bg-[#171C22]'
                    : isDone
                      ? 'border-[#389E68] text-[#66C792] bg-[#171C22]'
                      : 'border-[#394550] text-[#6E7D8A] bg-[#171C22]'
                }`}
              >
                {isCurrent ? 'ACTIVE' : isDone ? 'DONE' : 'WAIT'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Stage Countdown Timers + Cycle Telemetry */}
      <div className="grid grid-cols-12 gap-2.5 items-stretch">
        {/* Stage 1: Washing */}
        <div className="col-span-3 bg-[#262F38] border border-[#394550] p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#E0E6EB]">
              Yuma / Washing <span className="font-mono text-[10px] text-[#9AA7B2]">(P-101)</span>
            </span>
            <span className="font-mono text-sm font-bold text-[#E0E6EB] tabular-nums">
              {formatSeconds(timers.washRemaining)}
            </span>
          </div>
          <div className="h-2 bg-[#171C22] border border-[#394550] my-1.5">
            <div
              className="h-full bg-[#3E7FB8] transition-all duration-100"
              style={{ width: `${Math.min(100, washPct)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-[#9AA7B2] tabular-nums">
            <span>ELAPSED: {formatSeconds(timers.washElapsed)}</span>
            <span>SP: {config.washDuration.toFixed(0)}s / {config.washTargetTemp}°C</span>
          </div>
        </div>

        {/* Stage 2: Rinsing */}
        <div className="col-span-3 bg-[#262F38] border border-[#394550] p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#E0E6EB]">
              Durulama / Rinsing <span className="font-mono text-[10px] text-[#9AA7B2]">(SV-201)</span>
            </span>
            <span className="font-mono text-sm font-bold text-[#E0E6EB] tabular-nums">
              {formatSeconds(timers.rinseRemaining)}
            </span>
          </div>
          <div className="h-2 bg-[#171C22] border border-[#394550] my-1.5">
            <div
              className="h-full bg-[#559CD6] transition-all duration-100"
              style={{ width: `${Math.min(100, rinsePct)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-[#9AA7B2] tabular-nums">
            <span>ELAPSED: {formatSeconds(timers.rinseElapsed)}</span>
            <span>SP: {config.rinseDuration.toFixed(0)}s / {config.rinseTargetTemp}°C</span>
          </div>
        </div>

        {/* Stage 3: Drying */}
        <div className="col-span-3 bg-[#262F38] border border-[#394550] p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#E0E6EB]">
              Qurutma / Drying <span className="font-mono text-[10px] text-[#9AA7B2]">(HT-301)</span>
            </span>
            <span className="font-mono text-sm font-bold text-[#E0E6EB] tabular-nums">
              {formatSeconds(timers.dryRemaining)}
            </span>
          </div>
          <div className="h-2 bg-[#171C22] border border-[#394550] my-1.5">
            <div
              className="h-full bg-[#C98E2C] transition-all duration-100"
              style={{ width: `${Math.min(100, dryPct)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-[#9AA7B2] tabular-nums">
            <span>ELAPSED: {formatSeconds(timers.dryElapsed)}</span>
            <span>SP: {config.dryDuration.toFixed(0)}s / {config.dryTargetTemp}°C</span>
          </div>
        </div>

        {/* Cycle Summary Block */}
        <div className="col-span-3 bg-[#262F38] border border-[#394550] p-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono tabular-nums">
          <div>
            <span className="text-[9px] font-sans uppercase text-[#9AA7B2] block">{p.activePart}</span>
            <span className="text-[#7CB5E8] font-semibold">
              {activePart ? activePart.serialNumber : 'NONE'}
            </span>
          </div>
          <div>
            <span className="text-[9px] font-sans uppercase text-[#9AA7B2] block">{p.cycleElapsed}</span>
            <span className="text-[#E0E6EB] font-semibold">
              {formatSeconds(timers.cycleElapsed)}
            </span>
          </div>
          <div>
            <span className="text-[9px] font-sans uppercase text-[#9AA7B2] block">{p.cyclesOkFlt}</span>
            <span>
              <span className="text-[#66C792] font-semibold">{stats.successfulCycles}</span>
              <span className="text-[#6E7D8A]"> / </span>
              <span className="text-[#E87A7A] font-semibold">{stats.failedCycles}</span>
            </span>
          </div>
          <div>
            <span className="text-[9px] font-sans uppercase text-[#9AA7B2] block">{p.simClock}</span>
            <span className="text-[#E0E6EB]">{formatSimTime(timers.totalSimTime)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
