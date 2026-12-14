import React from 'react';
import {
  AlertTriangle,
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { isActiveProcessState } from '../../simulation/StateMachine';
import { useSimulationStore } from '../../store/simulationStore';
import { SystemState } from '../../types/simulation';
import { formatSimTime } from '../../utils/calculations';
import { UI_TEXT } from '../../utils/i18n';

interface HeaderProps {
  onOpenGuide: () => void;
  showLeftPanel: boolean;
  onToggleLeftPanel: () => void;
  showRightPanel: boolean;
  onToggleRightPanel: () => void;
}

function getStatusCellStyle(state: SystemState): string {
  if (state === 'ERROR' || state === 'EMERGENCY_STOP') {
    return 'bg-[#361E20] text-[#E87A7A] border-[#C94444]';
  }
  if (state === 'PAUSED') {
    return 'bg-[#332818] text-[#E6B55C] border-[#C98E2C]';
  }
  if (isActiveProcessState(state) || state === 'COMPLETED') {
    return 'bg-[#1C3026] text-[#66C792] border-[#389E68]';
  }
  return 'bg-[#262F38] text-[#E0E6EB] border-[#394550]';
}

export const Header: React.FC<HeaderProps> = ({
  onOpenGuide,
  showLeftPanel,
  onToggleLeftPanel,
  showRightPanel,
  onToggleRightPanel,
}) => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const setActiveBottomTab = useSimulationStore((s) => s.setActiveBottomTab);
  const soundEnabled = useSimulationStore((s) => s.soundEnabled);
  const toggleSound = useSimulationStore((s) => s.toggleSound);
  const tourActive = useSimulationStore((s) => s.tourActive);
  const setTourActive = useSimulationStore((s) => s.setTourActive);
  const language = useSimulationStore((s) => s.language);
  const setLanguage = useSimulationStore((s) => s.setLanguage);

  const t = UI_TEXT[language];

  const activeFaults = snapshot.faultRecords.filter((f) => f.active);
  const criticalCount = activeFaults.filter((f) => f.severity === 'CRITICAL').length;
  const warningCount = activeFaults.filter((f) => f.severity === 'WARNING').length;

  return (
    <header className="h-11 shrink-0 bg-[#222A32] border-b border-[#394550] flex items-stretch justify-between text-xs select-none">
      {/* Left: Workstation Identity & Mode */}
      <div className="flex items-stretch divide-x divide-[#394550]">
        <button
          onClick={onToggleLeftPanel}
          title="Toggle Control Panel"
          className="px-2.5 flex items-center bg-[#1C232A] text-[#9AA7B2] hover:bg-[#262F38] hover:text-[#E0E6EB] transition-colors"
        >
          {showLeftPanel ? (
            <PanelLeftClose className="w-3.5 h-3.5" />
          ) : (
            <PanelLeftOpen className="w-3.5 h-3.5" />
          )}
        </button>
        <div className="px-3.5 flex items-center gap-2.5 bg-[#1C232A]">
          <span className="w-2 h-2 bg-[#389E68] shrink-0" />
          <span className="font-semibold tracking-tight text-[#E0E6EB] text-[13px]">
            SmartClean 3D
          </span>
          <span className="text-[10px] font-mono text-[#9AA7B2] border border-[#394550] px-1.5 py-0.5 bg-[#222A32]">
            SCADA / HMI
          </span>
        </div>

        <div className="px-3 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider text-[#9AA7B2]">{t.modeLabel}</span>
          <span className="font-mono text-[11px] font-semibold text-[#E0E6EB]">
            AUTO / {snapshot.config.operationMode === 'PARALLEL' ? 'PAR-3X' : 'SEQ-1X'}
          </span>
        </div>

        {/* Controller Simulation Status */}
        <div className="px-3 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider text-[#9AA7B2]">{t.plcLabel}</span>
          <span
            className={`px-2 py-0.5 border font-mono text-[11px] font-semibold ${getStatusCellStyle(
              snapshot.state
            )}`}
          >
            {t.states[snapshot.state]}
          </span>
        </div>
      </div>

      {/* Center: System Clock & Production Status */}
      <div className="hidden lg:flex items-stretch divide-x divide-[#394550] border-x border-[#394550]">
        <div className="px-3 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider text-[#9AA7B2]">{t.clockLabel}</span>
          <span className="font-mono text-xs text-[#E0E6EB] tabular-nums">
            {formatSimTime(snapshot.timers.totalSimTime)}
          </span>
          <span className="font-mono text-[10px] text-[#559CD6]">
            {snapshot.config.simulationSpeed}x
          </span>
        </div>

        <div className="px-3 flex items-center gap-2 font-mono text-[11px] tabular-nums">
          <span className="text-[10px] font-sans uppercase tracking-wider text-[#9AA7B2]">
            {t.prodLabel}
          </span>
          <span className="text-[#E0E6EB]">
            {snapshot.stats.batchCompleted}/{snapshot.config.targetPartCount}
          </span>
          <span className="text-[#394550]">|</span>
          <span className="text-[#66C792]">OK:{snapshot.stats.successfulCycles}</span>
          <span className="text-[#E87A7A]">FLT:{snapshot.stats.failedCycles}</span>
        </div>

        <div className="px-3 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider text-[#9AA7B2]">{t.recipeLabel}</span>
          <span className="text-[11px] text-[#E0E6EB] max-w-[130px] truncate">
            {snapshot.config.activeRecipeName}
          </span>
        </div>
      </div>

      {/* Right: Alarm Indicator & Workstation Controls */}
      <div className="flex items-stretch divide-x divide-[#394550]">
        {/* Alarm Hierarchy Indicator */}
        <button
          onClick={() => setActiveBottomTab('faults')}
          className={`px-3 flex items-center gap-1.5 font-mono text-[11px] font-semibold transition-colors ${
            criticalCount > 0
              ? 'bg-[#361E20] text-[#E87A7A] hover:bg-[#422427]'
              : warningCount > 0
                ? 'bg-[#332818] text-[#E6B55C] hover:bg-[#3F311D]'
                : 'bg-[#222A32] text-[#9AA7B2] hover:bg-[#262F38]'
          }`}
          title="Xəta diaqnostikası / Fault Diagnostics"
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>
            {criticalCount > 0
              ? `${t.alarmCrit}: ${criticalCount} CRIT`
              : warningCount > 0
                ? `${t.alarmCrit}: ${warningCount} WARN`
                : t.alarmsZero}
          </span>
        </button>

        {/* AZ / EN Language Toggle */}
        <div className="flex items-stretch bg-[#1C232A]">
          <button
            onClick={() => setLanguage('az')}
            className={`px-2 text-[10px] font-mono font-bold transition-colors ${
              language === 'az'
                ? 'bg-[#1D2D3D] text-[#7CB5E8]'
                : 'text-[#9AA7B2] hover:text-[#E0E6EB]'
            }`}
          >
            AZ
          </button>
          <button
            onClick={() => setLanguage('en')}
            className={`px-2 text-[10px] font-mono font-bold border-l border-[#394550] transition-colors ${
              language === 'en'
                ? 'bg-[#1D2D3D] text-[#7CB5E8]'
                : 'text-[#9AA7B2] hover:text-[#E0E6EB]'
            }`}
          >
            EN
          </button>
        </div>

        <button
          onClick={toggleSound}
          title={soundEnabled ? 'Mute audio' : 'Enable industrial audio'}
          className={`px-2.5 flex items-center gap-1 text-[11px] transition-colors ${
            soundEnabled
              ? 'bg-[#1D2D3D] text-[#7CB5E8]'
              : 'bg-[#222A32] text-[#9AA7B2] hover:bg-[#262F38] hover:text-[#E0E6EB]'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={() => setTourActive(!tourActive)}
          title="Guided technical tour"
          className={`px-2.5 flex items-center gap-1 text-[11px] font-medium transition-colors ${
            tourActive
              ? 'bg-[#1D2D3D] text-[#7CB5E8]'
              : 'bg-[#222A32] text-[#9AA7B2] hover:bg-[#262F38] hover:text-[#E0E6EB]'
          }`}
        >
          <Play className="w-3 h-3" />
          <span className="hidden xl:inline">{tourActive ? t.tourStop : t.tourStart}</span>
        </button>

        <button
          onClick={onToggleRightPanel}
          title="Toggle Telemetry Panel"
          className="px-2.5 flex items-center gap-1 text-[11px] bg-[#222A32] text-[#9AA7B2] hover:bg-[#262F38] hover:text-[#E0E6EB] transition-colors"
        >
          {showRightPanel ? (
            <PanelRightClose className="w-3.5 h-3.5" />
          ) : (
            <PanelRightOpen className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          onClick={onOpenGuide}
          title={t.modalTitle}
          className="px-3 flex items-center gap-1.5 text-[11px] font-medium bg-[#222A32] text-[#E0E6EB] hover:bg-[#262F38] transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#559CD6]" />
          <span>{t.help}</span>
        </button>
      </div>
    </header>
  );
};
