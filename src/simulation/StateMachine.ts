import { SystemState } from '../types/simulation';

const ALLOWED_TRANSITIONS: Record<SystemState, SystemState[]> = {
  IDLE: ['LOADING', 'ERROR', 'EMERGENCY_STOP'],
  LOADING: ['WASHING', 'PAUSED', 'IDLE', 'ERROR', 'EMERGENCY_STOP'],
  WASHING: ['TRANSFER_TO_RINSE', 'PAUSED', 'IDLE', 'ERROR', 'EMERGENCY_STOP'],
  TRANSFER_TO_RINSE: ['RINSING', 'PAUSED', 'IDLE', 'ERROR', 'EMERGENCY_STOP'],
  RINSING: ['TRANSFER_TO_DRY', 'PAUSED', 'IDLE', 'ERROR', 'EMERGENCY_STOP'],
  TRANSFER_TO_DRY: ['DRYING', 'PAUSED', 'IDLE', 'ERROR', 'EMERGENCY_STOP'],
  DRYING: ['UNLOADING', 'PAUSED', 'IDLE', 'ERROR', 'EMERGENCY_STOP'],
  UNLOADING: ['LOADING', 'COMPLETED', 'PAUSED', 'IDLE', 'ERROR', 'EMERGENCY_STOP'],
  COMPLETED: ['LOADING', 'IDLE', 'ERROR', 'EMERGENCY_STOP'],
  PAUSED: [
    'LOADING',
    'WASHING',
    'TRANSFER_TO_RINSE',
    'RINSING',
    'TRANSFER_TO_DRY',
    'DRYING',
    'UNLOADING',
    'IDLE',
    'ERROR',
    'EMERGENCY_STOP',
  ],
  ERROR: ['IDLE', 'EMERGENCY_STOP'],
  EMERGENCY_STOP: ['IDLE'],
};

export const ACTIVE_PROCESS_STATES: ReadonlySet<SystemState> = new Set([
  'LOADING',
  'WASHING',
  'TRANSFER_TO_RINSE',
  'RINSING',
  'TRANSFER_TO_DRY',
  'DRYING',
  'UNLOADING',
]);

export const TRANSPORT_STATES: ReadonlySet<SystemState> = new Set([
  'LOADING',
  'TRANSFER_TO_RINSE',
  'TRANSFER_TO_DRY',
  'UNLOADING',
]);

export function canTransition(from: SystemState, to: SystemState): boolean {
  if (from === to) return true;
  if (to === 'EMERGENCY_STOP') return true;
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isActiveProcessState(state: SystemState): boolean {
  return ACTIVE_PROCESS_STATES.has(state);
}

export function isTransportState(state: SystemState): boolean {
  return TRANSPORT_STATES.has(state);
}

export function getStateStageLabel(state: SystemState): string {
  switch (state) {
    case 'IDLE':
      return 'Standby / Ready';
    case 'LOADING':
      return 'Input Conveyor → Wash';
    case 'WASHING':
      return 'Stage 1: High-Pressure Washing';
    case 'TRANSFER_TO_RINSE':
      return 'Transfer: Wash → Rinse';
    case 'RINSING':
      return 'Stage 2: Clean Water Rinsing';
    case 'TRANSFER_TO_DRY':
      return 'Transfer: Rinse → Dry';
    case 'DRYING':
      return 'Stage 3: Hot-Air Drying';
    case 'UNLOADING':
      return 'Output Conveyor Unload';
    case 'COMPLETED':
      return 'Batch Completed';
    case 'PAUSED':
      return 'Process Paused';
    case 'ERROR':
      return 'Fault Interlock Active';
    case 'EMERGENCY_STOP':
      return 'E-STOP Safe Halt';
  }
}
