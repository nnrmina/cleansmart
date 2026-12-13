import {
  ActuatorState,
  FaultType,
  OperationMode,
  ProcessMetrics,
  SystemState,
  WarningLightMode,
} from '../types/simulation';
import { isActiveProcessState, isTransportState } from './StateMachine';
import { MIN_WATER_LEVEL_CRITICAL, OVERHEAT_CRITICAL_TEMP } from './SensorController';

export interface ParallelStationFlags {
  hasWashPart: boolean;
  hasRinsePart: boolean;
  hasDryPart: boolean;
  isIndexing: boolean;
}

export function createInitialActuators(): ActuatorState {
  return {
    washingPump: false,
    rinsingValve: false,
    conveyorMotor: false,
    dryingFan: false,
    heatingElement: false,
    drainageValve: false,
    warningLight: 'OFF',
    alarmSystem: false,
  };
}

/**
 * Computes actuator outputs with strict industrial PLC safety interlocks:
 * 1. EMERGENCY_STOP or ERROR immediately disables all process actuators.
 * 2. In SEQUENTIAL mode, washing pump and rinsing valve are mutually exclusive.
 *    In PARALLEL mode, occupied chambers operate concurrently while conveyor is stopped.
 * 3. Conveyor motor cannot operate while washing, rinsing, or heating is active.
 * 4. Heating element can NEVER operate unless drying fan is healthy and active,
 *    temperature sensor is healthy, and chamber temperature is below critical limit.
 */
export function computeActuators(
  state: SystemState,
  faults: Record<FaultType, boolean>,
  metrics: ProcessMetrics,
  operationMode: OperationMode = 'SEQUENTIAL',
  parallelFlags?: ParallelStationFlags
): ActuatorState {
  if (state === 'EMERGENCY_STOP' || faults.emergencyStop) {
    return {
      washingPump: false,
      rinsingValve: false,
      conveyorMotor: false,
      dryingFan: false,
      heatingElement: false,
      drainageValve: false,
      warningLight: 'RED',
      alarmSystem: true,
    };
  }

  if (state === 'ERROR') {
    return {
      washingPump: false,
      rinsingValve: false,
      conveyorMotor: false,
      dryingFan: false,
      heatingElement: false,
      drainageValve: false,
      warningLight: 'RED',
      alarmSystem: true,
    };
  }

  if (state === 'PAUSED') {
    return {
      washingPump: false,
      rinsingValve: false,
      conveyorMotor: false,
      dryingFan: false,
      heatingElement: false,
      drainageValve: false,
      warningLight: 'YELLOW',
      alarmSystem: false,
    };
  }

  const waterSafe = !faults.lowWaterLevel && metrics.waterLevel >= MIN_WATER_LEVEL_CRITICAL;

  if (operationMode === 'PARALLEL' && parallelFlags && isActiveProcessState(state)) {
    if (parallelFlags.isIndexing) {
      const conveyorMotor = !faults.conveyorMotorFailure;
      return {
        washingPump: false,
        rinsingValve: false,
        conveyorMotor,
        dryingFan: false,
        heatingElement: false,
        drainageValve: false,
        warningLight: metrics.waterLevel < 35 ? 'YELLOW' : 'GREEN',
        alarmSystem: false,
      };
    }

    const washingPump = parallelFlags.hasWashPart && waterSafe && !faults.washingPumpFailure;
    const rinsingValve = parallelFlags.hasRinsePart && waterSafe && !faults.rinsingValveFailure;
    const dryingFan = parallelFlags.hasDryPart && !faults.fanFailure;
    const heaterSafetyInterlock =
      dryingFan &&
      !faults.fanFailure &&
      !faults.heaterOverheating &&
      !faults.tempSensorFailure &&
      metrics.dryTemp < OVERHEAT_CRITICAL_TEMP;
    const heatingElement = parallelFlags.hasDryPart && heaterSafetyInterlock;

    return {
      washingPump,
      rinsingValve,
      conveyorMotor: false,
      dryingFan,
      heatingElement,
      drainageValve: washingPump || rinsingValve,
      warningLight: metrics.waterLevel < 35 ? 'YELLOW' : 'GREEN',
      alarmSystem: false,
    };
  }

  // Standard SEQUENTIAL PLC mode (strict mutual exclusion across all stations)
  const washingPump = state === 'WASHING' && waterSafe && !faults.washingPumpFailure;

  const rinsingValve =
    !washingPump && state === 'RINSING' && waterSafe && !faults.rinsingValveFailure;

  const dryingFan = state === 'DRYING' && !faults.fanFailure;

  const heaterSafetyInterlock =
    dryingFan &&
    !faults.fanFailure &&
    !faults.heaterOverheating &&
    !faults.tempSensorFailure &&
    metrics.dryTemp < OVERHEAT_CRITICAL_TEMP;

  const heatingElement = state === 'DRYING' && heaterSafetyInterlock;

  const stationaryProcessActive = washingPump || rinsingValve || heatingElement || dryingFan;
  const conveyorMotor =
    !stationaryProcessActive && isTransportState(state) && !faults.conveyorMotorFailure;

  const drainageValve = washingPump || rinsingValve;

  let warningLight: WarningLightMode = 'OFF';
  if (isActiveProcessState(state)) {
    warningLight = metrics.waterLevel < 35 ? 'YELLOW' : 'GREEN';
  } else if (state === 'COMPLETED') {
    warningLight = 'GREEN';
  }

  return {
    washingPump,
    rinsingValve,
    conveyorMotor,
    dryingFan,
    heatingElement,
    drainageValve,
    warningLight,
    alarmSystem: false,
  };
}
