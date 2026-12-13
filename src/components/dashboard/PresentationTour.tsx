import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { ActiveTab, useSimulationStore } from '../../store/simulationStore';
import { CameraPreset } from '../../types/simulation';

interface TourStep {
  title: string;
  body: string;
  camera: CameraPreset;
  tab: ActiveTab;
  durationMs: number;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'STEP 1/6 — Line Overview',
    body: 'SmartClean 3D three-stage automated cleaning line (Yuma / Durulama / Qurutma). Simulation started at 2x speed.',
    camera: 'default',
    tab: 'timeline',
    durationMs: 7000,
  },
  {
    title: 'STEP 2/6 — Loader RB-01 & Conveyor M-001',
    body: '6-axis loader RB-01 feeds parts onto conveyor M-001. Optical gates S01–S08 track workpiece coordinates continuously.',
    camera: 'side',
    tab: 'pid',
    durationMs: 7000,
  },
  {
    title: 'STEP 3/6 — Station 1: Yuma / Washing (P-101)',
    body: 'High-pressure pump P-101 sprays 40 °C solution from 6 nozzles for 10 s while ultrasonic sensor S09 monitors tank TK-101.',
    camera: 'washing',
    tab: 'pid',
    durationMs: 7500,
  },
  {
    title: 'STEP 4/6 — Station 2: Durulama / Rinsing (SV-201)',
    body: 'Solenoid valve SV-201 opens clean 25 °C mist spray for 6 s. Interlocked mutually exclusive with pump P-101 in SEQ mode.',
    camera: 'rinsing',
    tab: 'trends',
    durationMs: 7000,
  },
  {
    title: 'STEP 5/6 — Station 3: Qurutma / Drying (FN-301 / HT-301) & QC-401',
    body: 'Blower FN-301 and 6 kW heater bank HT-301 dry parts at 60 °C for 8 s. Optical arch QC-401 verifies cleanliness and dryness.',
    camera: 'drying',
    tab: 'analytics',
    durationMs: 7500,
  },
  {
    title: 'STEP 6/6 — Diagnostics, Maintenance & 20 Validation Tests',
    body: 'Bottom workbench provides live telemetry trends, P&ID, recipes, sensor diagnostics, maintenance counters, history, and 20 tests.',
    camera: 'default',
    tab: 'validation',
    durationMs: 8000,
  },
];

export const PresentationTour: React.FC = () => {
  const tourActive = useSimulationStore((s) => s.tourActive);
  const setTourActive = useSimulationStore((s) => s.setTourActive);
  const setCameraPreset = useSimulationStore((s) => s.setCameraPreset);
  const setActiveBottomTab = useSimulationStore((s) => s.setActiveBottomTab);
  const start = useSimulationStore((s) => s.start);
  const updateConfig = useSimulationStore((s) => s.updateConfig);

  const [stepIdx, setStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!tourActive) {
      setStepIdx(0);
      setAutoPlay(true);
      return;
    }
    updateConfig({ simulationSpeed: 2 });
    start();
  }, [tourActive, start, updateConfig]);

  useEffect(() => {
    if (!tourActive) return;
    const step = TOUR_STEPS[stepIdx];
    setCameraPreset(step.camera);
    setActiveBottomTab(step.tab);
  }, [tourActive, stepIdx, setCameraPreset, setActiveBottomTab]);

  useEffect(() => {
    if (!tourActive || !autoPlay) return;
    const step = TOUR_STEPS[stepIdx];
    const timer = window.setTimeout(() => {
      if (stepIdx < TOUR_STEPS.length - 1) {
        setStepIdx((i) => i + 1);
      } else {
        setAutoPlay(false);
      }
    }, step.durationMs);
    return () => clearTimeout(timer);
  }, [tourActive, autoPlay, stepIdx]);

  if (!tourActive) return null;

  const current = TOUR_STEPS[stepIdx];

  return (
    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-xl bg-[#222A32] border border-[#3E7FB8] text-xs">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#1C232A] border-b border-[#394550]">
        <span className="font-mono font-semibold text-[#7CB5E8] text-[11px]">{current.title}</span>
        <button
          onClick={() => setTourActive(false)}
          className="text-[#9AA7B2] hover:text-[#E0E6EB] p-0.5"
          aria-label="Close tour"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="px-3 py-2">
        <p className="text-[#E0E6EB] text-[11px] leading-relaxed">{current.body}</p>
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#394550]">
          <div className="flex items-center gap-1">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setStepIdx(idx)}
                className={`h-1.5 transition-all ${
                  idx === stepIdx ? 'w-5 bg-[#3E7FB8]' : 'w-2 bg-[#394550] hover:bg-[#4B5A68]'
                }`}
                aria-label={`Step ${idx + 1}`}
              />
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setAutoPlay((v) => !v)}
              className="flex items-center gap-1 px-2 py-0.5 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] text-[#E0E6EB] text-[10px] font-mono"
            >
              {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{autoPlay ? 'AUTO' : 'HOLD'}</span>
            </button>
            <button
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={stepIdx === 0}
              className="p-1 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] disabled:opacity-40 text-[#E0E6EB]"
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            <button
              onClick={() =>
                stepIdx < TOUR_STEPS.length - 1 ? setStepIdx((i) => i + 1) : setTourActive(false)
              }
              className="flex items-center gap-1 px-2 py-0.5 bg-[#1D2D3D] hover:bg-[#253A4F] border border-[#3E7FB8] text-[#E0E6EB] text-[10px] font-semibold"
            >
              <span>{stepIdx < TOUR_STEPS.length - 1 ? 'Next' : 'Finish'}</span>
              {stepIdx < TOUR_STEPS.length - 1 && <ChevronRight className="w-3 h-3" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
