import { create } from 'zustand';
import { SimulationEngine } from '../simulation/SimulationEngine';
import {
  CameraPreset,
  FaultType,
  ProcessConfig,
  SelectedEquipment,
  SimulationSnapshot,
} from '../types/simulation';

export type ActiveTab = 'timeline' | 'pid' | 'analytics' | 'faults' | 'logs' | 'validation';

interface SimulationStore {
  engine: SimulationEngine;
  snapshot: SimulationSnapshot;
  cameraPreset: CameraPreset;
  cameraResetNonce: number;
  selectedEquipment: SelectedEquipment | null;
  hoveredEquipment: string | null;
  activeBottomTab: ActiveTab;
  showSensorBeams: boolean;
  soundEnabled: boolean;
  tourActive: boolean;

  // Engine actions
  tick: (dtSeconds: number) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  reset: (clearHistory?: boolean) => void;
  triggerEmergencyStop: () => void;
  releaseEmergencyStop: () => void;
  injectFault: (fault: FaultType) => void;
  clearFault: (fault: FaultType) => void;
  acknowledgeFaults: () => void;
  refillWater: () => void;
  updateConfig: (partial: Partial<ProcessConfig>) => void;

  // UI / Camera actions
  setCameraPreset: (preset: CameraPreset) => void;
  setSelectedEquipment: (eq: SelectedEquipment | null) => void;
  setHoveredEquipment: (label: string | null) => void;
  setActiveBottomTab: (tab: ActiveTab) => void;
  toggleSensorBeams: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => void;
  setTourActive: (active: boolean) => void;
}

const singletonEngine = new SimulationEngine();

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  engine: singletonEngine,
  snapshot: singletonEngine.getSnapshot(),
  cameraPreset: 'default',
  cameraResetNonce: 0,
  selectedEquipment: null,
  hoveredEquipment: null,
  activeBottomTab: 'timeline',
  showSensorBeams: true,
  soundEnabled: false,
  tourActive: false,

  tick: (dtSeconds: number) => {
    const engine = get().engine;
    const clampedDt = Math.min(Math.max(dtSeconds, 0), 0.15);
    engine.step(clampedDt);
    set({ snapshot: engine.getSnapshot() });
  },

  start: () => {
    const engine = get().engine;
    engine.start();
    set({ snapshot: engine.getSnapshot() });
  },

  pause: () => {
    const engine = get().engine;
    engine.pause();
    set({ snapshot: engine.getSnapshot() });
  },

  resume: () => {
    const engine = get().engine;
    engine.resume();
    set({ snapshot: engine.getSnapshot() });
  },

  stop: () => {
    const engine = get().engine;
    engine.stop();
    set({ snapshot: engine.getSnapshot() });
  },

  reset: (clearHistory = false) => {
    const engine = get().engine;
    engine.reset(clearHistory);
    set({ snapshot: engine.getSnapshot() });
  },

  triggerEmergencyStop: () => {
    const engine = get().engine;
    engine.triggerEmergencyStop();
    set({ snapshot: engine.getSnapshot() });
  },

  releaseEmergencyStop: () => {
    const engine = get().engine;
    engine.releaseEmergencyStop();
    set({ snapshot: engine.getSnapshot() });
  },

  injectFault: (fault: FaultType) => {
    const engine = get().engine;
    engine.injectFault(fault);
    set({ snapshot: engine.getSnapshot() });
  },

  clearFault: (fault: FaultType) => {
    const engine = get().engine;
    engine.clearFault(fault);
    set({ snapshot: engine.getSnapshot() });
  },

  acknowledgeFaults: () => {
    const engine = get().engine;
    engine.acknowledgeFaults();
    set({ snapshot: engine.getSnapshot() });
  },

  refillWater: () => {
    const engine = get().engine;
    engine.refillWater();
    set({ snapshot: engine.getSnapshot() });
  },

  updateConfig: (partial: Partial<ProcessConfig>) => {
    const engine = get().engine;
    engine.updateConfig(partial);
    set({ snapshot: engine.getSnapshot() });
  },

  setCameraPreset: (preset: CameraPreset) =>
    set((s) => ({ cameraPreset: preset, cameraResetNonce: s.cameraResetNonce + 1 })),
  setSelectedEquipment: (eq) => set({ selectedEquipment: eq }),
  setHoveredEquipment: (label) => set({ hoveredEquipment: label }),
  setActiveBottomTab: (tab) => set({ activeBottomTab: tab }),
  toggleSensorBeams: () => set((s) => ({ showSensorBeams: !s.showSensorBeams })),
  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setTourActive: (active) => set({ tourActive: active }),
}));
