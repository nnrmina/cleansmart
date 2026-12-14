import { create } from 'zustand';
import { SimulationEngine } from '../simulation/SimulationEngine';
import { isActiveProcessState } from '../simulation/StateMachine';
import {
  CameraPreset,
  ChamberKey,
  FaultType,
  MaintenanceEquipmentId,
  ProcessConfig,
  ProcessRecipe,
  RecipeValidationResult,
  SelectedEquipment,
  SensorHealthMode,
  SensorId,
  SimulationSnapshot,
} from '../types/simulation';
import { getBrowserStorage } from '../utils/persistence';

export type ActiveTab =
  | 'timeline'
  | 'trends'
  | 'pid'
  | 'recipes'
  | 'diagnostics'
  | 'maintenance'
  | 'history'
  | 'analytics'
  | 'faults'
  | 'logs'
  | 'validation';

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
  language: 'az' | 'en';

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
  updateConfigStrict: (partial: Partial<ProcessConfig>) => RecipeValidationResult;

  // Phase 2–5 engine actions
  saveRecipe: (
    recipe: Omit<ProcessRecipe, 'id'> & { id?: string }
  ) => { result: RecipeValidationResult; recipe?: ProcessRecipe };
  selectRecipe: (recipeId: string) => RecipeValidationResult;
  duplicateRecipe: (recipeId: string) => ProcessRecipe | null;
  deleteRecipe: (recipeId: string) => boolean;
  setSensorHealth: (sensorId: SensorId, mode: SensorHealthMode) => void;
  resetAllSensorHealth: () => void;
  recordMaintenance: (equipmentId: MaintenanceEquipmentId) => void;
  clearProductionHistory: () => void;
  toggleChamberDoor: (chamber: ChamberKey) => void;
  closeAllDoors: () => void;
  triggerQcRejectTest: () => void;

  // UI / Camera actions
  setCameraPreset: (preset: CameraPreset) => void;
  setSelectedEquipment: (eq: SelectedEquipment | null) => void;
  setHoveredEquipment: (label: string | null) => void;
  setActiveBottomTab: (tab: ActiveTab) => void;
  toggleSensorBeams: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => void;
  setTourActive: (active: boolean) => void;
  setLanguage: (lang: 'az' | 'en') => void;
}

const singletonEngine = new SimulationEngine(undefined, { storage: getBrowserStorage() });
let uiSyncAccumulator = 0;
const ACTIVE_UI_SYNC_INTERVAL = 0.05; // 20 Hz while active
const IDLE_UI_SYNC_INTERVAL = 0.5; // 2 Hz while idle/paused/faulted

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
  language: (() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage?.getItem('smartclean3d_lang') : null;
      return saved === 'en' ? 'en' : 'az';
    } catch {
      return 'az';
    }
  })(),

  tick: (dtSeconds: number) => {
    const { engine, snapshot } = get();
    const clampedDt = Math.min(Math.max(dtSeconds, 0), 0.15);
    const prevState = snapshot.state;
    engine.step(clampedDt);
    uiSyncAccumulator += clampedDt;

    const nextState = engine.getState();
    const stateChanged = nextState !== prevState;
    const minInterval = isActiveProcessState(nextState)
      ? ACTIVE_UI_SYNC_INTERVAL
      : IDLE_UI_SYNC_INTERVAL;

    if (stateChanged || uiSyncAccumulator >= minInterval) {
      uiSyncAccumulator = 0;
      set({ snapshot: engine.getSnapshot() });
    }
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

  updateConfigStrict: (partial: Partial<ProcessConfig>) => {
    const engine = get().engine;
    const res = engine.updateConfigStrict(partial);
    set({ snapshot: engine.getSnapshot() });
    return res;
  },

  saveRecipe: (recipe) => {
    const engine = get().engine;
    const out = engine.saveRecipe(recipe);
    set({ snapshot: engine.getSnapshot() });
    return out;
  },

  selectRecipe: (recipeId) => {
    const engine = get().engine;
    const res = engine.selectRecipe(recipeId);
    set({ snapshot: engine.getSnapshot() });
    return res;
  },

  duplicateRecipe: (recipeId) => {
    const engine = get().engine;
    const dup = engine.duplicateRecipe(recipeId);
    set({ snapshot: engine.getSnapshot() });
    return dup;
  },

  deleteRecipe: (recipeId) => {
    const engine = get().engine;
    const ok = engine.deleteRecipe(recipeId);
    set({ snapshot: engine.getSnapshot() });
    return ok;
  },

  setSensorHealth: (sensorId, mode) => {
    const engine = get().engine;
    engine.setSensorHealth(sensorId, mode);
    set({ snapshot: engine.getSnapshot() });
  },

  resetAllSensorHealth: () => {
    const engine = get().engine;
    engine.resetAllSensorHealth();
    set({ snapshot: engine.getSnapshot() });
  },

  recordMaintenance: (equipmentId) => {
    const engine = get().engine;
    engine.recordMaintenance(equipmentId);
    set({ snapshot: engine.getSnapshot() });
  },

  clearProductionHistory: () => {
    const engine = get().engine;
    engine.clearProductionHistory();
    set({ snapshot: engine.getSnapshot() });
  },

  toggleChamberDoor: (chamber) => {
    const engine = get().engine;
    engine.toggleChamberDoor(chamber);
    set({ snapshot: engine.getSnapshot() });
  },

  closeAllDoors: () => {
    const engine = get().engine;
    engine.closeAllDoors();
    set({ snapshot: engine.getSnapshot() });
  },

  triggerQcRejectTest: () => {
    const engine = get().engine;
    engine.setForceNextQcReject(true);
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
  setLanguage: (lang) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('smartclean3d_lang', lang);
      }
    } catch {
      // ignore
    }
    set({ language: lang });
  },
}));
