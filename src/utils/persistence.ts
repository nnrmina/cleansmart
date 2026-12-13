import {
  CycleRecord,
  EquipmentMaintenanceRecord,
  MaintenanceEquipmentId,
  ProcessRecipe,
} from '../types/simulation';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STORAGE_KEYS = {
  HISTORY: 'smartclean3d_production_history_v1',
  RECIPES: 'smartclean3d_recipes_v1',
  MAINTENANCE: 'smartclean3d_maintenance_v1',
} as const;

export function getBrowserStorage(): StorageAdapter | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

export function loadPersistedHistory(storage: StorageAdapter | null): CycleRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CycleRecord[]) : [];
  } catch {
    return [];
  }
}

export function savePersistedHistory(storage: StorageAdapter | null, history: CycleRecord[]): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history.slice(-200)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadPersistedRecipes(storage: StorageAdapter | null): ProcessRecipe[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.RECIPES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProcessRecipe[]) : [];
  } catch {
    return [];
  }
}

export function savePersistedRecipes(storage: StorageAdapter | null, recipes: ProcessRecipe[]): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.RECIPES, JSON.stringify(recipes));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadPersistedMaintenance(
  storage: StorageAdapter | null
): Partial<Record<MaintenanceEquipmentId, Partial<EquipmentMaintenanceRecord>>> | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEYS.MAINTENANCE);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function savePersistedMaintenance(
  storage: StorageAdapter | null,
  records: Record<MaintenanceEquipmentId, EquipmentMaintenanceRecord>
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.MAINTENANCE, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
