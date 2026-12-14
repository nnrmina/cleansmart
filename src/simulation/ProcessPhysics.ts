import { ActuatorState, FaultType, ProcessConfig, ProcessMetrics } from '../types/simulation';
import { approach, clamp } from '../utils/calculations';

export const ELECTRICITY_TARIFF_AZN_PER_KWH = 0.11;
export const WATER_TARIFF_AZN_PER_LITER = 0.002;
export const CO2_KG_PER_KWH = 0.42;

export function createInitialMetrics(): ProcessMetrics {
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

/**
 * Advances chamber thermal, fluid, airflow, and energy/water consumption models.
 */
export function stepProcessPhysics(
  metrics: ProcessMetrics,
  actuators: ActuatorState,
  config: ProcessConfig,
  faults: Record<FaultType, boolean>,
  dt: number
): void {
  if (actuators.washingPump) {
    metrics.washTemp = approach(metrics.washTemp, config.washTargetTemp, 4.5, dt);
    metrics.pumpPressureBar = approach(metrics.pumpPressureBar, 4.8, 6.0, dt);
    metrics.waterLevel = clamp(metrics.waterLevel - 0.12 * dt, 0, 100);
  } else {
    metrics.washTemp = approach(metrics.washTemp, 26, 0.8, dt);
    metrics.pumpPressureBar = approach(metrics.pumpPressureBar, 0, 8.0, dt);
  }

  if (actuators.rinsingValve) {
    metrics.rinseTemp = approach(metrics.rinseTemp, config.rinseTargetTemp, 3.0, dt);
    metrics.rinseFlowLpm = approach(metrics.rinseFlowLpm, 18.5, 22.0, dt);
    metrics.waterLevel = clamp(metrics.waterLevel - 0.18 * dt, 0, 100);
  } else {
    metrics.rinseTemp = approach(metrics.rinseTemp, 22.5, 0.6, dt);
    metrics.rinseFlowLpm = approach(metrics.rinseFlowLpm, 0, 28.0, dt);
  }

  if (actuators.dryingFan) {
    metrics.fanAngle = (metrics.fanAngle + dt * 16.0) % (Math.PI * 2);
    metrics.airflowM3h = approach(metrics.airflowM3h, 420, 350, dt);
  } else {
    metrics.airflowM3h = approach(metrics.airflowM3h, 0, 260, dt);
  }

  if (faults.heaterOverheating) {
    metrics.dryTemp = approach(metrics.dryTemp, 98, 12.0, dt);
  } else if (actuators.heatingElement) {
    metrics.dryTemp = approach(metrics.dryTemp, config.dryTargetTemp, 9.0, dt);
  } else {
    metrics.dryTemp = approach(metrics.dryTemp, metrics.ambientTemp + 2, 2.5, dt);
  }

  let powerKw = 0.25;
  if (actuators.conveyorMotor) powerKw += 1.5;
  if (actuators.washingPump) powerKw += 2.2;
  if (actuators.rinsingValve) powerKw += 0.4;
  if (actuators.dryingFan) powerKw += 1.1;
  if (actuators.heatingElement) powerKw += 6.0;
  if (metrics.robotPhase !== 'IDLE') powerKw += 0.85;

  const deltaKwh = (powerKw * dt) / 3600;
  const washWaterLiters = actuators.washingPump ? (6.5 * dt) / 60 : 0;
  const rinseWaterLiters = actuators.rinsingValve ? (metrics.rinseFlowLpm * dt) / 60 : 0;
  const deltaLiters = washWaterLiters + rinseWaterLiters;

  metrics.energy.currentPowerKw = powerKw;
  metrics.energy.totalEnergyKwh += deltaKwh;
  metrics.energy.totalWaterLiters += deltaLiters;
  metrics.energy.co2Kg = metrics.energy.totalEnergyKwh * CO2_KG_PER_KWH;
  metrics.energy.estimatedCostAzn =
    metrics.energy.totalEnergyKwh * ELECTRICITY_TARIFF_AZN_PER_KWH +
    metrics.energy.totalWaterLiters * WATER_TARIFF_AZN_PER_LITER;
}
