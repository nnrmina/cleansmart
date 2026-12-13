import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Presentation, X } from 'lucide-react';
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
    title: '1/6 — SmartClean 3D Rəqəmsal Əkiz',
    body: 'Bu xətt metal detalları avtomatik 3 mərhələdə (Yuma, Yaxalama, Qurutma) təmizləyir. Simulyasiya 2x sürətlə işə salındı — detalın hərəkətini izləyin.',
    camera: 'default',
    tab: 'timeline',
    durationMs: 7000,
  },
  {
    title: '2/6 — Robot Yükləyici (RB-01) və Konveyer',
    body: '6-oxlu sənaye robot qolu xam metal detalları götürüb konveyerə qoyur. 34 fırlanan rolik və optik sensorlar (S01–S08) hərəkəti dəqiq izləyir.',
    camera: 'side',
    tab: 'pid',
    durationMs: 7000,
  },
  {
    title: '3/6 — Məntəqə 1: Yüksək Təzyiqli Yuma (40°C)',
    body: 'Yuma kamerasında 6 püskürdücü başlıq və P-101 nasosu 10 saniyə ərzində çirkli metal səthi təmizləyir. Arxadakı TK-101 çənində real su səviyyəsi görünür.',
    camera: 'washing',
    tab: 'pid',
    durationMs: 7500,
  },
  {
    title: '4/6 — Məntəqə 2: Təmiz Su Yaxalama (25°C)',
    body: 'Yuma nasosu söndükdən sonra SV-201 solenoid klapanı açılır və 6 saniyə incə təmiz su dumanı ilə detal durulanır. İki sistem təhlükəsizlik kilidi ilə ayrılıb.',
    camera: 'rinsing',
    tab: 'timeline',
    durationMs: 7000,
  },
  {
    title: '5/6 — Məntəqə 3: Qurutma (60°C) və Lazer QC',
    body: 'İki güclü ventilyator və qızdırıcı spirallar 8 saniyədə detalı tam qurudur. Çıxışdakı QC-401 Lazer Skaneri təmizlik və quruluğu yoxlayır.',
    camera: 'drying',
    tab: 'analytics',
    durationMs: 7500,
  },
  {
    title: '6/6 — OEE, Enerji Analitikası və 10/10 Testlər',
    body: 'Aşağı panellərdə canlı P&ID sxemi, OEE/kWh/Su/AZN analitikası, PDF hesabat, 9 qəza ssenarisi və 10 avtomatik mühəndislik testi hazırdır!',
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
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-xl bg-[#0e1522]/95 backdrop-blur-md border border-cyan-400/60 rounded-xl shadow-2xl px-4 py-3 text-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
          <Presentation className="w-4 h-4 shrink-0" />
          <span>{current.title}</span>
        </div>
        <button
          onClick={() => setTourActive(false)}
          className="text-slate-400 hover:text-white p-0.5 rounded hover:bg-slate-800"
          aria-label="Turu bağla"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-slate-200 mt-1.5 leading-relaxed">{current.body}</p>

      {/* Progress dots + controls */}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-800">
        <div className="flex items-center gap-1.5">
          {TOUR_STEPS.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setStepIdx(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIdx ? 'w-6 bg-cyan-400' : 'w-2 bg-slate-600 hover:bg-slate-400'
              }`}
              aria-label={`Addım ${idx + 1}`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setAutoPlay((v) => !v)}
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold"
          >
            {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {autoPlay ? 'Avto: Açıq' : 'Avto: Dayanıb'}
          </button>
          <button
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={stepIdx === 0}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() =>
              stepIdx < TOUR_STEPS.length - 1 ? setStepIdx((i) => i + 1) : setTourActive(false)
            }
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold"
          >
            <span>{stepIdx < TOUR_STEPS.length - 1 ? 'Növbəti' : 'Bitir'}</span>
            {stepIdx < TOUR_STEPS.length - 1 && <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
