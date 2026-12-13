import React from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  Cpu,
  HelpCircle,
  PackageCheck,
  PanelRightClose,
  PanelRightOpen,
  Presentation,
  ShieldAlert,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { SystemState } from '../../types/simulation';
import { formatSimTime } from '../../utils/calculations';
import { STAGE_DESCRIPTIONS_AZ, STATE_LABELS_AZ } from '../../utils/i18nAz';

interface HeaderProps {
  onOpenGuide: () => void;
  showRightPanel: boolean;
  onToggleRightPanel: () => void;
}

function getStateBadgeStyle(state: SystemState): string {
  switch (state) {
    case 'IDLE':
      return 'bg-slate-800 text-slate-200 border-slate-600';
    case 'COMPLETED':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
    case 'PAUSED':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/50';
    case 'ERROR':
    case 'EMERGENCY_STOP':
      return 'bg-red-500/25 text-red-300 border-red-500/60 animate-pulse';
    default:
      return 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50';
  }
}

export const Header: React.FC<HeaderProps> = ({
  onOpenGuide,
  showRightPanel,
  onToggleRightPanel,
}) => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const setActiveBottomTab = useSimulationStore((s) => s.setActiveBottomTab);
  const soundEnabled = useSimulationStore((s) => s.soundEnabled);
  const toggleSound = useSimulationStore((s) => s.toggleSound);
  const tourActive = useSimulationStore((s) => s.tourActive);
  const setTourActive = useSimulationStore((s) => s.setTourActive);

  const activeFaultCount = snapshot.faultRecords.filter((f) => f.active).length;

  return (
    <header className="h-14 shrink-0 bg-[#10161f] border-b border-slate-800 px-4 flex items-center justify-between gap-3 select-none">
      {/* Brand */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 shrink-0">
          <Cpu className="w-5 h-5 text-white" />
        </div>
        <div className="leading-tight">
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-tight text-white text-sm">
              SmartClean <span className="text-cyan-400">3D</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-400 hidden sm:block">
            Yuma • Yaxalama • Qurutma Rəqəmsal Əkizi
          </p>
        </div>
      </div>

      {/* Center Status Summary */}
      <div className="flex items-center gap-2.5 flex-wrap justify-center">
        <div
          title={STAGE_DESCRIPTIONS_AZ[snapshot.state]}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-semibold ${getStateBadgeStyle(
            snapshot.state
          )}`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>{STATE_LABELS_AZ[snapshot.state]}</span>
        </div>

        <div className="hidden xl:flex items-center text-xs text-slate-300 bg-slate-900/70 border border-slate-800 px-3 py-1 rounded-md">
          {STAGE_DESCRIPTIONS_AZ[snapshot.state]}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono bg-slate-900/80 border border-slate-800 px-2.5 py-1 rounded-md text-slate-200">
          <Clock className="w-3.5 h-3.5 text-cyan-400" />
          <span>{formatSimTime(snapshot.timers.totalSimTime)}</span>
          <span className="text-[10px] text-cyan-400">({snapshot.config.simulationSpeed}x)</span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono bg-slate-900/80 border border-slate-800 px-2.5 py-1 rounded-md text-slate-200">
          <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>
            Hazır: {snapshot.stats.batchCompleted}/{snapshot.config.targetPartCount}
          </span>
        </div>
      </div>

      {/* Right Tools */}
      <div className="flex items-center gap-2 shrink-0">
        {activeFaultCount > 0 && (
          <button
            onClick={() => setActiveBottomTab('faults')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-red-500/20 border border-red-500/60 text-red-200 text-xs font-semibold hover:bg-red-500/30 transition-colors"
          >
            {snapshot.state === 'EMERGENCY_STOP' ? (
              <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            )}
            <span>{activeFaultCount} Xəta</span>
          </button>
        )}

        <button
          onClick={toggleSound}
          title={soundEnabled ? 'Sənaye səslərini söndür' : 'Sənaye səslərini aç (su, fan, sirena)'}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
            soundEnabled
              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
              : 'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-300'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span className="hidden xl:inline">{soundEnabled ? 'Səs Açıq' : 'Səs'}</span>
        </button>

        <button
          onClick={() => setTourActive(!tourActive)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
            tourActive
              ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
              : 'bg-blue-600/20 hover:bg-blue-600/35 border-blue-500/50 text-blue-200'
          }`}
        >
          <Presentation className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{tourActive ? 'Turu Bitir' : 'Təqdimat Turu'}</span>
        </button>

        <button
          onClick={onOpenGuide}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-semibold transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Bələdçi</span>
        </button>

        <button
          onClick={onToggleRightPanel}
          title={showRightPanel ? 'Sağ göstəricilər panelini gizlət' : 'Sağ göstəricilər panelini göstər'}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium transition-colors"
        >
          {showRightPanel ? (
            <PanelRightClose className="w-3.5 h-3.5 text-cyan-400" />
          ) : (
            <PanelRightOpen className="w-3.5 h-3.5 text-cyan-400" />
          )}
          <span className="hidden md:inline">Sensorlar</span>
        </button>

        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-emerald-950/50 border border-emerald-500/30 text-[11px] font-mono text-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <Wifi className="w-3 h-3" />
          <span>PLC Onlayn</span>
        </div>
      </div>
    </header>
  );
};
