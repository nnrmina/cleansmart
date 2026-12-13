import {
  FaultType,
  LogCategory,
  PartStage,
  SensorStatus,
  SystemState,
  WarningLightMode,
} from '../types/simulation';

export const STATE_LABELS_AZ: Record<SystemState, string> = {
  IDLE: 'IDLE / GÖZLƏMƏ',
  LOADING: 'LOADING / YÜKLƏNMƏ',
  WASHING: 'WASHING / YUMA',
  TRANSFER_TO_RINSE: 'TRANSFER → DURULAMA',
  RINSING: 'RINSING / DURULAMA',
  TRANSFER_TO_DRY: 'TRANSFER → QURUTMA',
  DRYING: 'DRYING / QURUTMA',
  UNLOADING: 'UNLOADING / ÇIXIŞ',
  COMPLETED: 'COMPLETED / TAMAMLANDI',
  PAUSED: 'PAUSED / FASİLƏ',
  ERROR: 'FAULT / XƏTA',
  EMERGENCY_STOP: 'E-STOP / TƏCİLİ DAYANMA',
};

export const STAGE_DESCRIPTIONS_AZ: Record<SystemState, string> = {
  IDLE: 'Standby — Ready for cycle start',
  LOADING: 'Conveyor M-001 transferring part to Washing (Yuma)',
  WASHING: 'Stage 1: Yuma / Washing (P-101 active)',
  TRANSFER_TO_RINSE: 'Transferring part from Yuma to Durulama',
  RINSING: 'Stage 2: Durulama / Rinsing (SV-201 open)',
  TRANSFER_TO_DRY: 'Transferring part from Durulama to Qurutma',
  DRYING: 'Stage 3: Qurutma / Drying (FN-301 & HT-301 active)',
  UNLOADING: 'Unloading part via QC-401 to output tray',
  COMPLETED: 'Batch production cycle completed',
  PAUSED: 'Process suspended — actuators safely de-energized',
  ERROR: 'Safety interlock fault active — acknowledgement required',
  EMERGENCY_STOP: 'E-STOP loop open — all actuators locked OFF',
};

export const SENSOR_STATUS_AZ: Record<SensorStatus, string> = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  WARNING: 'WARNING',
  FAULT: 'FAULT',
};

export const PART_STAGE_AZ: Record<PartStage, string> = {
  QUEUED: 'QUEUED',
  INPUT: 'INPUT',
  WASHING: 'YUMA / WASHING',
  TRANSFER_TO_RINSE: 'TRANSFER',
  RINSING: 'DURULAMA / RINSING',
  TRANSFER_TO_DRY: 'TRANSFER',
  DRYING: 'QURUTMA / DRYING',
  OUTPUT: 'OUTPUT',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAULTED',
};

export const PART_VARIANT_AZ: Record<'flange' | 'housing' | 'gear', string> = {
  flange: 'CNC Metal Flange',
  housing: 'Alloy Housing Block',
  gear: 'Machined Spur Gear',
};

export const WARNING_LIGHT_AZ: Record<WarningLightMode, string> = {
  OFF: 'OFF',
  GREEN: 'GREEN',
  YELLOW: 'AMBER',
  RED: 'RED',
};

export const LOG_CATEGORY_AZ: Record<LogCategory, string> = {
  INFO: 'INFO',
  SUCCESS: 'OK',
  WARNING: 'WARN',
  ERROR: 'FAULT',
};

export const FAULT_SHORT_HINT_AZ: Record<FaultType, string> = {
  lowWaterLevel: 'TK-101 < 20% — dry-run interlock',
  missingComponent: 'S01 open — loading blocked',
  washingPumpFailure: 'P-101 overload / pressure drop',
  rinsingValveFailure: 'SV-201 coil / flow failure',
  fanFailure: 'FN-301 stall — HT-301 cutoff',
  heaterOverheating: 'HT-301 > 90 °C thermal trip',
  tempSensorFailure: 'S10–S12 RTD signal fault',
  conveyorMotorFailure: 'M-001 VFD drive trip',
  emergencyStop: 'S13 hardwired E-Stop cutoff',
};
