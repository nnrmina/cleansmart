import {
  ActuatorState,
  FaultType,
  ProcessMetrics,
  SystemState,
  WarningLightMode,
} from '../types/simulation';
import { isActiveProcessState, isTransportState } from './StateMachine';
import { MIN_WATER_LEVEL_CRITICAL, OVERHEAT_CRITICAL_TEMP } from './SensorController';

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
 * 2. Washing pump and rinsing valve are mutually exclusive.
 * 3. Conveyor motor cannot operate while washing, rinsing, or heating is active.
 * 4. Heating element can NEVER operate unless drying fan is healthy and active,
 *    temperature sensor is healthy, and chamber temperature is below critical limit.
 */
export function computeActuators(
  state: SystemState,
  faults: Record<FaultType, boolean>,
  metrics: ProcessMetrics
): ActuatorState {
  // Hardwired safety relay override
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

  const washingPump = state === 'WASHING' && waterSafe && !faults.washingPumpFailure;

  // Mutual exclusion interlock with washingPump
  const rinsingValve =
    !washingPump && state === 'RINSING' && waterSafe && !faults.rinsingValveFailure;

  const dryingFan = state === 'DRYING' && !faults.fanFailure;

  // Strict thermal interlock: heater requires active healthy fan, valid temp sensor, no overheat
  const heaterSafetyInterlock =
    dryingFan &&
    !faults.fanFailure &&
    !faults.heaterOverheating &&
    !faults.tempSensorFailure &&
    metrics.dryTemp < OVERHEAT_CRITICAL_TEMP;

  const heatingElement = state === 'DRYING' && heaterSafetyInterlock;

  // Conveyor motor interlocked against stationary station operations
  const stationaryProcessActive = washingPump || rinsingValve || heatingElement || dryingFan;
  const conveyorMotor =
    !stationaryProcessActive && isTransportState(state) && !faults.conveyorMotorFailure;

  // Drainage valve opens gently during wash/rinse circulation to manage basin runoff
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
