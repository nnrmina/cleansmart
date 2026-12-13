import {
  ActuatorState,
  ChamberDoorsState,
  FaultType,
  OperationMode,
  ProcessMetrics,
  SensorHealthMode,
  SensorId,
  SystemState,
  WarningLightMode,
} from '../types/simulation';
import { isActiveProcessState, isTransportState } from './StateMachine';
import {
  isSensorFaultMode,
  MIN_WATER_LEVEL_CRITICAL,
  OVERHEAT_CRITICAL_TEMP,
} from './SensorController';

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
 * 1. EMERGENCY_STOP, ERROR, or E-Stop sensor signal loss immediately disables all process actuators.
 * 2. In SEQUENTIAL mode, washing pump and rinsing valve are mutually exclusive.
 * 3. Conveyor motor cannot operate while washing, rinsing, or heating is active.
 * 4. Heating element can NEVER operate unless drying fan is healthy & active,
 *    drying temperature sensor is healthy (no SIGNAL_LOSS / STUCK / OUT_OF_RANGE),
 *    and chamber temperature is below critical limit.
 * 5. Water actuators require valid water level sensor telemetry.
 */
export function computeActuators(
  state: SystemState,
  faults: Record<FaultType, boolean>,
  metrics: ProcessMetrics,
  operationMode: OperationMode = 'SEQUENTIAL',
  parallelFlags?: ParallelStationFlags,
  sensorHealth?: Record<SensorId, SensorHealthMode>,
  doorsOpen?: ChamberDoorsState
): ActuatorState {
  const eStopSensorFault =
    sensorHealth &&
    (sensorHealth.emergencyStop === 'SIGNAL_LOSS' ||
      sensorHealth.emergencyStop === 'OUT_OF_RANGE');

  if (state === 'EMERGENCY_STOP' || faults.emergencyStop || eStopSensorFault) {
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

  const waterSensorFault = sensorHealth ? isSensorFaultMode(sensorHealth.waterLevel) : false;
  const washTempFault = sensorHealth ? isSensorFaultMode(sensorHealth.washTemp) : false;
  const rinseTempFault = sensorHealth ? isSensorFaultMode(sensorHealth.rinseTemp) : false;
  const dryTempFault = sensorHealth ? isSensorFaultMode(sensorHealth.dryTemp) : false;

  const washDoorOpen = doorsOpen?.washing ?? false;
  const rinseDoorOpen = doorsOpen?.rinsing ?? false;
  const dryDoorOpen = doorsOpen?.drying ?? false;

  const waterSafe =
    !faults.lowWaterLevel &&
    !waterSensorFault &&
    metrics.waterLevel >= MIN_WATER_LEVEL_CRITICAL;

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

    const washingPump =
      parallelFlags.hasWashPart &&
      waterSafe &&
      !faults.washingPumpFailure &&
      !washTempFault &&
      !washDoorOpen;
    const rinsingValve =
      parallelFlags.hasRinsePart &&
      waterSafe &&
      !faults.rinsingValveFailure &&
      !rinseTempFault &&
      !rinseDoorOpen;
    const dryingFan = parallelFlags.hasDryPart && !faults.fanFailure && !dryDoorOpen;
    const heaterSafetyInterlock =
      dryingFan &&
      !dryDoorOpen &&
      !faults.fanFailure &&
      !faults.heaterOverheating &&
      !faults.tempSensorFailure &&
      !dryTempFault &&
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

  // Standard SEQUENTIAL PLC mode
  const washingPump =
    state === 'WASHING' &&
    waterSafe &&
    !faults.washingPumpFailure &&
    !washTempFault &&
    !washDoorOpen;

  const rinsingValve =
    !washingPump &&
    state === 'RINSING' &&
    waterSafe &&
    !faults.rinsingValveFailure &&
    !rinseTempFault &&
    !rinseDoorOpen;

  const dryingFan = state === 'DRYING' && !faults.fanFailure && !dryDoorOpen;

  const heaterSafetyInterlock =
    dryingFan &&
    !dryDoorOpen &&
    !faults.fanFailure &&
    !faults.heaterOverheating &&
    !faults.tempSensorFailure &&
    !dryTempFault &&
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
