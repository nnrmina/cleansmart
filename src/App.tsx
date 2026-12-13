import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ControlPanel } from './components/dashboard/ControlPanel';
import { DiagnosticsPanel } from './components/dashboard/DiagnosticsPanel';
import { EventLog } from './components/dashboard/EventLog';
import { FaultPanel } from './components/dashboard/FaultPanel';
import { GuideModal } from './components/dashboard/GuideModal';
import { Header } from './components/dashboard/Header';
import { MaintenancePanel } from './components/dashboard/MaintenancePanel';
import { PidDiagramPanel } from './components/dashboard/PidDiagramPanel';
import { PresentationTour } from './components/dashboard/PresentationTour';
import { ProductionHistoryPanel } from './components/dashboard/ProductionHistoryPanel';
import { RecipePanel } from './components/dashboard/RecipePanel';
import { StatisticsPanel } from './components/dashboard/StatisticsPanel';
import { TelemetrySidebar } from './components/dashboard/TelemetrySidebar';
import { TimerPanel } from './components/dashboard/TimerPanel';
import { TrendsPanel } from './components/dashboard/TrendsPanel';
import { ValidationPanel } from './components/dashboard/ValidationPanel';
import { FactoryScene } from './components/factory/FactoryScene';
import { ActiveTab, useSimulationStore } from './store/simulationStore';
import { soundEngine } from './utils/soundEngine';

const OPERATOR_ACK_KEY = 'smartclean3d_operator_info_ack_v1';

const BOTTOM_TABS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'timeline', label: 'Process Overview' },
  { id: 'trends', label: 'Live Trends' },
  { id: 'pid', label: 'P&ID' },
  { id: 'recipes', label: 'Recipes' },
  { id: 'diagnostics', label: 'Sensor Diagnostics' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'history', label: 'History' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'faults', label: 'Fault Diagnostics' },
  { id: 'logs', label: 'Event Log' },
  { id: 'validation', label: 'Tests (20)' },
];

function isOperatorInfoAcknowledged(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage?.getItem(OPERATOR_ACK_KEY) === '1';
  } catch {
    return false;
  }
}

function acknowledgeOperatorInfo(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(OPERATOR_ACK_KEY, '1');
    }
  } catch {
    // Ignore storage errors
  }
}

export const App: React.FC = () => {
  const activeBottomTab = useSimulationStore((s) => s.activeBottomTab);
  const setActiveBottomTab = useSimulationStore((s) => s.setActiveBottomTab);
  const start = useSimulationStore((s) => s.start);
  const soundEnabled = useSimulationStore((s) => s.soundEnabled);
  const snapshot = useSimulationStore((s) => s.snapshot);
  const activeFaultCount = snapshot.faultRecords.filter((f) => f.active).length;

  // Show Operator Information once on first visit; never auto-interrupt after acknowledgement
  const [showGuide, setShowGuide] = useState<boolean>(() => !isOperatorInfoAcknowledged());
  const [showRightPanel, setShowRightPanel] = useState<boolean>(true);
  const [bottomExpanded, setBottomExpanded] = useState<boolean>(true);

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

  const handleCloseGuide = () => {
    acknowledgeOperatorInfo();
    setShowGuide(false);
  };

  const handleStartFromGuide = () => {
    acknowledgeOperatorInfo();
    setShowGuide(false);
    start();
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#171C22] text-[#E0E6EB] overflow-hidden">
      {/* TOP BAR */}
      <Header
        onOpenGuide={() => setShowGuide(true)}
        showRightPanel={showRightPanel}
        onToggleRightPanel={() => setShowRightPanel((v) => !v)}
      />

      {/* MAIN MIDDLE AREA: LEFT OPERATOR PANEL + CENTER 3D FACTORY + RIGHT TELEMETRY */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <ControlPanel />

        {/* CENTER 3D FACTORY VIEWPORT */}
        <main className="flex-1 min-w-0 relative bg-[#171C22]">
          <FactoryScene />
          <PresentationTour />
        </main>

        {showRightPanel && <TelemetrySidebar />}
      </div>

      {/* BOTTOM INDUSTRIAL PROCESS WORKBENCH */}
      <section
        className={`${
          bottomExpanded ? 'h-[224px]' : 'h-8'
        } shrink-0 bg-[#222A32] border-t border-[#394550] flex flex-col transition-all duration-150`}
      >
        <div className="h-8 flex items-stretch justify-between bg-[#1C232A] border-b border-[#394550] shrink-0">
          <div className="flex items-stretch overflow-x-auto divide-x divide-[#394550]">
            {BOTTOM_TABS.map((tab) => {
              const isActive = activeBottomTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveBottomTab(tab.id);
                    if (!bottomExpanded) setBottomExpanded(true);
                  }}
                  className={`px-3 text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#262F38] text-[#E0E6EB] border-b-2 border-[#3E7FB8]'
                      : 'bg-[#1C232A] text-[#9AA7B2] hover:bg-[#222A32] hover:text-[#E0E6EB]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'faults' && activeFaultCount > 0 && (
                    <span className="px-1 py-0 font-mono text-[9px] bg-[#5A1E22] border border-[#C94444] text-white">
                      {activeFaultCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setBottomExpanded((v) => !v)}
            className="px-2.5 flex items-center gap-1 text-[10px] font-mono uppercase text-[#9AA7B2] hover:text-[#E0E6EB] hover:bg-[#222A32] border-l border-[#394550] shrink-0"
            title={bottomExpanded ? 'Collapse workbench' : 'Expand workbench'}
          >
            {bottomExpanded ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">HIDE</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">SHOW</span>
              </>
            )}
          </button>
        </div>

        {bottomExpanded && (
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeBottomTab === 'timeline' && <TimerPanel />}
            {activeBottomTab === 'trends' && <TrendsPanel />}
            {activeBottomTab === 'pid' && <PidDiagramPanel />}
            {activeBottomTab === 'recipes' && <RecipePanel />}
            {activeBottomTab === 'diagnostics' && <DiagnosticsPanel />}
            {activeBottomTab === 'maintenance' && <MaintenancePanel />}
            {activeBottomTab === 'history' && <ProductionHistoryPanel />}
            {activeBottomTab === 'analytics' && <StatisticsPanel />}
            {activeBottomTab === 'faults' && <FaultPanel />}
            {activeBottomTab === 'logs' && <EventLog />}
            {activeBottomTab === 'validation' && <ValidationPanel />}
          </div>
        )}
      </section>

      {/* COMPACT OPERATOR INFORMATION DIALOG */}
      <GuideModal
        open={showGuide}
        onClose={handleCloseGuide}
        onStartDemo={handleStartFromGuide}
      />
    </div>
  );
};

export default App;
