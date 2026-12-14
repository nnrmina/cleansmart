import React from 'react';
import {
  Droplets,
  OctagonAlert,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { isActiveProcessState } from '../../simulation/StateMachine';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';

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
  const selectRecipe = useSimulationStore((s) => s.selectRecipe);
  const language = useSimulationStore((s) => s.language);
  const t = UI_TEXT[language];

  const isRunning = isActiveProcessState(snapshot.state);
  const isPaused = snapshot.state === 'PAUSED';
  const isEStop = snapshot.state === 'EMERGENCY_STOP' || snapshot.faults.emergencyStop;
  const isError = snapshot.state === 'ERROR';

  return (
    <aside className="w-[204px] lg:w-[238px] shrink-0 bg-[#222A32] border-r border-[#394550] flex flex-col overflow-y-auto text-xs select-none">
      {/* Section Header */}
      <div className="px-3 py-2 bg-[#1C232A] border-b border-[#394550] flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E0E6EB]">
          {t.controlTitle}
        </span>
        <span className="font-mono text-[10px] text-[#9AA7B2]">OP-01</span>
      </div>

      {/* Primary Machine Controls */}
      <div className="p-2.5 border-b border-[#394550] space-y-1.5">
        <button
          onClick={start}
          disabled={isRunning || isEStop || isError}
          className="w-full py-2 px-3 bg-[#245A3E] hover:bg-[#2C6D4B] disabled:bg-[#262F38] disabled:text-[#6E7D8A] border border-[#389E68] disabled:border-[#394550] text-[#E0E6EB] font-semibold text-xs tracking-wide uppercase flex items-center justify-center gap-2 transition-colors"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>{t.start}</span>
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={pause}
            disabled={!isRunning}
            className="py-1.5 px-2 bg-[#262F38] hover:bg-[#332818] border border-[#394550] hover:border-[#C98E2C] disabled:opacity-40 disabled:hover:bg-[#262F38] disabled:hover:border-[#394550] text-[#E0E6EB] font-semibold text-[11px] uppercase flex items-center justify-center gap-1.5 transition-colors"
          >
            <Pause className="w-3 h-3" />
            <span>{t.pause}</span>
          </button>

          <button
            onClick={resume}
            disabled={!isPaused || isEStop}
            className="py-1.5 px-2 bg-[#262F38] hover:bg-[#1D2D3D] border border-[#394550] hover:border-[#3E7FB8] disabled:opacity-40 disabled:hover:bg-[#262F38] disabled:hover:border-[#394550] text-[#E0E6EB] font-semibold text-[11px] uppercase flex items-center justify-center gap-1.5 transition-colors"
          >
            <Play className="w-3 h-3" />
            <span>{t.resume}</span>
          </button>

          <button
            onClick={stop}
            disabled={snapshot.state === 'IDLE' || isEStop}
            className="py-1.5 px-2 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] disabled:opacity-40 text-[#E0E6EB] font-semibold text-[11px] uppercase flex items-center justify-center gap-1.5 transition-colors"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>{t.stop}</span>
          </button>

          <button
            onClick={() => reset(false)}
            disabled={snapshot.faults.emergencyStop}
            title={
              snapshot.faults.emergencyStop
                ? 'Release E-Stop latch before resetting'
                : 'Reset faults and return to IDLE'
            }
            className="py-1.5 px-2 bg-[#262F38] hover:bg-[#1D2D3D] border border-[#394550] hover:border-[#3E7FB8] disabled:opacity-40 text-[#E0E6EB] font-semibold text-[11px] uppercase flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t.reset}</span>
          </button>
        </div>

        {/* Hardwired Emergency Stop */}
        <div className="pt-1.5 border-t border-[#394550] space-y-1.5">
          <button
            onClick={triggerEmergencyStop}
            className={`w-full py-2 px-3 border font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-colors ${
              isEStop
                ? 'bg-[#7A2024] border-[#E05252] text-white'
                : 'bg-[#5A1E22] hover:bg-[#6E2328] border-[#C94444] text-[#F5D5D5]'
            }`}
          >
            <OctagonAlert className="w-4 h-4" />
            <span>{t.estop}</span>
          </button>

          {snapshot.faults.emergencyStop && (
            <button
              onClick={releaseEmergencyStop}
              className="w-full py-1.5 px-2 bg-[#332818] hover:bg-[#3F311D] border border-[#C98E2C] text-[#E6B55C] text-[11px] font-semibold uppercase flex items-center justify-center gap-1.5 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.releaseEstop}</span>
            </button>
          )}
        </div>
      </div>

      {/* Simulation Speed & Line Mode */}
      <div className="p-2.5 border-b border-[#394550] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9AA7B2]">
            {t.simSpeed}
          </span>
          <span className="font-mono text-[11px] text-[#E0E6EB]">
            {snapshot.config.simulationSpeed}x
          </span>
        </div>
        <div className="grid grid-cols-4 border border-[#394550] divide-x divide-[#394550]">
          {SPEED_OPTIONS.map((spd) => {
            const active = snapshot.config.simulationSpeed === spd;
            return (
              <button
                key={spd}
                onClick={() => updateConfig({ simulationSpeed: spd })}
                className={`py-1 font-mono text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#1D2D3D] text-[#7CB5E8]'
                    : 'bg-[#262F38] text-[#9AA7B2] hover:bg-[#2E3843] hover:text-[#E0E6EB]'
                }`}
              >
                {spd}x
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9AA7B2]">
            {t.lineMode}
          </span>
          <span className="font-mono text-[10px] text-[#9AA7B2]">
            {snapshot.config.operationMode}
          </span>
        </div>
        <div className="grid grid-cols-2 border border-[#394550] divide-x divide-[#394550]">
          <button
            disabled={isRunning}
            onClick={() => updateConfig({ operationMode: 'SEQUENTIAL' })}
            className={`py-1 text-[11px] font-semibold disabled:opacity-50 transition-colors ${
              snapshot.config.operationMode === 'SEQUENTIAL'
                ? 'bg-[#1D2D3D] text-[#7CB5E8]'
                : 'bg-[#262F38] text-[#9AA7B2] hover:text-[#E0E6EB]'
            }`}
          >
            {t.seqMode}
          </button>
          <button
            disabled={isRunning}
            onClick={() => updateConfig({ operationMode: 'PARALLEL' })}
            className={`py-1 text-[11px] font-semibold disabled:opacity-50 transition-colors ${
              snapshot.config.operationMode === 'PARALLEL'
                ? 'bg-[#1C3026] text-[#66C792]'
                : 'bg-[#262F38] text-[#9AA7B2] hover:text-[#E0E6EB]'
            }`}
          >
            {t.parMode}
          </button>
        </div>
      </div>

      {/* Recipe & Process Configuration */}
      <div className="p-2.5 space-y-2 flex-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9AA7B2]">
            {t.recipeConfig}
          </span>
          <span className="font-mono text-[10px] text-[#9AA7B2]">
            Σ{' '}
            {snapshot.config.washDuration +
              snapshot.config.rinseDuration +
              snapshot.config.dryDuration}
            s
          </span>
        </div>

        <select
          disabled={isRunning}
          value={snapshot.config.activeRecipeId}
          onChange={(e) => selectRecipe(e.target.value)}
          className="w-full bg-[#262F38] border border-[#394550] px-2 py-1 text-[11px] text-[#E0E6EB] focus:outline-none focus:border-[#3E7FB8] disabled:opacity-50"
        >
          {snapshot.recipes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>

        {/* Stage Durations */}
        <div className="grid grid-cols-3 border border-[#394550] divide-x divide-[#394550] bg-[#262F38]">
          <label className="p-1.5 text-center">
            <span className="block text-[9px] uppercase text-[#9AA7B2]">{t.washShort}</span>
            <input
              type="number"
              min={2}
              max={60}
              value={snapshot.config.washDuration}
              disabled={isRunning}
              onChange={(e) => updateConfig({ washDuration: Number(e.target.value) })}
              className="w-full mt-0.5 bg-transparent text-center font-mono text-xs text-[#E0E6EB] focus:outline-none disabled:opacity-50"
            />
          </label>
          <label className="p-1.5 text-center">
            <span className="block text-[9px] uppercase text-[#9AA7B2]">{t.rinseShort}</span>
            <input
              type="number"
              min={2}
              max={60}
              value={snapshot.config.rinseDuration}
              disabled={isRunning}
              onChange={(e) => updateConfig({ rinseDuration: Number(e.target.value) })}
              className="w-full mt-0.5 bg-transparent text-center font-mono text-xs text-[#E0E6EB] focus:outline-none disabled:opacity-50"
            />
          </label>
          <label className="p-1.5 text-center">
            <span className="block text-[9px] uppercase text-[#9AA7B2]">{t.dryShort}</span>
            <input
              type="number"
              min={2}
              max={60}
              value={snapshot.config.dryDuration}
              disabled={isRunning}
              onChange={(e) => updateConfig({ dryDuration: Number(e.target.value) })}
              className="w-full mt-0.5 bg-transparent text-center font-mono text-xs text-[#E0E6EB] focus:outline-none disabled:opacity-50"
            />
          </label>
        </div>

        {/* Batch Count & Conveyor Speed */}
        <div className="grid grid-cols-2 gap-1.5">
          <label className="bg-[#262F38] border border-[#394550] p-1.5">
            <span className="block text-[9px] uppercase text-[#9AA7B2]">{t.batchQty}</span>
            <input
              type="number"
              min={1}
              max={10}
              value={snapshot.config.targetPartCount}
              disabled={isRunning}
              onChange={(e) => updateConfig({ targetPartCount: Number(e.target.value) })}
              className="w-full mt-0.5 bg-transparent font-mono text-xs text-[#E0E6EB] focus:outline-none disabled:opacity-50"
            />
          </label>
          <label className="bg-[#262F38] border border-[#394550] p-1.5">
            <span className="block text-[9px] uppercase text-[#9AA7B2]">{t.conveyorTag}</span>
            <input
              type="number"
              min={0.4}
              max={4.0}
              step={0.1}
              value={snapshot.config.conveyorSpeed}
              onChange={(e) => updateConfig({ conveyorSpeed: Number(e.target.value) })}
              className="w-full mt-0.5 bg-transparent font-mono text-xs text-[#E0E6EB] focus:outline-none"
            />
          </label>
        </div>

        {/* Utility Refill */}
        <button
          onClick={refillWater}
          className="w-full py-1.5 px-2 bg-[#262F38] hover:bg-[#1D2D3D] border border-[#394550] hover:border-[#3E7FB8] text-[#E0E6EB] text-[11px] font-medium flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5 text-[#559CD6]" />
            <span>{t.refillTank}</span>
          </span>
          <span className="font-mono text-[#9AA7B2]">
            {snapshot.metrics.waterLevel.toFixed(0)}%
          </span>
        </button>
      </div>
    </aside>
  );
};
