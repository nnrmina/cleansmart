import {
  ActuatorState,
  ChamberDoorsState,
  ChamberKey,
  CycleRecord,
  EquipmentMaintenanceRecord,
  EventLogEntry,
  FaultRecord,
  FaultType,
  LogCategory,
  MaintenanceEquipmentId,
  MetalPart,
  ProcessConfig,
  ProcessMetrics,
  ProcessRecipe,
  ProductionStats,
  RecipeValidationResult,
  SensorHealthMode,
  SensorId,
  SensorReading,
  SimulationSnapshot,
  StageTimers,
  STATION_COORDS,
  SystemState,
  TelemetrySample,
} from '../types/simulation';
import { approach, clamp, computeProductionStats } from '../utils/calculations';
import {
  loadPersistedHistory,
  loadPersistedMaintenance,
  loadPersistedRecipes,
  savePersistedHistory,
  savePersistedMaintenance,
  savePersistedRecipes,
  StorageAdapter,
} from '../utils/persistence';
import {
  computeActuators,
  createInitialActuators,
  ParallelStationFlags,
} from './ActuatorController';
import { createBatchParts, stepConveyorMotion } from './ConveyorController';
import {
  createFaultRecord,
  createInitialFaultFlags,
  detectBlockingFault,
  FAULT_CATALOG,
} from './FaultManager';
import {
  createInitialMaintenanceRecords,
  incrementMaintenanceFault,
  markEquipmentMaintained,
  stepMaintenanceRecords,
} from './MaintenanceTracker';
import {
  BUILT_IN_RECIPES,
  validateConfigPatch,
  validateRecipe,
} from './RecipeManager';
import {
  createInitialSensorHealth,
  createSensorDiagnosticRuntime,
  detectSensorDiagnosticTrip,
  evaluateSensors,
  isSensorFaultMode,
  MIN_WATER_LEVEL_CRITICAL,
  OVERHEAT_CRITICAL_TEMP,
  SensorDiagnosticRuntime,
} from './SensorController';
import { canTransition, isActiveProcessState } from './StateMachine';
import { createInitialTimers, resetCycleTimers, stepTimers } from './TimerController';

export const DEFAULT_CONFIG: ProcessConfig = {
  washDuration: 10,
  rinseDuration: 6,
  dryDuration: 8,
  washTargetTemp: 40,
  rinseTargetTemp: 25,
  dryTargetTemp: 60,
  conveyorSpeed: 1.5,
  targetPartCount: 3,
  simulationSpeed: 1,
  operationMode: 'SEQUENTIAL',
  activeRecipeId: BUILT_IN_RECIPES[0].id,
  activeRecipeName: BUILT_IN_RECIPES[0].name,
};

const ELECTRICITY_TARIFF_AZN_PER_KWH = 0.11;
const WATER_TARIFF_AZN_PER_LITER = 0.002;
const CO2_KG_PER_KWH = 0.42;
const TREND_SAMPLE_INTERVAL_SEC = 0.5;
const MAX_TREND_SAMPLES = 600;

function createInitialMetrics(): ProcessMetrics {
  return {
    waterLevel: 88,
    washTemp: 24,
    rinseTemp: 22,
    dryTemp: 24,
    ambientTemp: 22,
    beltOffset: 0,
    rollerAngle: 0,
    fanAngle: 0,
    pumpPressureBar: 0,
    rinseFlowLpm: 0,
    airflowM3h: 0,
    robotPhase: 'IDLE',
    robotProgress: 0,
    qcScannerActive: false,
    lastQcScan: null,
    energy: {
      currentPowerKw: 0.25,
      totalEnergyKwh: 0,
      totalWaterLiters: 0,
      estimatedCostAzn: 0,
      co2Kg: 0,
    },
  };
}

function formatWallClock(): string {
  const now = new Date();
  return [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}

interface ParallelSlots {
  washPartId: string | null;
  rinsePartId: string | null;
  dryPartId: string | null;
  unloadPartId: string | null;
  isIndexing: boolean;
  slotTimers: {
    washElapsed: number;
    rinseElapsed: number;
    dryElapsed: number;
  };
}

export interface SimulationEngineOptions {
  storage?: StorageAdapter | null;
}

export class SimulationEngine {
  private state: SystemState = 'IDLE';
  private previousState: SystemState | null = null;
  private config: ProcessConfig;
  private timers: StageTimers;
  private metrics: ProcessMetrics;
  private faults: Record<FaultType, boolean>;
  private faultRecords: FaultRecord[] = [];
  private parts: MetalPart[] = [];
  private activePartId: string | null = null;
  private history: CycleRecord[] = [];
  private batchCompleted = 0;
  private nextSerialNumber = 1;
  private logs: EventLogEntry[] = [];
  private lastError: string | null = null;
  private currentPeakWashTemp = 24;
  private currentPeakRinseTemp = 22;
  private currentPeakDryTemp = 24;
  private activeCycleRecordedFailure = false;
  private sensorCrossedFlags = new Set<string>();
  private scannedPartIds = new Set<string>();
  private logCounter = 0;

  // Phase 1–5 modules
  private storage: StorageAdapter | null;
  private trends: TelemetrySample[] = [];
  private lastTrendSampleTime = -1;
  private recipes: ProcessRecipe[] = [];
  private sensorRuntime: SensorDiagnosticRuntime;
  private maintenance: Record<MaintenanceEquipmentId, EquipmentMaintenanceRecord>;
  private lastActuators: ActuatorState = createInitialActuators();
  private lastMaintenancePersistTime = 0;
  private doorsOpen: ChamberDoorsState = { washing: false, rinsing: false, drying: false };
  private forceNextQcReject = false;

  private parallel: ParallelSlots = {
    washPartId: null,
    rinsePartId: null,
    dryPartId: null,
    unloadPartId: null,
    isIndexing: false,
    slotTimers: { washElapsed: 0, rinseElapsed: 0, dryElapsed: 0 },
  };

  constructor(initialConfig?: Partial<ProcessConfig>, options?: SimulationEngineOptions) {
    this.storage = options?.storage ?? null;
    this.config = { ...DEFAULT_CONFIG, ...initialConfig };
    this.timers = createInitialTimers(this.config);
    this.metrics = createInitialMetrics();
    this.faults = createInitialFaultFlags();
    this.sensorRuntime = createSensorDiagnosticRuntime();

    // Load persisted recipes, maintenance, and production history when storage is provided
    const savedRecipes = loadPersistedRecipes(this.storage);
    const customRecipes = savedRecipes.filter(
      (r) => !BUILT_IN_RECIPES.some((b) => b.id === r.id)
    );
    this.recipes = [...BUILT_IN_RECIPES, ...customRecipes];

    const savedMaint = loadPersistedMaintenance(this.storage);
    this.maintenance = createInitialMaintenanceRecords(savedMaint);

    const savedHistory = loadPersistedHistory(this.storage);
    this.history = savedHistory;
    if (savedHistory.length > 0) {
      this.nextSerialNumber = savedHistory.length + 1;
    }

    this.parts = createBatchParts(this.config.targetPartCount, this.nextSerialNumber);
    this.nextSerialNumber += this.config.targetPartCount;

    this.recordTrendSample(true);
    this.addLog('INFO', 'PLC', 'İstehsal xətti işə hazırdır. Başlatmaq üçün BAŞLAT düyməsinə basın.');
  }

  private addLog(category: LogCategory, source: string, message: string): void {
    this.logCounter += 1;
    const entry: EventLogEntry = {
      id: `log-${this.logCounter}`,
      simTime: this.timers.totalSimTime,
      wallTime: formatWallClock(),
      category,
      source,
      message,
    };
    this.logs = [entry, ...this.logs].slice(0, 250);
  }

  private getPartById(id: string | null): MetalPart | null {
    if (!id) return null;
    return this.parts.find((p) => p.id === id) ?? null;
  }

  private getActivePart(): MetalPart | null {
    return this.getPartById(this.activePartId);
  }

  private getParallelFlags(): ParallelStationFlags | undefined {
    if (this.config.operationMode !== 'PARALLEL') return undefined;
    return {
      hasWashPart:
        this.parallel.washPartId !== null &&
        this.parallel.slotTimers.washElapsed < this.config.washDuration,
      hasRinsePart:
        this.parallel.rinsePartId !== null &&
        this.parallel.slotTimers.rinseElapsed < this.config.rinseDuration,
      hasDryPart:
        this.parallel.dryPartId !== null &&
        this.parallel.slotTimers.dryElapsed < this.config.dryDuration,
      isIndexing: this.parallel.isIndexing,
    };
  }

  private recordTrendSample(force = false): void {
    if (
      !force &&
      this.lastTrendSampleTime >= 0 &&
      this.timers.totalSimTime - this.lastTrendSampleTime < TREND_SAMPLE_INTERVAL_SEC
    ) {
      return;
    }
    this.lastTrendSampleTime = this.timers.totalSimTime;
    const activePart =
      this.getActivePart() ??
      this.getPartById(this.parallel.dryPartId) ??
      this.getPartById(this.parallel.rinsePartId) ??
      this.getPartById(this.parallel.washPartId);

    const sample: TelemetrySample = {
      simTime: Number(this.timers.totalSimTime.toFixed(2)),
      washTemp: Number(this.metrics.washTemp.toFixed(2)),
      rinseTemp: Number(this.metrics.rinseTemp.toFixed(2)),
      dryTemp: Number(this.metrics.dryTemp.toFixed(2)),
      waterLevel: Number(this.metrics.waterLevel.toFixed(2)),
      pumpPressureBar: Number(this.metrics.pumpPressureBar.toFixed(2)),
      rinseFlowLpm: Number(this.metrics.rinseFlowLpm.toFixed(2)),
      airflowM3h: Number(this.metrics.airflowM3h.toFixed(1)),
      partWetness: activePart ? Number(activePart.wetness.toFixed(1)) : 0,
    };

    this.trends.push(sample);
    if (this.trends.length > MAX_TREND_SAMPLES) {
      this.trends.shift();
    }
  }

  private persistHistoryNow(): void {
    savePersistedHistory(this.storage, this.history);
  }

  private persistMaintenanceNow(): void {
    savePersistedMaintenance(this.storage, this.maintenance);
  }

  private transitionTo(next: SystemState): boolean {
    if (!canTransition(this.state, next)) {
      return false;
    }
    this.state = next;
    return true;
  }

  private triggerRobotLoadAnimation(): void {
    this.metrics.robotPhase = 'PICKING';
    this.metrics.robotProgress = 0;
  }

  private triggerFaultState(faultType: FaultType, customMessage?: string): void {
    const info = FAULT_CATALOG[faultType];

    if (faultType === 'emergencyStop') {
      this.triggerEmergencyStop();
      return;
    }

    incrementMaintenanceFault(this.maintenance, faultType);
    this.persistMaintenanceNow();

    const wasRunning = isActiveProcessState(this.state);
    const msg = customMessage ?? info.message;
    this.lastError = `${info.label}: ${msg}`;

    if (!this.faultRecords.some((r) => r.type === faultType && r.active)) {
      const rec = createFaultRecord(faultType, this.timers.totalSimTime);
      if (customMessage) rec.message = customMessage;
      this.faultRecords = [rec, ...this.faultRecords];
    }

    const activePart = this.getActivePart() ?? this.getPartById(this.parallel.washPartId);
    if (wasRunning && activePart && !this.activeCycleRecordedFailure) {
      this.activeCycleRecordedFailure = true;
      activePart.stage = 'FAILED';
      this.history = [
        ...this.history,
        {
          cycleNumber: this.history.length + 1,
          partSerial: activePart.serialNumber,
          recipeName: this.config.activeRecipeName,
          status: 'FAILED',
          washTime: this.timers.washElapsed,
          rinseTime: this.timers.rinseElapsed,
          dryTime: this.timers.dryElapsed,
          totalDuration: this.timers.cycleElapsed,
          peakWashTemp: this.currentPeakWashTemp,
          peakRinseTemp: this.currentPeakRinseTemp,
          peakDryTemp: this.currentPeakDryTemp,
          finalCleanliness: Number(activePart.cleanliness.toFixed(1)),
          finalWetness: Number(activePart.wetness.toFixed(1)),
          completedAtSimTime: this.timers.totalSimTime,
          completedAtWallTime: formatWallClock(),
          faultReason: info.label,
          qcPassed: false,
        },
      ];
      this.persistHistoryNow();
    }

    this.state = 'ERROR';
    this.previousState = null;
    this.addLog('ERROR', info.affectedComponent, `${info.label} — ${msg}`);
  }

  private ensureQueuedPart(): MetalPart | null {
    let nextPart = this.parts.find((p) => p.stage === 'QUEUED');
    if (!nextPart) {
      const remaining = Math.max(1, this.config.targetPartCount - this.batchCompleted);
      const fresh = createBatchParts(remaining, this.nextSerialNumber);
      this.nextSerialNumber += remaining;
      this.parts = [...this.parts.filter((p) => p.stage === 'COMPLETED').slice(-4), ...fresh];
      nextPart = fresh[0];
    }
    return nextPart ?? null;
  }

  private loadNextQueuedPart(): boolean {
    if (this.faults.missingComponent) {
      this.triggerFaultState('missingComponent');
      return false;
    }

    const nextPart = this.ensureQueuedPart();
    if (!nextPart) {
      this.triggerFaultState('missingComponent');
      return false;
    }

    nextPart.x = STATION_COORDS.SPAWN_X;
    nextPart.z = 0;
    nextPart.stage = 'INPUT';
    nextPart.qcStatus = 'PENDING';
    this.activePartId = nextPart.id;
    this.timers = resetCycleTimers(this.timers, this.config);
    this.currentPeakWashTemp = this.metrics.washTemp;
    this.currentPeakRinseTemp = this.metrics.rinseTemp;
    this.currentPeakDryTemp = this.metrics.dryTemp;
    this.activeCycleRecordedFailure = false;
    this.sensorCrossedFlags.clear();
    this.triggerRobotLoadAnimation();

    this.transitionTo('LOADING');
    this.addLog('INFO', 'Robot RB-01', `Robot qolu ${nextPart.serialNumber} detalını giriş konveyerinə yerləşdirdi.`);
    this.addLog('INFO', 'S01 Detal Girişi', `Detal ${nextPart.serialNumber} yükləmə zonasında aşkarlandı.`);
    return true;
  }

  private startParallelBatch(): boolean {
    if (this.faults.missingComponent) {
      this.triggerFaultState('missingComponent');
      return false;
    }

    const first = this.ensureQueuedPart();
    if (!first) {
      this.triggerFaultState('missingComponent');
      return false;
    }

    first.x = STATION_COORDS.SPAWN_X;
    first.z = 0;
    first.stage = 'INPUT';
    first.qcStatus = 'PENDING';

    this.parallel = {
      washPartId: first.id,
      rinsePartId: null,
      dryPartId: null,
      unloadPartId: null,
      isIndexing: true,
      slotTimers: { washElapsed: 0, rinseElapsed: 0, dryElapsed: 0 },
    };
    this.activePartId = first.id;
    this.timers = resetCycleTimers(this.timers, this.config);
    this.currentPeakWashTemp = this.metrics.washTemp;
    this.currentPeakRinseTemp = this.metrics.rinseTemp;
    this.currentPeakDryTemp = this.metrics.dryTemp;
    this.activeCycleRecordedFailure = false;
    this.triggerRobotLoadAnimation();

    this.transitionTo('LOADING');
    this.addLog(
      'INFO',
      'PLC (Paralel)',
      `Paralel axın rejimi başladıldı: ${this.config.targetPartCount} detal (${this.config.activeRecipeName}).`
    );
    return true;
  }

  // ==================== OPERATOR COMMANDS ====================

  public start(): boolean {
    if (this.state === 'EMERGENCY_STOP' || this.faults.emergencyStop) {
      this.addLog('ERROR', 'Təhlükəsizlik PLC', 'Başlatmaq mümkün deyil: Təcili Dayanma aktivdir. Əvvəlcə kilidi açın və Sıfırlayın.');
      return false;
    }

    if (this.state === 'ERROR') {
      this.addLog('WARNING', 'PLC', 'XƏTA vəziyyətində başlatmaq olmaz. Xətanı təsdiqləyib Sıfırlayın.');
      return false;
    }

    if (this.state === 'PAUSED') {
      return this.resume();
    }

    if (isActiveProcessState(this.state)) {
      return true;
    }

    // Check chamber inspection door safety interlocks before starting
    if (this.doorsOpen.washing || this.doorsOpen.rinsing || this.doorsOpen.drying) {
      this.state = 'ERROR';
      this.lastError = 'Təhlükəsizlik qapısı açıqdır — başlatmadan əvvəl bütün kamera qapılarını bağlayın.';
      this.addLog('ERROR', 'Qapı Kilidi', this.lastError);
      return false;
    }

    // Check critical sensor diagnostics before starting
    const h = this.sensorRuntime.healthModes;
    if (h.emergencyStop === 'SIGNAL_LOSS' || h.emergencyStop === 'OUT_OF_RANGE') {
      this.triggerEmergencyStop();
      return false;
    }
    if (isSensorFaultMode(h.waterLevel)) {
      this.triggerFaultState('lowWaterLevel', `S09 Su Səviyyəsi sensoru diaqnostik xəta (${h.waterLevel}).`);
      return false;
    }
    if (isSensorFaultMode(h.washTemp) || isSensorFaultMode(h.rinseTemp) || isSensorFaultMode(h.dryTemp)) {
      this.triggerFaultState('tempSensorFailure', 'Temperatur sensorunda diaqnostik siqnal xətası aktivdir.');
      return false;
    }
    if (h.partPresence === 'SIGNAL_LOSS' || h.partPresence === 'OUT_OF_RANGE') {
      this.triggerFaultState('missingComponent', `S01 Detal sensoru siqnal xətası (${h.partPresence}).`);
      return false;
    }

    // Pre-start safety interlock checks
    if (this.faults.missingComponent) {
      this.triggerFaultState('missingComponent');
      return false;
    }
    if (this.faults.lowWaterLevel || this.metrics.waterLevel < MIN_WATER_LEVEL_CRITICAL) {
      this.faults.lowWaterLevel = true;
      this.triggerFaultState('lowWaterLevel');
      return false;
    }
    if (this.faults.tempSensorFailure) {
      this.triggerFaultState('tempSensorFailure');
      return false;
    }
    if (this.faults.heaterOverheating || this.metrics.dryTemp >= OVERHEAT_CRITICAL_TEMP) {
      this.faults.heaterOverheating = true;
      this.triggerFaultState('heaterOverheating');
      return false;
    }
    if (this.faults.conveyorMotorFailure) {
      this.triggerFaultState('conveyorMotorFailure');
      return false;
    }
    const unacknowledged = this.faultRecords.some((r) => r.active && !r.acknowledged);
    if (unacknowledged) {
      this.addLog('WARNING', 'PLC', 'Təsdiqlənməmiş xətalar var. Əvvəlcə təsdiqləyin və sıfırlayın.');
      return false;
    }

    if (this.state === 'COMPLETED') {
      this.batchCompleted = 0;
      const fresh = createBatchParts(this.config.targetPartCount, this.nextSerialNumber);
      this.nextSerialNumber += this.config.targetPartCount;
      this.parts = fresh;
      this.scannedPartIds.clear();
    }

    if (this.config.operationMode === 'PARALLEL') {
      return this.startParallelBatch();
    }

    this.addLog(
      'INFO',
      'PLC',
      `Avtomatik təmizləmə dövrü başladıldı (${this.config.targetPartCount} detal • Resept: ${this.config.activeRecipeName}).`
    );
    return this.loadNextQueuedPart();
  }

  public pause(): boolean {
    if (!isActiveProcessState(this.state)) return false;
    this.previousState = this.state;
    this.state = 'PAUSED';
    this.addLog('WARNING', 'Operator', 'Simulyasiya fasiləyə alındı. Bütün mexanizmlər dayandırıldı.');
    return true;
  }

  public resume(): boolean {
    if (this.state !== 'PAUSED' || !this.previousState) return false;
    if (this.faults.emergencyStop) {
      this.addLog('ERROR', 'Təhlükəsizlik PLC', 'Təcili Dayanma aktiv ikən davam etmək olmaz.');
      return false;
    }
    const target = this.previousState;
    this.previousState = null;
    this.state = target;
    this.addLog('INFO', 'Operator', 'Simulyasiya qaldığı yerdən davam etdirilir.');
    return true;
  }

  public stop(): boolean {
    if (this.state === 'EMERGENCY_STOP') {
      this.addLog('WARNING', 'Təhlükəsizlik PLC', 'Sistem artıq Təcili Dayanma ilə saxlanılıb.');
      return false;
    }
    if (this.state === 'IDLE') return true;

    this.state = 'IDLE';
    this.previousState = null;
    this.activePartId = null;
    this.parallel = {
      washPartId: null,
      rinsePartId: null,
      dryPartId: null,
      unloadPartId: null,
      isIndexing: false,
      slotTimers: { washElapsed: 0, rinseElapsed: 0, dryElapsed: 0 },
    };
    this.metrics.robotPhase = 'IDLE';
    this.metrics.robotProgress = 0;
    this.metrics.qcScannerActive = false;
    this.timers = resetCycleTimers(this.timers, this.config);
    this.batchCompleted = 0;
    this.parts = createBatchParts(this.config.targetPartCount, this.nextSerialNumber);
    this.nextSerialNumber += this.config.targetPartCount;
    this.scannedPartIds.clear();
    this.addLog('WARNING', 'Operator', 'Nəzarətli dayandırma icra olundu. Bütün qurğular söndürüldü.');
    return true;
  }

  public triggerEmergencyStop(): void {
    const alreadyActive = this.state === 'EMERGENCY_STOP' && this.faults.emergencyStop;
    this.faults.emergencyStop = true;

    const wasRunning = isActiveProcessState(this.state);
    const activePart = this.getActivePart();
    if (wasRunning && activePart && !this.activeCycleRecordedFailure) {
      this.activeCycleRecordedFailure = true;
      activePart.stage = 'FAILED';
      this.history = [
        ...this.history,
        {
          cycleNumber: this.history.length + 1,
          partSerial: activePart.serialNumber,
          recipeName: this.config.activeRecipeName,
          status: 'FAILED',
          washTime: this.timers.washElapsed,
          rinseTime: this.timers.rinseElapsed,
          dryTime: this.timers.dryElapsed,
          totalDuration: this.timers.cycleElapsed,
          peakWashTemp: this.currentPeakWashTemp,
          peakRinseTemp: this.currentPeakRinseTemp,
          peakDryTemp: this.currentPeakDryTemp,
          finalCleanliness: Number(activePart.cleanliness.toFixed(1)),
          finalWetness: Number(activePart.wetness.toFixed(1)),
          completedAtSimTime: this.timers.totalSimTime,
          completedAtWallTime: formatWallClock(),
          faultReason: 'Təcili Dayanma',
          qcPassed: false,
        },
      ];
      this.persistHistoryNow();
    }

    this.state = 'EMERGENCY_STOP';
    this.previousState = null;
    this.lastError = FAULT_CATALOG.emergencyStop.message;
    this.metrics.qcScannerActive = false;

    if (!this.faultRecords.some((r) => r.type === 'emergencyStop' && r.active)) {
      this.faultRecords = [
        createFaultRecord('emergencyStop', this.timers.totalSimTime),
        ...this.faultRecords,
      ];
    }

    if (!alreadyActive) {
      this.addLog('ERROR', 'TƏCİLİ DAYANMA', 'TƏCİLİ DAYANMA AKTİVLƏŞDİ! Bütün mexanizmlər dərhal söndürüldü.');
    }
  }

  public releaseEmergencyStop(): boolean {
    if (!this.faults.emergencyStop && this.sensorRuntime.healthModes.emergencyStop === 'NORMAL') {
      return false;
    }
    this.faults.emergencyStop = false;
    this.sensorRuntime.healthModes.emergencyStop = 'NORMAL';
    this.faultRecords = this.faultRecords.map((r) =>
      r.type === 'emergencyStop' ? { ...r, active: false, acknowledged: true } : r
    );
    this.addLog('WARNING', 'TƏCİLİ DAYANMA', 'Təcili Dayanma kilidi açıldı. Davam etmək üçün SIFIRLA basın.');
    return true;
  }

  public acknowledgeFaults(): void {
    this.faultRecords = this.faultRecords.map((r) => ({ ...r, acknowledged: true }));
    this.addLog('INFO', 'Operator', 'Bütün aktiv xəbərdarlıqlar təsdiqləndi.');
  }

  public reset(clearHistory = false): boolean {
    if (this.faults.emergencyStop) {
      this.addLog('ERROR', 'Təhlükəsizlik PLC', 'Sıfırlama bloklandı: Əvvəlcə Təcili Dayanma kilidini açın.');
      return false;
    }

    this.state = 'IDLE';
    this.previousState = null;
    this.faults = createInitialFaultFlags();
    this.sensorRuntime.healthModes = createInitialSensorHealth();
    this.sensorRuntime.stuckValues = {};
    this.doorsOpen = { washing: false, rinsing: false, drying: false };
    this.forceNextQcReject = false;
    this.faultRecords = this.faultRecords.map((r) => ({ ...r, active: false, acknowledged: true }));
    this.lastError = null;
    this.activePartId = null;
    this.activeCycleRecordedFailure = false;
    this.batchCompleted = 0;
    this.parallel = {
      washPartId: null,
      rinsePartId: null,
      dryPartId: null,
      unloadPartId: null,
      isIndexing: false,
      slotTimers: { washElapsed: 0, rinseElapsed: 0, dryElapsed: 0 },
    };
    this.metrics.robotPhase = 'IDLE';
    this.metrics.robotProgress = 0;
    this.metrics.qcScannerActive = false;

    if (this.metrics.waterLevel < 50) {
      this.metrics.waterLevel = 88;
    }
    if (this.metrics.dryTemp > 65) {
      this.metrics.dryTemp = 26;
    }
    this.metrics.pumpPressureBar = 0;
    this.metrics.rinseFlowLpm = 0;
    this.metrics.airflowM3h = 0;

    if (clearHistory) {
      this.history = [];
      this.persistHistoryNow();
      this.timers = createInitialTimers(this.config);
      this.metrics = createInitialMetrics();
      this.trends = [];
      this.lastTrendSampleTime = -1;
      this.recordTrendSample(true);
      this.nextSerialNumber = 1;
      this.faultRecords = [];
    } else {
      this.timers = resetCycleTimers(this.timers, this.config);
    }

    this.parts = createBatchParts(this.config.targetPartCount, this.nextSerialNumber);
    this.nextSerialNumber += this.config.targetPartCount;
    this.scannedPartIds.clear();
    this.addLog('SUCCESS', 'PLC', 'Sistem sıfırlandı. Bütün xətalar və sensor diaqnostikası təmizləndi.');
    return true;
  }

  public clearProductionHistory(): void {
    this.history = [];
    this.persistHistoryNow();
    this.addLog('INFO', 'Tarixçə', 'İstehsal tarixçəsi təmizləndi.');
  }

  // ==================== CHAMBER DOOR SAFETY INTERLOCKS & QC TEST ====================

  public toggleChamberDoor(chamber: ChamberKey): void {
    const nextOpen = !this.doorsOpen[chamber];
    this.doorsOpen = { ...this.doorsOpen, [chamber]: nextOpen };

    const chamberLabel =
      chamber === 'washing'
        ? 'Yuma (Station 1)'
        : chamber === 'rinsing'
          ? 'Durulama (Station 2)'
          : 'Qurutma (Station 3)';

    if (!nextOpen) {
      this.addLog('INFO', 'Qapı Kilidi', `${chamberLabel} baxış qapısı bağlandı.`);
      return;
    }

    this.addLog('WARNING', 'Qapı Kilidi', `${chamberLabel} baxış qapısı açıldı.`);

    // Safety interlock: opening a chamber door during active operation halts the line
    const activeConflict =
      isActiveProcessState(this.state) &&
      ((chamber === 'washing' && (this.state === 'WASHING' || this.parallel.washPartId !== null)) ||
        (chamber === 'rinsing' && (this.state === 'RINSING' || this.parallel.rinsePartId !== null)) ||
        (chamber === 'drying' && (this.state === 'DRYING' || this.parallel.dryPartId !== null)));

    if (activeConflict) {
      this.state = 'ERROR';
      this.previousState = null;
      this.lastError = `${chamberLabel} qapısı proses zamanı açıldı — təhlükəsizlik kilidi aktivdir.`;
      this.addLog('ERROR', 'Qapı Kilidi', this.lastError);
    }
  }

  public closeAllDoors(): void {
    this.doorsOpen = { washing: false, rinsing: false, drying: false };
    this.addLog('INFO', 'Qapı Kilidi', 'Bütün kamera baxış qapıları bağlandı.');
  }

  public setForceNextQcReject(flag: boolean): void {
    this.forceNextQcReject = flag;
    if (flag) {
      this.addLog('WARNING', 'QC-401', 'Növbəti detal üçün keyfiyyət rədd (Brak) sınağı aktivləşdirildi.');
    }
  }

  // ==================== SENSOR DIAGNOSTICS (PHASE 3) ====================

  public setSensorHealth(sensorId: SensorId, mode: SensorHealthMode): void {
    this.sensorRuntime.healthModes[sensorId] = mode;
    if (mode === 'NORMAL') {
      delete this.sensorRuntime.stuckValues[sensorId];
      this.sensorRuntime.delayBuffers[sensorId] = [];
      this.addLog('INFO', 'Sensor Diaqnostikası', `${sensorId} sensoru NORMAL rejimə qaytarıldı.`);
      return;
    }

    if (mode === 'STUCK_SIGNAL') {
      // Capture current real reading at the moment signal freezes
      const snap = evaluateSensors(
        this.parts,
        this.getActivePart(),
        this.metrics,
        this.faults,
        this.timers.totalSimTime
      );
      this.sensorRuntime.stuckValues[sensorId] = snap[sensorId].rawValue;
    } else {
      delete this.sensorRuntime.stuckValues[sensorId];
    }

    this.addLog('WARNING', 'Sensor Diaqnostikası', `${sensorId} sensorunda nasazlıq rejimi: ${mode}.`);

    // Immediately evaluate if safety logic must trip
    const trip = detectSensorDiagnosticTrip(this.state, this.sensorRuntime.healthModes);
    if (trip) {
      if (trip.mappedFault === 'emergencyStop') {
        this.triggerEmergencyStop();
      } else {
        this.triggerFaultState(
          trip.mappedFault,
          `Sensor diaqnostik xətası: ${trip.sensorId} (${trip.mode}). Təhlükəsizlik dayandırması aktivdir.`
        );
      }
    }
  }

  public resetAllSensorHealth(): void {
    this.sensorRuntime.healthModes = createInitialSensorHealth();
    this.sensorRuntime.stuckValues = {};
    this.doorsOpen = { washing: false, rinsing: false, drying: false };
    this.forceNextQcReject = false;
    this.addLog('INFO', 'Sensor Diaqnostikası', 'Bütün 13 sensor NORMAL diaqnostik vəziyyətə qaytarıldı.');
  }

  // ==================== RECIPE MANAGEMENT (PHASE 2) ====================

  public saveRecipe(
    input: Omit<ProcessRecipe, 'id'> & { id?: string }
  ): { result: RecipeValidationResult; recipe?: ProcessRecipe } {
    const result = validateRecipe(input);
    if (!result.valid) {
      this.addLog('WARNING', 'Resept', `Təhlükəli/yanlış resept rədd edildi: ${result.errors[0]}`);
      return { result };
    }

    const trimmedName = input.name.trim();
    const existingIdx = input.id ? this.recipes.findIndex((r) => r.id === input.id) : -1;

    let saved: ProcessRecipe;
    if (existingIdx >= 0 && !this.recipes[existingIdx].isBuiltIn) {
      saved = { ...input, id: this.recipes[existingIdx].id, name: trimmedName, isBuiltIn: false };
      this.recipes = this.recipes.map((r, i) => (i === existingIdx ? saved : r));
    } else {
      saved = {
        ...input,
        id: `recipe-custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: trimmedName,
        isBuiltIn: false,
      };
      this.recipes = [...this.recipes, saved];
    }

    savePersistedRecipes(
      this.storage,
      this.recipes.filter((r) => !r.isBuiltIn)
    );
    this.addLog('SUCCESS', 'Resept', `Resept yadda saxlanıldı: "${saved.name}".`);
    return { result, recipe: saved };
  }

  public selectRecipe(recipeId: string): RecipeValidationResult {
    const found = this.recipes.find((r) => r.id === recipeId);
    if (!found) {
      return { valid: false, errors: ['Seçilən resept tapılmadı.'] };
    }
    const check = validateRecipe(found);
    if (!check.valid) {
      return check;
    }

    this.config = {
      ...this.config,
      washDuration: found.washDuration,
      washTargetTemp: found.washTargetTemp,
      rinseDuration: found.rinseDuration,
      rinseTargetTemp: found.rinseTargetTemp,
      dryDuration: found.dryDuration,
      dryTargetTemp: found.dryTargetTemp,
      conveyorSpeed: found.conveyorSpeed,
      activeRecipeId: found.id,
      activeRecipeName: found.name,
    };

    if (this.state === 'IDLE') {
      this.timers = resetCycleTimers(this.timers, this.config);
    }

    this.addLog(
      'INFO',
      'Resept',
      `Aktiv resept seçildi: "${found.name}" (${found.washDuration}s/${found.rinseDuration}s/${found.dryDuration}s).`
    );
    return { valid: true, errors: [] };
  }

  public duplicateRecipe(recipeId: string): ProcessRecipe | null {
    const source = this.recipes.find((r) => r.id === recipeId);
    if (!source) return null;
    const { recipe } = this.saveRecipe({
      name: `${source.name} (Kopya)`,
      description: source.description,
      washDuration: source.washDuration,
      washTargetTemp: source.washTargetTemp,
      rinseDuration: source.rinseDuration,
      rinseTargetTemp: source.rinseTargetTemp,
      dryDuration: source.dryDuration,
      dryTargetTemp: source.dryTargetTemp,
      conveyorSpeed: source.conveyorSpeed,
    });
    return recipe ?? null;
  }

  public deleteRecipe(recipeId: string): boolean {
    const target = this.recipes.find((r) => r.id === recipeId);
    if (!target || target.isBuiltIn) return false;
    this.recipes = this.recipes.filter((r) => r.id !== recipeId);
    savePersistedRecipes(
      this.storage,
      this.recipes.filter((r) => !r.isBuiltIn)
    );
    if (this.config.activeRecipeId === recipeId) {
      this.selectRecipe(BUILT_IN_RECIPES[0].id);
    }
    this.addLog('INFO', 'Resept', `Xüsusi resept silindi: "${target.name}".`);
    return true;
  }

  // ==================== MAINTENANCE (PHASE 4) ====================

  public recordMaintenance(equipmentId: MaintenanceEquipmentId): void {
    markEquipmentMaintained(this.maintenance, equipmentId);
    this.persistMaintenanceNow();
    const rec = this.maintenance[equipmentId];
    this.addLog(
      'SUCCESS',
      'Texniki Xidmət',
      `${rec.name} (${rec.code}) üçün texniki baxış qeydə alındı. Xəta sayğacı sıfırlandı.`
    );
  }

  // ==================== FAULT INJECTION ====================

  public injectFault(faultType: FaultType): void {
    if (faultType === 'emergencyStop') {
      this.triggerEmergencyStop();
      return;
    }

    this.faults[faultType] = true;

    if (faultType === 'lowWaterLevel') {
      this.metrics.waterLevel = 12;
    } else if (faultType === 'heaterOverheating') {
      this.metrics.dryTemp = 96.5;
      this.currentPeakDryTemp = Math.max(this.currentPeakDryTemp, this.metrics.dryTemp);
    }

    const info = FAULT_CATALOG[faultType];
    if (!this.faultRecords.some((r) => r.type === faultType && r.active)) {
      this.faultRecords = [createFaultRecord(faultType, this.timers.totalSimTime), ...this.faultRecords];
    }

    const immediateGlobalFault =
      faultType === 'lowWaterLevel' ||
      faultType === 'heaterOverheating' ||
      faultType === 'tempSensorFailure';

    const blockingNow = detectBlockingFault(this.state, this.faults, this.metrics);

    if (blockingNow || (isActiveProcessState(this.state) && immediateGlobalFault)) {
      this.triggerFaultState(faultType);
    } else {
      incrementMaintenanceFault(this.maintenance, faultType);
      this.persistMaintenanceNow();
      this.addLog(
        'WARNING',
        info.affectedComponent,
        `Xəta qeydə alındı: ${info.label}. Müvafiq məntəqədə təhlükəsizlik kilidi işə düşəcək.`
      );
    }
  }

  public clearFault(faultType: FaultType): void {
    if (faultType === 'emergencyStop') {
      this.releaseEmergencyStop();
      return;
    }
    this.faults[faultType] = false;
    if (faultType === 'lowWaterLevel' && this.metrics.waterLevel < 50) {
      this.metrics.waterLevel = 88;
    }
    if (faultType === 'heaterOverheating' && this.metrics.dryTemp > 65) {
      this.metrics.dryTemp = 28;
    }
    this.faultRecords = this.faultRecords.map((r) =>
      r.type === faultType ? { ...r, active: false, acknowledged: true } : r
    );
    this.addLog('INFO', 'Texniki Xidmət', `Xəta aradan qaldırıldı: ${FAULT_CATALOG[faultType].label}.`);
  }

  public refillWater(): void {
    this.metrics.waterLevel = 92;
    if (this.faults.lowWaterLevel) {
      this.clearFault('lowWaterLevel');
    } else {
      this.addLog('INFO', 'Su Sistemi', 'Əsas su çəni 92%-ə qədər dolduruldu.');
    }
  }

  // ==================== CONFIGURATION ====================

  public updateConfigStrict(partial: Partial<ProcessConfig>): RecipeValidationResult {
    const check = validateConfigPatch(partial, this.config);
    if (!check.valid) {
      this.addLog('WARNING', 'Konfiqurasiya', `Yanlış parametr rədd edildi: ${check.errors[0]}`);
      return check;
    }
    this.updateConfig(partial);
    return check;
  }

  public updateConfig(partial: Partial<ProcessConfig>): void {
    const prevPartCount = this.config.targetPartCount;
    const prevMode = this.config.operationMode;

    this.config = {
      ...this.config,
      ...partial,
      washDuration: clamp(partial.washDuration ?? this.config.washDuration, 2, 60),
      rinseDuration: clamp(partial.rinseDuration ?? this.config.rinseDuration, 2, 60),
      dryDuration: clamp(partial.dryDuration ?? this.config.dryDuration, 2, 60),
      washTargetTemp: clamp(partial.washTargetTemp ?? this.config.washTargetTemp, 25, 70),
      rinseTargetTemp: clamp(partial.rinseTargetTemp ?? this.config.rinseTargetTemp, 15, 45),
      dryTargetTemp: clamp(partial.dryTargetTemp ?? this.config.dryTargetTemp, 35, 85),
      conveyorSpeed: clamp(partial.conveyorSpeed ?? this.config.conveyorSpeed, 0.4, 4.0),
      targetPartCount: Math.round(clamp(partial.targetPartCount ?? this.config.targetPartCount, 1, 10)),
      operationMode: partial.operationMode ?? this.config.operationMode,
    };

    if (partial.operationMode && partial.operationMode !== prevMode) {
      this.addLog(
        'INFO',
        'PLC Rejimi',
        partial.operationMode === 'PARALLEL'
          ? 'Paralel Axın Rejimi aktivləşdirildi (eyni anda 3 kamerada emal).'
          : 'Ardıcıl Rejim aktivləşdirildi (1 detal tam dövr).'
      );
    }

    if (this.state === 'IDLE') {
      this.timers = resetCycleTimers(this.timers, this.config);
      if (partial.targetPartCount !== undefined && partial.targetPartCount !== prevPartCount) {
        this.parts = createBatchParts(this.config.targetPartCount, this.nextSerialNumber);
        this.nextSerialNumber += this.config.targetPartCount;
      }
    }
  }

  // ==================== SIMULATION CLOCK STEP ====================

  public step(rawDtSeconds: number): void {
    if (rawDtSeconds <= 0) return;
    const dt = rawDtSeconds * this.config.simulationSpeed;

    // 1. Check blocking faults + sensor diagnostic faults
    if (isActiveProcessState(this.state)) {
      const diagTrip = detectSensorDiagnosticTrip(this.state, this.sensorRuntime.healthModes);
      if (diagTrip) {
        if (diagTrip.mappedFault === 'emergencyStop') {
          this.triggerEmergencyStop();
        } else {
          this.triggerFaultState(
            diagTrip.mappedFault,
            `Sensor diaqnostik xətası: ${diagTrip.sensorId} (${diagTrip.mode}).`
          );
        }
      }
    }

    if (isActiveProcessState(this.state)) {
      const blockingFault = detectBlockingFault(this.state, this.faults, this.metrics);
      if (blockingFault) {
        this.triggerFaultState(blockingFault);
      } else if (this.config.operationMode === 'PARALLEL') {
        if (this.faults.washingPumpFailure && this.parallel.washPartId) {
          this.triggerFaultState('washingPumpFailure');
        } else if (this.faults.rinsingValveFailure && this.parallel.rinsePartId) {
          this.triggerFaultState('rinsingValveFailure');
        } else if (this.faults.fanFailure && this.parallel.dryPartId) {
          this.triggerFaultState('fanFailure');
        } else if (this.faults.conveyorMotorFailure && this.parallel.isIndexing) {
          this.triggerFaultState('conveyorMotorFailure');
        }
      }
    }

    // 2. Compute safe interlocked actuators
    const parallelFlags = this.getParallelFlags();
    const actuators = computeActuators(
      this.state,
      this.faults,
      this.metrics,
      this.config.operationMode,
      parallelFlags,
      this.sensorRuntime.healthModes,
      this.doorsOpen
    );

    // 3. Advance centralized timers & sequential process
    if (this.config.operationMode === 'PARALLEL' && isActiveProcessState(this.state)) {
      this.timers.totalSimTime += dt;
      this.timers.cycleElapsed += dt;
      this.timers.activeProductionSeconds += dt;
    } else {
      const timerRes = stepTimers(this.timers, this.state, this.config, dt);
      this.timers = timerRes.timers;
      this.handleSequentialStep(actuators, timerRes, dt);
    }

    // 4. Advance physics, energy, maintenance counters, robot arm
    this.stepPhysicsAndEnergy(actuators, dt);
    stepMaintenanceRecords(this.maintenance, this.lastActuators, actuators, this.faults, dt);
    this.lastActuators = actuators;
    if (this.timers.totalSimTime - this.lastMaintenancePersistTime >= 5) {
      this.lastMaintenancePersistTime = this.timers.totalSimTime;
      this.persistMaintenanceNow();
    }
    this.stepRobotArm(dt);

    // 5. Parallel mode motion & station step
    if (this.config.operationMode === 'PARALLEL' && isActiveProcessState(this.state)) {
      this.stepParallelMode(actuators, dt);
    }

    // 6. QC Laser Scanner & Telemetry trend sample
    this.stepQcScanner();
    this.recordTrendSample(false);
  }

  private stepRobotArm(dt: number): void {
    if (this.metrics.robotPhase === 'IDLE') return;
    this.metrics.robotProgress += dt * 1.65;
    if (this.metrics.robotProgress >= 1) {
      this.metrics.robotProgress = 0;
      if (this.metrics.robotPhase === 'PICKING') {
        this.metrics.robotPhase = 'PLACING';
      } else if (this.metrics.robotPhase === 'PLACING') {
        this.metrics.robotPhase = 'RETURNING';
      } else {
        this.metrics.robotPhase = 'IDLE';
      }
    }
  }

  private stepQcScanner(): void {
    const scanningPart = this.parts.find(
      (p) =>
        p.stage !== 'COMPLETED' &&
        p.stage !== 'FAILED' &&
        Math.abs(p.x - STATION_COORDS.QC_SCANNER_X) < 0.65
    );

    this.metrics.qcScannerActive = Boolean(scanningPart);

    if (scanningPart && !this.scannedPartIds.has(scanningPart.id)) {
      this.scannedPartIds.add(scanningPart.id);
      if (this.forceNextQcReject) {
        scanningPart.cleanliness = 78;
        scanningPart.wetness = 24;
        this.forceNextQcReject = false;
      }
      const passed = scanningPart.cleanliness >= 95 && scanningPart.wetness <= 5;
      scanningPart.qcStatus = passed ? 'PASS' : 'REJECT';
      this.metrics.lastQcScan = {
        partSerial: scanningPart.serialNumber,
        cleanliness: scanningPart.cleanliness,
        wetness: scanningPart.wetness,
        passed,
        simTime: this.timers.totalSimTime,
      };
      this.addLog(
        passed ? 'SUCCESS' : 'WARNING',
        'QC Lazer Skaneri',
        `${scanningPart.serialNumber} yoxlanıldı: Təmizlik ${scanningPart.cleanliness.toFixed(
          0
        )}%, Nəmlik ${scanningPart.wetness.toFixed(0)}% → ${passed ? 'KEYFİYYƏT KEÇDİ' : 'RƏDD EDİLDİ'}.`
      );
    }
  }

  private handleSequentialStep(
    actuators: ActuatorState,
    timerRes: { washFinished: boolean; rinseFinished: boolean; dryFinished: boolean },
    dt: number
  ): void {
    const activePart = this.getActivePart();
    if (!activePart || !isActiveProcessState(this.state)) return;

    this.recordSensorCrossings(activePart);

    if (
      this.state === 'LOADING' ||
      this.state === 'TRANSFER_TO_RINSE' ||
      this.state === 'TRANSFER_TO_DRY' ||
      this.state === 'UNLOADING'
    ) {
      const motion = stepConveyorMotion(
        activePart.x,
        this.state,
        this.config.conveyorSpeed,
        actuators.conveyorMotor,
        dt
      );
      activePart.x = motion.newX;
      this.metrics.beltOffset = (this.metrics.beltOffset + motion.beltDelta) % 2.0;
      this.metrics.rollerAngle = (this.metrics.rollerAngle + motion.rollerAngleDelta) % (Math.PI * 2);

      if (motion.reachedTarget) {
        this.handleStationArrival(activePart);
      }
    } else if (this.state === 'WASHING') {
      activePart.stage = 'WASHING';
      const progress = this.config.washDuration > 0 ? this.timers.washElapsed / this.config.washDuration : 1;
      activePart.cleanliness = clamp(12 + progress * 73, 0, 85);
      activePart.wetness = clamp(activePart.wetness + dt * 32, 0, 96);
      activePart.temperature = approach(activePart.temperature, this.metrics.washTemp, 3.5, dt);
      this.currentPeakWashTemp = Math.max(this.currentPeakWashTemp, this.metrics.washTemp);

      if (timerRes.washFinished) {
        this.addLog(
          'SUCCESS',
          'Yuma Kamerası',
          `${activePart.serialNumber} üçün yuma tamamlandı (${this.config.washDuration.toFixed(0)} san). Nasos söndü.`
        );
        this.transitionTo('TRANSFER_TO_RINSE');
        activePart.stage = 'TRANSFER_TO_RINSE';
      }
    } else if (this.state === 'RINSING') {
      activePart.stage = 'RINSING';
      const progress = this.config.rinseDuration > 0 ? this.timers.rinseElapsed / this.config.rinseDuration : 1;
      activePart.cleanliness = clamp(85 + progress * 15, 85, 100);
      activePart.wetness = clamp(activePart.wetness + dt * 15, 85, 98);
      activePart.temperature = approach(activePart.temperature, this.metrics.rinseTemp, 4.0, dt);
      this.currentPeakRinseTemp = Math.max(this.currentPeakRinseTemp, this.metrics.rinseTemp);

      if (timerRes.rinseFinished) {
        this.addLog(
          'SUCCESS',
          'Yaxalama Kamerası',
          `${activePart.serialNumber} üçün yaxalama tamamlandı (${this.config.rinseDuration.toFixed(0)} san). Klapan bağlandı.`
        );
        this.transitionTo('TRANSFER_TO_DRY');
        activePart.stage = 'TRANSFER_TO_DRY';
      }
    } else if (this.state === 'DRYING') {
      activePart.stage = 'DRYING';
      const progress = this.config.dryDuration > 0 ? this.timers.dryElapsed / this.config.dryDuration : 1;
      activePart.wetness = clamp((1 - progress) * 98, 0, 98);
      activePart.temperature = approach(activePart.temperature, this.metrics.dryTemp, 5.0, dt);
      this.currentPeakDryTemp = Math.max(this.currentPeakDryTemp, this.metrics.dryTemp);

      if (timerRes.dryFinished) {
        activePart.wetness = 0;
        this.addLog(
          'SUCCESS',
          'Qurutma Kamerası',
          `${activePart.serialNumber} üçün qurutma tamamlandı (${this.config.dryDuration.toFixed(0)} san). Qızdırıcı və fan söndü.`
        );
        this.transitionTo('UNLOADING');
        activePart.stage = 'OUTPUT';
      }
    }
  }

  private stepParallelMode(actuators: ActuatorState, dt: number): void {
    const washPart = this.getPartById(this.parallel.washPartId);
    const rinsePart = this.getPartById(this.parallel.rinsePartId);
    const dryPart = this.getPartById(this.parallel.dryPartId);
    const unloadPart = this.getPartById(this.parallel.unloadPartId);

    if (this.parallel.isIndexing) {
      if (!actuators.conveyorMotor) return;
      const maxMove = Math.max(0.1, this.config.conveyorSpeed) * dt;
      let allArrived = true;
      let movedDist = 0;

      const advancePart = (part: MetalPart | null, targetX: number) => {
        if (!part) return;
        const rem = targetX - part.x;
        if (rem > maxMove) {
          part.x += maxMove;
          movedDist = Math.max(movedDist, maxMove);
          allArrived = false;
        } else {
          movedDist = Math.max(movedDist, Math.max(0, rem));
          part.x = targetX;
        }
      };

      advancePart(washPart, STATION_COORDS.WASH_CENTER_X);
      advancePart(rinsePart, STATION_COORDS.RINSE_CENTER_X);
      advancePart(dryPart, STATION_COORDS.DRY_CENTER_X);
      advancePart(unloadPart, STATION_COORDS.UNLOAD_X);

      this.metrics.beltOffset = (this.metrics.beltOffset + movedDist) % 2.0;
      this.metrics.rollerAngle = (this.metrics.rollerAngle + movedDist / 0.12) % (Math.PI * 2);

      if (allArrived) {
        if (unloadPart) {
          this.completePartUnload(unloadPart);
          this.parallel.unloadPartId = null;
        }

        if (!washPart && !rinsePart && !dryPart) {
          this.transitionTo('COMPLETED');
          this.activePartId = null;
          this.addLog(
            'SUCCESS',
            'PLC (Paralel)',
            `Paralel partiya tamamlandı: ${this.batchCompleted} detal təmizləndi.`
          );
          return;
        }

        this.parallel.isIndexing = false;
        this.parallel.slotTimers = { washElapsed: 0, rinseElapsed: 0, dryElapsed: 0 };
        this.timers.washElapsed = 0;
        this.timers.washRemaining = washPart ? this.config.washDuration : 0;
        this.timers.rinseElapsed = 0;
        this.timers.rinseRemaining = rinsePart ? this.config.rinseDuration : 0;
        this.timers.dryElapsed = 0;
        this.timers.dryRemaining = dryPart ? this.config.dryDuration : 0;

        if (washPart) washPart.stage = 'WASHING';
        if (rinsePart) rinsePart.stage = 'RINSING';
        if (dryPart) dryPart.stage = 'DRYING';

        this.state = washPart ? 'WASHING' : rinsePart ? 'RINSING' : 'DRYING';
        this.activePartId = washPart?.id ?? rinsePart?.id ?? dryPart?.id ?? null;

        const activeStations: string[] = [];
        if (washPart) activeStations.push(`Yuma (${washPart.serialNumber})`);
        if (rinsePart) activeStations.push(`Yaxalama (${rinsePart.serialNumber})`);
        if (dryPart) activeStations.push(`Qurutma (${dryPart.serialNumber})`);
        this.addLog('INFO', 'Paralel Takt', `Eyni anda işləyir: ${activeStations.join(' • ')}`);
      }
      return;
    }

    let washDone = !washPart;
    let rinseDone = !rinsePart;
    let dryDone = !dryPart;

    if (washPart) {
      this.parallel.slotTimers.washElapsed = Math.min(
        this.config.washDuration,
        this.parallel.slotTimers.washElapsed + dt
      );
      this.timers.washElapsed = this.parallel.slotTimers.washElapsed;
      this.timers.washRemaining = Math.max(0, this.config.washDuration - this.timers.washElapsed);
      const p = this.config.washDuration > 0 ? this.timers.washElapsed / this.config.washDuration : 1;
      washPart.cleanliness = clamp(12 + p * 73, 0, 85);
      washPart.wetness = clamp(washPart.wetness + dt * 32, 0, 96);
      washPart.temperature = approach(washPart.temperature, this.metrics.washTemp, 3.5, dt);
      this.currentPeakWashTemp = Math.max(this.currentPeakWashTemp, this.metrics.washTemp);
      if (this.timers.washRemaining <= 0.001) washDone = true;
    }

    if (rinsePart) {
      this.parallel.slotTimers.rinseElapsed = Math.min(
        this.config.rinseDuration,
        this.parallel.slotTimers.rinseElapsed + dt
      );
      this.timers.rinseElapsed = this.parallel.slotTimers.rinseElapsed;
      this.timers.rinseRemaining = Math.max(0, this.config.rinseDuration - this.timers.rinseElapsed);
      const p = this.config.rinseDuration > 0 ? this.timers.rinseElapsed / this.config.rinseDuration : 1;
      rinsePart.cleanliness = clamp(85 + p * 15, 85, 100);
      rinsePart.wetness = clamp(rinsePart.wetness + dt * 15, 85, 98);
      rinsePart.temperature = approach(rinsePart.temperature, this.metrics.rinseTemp, 4.0, dt);
      this.currentPeakRinseTemp = Math.max(this.currentPeakRinseTemp, this.metrics.rinseTemp);
      if (this.timers.rinseRemaining <= 0.001) rinseDone = true;
    }

    if (dryPart) {
      this.parallel.slotTimers.dryElapsed = Math.min(
        this.config.dryDuration,
        this.parallel.slotTimers.dryElapsed + dt
      );
      this.timers.dryElapsed = this.parallel.slotTimers.dryElapsed;
      this.timers.dryRemaining = Math.max(0, this.config.dryDuration - this.timers.dryElapsed);
      const p = this.config.dryDuration > 0 ? this.timers.dryElapsed / this.config.dryDuration : 1;
      dryPart.wetness = clamp((1 - p) * 98, 0, 98);
      dryPart.temperature = approach(dryPart.temperature, this.metrics.dryTemp, 5.0, dt);
      this.currentPeakDryTemp = Math.max(this.currentPeakDryTemp, this.metrics.dryTemp);
      if (this.timers.dryRemaining <= 0.001) {
        dryPart.wetness = 0;
        dryDone = true;
      }
    }

    if (washDone && rinseDone && dryDone) {
      const nextUnload = this.parallel.dryPartId;
      const nextDry = this.parallel.rinsePartId;
      const nextRinse = this.parallel.washPartId;

      const totalSpawnedOrCompleted =
        this.batchCompleted +
        (nextUnload ? 1 : 0) +
        (nextDry ? 1 : 0) +
        (nextRinse ? 1 : 0);

      let nextWash: string | null = null;
      if (totalSpawnedOrCompleted < this.config.targetPartCount) {
        const queued = this.parts.find((p) => p.stage === 'QUEUED');
        if (queued) {
          queued.x = STATION_COORDS.SPAWN_X;
          queued.z = 0;
          queued.stage = 'INPUT';
          queued.qcStatus = 'PENDING';
          nextWash = queued.id;
          this.triggerRobotLoadAnimation();
        }
      }

      this.parallel.unloadPartId = nextUnload;
      this.parallel.dryPartId = nextDry;
      this.parallel.rinsePartId = nextRinse;
      this.parallel.washPartId = nextWash;
      this.parallel.isIndexing = true;

      if (nextUnload) {
        const p = this.getPartById(nextUnload);
        if (p) p.stage = 'OUTPUT';
      }
      if (nextDry) {
        const p = this.getPartById(nextDry);
        if (p) p.stage = 'TRANSFER_TO_DRY';
      }
      if (nextRinse) {
        const p = this.getPartById(nextRinse);
        if (p) p.stage = 'TRANSFER_TO_RINSE';
      }

      this.state = nextWash
        ? 'LOADING'
        : nextRinse
          ? 'TRANSFER_TO_RINSE'
          : nextDry
            ? 'TRANSFER_TO_DRY'
            : 'UNLOADING';
    }
  }

  private completePartUnload(part: MetalPart): void {
    part.stage = 'COMPLETED';
    const qcPassed = part.qcStatus === 'REJECT' ? false : part.cleanliness >= 95 && part.wetness <= 5;
    part.qcStatus = qcPassed ? 'PASS' : 'REJECT';

    if (!qcPassed) {
      // Divert rejected part into 3D Reject / Brak Bin beside output conveyor
      const rejectedSoFar = this.parts.filter(
        (p) => p.stage === 'COMPLETED' && p.qcStatus === 'REJECT'
      ).length;
      part.x = STATION_COORDS.REJECT_BIN_X + ((rejectedSoFar - 1) % 2) * 0.25;
      part.z = STATION_COORDS.REJECT_BIN_Z;
    } else {
      const passedSoFar = this.parts.filter(
        (p) => p.stage === 'COMPLETED' && p.qcStatus !== 'REJECT'
      ).length;
      part.x = STATION_COORDS.UNLOAD_X + 0.55;
      part.z = (((passedSoFar - 1) % 3) - 1) * 0.42;
    }

    this.batchCompleted += 1;
    const washT = this.config.operationMode === 'PARALLEL' ? this.config.washDuration : this.timers.washElapsed;
    const rinseT = this.config.operationMode === 'PARALLEL' ? this.config.rinseDuration : this.timers.rinseElapsed;
    const dryT = this.config.operationMode === 'PARALLEL' ? this.config.dryDuration : this.timers.dryElapsed;
    const totalT =
      this.config.operationMode === 'PARALLEL'
        ? washT + rinseT + dryT + 9.5
        : this.timers.cycleElapsed;

    this.history = [
      ...this.history,
      {
        cycleNumber: this.history.length + 1,
        partSerial: part.serialNumber,
        recipeName: this.config.activeRecipeName,
        status: 'SUCCESS',
        washTime: washT,
        rinseTime: rinseT,
        dryTime: dryT,
        totalDuration: totalT,
        peakWashTemp: Number(this.currentPeakWashTemp.toFixed(1)),
        peakRinseTemp: Number(this.currentPeakRinseTemp.toFixed(1)),
        peakDryTemp: Number(this.currentPeakDryTemp.toFixed(1)),
        finalCleanliness: Number(part.cleanliness.toFixed(1)),
        finalWetness: Number(part.wetness.toFixed(1)),
        completedAtSimTime: this.timers.totalSimTime,
        completedAtWallTime: formatWallClock(),
        qcPassed,
      },
    ];
    this.persistHistoryNow();
    this.persistMaintenanceNow();

    this.addLog('SUCCESS', 'Çıxış Konveyeri', `Hazır detal ${part.serialNumber} çıxışa boşaldıldı.`);
    this.addLog(
      'SUCCESS',
      'PLC',
      `İstehsal dövrü #${this.history.length} tamamlandı (${this.batchCompleted}/${this.config.targetPartCount}).`
    );
  }

  private stepPhysicsAndEnergy(actuators: ActuatorState, dt: number): void {
    if (actuators.washingPump) {
      this.metrics.washTemp = approach(this.metrics.washTemp, this.config.washTargetTemp, 4.5, dt);
      this.metrics.pumpPressureBar = approach(this.metrics.pumpPressureBar, 4.8, 6.0, dt);
      this.metrics.waterLevel = clamp(this.metrics.waterLevel - 0.12 * dt, 0, 100);
    } else {
      this.metrics.washTemp = approach(this.metrics.washTemp, 26, 0.8, dt);
      this.metrics.pumpPressureBar = approach(this.metrics.pumpPressureBar, 0, 8.0, dt);
    }

    if (actuators.rinsingValve) {
      this.metrics.rinseTemp = approach(this.metrics.rinseTemp, this.config.rinseTargetTemp, 3.0, dt);
      this.metrics.rinseFlowLpm = approach(this.metrics.rinseFlowLpm, 18.5, 22.0, dt);
      this.metrics.waterLevel = clamp(this.metrics.waterLevel - 0.18 * dt, 0, 100);
    } else {
      this.metrics.rinseTemp = approach(this.metrics.rinseTemp, 22.5, 0.6, dt);
      this.metrics.rinseFlowLpm = approach(this.metrics.rinseFlowLpm, 0, 28.0, dt);
    }

    if (actuators.dryingFan) {
      this.metrics.fanAngle = (this.metrics.fanAngle + dt * 16.0) % (Math.PI * 2);
      this.metrics.airflowM3h = approach(this.metrics.airflowM3h, 420, 350, dt);
    } else {
      this.metrics.airflowM3h = approach(this.metrics.airflowM3h, 0, 260, dt);
    }

    if (this.faults.heaterOverheating) {
      this.metrics.dryTemp = approach(this.metrics.dryTemp, 98, 12.0, dt);
    } else if (actuators.heatingElement) {
      this.metrics.dryTemp = approach(this.metrics.dryTemp, this.config.dryTargetTemp, 9.0, dt);
    } else {
      this.metrics.dryTemp = approach(this.metrics.dryTemp, this.metrics.ambientTemp + 2, 2.5, dt);
    }

    let powerKw = 0.25;
    if (actuators.conveyorMotor) powerKw += 1.5;
    if (actuators.washingPump) powerKw += 2.2;
    if (actuators.rinsingValve) powerKw += 0.4;
    if (actuators.dryingFan) powerKw += 1.1;
    if (actuators.heatingElement) powerKw += 6.0;
    if (this.metrics.robotPhase !== 'IDLE') powerKw += 0.85;

    const deltaKwh = (powerKw * dt) / 3600;
    const washWaterLiters = actuators.washingPump ? (6.5 * dt) / 60 : 0;
    const rinseWaterLiters = actuators.rinsingValve ? (this.metrics.rinseFlowLpm * dt) / 60 : 0;
    const deltaLiters = washWaterLiters + rinseWaterLiters;

    this.metrics.energy.currentPowerKw = powerKw;
    this.metrics.energy.totalEnergyKwh += deltaKwh;
    this.metrics.energy.totalWaterLiters += deltaLiters;
    this.metrics.energy.co2Kg = this.metrics.energy.totalEnergyKwh * CO2_KG_PER_KWH;
    this.metrics.energy.estimatedCostAzn =
      this.metrics.energy.totalEnergyKwh * ELECTRICITY_TARIFF_AZN_PER_KWH +
      this.metrics.energy.totalWaterLiters * WATER_TARIFF_AZN_PER_LITER;

    if (
      this.metrics.waterLevel < MIN_WATER_LEVEL_CRITICAL &&
      (this.state === 'WASHING' || this.state === 'RINSING')
    ) {
      this.faults.lowWaterLevel = true;
      this.triggerFaultState('lowWaterLevel');
    }
  }

  private recordSensorCrossings(part: MetalPart): void {
    const check = (key: string, targetX: number, label: string) => {
      if (!this.sensorCrossedFlags.has(key) && Math.abs(part.x - targetX) < 0.35) {
        this.sensorCrossedFlags.add(key);
        this.addLog('INFO', label, `${part.serialNumber} — ${label} sensorundan keçdi.`);
      }
    };
    check('washEntry', STATION_COORDS.WASH_ENTRY_X, 'S03 Yuma Giriş');
    check('washExit', STATION_COORDS.WASH_EXIT_X, 'S04 Yuma Çıxış');
    check('rinseEntry', STATION_COORDS.RINSE_ENTRY_X, 'S05 Yaxalama Giriş');
    check('rinseExit', STATION_COORDS.RINSE_EXIT_X, 'S06 Yaxalama Çıxış');
    check('dryEntry', STATION_COORDS.DRY_ENTRY_X, 'S07 Qurutma Giriş');
    check('dryExit', STATION_COORDS.DRY_EXIT_X, 'S08 Qurutma Çıxış');
  }

  private handleStationArrival(part: MetalPart): void {
    if (this.state === 'LOADING') {
      const fault = detectBlockingFault('WASHING', this.faults, this.metrics);
      if (fault) {
        this.triggerFaultState(fault);
        return;
      }
      this.transitionTo('WASHING');
      part.stage = 'WASHING';
      this.addLog(
        'INFO',
        'Yuma Kamerası',
        `${part.serialNumber} üçün Yuma məntəqəsi aktivləşdi (${this.config.washDuration} san @ ${this.config.washTargetTemp}°C).`
      );
    } else if (this.state === 'TRANSFER_TO_RINSE') {
      const fault = detectBlockingFault('RINSING', this.faults, this.metrics);
      if (fault) {
        this.triggerFaultState(fault);
        return;
      }
      this.transitionTo('RINSING');
      part.stage = 'RINSING';
      this.addLog(
        'INFO',
        'Yaxalama Kamerası',
        `${part.serialNumber} üçün Yaxalama məntəqəsi aktivləşdi (${this.config.rinseDuration} san @ ${this.config.rinseTargetTemp}°C).`
      );
    } else if (this.state === 'TRANSFER_TO_DRY') {
      const fault = detectBlockingFault('DRYING', this.faults, this.metrics);
      if (fault) {
        this.triggerFaultState(fault);
        return;
      }
      this.transitionTo('DRYING');
      part.stage = 'DRYING';
      this.addLog(
        'INFO',
        'Qurutma Kamerası',
        `${part.serialNumber} üçün Qurutma məntəqəsi aktivləşdi (${this.config.dryDuration} san @ ${this.config.dryTargetTemp}°C).`
      );
    } else if (this.state === 'UNLOADING') {
      this.completePartUnload(part);
      this.activePartId = null;

      if (this.batchCompleted < this.config.targetPartCount) {
        this.loadNextQueuedPart();
      } else {
        this.transitionTo('COMPLETED');
        this.addLog(
          'SUCCESS',
          'PLC',
          `Partiya tamamlandı: ${this.batchCompleted} detal təmizləndi və çıxarıldı.`
        );
      }
    }
  }

  // ==================== SNAPSHOT ACCESS ====================

  public getSnapshot(): SimulationSnapshot {
    const activePart = this.getActivePart();
    const sensors: Record<SensorId, SensorReading> = evaluateSensors(
      this.parts,
      activePart,
      this.metrics,
      this.faults,
      this.timers.totalSimTime,
      this.sensorRuntime
    );
    const actuators: ActuatorState = computeActuators(
      this.state,
      this.faults,
      this.metrics,
      this.config.operationMode,
      this.getParallelFlags(),
      this.sensorRuntime.healthModes,
      this.doorsOpen
    );
    const idealCycle =
      this.config.washDuration +
      this.config.rinseDuration +
      this.config.dryDuration +
      12.3 / Math.max(0.5, this.config.conveyorSpeed);
    const stats: ProductionStats = computeProductionStats(
      this.history,
      this.batchCompleted,
      this.timers.activeProductionSeconds,
      this.timers.downtimeSeconds,
      idealCycle
    );

    const maintenanceCopy = {} as Record<MaintenanceEquipmentId, EquipmentMaintenanceRecord>;
    (Object.keys(this.maintenance) as MaintenanceEquipmentId[]).forEach((k) => {
      maintenanceCopy[k] = { ...this.maintenance[k] };
    });

    return {
      state: this.state,
      previousState: this.previousState,
      config: { ...this.config },
      timers: { ...this.timers },
      metrics: {
        ...this.metrics,
        energy: { ...this.metrics.energy },
        lastQcScan: this.metrics.lastQcScan ? { ...this.metrics.lastQcScan } : null,
      },
      trends: [...this.trends],
      sensors,
      sensorHealth: { ...this.sensorRuntime.healthModes },
      actuators,
      doorsOpen: { ...this.doorsOpen },
      maintenance: maintenanceCopy,
      recipes: [...this.recipes],
      faults: { ...this.faults },
      faultRecords: [...this.faultRecords],
      parts: this.parts.map((p) => ({ ...p })),
      activePartId: this.activePartId,
      stats,
      logs: [...this.logs],
      lastError: this.lastError,
      isConnected: true,
    };
  }
}

export { createInitialActuators };
