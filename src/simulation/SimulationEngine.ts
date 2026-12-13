import {
  ActuatorState,
  CycleRecord,
  EventLogEntry,
  FaultRecord,
  FaultType,
  LogCategory,
  MetalPart,
  ProcessConfig,
  ProcessMetrics,
  ProductionStats,
  SensorId,
  SensorReading,
  SimulationSnapshot,
  StageTimers,
  STATION_COORDS,
  SystemState,
} from '../types/simulation';
import { approach, clamp, computeProductionStats } from '../utils/calculations';
import { computeActuators, createInitialActuators } from './ActuatorController';
import { createBatchParts, stepConveyorMotion } from './ConveyorController';
import {
  createFaultRecord,
  createInitialFaultFlags,
  detectBlockingFault,
  FAULT_CATALOG,
} from './FaultManager';
import { evaluateSensors, MIN_WATER_LEVEL_CRITICAL, OVERHEAT_CRITICAL_TEMP } from './SensorController';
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
};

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
  };
}

function formatWallClock(): string {
  const now = new Date();
  return [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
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
  private currentPeakDryTemp = 24;
  private activeCycleRecordedFailure = false;
  private sensorCrossedFlags = new Set<string>();
  private logCounter = 0;

  constructor(initialConfig?: Partial<ProcessConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...initialConfig };
    this.timers = createInitialTimers(this.config);
    this.metrics = createInitialMetrics();
    this.faults = createInitialFaultFlags();
    this.parts = createBatchParts(this.config.targetPartCount, this.nextSerialNumber);
    this.nextSerialNumber += this.config.targetPartCount;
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

  private getActivePart(): MetalPart | null {
    if (!this.activePartId) return null;
    return this.parts.find((p) => p.id === this.activePartId) ?? null;
  }

  private transitionTo(next: SystemState): boolean {
    if (!canTransition(this.state, next)) {
      return false;
    }
    this.state = next;
    return true;
  }

  private triggerFaultState(faultType: FaultType): void {
    const info = FAULT_CATALOG[faultType];

    if (faultType === 'emergencyStop') {
      this.triggerEmergencyStop();
      return;
    }

    const wasRunning = isActiveProcessState(this.state);
    this.lastError = `${info.label}: ${info.message}`;

    // Add fault record if not already active for this type
    if (!this.faultRecords.some((r) => r.type === faultType && r.active)) {
      this.faultRecords = [createFaultRecord(faultType, this.timers.totalSimTime), ...this.faultRecords];
    }

    // Record failed cycle once if a part was actively in process
    const activePart = this.getActivePart();
    if (wasRunning && activePart && !this.activeCycleRecordedFailure) {
      this.activeCycleRecordedFailure = true;
      activePart.stage = 'FAILED';
      this.history = [
        ...this.history,
        {
          cycleNumber: this.history.length + 1,
          partSerial: activePart.serialNumber,
          status: 'FAILED',
          washTime: this.timers.washElapsed,
          rinseTime: this.timers.rinseElapsed,
          dryTime: this.timers.dryElapsed,
          totalDuration: this.timers.cycleElapsed,
          peakDryTemp: this.currentPeakDryTemp,
          completedAtSimTime: this.timers.totalSimTime,
          faultReason: info.label,
        },
      ];
    }

    this.state = 'ERROR';
    this.previousState = null;
    this.addLog('ERROR', info.affectedComponent, `${info.label} — ${info.message}`);
  }

  private loadNextQueuedPart(): boolean {
    if (this.faults.missingComponent) {
      this.triggerFaultState('missingComponent');
      return false;
    }

    let nextPart = this.parts.find((p) => p.stage === 'QUEUED');
    if (!nextPart) {
      // Replenish a fresh batch if starting from COMPLETED or empty queue
      const remaining = Math.max(1, this.config.targetPartCount - this.batchCompleted);
      const fresh = createBatchParts(remaining, this.nextSerialNumber);
      this.nextSerialNumber += remaining;
      this.parts = [...this.parts.filter((p) => p.stage === 'COMPLETED').slice(-4), ...fresh];
      nextPart = fresh[0];
    }

    if (!nextPart) {
      this.triggerFaultState('missingComponent');
      return false;
    }

    nextPart.x = STATION_COORDS.SPAWN_X;
    nextPart.z = 0;
    nextPart.stage = 'INPUT';
    this.activePartId = nextPart.id;
    this.timers = resetCycleTimers(this.timers, this.config);
    this.currentPeakDryTemp = this.metrics.dryTemp;
    this.activeCycleRecordedFailure = false;
    this.sensorCrossedFlags.clear();

    this.transitionTo('LOADING');
    this.addLog('INFO', 'S01 Detal Girişi', `Detal ${nextPart.serialNumber} yükləmə zonasında aşkarlandı.`);
    this.addLog('INFO', 'Konveyer', `${nextPart.serialNumber} Yuma kamerasına daşınır.`);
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

    // Pre-start safety interlock verification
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
    }

    this.addLog(
      'INFO',
      'PLC',
      `Avtomatik təmizləmə dövrü başladıldı (${this.config.targetPartCount} detal).`
    );
    return this.loadNextQueuedPart();
  }

  public pause(): boolean {
    if (!isActiveProcessState(this.state)) return false;
    this.previousState = this.state;
    this.state = 'PAUSED';
    this.addLog('WARNING', 'Operator', `Simulyasiya fasiləyə alındı. Bütün mexanizmlər dayandırıldı.`);
    return true;
  }

  public resume(): boolean {
    if (this.state !== 'PAUSED' || !this.previousState) return false;
    if (this.faults.emergencyStop) {
      this.addLog('ERROR', 'Safety PLC', 'Cannot resume while Emergency Stop is active.');
      return false;
    }
    const target = this.previousState;
    this.previousState = null;
    this.state = target;
    this.addLog('INFO', 'Operator', `Simulyasiya qaldığı yerdən davam etdirilir.`);
    return true;
  }

  public stop(): boolean {
    if (this.state === 'EMERGENCY_STOP') {
      this.addLog('WARNING', 'Safety PLC', 'System already halted by Emergency Stop.');
      return false;
    }
    if (this.state === 'IDLE') return true;

    const prev = this.state;
    this.state = 'IDLE';
    this.previousState = null;
    this.activePartId = null;
    this.timers = resetCycleTimers(this.timers, this.config);
    this.batchCompleted = 0;
    this.parts = createBatchParts(this.config.targetPartCount, this.nextSerialNumber);
    this.nextSerialNumber += this.config.targetPartCount;
    this.addLog('WARNING', 'Operator', `Nəzarətli dayandırma icra olundu. Bütün qurğular söndürüldü.`);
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
          status: 'FAILED',
          washTime: this.timers.washElapsed,
          rinseTime: this.timers.rinseElapsed,
          dryTime: this.timers.dryElapsed,
          totalDuration: this.timers.cycleElapsed,
          peakDryTemp: this.currentPeakDryTemp,
          completedAtSimTime: this.timers.totalSimTime,
          faultReason: 'Emergency Stop',
        },
      ];
    }

    this.state = 'EMERGENCY_STOP';
    this.previousState = null;
    this.lastError = FAULT_CATALOG.emergencyStop.message;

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
    if (!this.faults.emergencyStop) return false;
    this.faults.emergencyStop = false;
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
    this.faultRecords = this.faultRecords.map((r) => ({ ...r, active: false, acknowledged: true }));
    this.lastError = null;
    this.activePartId = null;
    this.activeCycleRecordedFailure = false;
    this.batchCompleted = 0;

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
      this.timers = createInitialTimers(this.config);
      this.nextSerialNumber = 1;
      this.faultRecords = [];
    } else {
      this.timers = resetCycleTimers(this.timers, this.config);
    }

    this.parts = createBatchParts(this.config.targetPartCount, this.nextSerialNumber);
    this.nextSerialNumber += this.config.targetPartCount;
    this.addLog('SUCCESS', 'PLC', 'Sistem sıfırlandı. Bütün xətalar təmizləndi, vəziyyət GÖZLƏMƏDƏ.');
    return true;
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

    // Determine whether this fault immediately halts current operation
    const immediateGlobalFault =
      faultType === 'lowWaterLevel' ||
      faultType === 'heaterOverheating' ||
      faultType === 'tempSensorFailure';

    const blockingNow = detectBlockingFault(this.state, this.faults, this.metrics);

    if (blockingNow || (isActiveProcessState(this.state) && immediateGlobalFault)) {
      this.triggerFaultState(faultType);
    } else if (this.state === 'IDLE' || this.state === 'COMPLETED' || this.state === 'PAUSED') {
      this.addLog(
        'WARNING',
        info.affectedComponent,
        `Xəta yaradıldı: ${info.label}. Təhlükəli işləmə bloklanacaq.`
      );
    } else {
      this.addLog(
        'WARNING',
        info.affectedComponent,
        `Xəta qeydə alındı: ${info.label}. Müvafiq məntəqədə sistem dayanacaq.`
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

  public updateConfig(partial: Partial<ProcessConfig>): void {
    const prevPartCount = this.config.targetPartCount;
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
    };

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

    // 1. Check for blocking faults before advancing physics
    if (isActiveProcessState(this.state)) {
      const blockingFault = detectBlockingFault(this.state, this.faults, this.metrics);
      if (blockingFault) {
        this.triggerFaultState(blockingFault);
      }
    }

    // 2. Compute safe interlocked actuators
    const actuators = computeActuators(this.state, this.faults, this.metrics);

    // 3. Advance centralized timers
    const timerRes = stepTimers(this.timers, this.state, this.config, dt);
    this.timers = timerRes.timers;

    // 4. Advance thermal, fluid, and mechanical dynamics
    this.stepPhysics(actuators, dt);

    // 5. Advance conveyor motion & station state transitions
    const activePart = this.getActivePart();

    if (activePart && isActiveProcessState(this.state)) {
      // Sensor crossing event logs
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
  }

  private stepPhysics(actuators: ActuatorState, dt: number): void {
    // Washing tank temperature & pump pressure
    if (actuators.washingPump) {
      this.metrics.washTemp = approach(this.metrics.washTemp, this.config.washTargetTemp, 4.5, dt);
      this.metrics.pumpPressureBar = approach(this.metrics.pumpPressureBar, 4.8, 6.0, dt);
      // Slight evaporative water consumption during spraying (recirculated)
      this.metrics.waterLevel = clamp(this.metrics.waterLevel - 0.12 * dt, 0, 100);
    } else {
      this.metrics.washTemp = approach(this.metrics.washTemp, 26, 0.8, dt);
      this.metrics.pumpPressureBar = approach(this.metrics.pumpPressureBar, 0, 8.0, dt);
    }

    // Rinsing water temperature & valve flow
    if (actuators.rinsingValve) {
      this.metrics.rinseTemp = approach(this.metrics.rinseTemp, this.config.rinseTargetTemp, 3.0, dt);
      this.metrics.rinseFlowLpm = approach(this.metrics.rinseFlowLpm, 18.5, 22.0, dt);
      this.metrics.waterLevel = clamp(this.metrics.waterLevel - 0.18 * dt, 0, 100);
    } else {
      this.metrics.rinseTemp = approach(this.metrics.rinseTemp, 22.5, 0.6, dt);
      this.metrics.rinseFlowLpm = approach(this.metrics.rinseFlowLpm, 0, 28.0, dt);
    }

    // Drying fan & heating element thermodynamics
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

    // Detect low water threshold naturally during operation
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
      // Production counter ONLY increments after successful unloading!
      part.stage = 'COMPLETED';
      const completedSoFar = this.parts.filter((p) => p.stage === 'COMPLETED').length;
      // Arrange completed parts neatly on output accumulation tray
      part.x = STATION_COORDS.UNLOAD_X + 0.55;
      part.z = ((completedSoFar - 1) % 3 - 1) * 0.42;

      this.batchCompleted += 1;
      this.history = [
        ...this.history,
        {
          cycleNumber: this.history.length + 1,
          partSerial: part.serialNumber,
          status: 'SUCCESS',
          washTime: this.timers.washElapsed,
          rinseTime: this.timers.rinseElapsed,
          dryTime: this.timers.dryElapsed,
          totalDuration: this.timers.cycleElapsed,
          peakDryTemp: this.currentPeakDryTemp,
          completedAtSimTime: this.timers.totalSimTime,
        },
      ];
      this.activePartId = null;

      this.addLog('SUCCESS', 'Çıxış Konveyeri', `Hazır detal ${part.serialNumber} çıxışa boşaldıldı.`);
      this.addLog(
        'SUCCESS',
        'PLC',
        `İstehsal dövrü #${this.history.length} tamamlandı (${this.batchCompleted}/${this.config.targetPartCount}).`
      );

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
      this.faults
    );
    const actuators: ActuatorState = computeActuators(this.state, this.faults, this.metrics);
    const stats: ProductionStats = computeProductionStats(
      this.history,
      this.batchCompleted,
      this.timers.activeProductionSeconds,
      this.timers.downtimeSeconds
    );

    return {
      state: this.state,
      previousState: this.previousState,
      config: { ...this.config },
      timers: { ...this.timers },
      metrics: { ...this.metrics },
      sensors,
      actuators,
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
