import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Droplets,
  Gauge,
  Layers,
  OctagonAlert,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Square,
} from 'lucide-react';
import { isActiveProcessState } from '../../simulation/StateMachine';
import { useSimulationStore } from '../../store/simulationStore';

const SPEED_OPTIONS: Array<0.5 | 1 | 2 | 5> = [0.5, 1, 2, 5];

export const ControlPanel: React.FC = () => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const start = useSimulationStore((s) => s.start);
  const pause = useSimulationStore((s) => s.pause);
  const resume = useSimulationStore((s) => s.resume);
  const stop = useSimulationStore((s) => s.stop);
  const reset = useSimulationStore((s) => s.reset);
  const triggerEmergencyStop = useSimulationStore((s) => s.triggerEmergencyStop);
  const releaseEmergencyStop = useSimulationStore((s) => s.releaseEmergencyStop);
  const refillWater = useSimulationStore((s) => s.refillWater);
  const updateConfig = useSimulationStore((s) => s.updateConfig);

  const [showSettings, setShowSettings] = useState(false);

  const isRunning = isActiveProcessState(snapshot.state);
  const isPaused = snapshot.state === 'PAUSED';
  const isEStop = snapshot.state === 'EMERGENCY_STOP' || snapshot.faults.emergencyStop;
  const isError = snapshot.state === 'ERROR';

  return (
    <aside className="w-60 shrink-0 bg-[#10161f] border-r border-slate-800 flex flex-col overflow-y-auto">
      {/* Main Operator Controls */}
      <div className="p-3.5 border-b border-slate-800 space-y-2.5">
        <div>
          <h2 className="text-xs font-bold text-white">İdarəetmə Paneli</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Xətti buradan başladın və idarə edin
          </p>
        </div>

        {/* Primary Big Start / Resume Button */}
        {isPaused ? (
          <button
            onClick={resume}
            disabled={isEStop}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-bold bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-500 text-white transition-colors shadow-md shadow-cyan-600/20"
          >
            <Play className="w-4 h-4 fill-current" />
            DAVAM ET
          </button>
        ) : (
          <button
            onClick={start}
            disabled={isRunning || isEStop || isError}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-bold bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white transition-colors shadow-md shadow-emerald-600/25"
          >
            <Play className="w-4 h-4 fill-current" />
            {isRunning ? 'İŞLƏYİR...' : 'BAŞLAT'}
          </button>
        )}

        {/* Secondary Controls Row */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={pause}
            disabled={!isRunning}
            title="Prosesi müvəqqəti saxla"
            className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-md text-[11px] font-semibold bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 disabled:opacity-35 text-amber-200 transition-colors"
          >
            <Pause className="w-3.5 h-3.5" />
            Fasilə
          </button>

          <button
            onClick={stop}
            disabled={snapshot.state === 'IDLE' || isEStop}
            title="Xətti nəzarətli şəkildə dayandır"
            className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-35 text-slate-200 transition-colors"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            Dayandır
          </button>

          <button
            onClick={() => reset(false)}
            disabled={snapshot.faults.emergencyStop}
            title={
              snapshot.faults.emergencyStop
                ? 'Əvvəlcə Təcili Dayanma kilidini açın'
                : 'Xətaları təmizlə və başlanğıca qaytar'
            }
            className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-md text-[11px] font-semibold bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/40 disabled:opacity-35 text-blue-200 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sıfırla
          </button>
        </div>

        {/* Emergency Stop Section */}
        <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
          <button
            onClick={triggerEmergencyStop}
            className={`w-full py-2.5 px-3 rounded-lg text-xs font-bold tracking-wide uppercase flex items-center justify-center gap-2 border-2 transition-all ${
              isEStop
                ? 'bg-red-700 border-red-400 text-white shadow-lg shadow-red-600/30 animate-pulse'
                : 'bg-red-600/90 hover:bg-red-500 border-red-400/70 text-white'
            }`}
          >
            <OctagonAlert className="w-4 h-4" />
            TƏCİLİ DAYANMA
          </button>
          <p className="text-[10px] text-slate-400 text-center">
            Təhlükə zamanı bütün sistemi dərhal kəsir
          </p>

          {snapshot.faults.emergencyStop && (
            <button
              onClick={releaseEmergencyStop}
              className="w-full py-1.5 px-2 rounded-md text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              E-Stop Kilidini Aç
            </button>
          )}
        </div>
      </div>

      {/* Operation Mode Selector: Sequential vs Parallel 3-Chamber */}
      <div className="p-3.5 border-b border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            İstehsal Rejimi
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            disabled={isRunning}
            onClick={() => updateConfig({ operationMode: 'SEQUENTIAL' })}
            className={`py-1.5 px-2 rounded-md text-[11px] font-semibold border transition-colors disabled:opacity-50 ${
              snapshot.config.operationMode === 'SEQUENTIAL'
                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Ardıcıl (1x)
          </button>
          <button
            disabled={isRunning}
            onClick={() => updateConfig({ operationMode: 'PARALLEL' })}
            className={`py-1.5 px-2 rounded-md text-[11px] font-semibold border transition-colors disabled:opacity-50 ${
              snapshot.config.operationMode === 'PARALLEL'
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Paralel (3x)
          </button>
        </div>
        <p className="text-[10px] text-slate-400">
          {snapshot.config.operationMode === 'PARALLEL'
            ? 'Eyni anda 3 kamerada 3 detal paralel emal olunur.'
            : 'Hər detal tək-tək Yuma → Yaxalama → Qurutma keçir.'}
        </p>
      </div>

      {/* Simulation Speed Selector */}
      <div className="p-3.5 border-b border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <Gauge className="w-3.5 h-3.5 text-cyan-400" />
            Simulyasiya Sürəti
          </span>
          <span className="text-[10px] font-mono text-cyan-300">
            {snapshot.config.simulationSpeed}x
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {SPEED_OPTIONS.map((spd) => {
            const active = snapshot.config.simulationSpeed === spd;
            return (
              <button
                key={spd}
                onClick={() => updateConfig({ simulationSpeed: spd })}
                className={`py-1.5 rounded-md text-xs font-mono font-semibold border transition-colors ${
                  active
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                }`}
              >
                {spd}x
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-slate-400">
          Tam prosesi tez görmək üçün <strong>2x</strong> və ya <strong>5x</strong> seçin.
        </p>
      </div>

      {/* Collapsible Recipe & Timer Settings (Clean by default!) */}
      <div className="p-3.5 flex-1">
        <button
          onClick={() => setShowSettings((prev) => !prev)}
          className="w-full flex items-center justify-between py-1.5 px-2 rounded-md bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 text-xs font-semibold text-slate-200 transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            Proses Tənzimləmələri
          </span>
          {showSettings ? (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showSettings && (
          <div className="mt-3 space-y-3 text-xs">
            {/* Batch Component Count */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">Detal sayı (partiya)</span>
                <span className="font-mono text-cyan-300 font-semibold">
                  {snapshot.config.targetPartCount} ədəd
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={snapshot.config.targetPartCount}
                disabled={isRunning}
                onChange={(e) => updateConfig({ targetPartCount: Number(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer disabled:opacity-40"
              />
            </div>

            {/* Conveyor Speed */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">Konveyer sürəti</span>
                <span className="font-mono text-cyan-300 font-semibold">
                  {snapshot.config.conveyorSpeed.toFixed(1)} m/san
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={3.5}
                step={0.1}
                value={snapshot.config.conveyorSpeed}
                onChange={(e) => updateConfig({ conveyorSpeed: Number(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Stage Timer Configuration */}
            <div className="space-y-1.5 pt-1 border-t border-slate-800">
              <div className="text-[11px] text-slate-400">
                Mərhələ müddətləri (Cəmi{' '}
                {snapshot.config.washDuration +
                  snapshot.config.rinseDuration +
                  snapshot.config.dryDuration}{' '}
                san)
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <label className="bg-slate-900/90 border border-slate-800 rounded p-1.5 text-center">
                  <span className="block text-[10px] text-sky-400">Yuma</span>
                  <input
                    type="number"
                    min={2}
                    max={60}
                    value={snapshot.config.washDuration}
                    disabled={isRunning}
                    onChange={(e) => updateConfig({ washDuration: Number(e.target.value) })}
                    className="w-full mt-0.5 bg-transparent text-center font-mono text-xs text-white focus:outline-none disabled:opacity-50"
                  />
                </label>
                <label className="bg-slate-900/90 border border-slate-800 rounded p-1.5 text-center">
                  <span className="block text-[10px] text-cyan-400">Yaxala</span>
                  <input
                    type="number"
                    min={2}
                    max={60}
                    value={snapshot.config.rinseDuration}
                    disabled={isRunning}
                    onChange={(e) => updateConfig({ rinseDuration: Number(e.target.value) })}
                    className="w-full mt-0.5 bg-transparent text-center font-mono text-xs text-white focus:outline-none disabled:opacity-50"
                  />
                </label>
                <label className="bg-slate-900/90 border border-slate-800 rounded p-1.5 text-center">
                  <span className="block text-[10px] text-orange-400">Qurut</span>
                  <input
                    type="number"
                    min={2}
                    max={60}
                    value={snapshot.config.dryDuration}
                    disabled={isRunning}
                    onChange={(e) => updateConfig({ dryDuration: Number(e.target.value) })}
                    className="w-full mt-0.5 bg-transparent text-center font-mono text-xs text-white focus:outline-none disabled:opacity-50"
                  />
                </label>
              </div>
            </div>

            {/* Refill Water Tank */}
            <button
              onClick={refillWater}
              className="w-full py-2 px-2 rounded-md text-xs font-medium bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Droplets className="w-3.5 h-3.5" />
              Su Çənini Doldur ({snapshot.metrics.waterLevel.toFixed(0)}%)
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
