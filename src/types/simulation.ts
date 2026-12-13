export type SystemState =
  | 'IDLE'
  | 'LOADING'
  | 'WASHING'
  | 'TRANSFER_TO_RINSE'
  | 'RINSING'
  | 'TRANSFER_TO_DRY'
  | 'DRYING'
  | 'UNLOADING'
  | 'COMPLETED'
  | 'PAUSED'
  | 'ERROR'
  | 'EMERGENCY_STOP';

export type OperationMode = 'SEQUENTIAL' | 'PARALLEL';

export type SensorStatus = 'ACTIVE' | 'INACTIVE' | 'WARNING' | 'FAULT';

export type SensorHealthMode =
  | 'NORMAL'
  | 'SIGNAL_LOSS'
  | 'STUCK_SIGNAL'
  | 'OUT_OF_RANGE'
  | 'DELAYED_SIGNAL';

export type SensorId =
  | 'partPresence'
  | 'inputConveyor'
  | 'washEntry'
  | 'washExit'
  | 'rinseEntry'
  | 'rinseExit'
  | 'dryEntry'
  | 'dryExit'
  | 'waterLevel'
  | 'washTemp'
  | 'rinseTemp'
  | 'dryTemp'
  | 'emergencyStop';

export interface SensorReading {
  id: SensorId;
  name: string;
  shortName: string;
  station: 'INPUT' | 'WASHING' | 'RINSING' | 'DRYING' | 'OUTPUT' | 'UTILITY' | 'SAFETY';
  status: SensorStatus;
  value: number | boolean | null;
  rawValue: number | boolean;
  unit?: string;
  position: [number, number, number];
  description: string;
  health: SensorHealthMode;
  lastUpdateSimTime: number;
  diagnosticMessage: string;
}

export type ActuatorId =
  | 'washingPump'
  | 'rinsingValve'
  | 'conveyorMotor'
  | 'dryingFan'
  | 'heatingElement'
  | 'drainageValve'
  | 'warningLight'
  | 'alarmSystem';

export type MaintenanceEquipmentId =
  | 'washingPump'
  | 'rinsingValve'
  | 'conveyorMotor'
  | 'dryingFan'
  | 'heatingElement';

export type MaintenanceRecommendation = 'OK' | 'DUE_SOON' | 'SERVICE_REQUIRED';

export interface EquipmentMaintenanceRecord {
  id: MaintenanceEquipmentId;
  name: string;
  code: string;
  operatingSeconds: number;
  baselineHours: number; // Simulated initial commissioning hours
  serviceIntervalHours: number;
  activationCount: number;
  faultCount: number;
  lastMaintenanceDate: string;
  lastMaintenanceHours: number;
  recommendation: MaintenanceRecommendation;
  isActiveNow: boolean;
  hasActiveFaultNow: boolean;
}

export type WarningLightMode = 'OFF' | 'GREEN' | 'YELLOW' | 'RED';

export interface ActuatorState {
  washingPump: boolean;
  rinsingValve: boolean;
  conveyorMotor: boolean;
  dryingFan: boolean;
  heatingElement: boolean;
  drainageValve: boolean;
  warningLight: WarningLightMode;
  alarmSystem: boolean;
}

export type FaultType =
  | 'lowWaterLevel'
  | 'missingComponent'
  | 'washingPumpFailure'
  | 'rinsingValveFailure'
  | 'fanFailure'
  | 'heaterOverheating'
  | 'tempSensorFailure'
  | 'conveyorMotorFailure'
  | 'emergencyStop';

export interface FaultRecord {
  id: string;
  type: FaultType;
  label: string;
  affectedComponent: string;
  severity: 'WARNING' | 'CRITICAL';
  timestamp: number;
  acknowledged: boolean;
  active: boolean;
  message: string;
}

export type LogCategory = 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';

export interface EventLogEntry {
  id: string;
  simTime: number;
  wallTime: string;
  category: LogCategory;
  source: string;
  message: string;
}

export type PartStage =
  | 'QUEUED'
  | 'INPUT'
  | 'WASHING'
  | 'TRANSFER_TO_RINSE'
  | 'RINSING'
  | 'TRANSFER_TO_DRY'
  | 'DRYING'
  | 'OUTPUT'
  | 'COMPLETED'
  | 'FAILED';

export interface MetalPart {
  id: string;
  serialNumber: string;
  x: number;
  y: number;
  z: number;
  stage: PartStage;
  cleanliness: number; // 0-100
  wetness: number; // 0-100
  temperature: number; // °C
  variant: 'flange' | 'housing' | 'gear';
  qcStatus?: 'PENDING' | 'PASS' | 'REJECT';
}

export interface ProcessRecipe {
  id: string;
  name: string;
  description?: string;
  washDuration: number;
  washTargetTemp: number;
  rinseDuration: number;
  rinseTargetTemp: number;
  dryDuration: number;
  dryTargetTemp: number;
  conveyorSpeed: number;
  isBuiltIn?: boolean;
}

export interface RecipeValidationResult {
  valid: boolean;
  errors: string[];
}

export interface ProcessConfig {
  washDuration: number; // seconds, default 10
  rinseDuration: number; // seconds, default 6
  dryDuration: number; // seconds, default 8
  washTargetTemp: number; // °C, default 40
  rinseTargetTemp: number; // °C, default 25
  dryTargetTemp: number; // °C, default 60
  conveyorSpeed: number; // m/s, default 1.5
  targetPartCount: number; // parts per batch, default 3
  simulationSpeed: 0.5 | 1 | 2 | 5;
  operationMode: OperationMode;
  activeRecipeId: string;
  activeRecipeName: string;
}

export interface StageTimers {
  washRemaining: number;
  washElapsed: number;
  rinseRemaining: number;
  rinseElapsed: number;
  dryRemaining: number;
  dryElapsed: number;
  cycleElapsed: number;
  totalSimTime: number;
  downtimeSeconds: number;
  activeProductionSeconds: number;
}

export interface EnergyMetrics {
  currentPowerKw: number;
  totalEnergyKwh: number;
  totalWaterLiters: number;
  estimatedCostAzn: number;
  co2Kg: number;
}

export interface OeeMetrics {
  availabilityPct: number;
  performancePct: number;
  qualityPct: number;
  oeePct: number;
}

export interface QcScanRecord {
  partSerial: string;
  cleanliness: number;
  wetness: number;
  passed: boolean;
  simTime: number;
}

export interface TelemetrySample {
  simTime: number;
  washTemp: number; // °C
  rinseTemp: number; // °C
  dryTemp: number; // °C
  waterLevel: number; // %
  pumpPressureBar: number; // bar
  rinseFlowLpm: number; // L/min
  airflowM3h: number; // m³/h
  partWetness: number; // %
}

export type RobotArmPhase = 'IDLE' | 'PICKING' | 'PLACING' | 'RETURNING';

export interface ProcessMetrics {
  waterLevel: number; // 0-100%
  washTemp: number; // °C
  rinseTemp: number; // °C
  dryTemp: number; // °C
  ambientTemp: number; // °C
  beltOffset: number; // visual conveyor UV / roller phase
  rollerAngle: number; // radians
  fanAngle: number; // radians
  pumpPressureBar: number;
  rinseFlowLpm: number;
  airflowM3h: number;
  robotPhase: RobotArmPhase;
  robotProgress: number; // 0..1
  qcScannerActive: boolean;
  lastQcScan: QcScanRecord | null;
  energy: EnergyMetrics;
}

export interface CycleRecord {
  cycleNumber: number;
  partSerial: string;
  recipeName: string;
  status: 'SUCCESS' | 'FAILED';
  washTime: number;
  rinseTime: number;
  dryTime: number;
  totalDuration: number;
  peakWashTemp: number;
  peakRinseTemp: number;
  peakDryTemp: number;
  finalCleanliness: number;
  finalWetness: number;
  completedAtSimTime: number;
  completedAtWallTime: string;
  faultReason?: string;
  qcPassed?: boolean;
}

export interface ProductionStats {
  processedParts: number;
  successfulCycles: number;
  failedCycles: number;
  qcPassedCount: number;
  qcRejectedCount: number;
  batchCompleted: number;
  totalProductionTime: number;
  averageCycleDuration: number;
  averageWashTime: number;
  averageRinseTime: number;
  averageDryTime: number;
  efficiencyPercent: number;
  downtimeSeconds: number;
  oee: OeeMetrics;
  history: CycleRecord[];
}

export type CameraPreset =
  | 'default'
  | 'top'
  | 'front'
  | 'side'
  | 'washing'
  | 'rinsing'
  | 'drying';

export interface SelectedEquipment {
  id: string;
  name: string;
  category: string;
  specs: Record<string, string>;
  status: string;
  description: string;
}

export type ChamberKey = 'washing' | 'rinsing' | 'drying';

export interface ChamberDoorsState {
  washing: boolean;
  rinsing: boolean;
  drying: boolean;
}

export interface SimulationSnapshot {
  state: SystemState;
  previousState: SystemState | null;
  config: ProcessConfig;
  timers: StageTimers;
  metrics: ProcessMetrics;
  trends: TelemetrySample[];
  sensors: Record<SensorId, SensorReading>;
  sensorHealth: Record<SensorId, SensorHealthMode>;
  actuators: ActuatorState;
  doorsOpen: ChamberDoorsState;
  maintenance: Record<MaintenanceEquipmentId, EquipmentMaintenanceRecord>;
  recipes: ProcessRecipe[];
  faults: Record<FaultType, boolean>;
  faultRecords: FaultRecord[];
  parts: MetalPart[];
  activePartId: string | null;
  stats: ProductionStats;
  logs: EventLogEntry[];
  lastError: string | null;
  isConnected: boolean;
}

export const STATION_COORDS = {
  CONVEYOR_START_X: -10.4,
  CONVEYOR_END_X: 10.4,
  BELT_TOP_Y: 1.06,
  SPAWN_X: -9.2,
  INPUT_SENSOR_X: -7.2,
  WASH_ENTRY_X: -6.0,
  WASH_CENTER_X: -4.5,
  WASH_EXIT_X: -3.0,
  RINSE_ENTRY_X: -1.5,
  RINSE_CENTER_X: 0.0,
  RINSE_EXIT_X: 1.5,
  DRY_ENTRY_X: 3.0,
  DRY_CENTER_X: 4.5,
  DRY_EXIT_X: 6.0,
  QC_SCANNER_X: 7.4,
  REJECT_BIN_X: 8.35,
  REJECT_BIN_Z: 1.38,
  UNLOAD_X: 9.2,
  CHAMBER_WIDTH: 3.2,
  CHAMBER_DEPTH: 2.6,
  CHAMBER_HEIGHT: 2.5,
} as const;
