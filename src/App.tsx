import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Network,
  ShieldCheck,
} from 'lucide-react';
import { ControlPanel } from './components/dashboard/ControlPanel';
import { EventLog } from './components/dashboard/EventLog';
import { FaultPanel } from './components/dashboard/FaultPanel';
import { GuideModal } from './components/dashboard/GuideModal';
import { Header } from './components/dashboard/Header';
import { PidDiagramPanel } from './components/dashboard/PidDiagramPanel';
import { PresentationTour } from './components/dashboard/PresentationTour';
import { StatisticsPanel } from './components/dashboard/StatisticsPanel';
import { TelemetrySidebar } from './components/dashboard/TelemetrySidebar';
import { TimerPanel } from './components/dashboard/TimerPanel';
import { ValidationPanel } from './components/dashboard/ValidationPanel';
import { FactoryScene } from './components/factory/FactoryScene';
import { ActiveTab, useSimulationStore } from './store/simulationStore';
import { soundEngine } from './utils/soundEngine';

const BOTTOM_TABS: Array<{
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'timeline', label: 'Proses İzləmə', icon: Activity },
  { id: 'pid', label: 'P&ID Sxem', icon: Network },
  { id: 'analytics', label: 'Statistika & OEE', icon: BarChart3 },
  { id: 'faults', label: 'Xəta Testi', icon: AlertTriangle },
  { id: 'logs', label: 'Hadisə Jurnalı', icon: ClipboardList },
  { id: 'validation', label: 'Testlər (12)', icon: ShieldCheck },
];

export const App: React.FC = () => {
  const activeBottomTab = useSimulationStore((s) => s.activeBottomTab);
  const setActiveBottomTab = useSimulationStore((s) => s.setActiveBottomTab);
  const start = useSimulationStore((s) => s.start);
  const updateConfig = useSimulationStore((s) => s.updateConfig);
  const soundEnabled = useSimulationStore((s) => s.soundEnabled);
  const setSoundEnabled = useSimulationStore((s) => s.setSoundEnabled);
  const snapshot = useSimulationStore((s) => s.snapshot);
  const activeFaultCount = snapshot.faultRecords.filter((f) => f.active).length;

  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [showRightPanel, setShowRightPanel] = useState<boolean>(true);
  const [bottomExpanded, setBottomExpanded] = useState<boolean>(true);

  // Sync Web Audio industrial sound engine with toggle & live actuators
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    soundEngine.update(
      snapshot.actuators,
      snapshot.metrics.lastQcScan?.simTime ?? null,
      snapshot.metrics.lastQcScan?.passed ?? true
    );
  }, [snapshot.actuators, snapshot.metrics.lastQcScan]);

  // Centralized simulation clock independent of React component rendering frequency
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      if (dt > 0) {
        useSimulationStore.getState().tick(dt);
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleStartDemo = () => {
    setShowGuide(false);
    setSoundEnabled(true);
    updateConfig({ simulationSpeed: 2 });
    start();
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0b0f14] text-slate-100 overflow-hidden">
      {/* TOP BAR */}
      <Header
        onOpenGuide={() => setShowGuide(true)}
        showRightPanel={showRightPanel}
        onToggleRightPanel={() => setShowRightPanel((v) => !v)}
      />

      {/* MAIN MIDDLE AREA: LEFT CONSOLE + CENTER 3D FACTORY + OPTIONAL RIGHT TELEMETRY */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <ControlPanel />

        {/* CENTER 3D VIEWPORT */}
        <main className="flex-1 min-w-0 relative">
          <FactoryScene />
          <PresentationTour />
        </main>

        {showRightPanel && <TelemetrySidebar />}
      </div>

      {/* BOTTOM COLLAPSIBLE WORKBENCH */}
      <section
        className={`${
          bottomExpanded ? 'h-52' : 'h-9'
        } shrink-0 bg-[#10161f] border-t border-slate-800 flex flex-col transition-all duration-200`}
      >
        <div className="flex items-center justify-between px-3 border-b border-slate-800 bg-[#0d121a] shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto">
            {BOTTOM_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeBottomTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveBottomTab(tab.id);
                    if (!bottomExpanded) setBottomExpanded(true);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'border-cyan-400 text-cyan-200 bg-cyan-500/10'
                      : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === 'faults' && activeFaultCount > 0 && (
                    <span className="ml-1 px-1.5 py-0 rounded-full text-[10px] font-mono bg-red-500 text-white">
                      {activeFaultCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setBottomExpanded((v) => !v)}
            className="flex items-center gap-1 px-2 py-1 rounded text-[11px] text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            {bottomExpanded ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Kiçilt</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Genişləndir</span>
              </>
            )}
          </button>
        </div>

        {bottomExpanded && (
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeBottomTab === 'timeline' && <TimerPanel />}
            {activeBottomTab === 'pid' && <PidDiagramPanel />}
            {activeBottomTab === 'analytics' && <StatisticsPanel />}
            {activeBottomTab === 'faults' && <FaultPanel />}
            {activeBottomTab === 'logs' && <EventLog />}
            {activeBottomTab === 'validation' && <ValidationPanel />}
          </div>
        )}
      </section>

      {/* FIRST-VISIT QUICK START GUIDE MODAL */}
      <GuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        onStartDemo={handleStartDemo}
      />
    </div>
  );
};

export default App;
