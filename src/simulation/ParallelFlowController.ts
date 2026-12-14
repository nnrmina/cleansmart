import {
  MetalPart,
  ProcessConfig,
  ProcessMetrics,
  StageTimers,
  STATION_COORDS,
} from '../types/simulation';
import { approach, clamp } from '../utils/calculations';
import { ParallelStationFlags } from './ActuatorController';

export interface ParallelSlots {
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

export function createInitialParallelSlots(): ParallelSlots {
  return {
    washPartId: null,
    rinsePartId: null,
    dryPartId: null,
    unloadPartId: null,
    isIndexing: false,
    slotTimers: { washElapsed: 0, rinseElapsed: 0, dryElapsed: 0 },
  };
}

export function computeParallelFlags(
  parallel: ParallelSlots,
  config: ProcessConfig
): ParallelStationFlags | undefined {
  if (config.operationMode !== 'PARALLEL') return undefined;
  return {
    hasWashPart:
      parallel.washPartId !== null && parallel.slotTimers.washElapsed < config.washDuration,
    hasRinsePart:
      parallel.rinsePartId !== null && parallel.slotTimers.rinseElapsed < config.rinseDuration,
    hasDryPart:
      parallel.dryPartId !== null && parallel.slotTimers.dryElapsed < config.dryDuration,
    isIndexing: parallel.isIndexing,
  };
}

export function advanceParallelIndexMotion(
  washPart: MetalPart | null,
  rinsePart: MetalPart | null,
  dryPart: MetalPart | null,
  unloadPart: MetalPart | null,
  conveyorSpeed: number,
  metrics: ProcessMetrics,
  dt: number
): boolean {
  const maxMove = Math.max(0.1, conveyorSpeed) * dt;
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

  metrics.beltOffset = (metrics.beltOffset + movedDist) % 2.0;
  metrics.rollerAngle = (metrics.rollerAngle + movedDist / 0.12) % (Math.PI * 2);

  return allArrived;
}

export interface ParallelStationStepResult {
  allDone: boolean;
  peakWashTemp: number;
  peakRinseTemp: number;
  peakDryTemp: number;
}

export function stepParallelStations(
  parallel: ParallelSlots,
  washPart: MetalPart | null,
  rinsePart: MetalPart | null,
  dryPart: MetalPart | null,
  config: ProcessConfig,
  timers: StageTimers,
  metrics: ProcessMetrics,
  peaks: { wash: number; rinse: number; dry: number },
  dt: number
): ParallelStationStepResult {
  let washDone = !washPart;
  let rinseDone = !rinsePart;
  let dryDone = !dryPart;
  let peakWashTemp = peaks.wash;
  let peakRinseTemp = peaks.rinse;
  let peakDryTemp = peaks.dry;

  if (washPart) {
    parallel.slotTimers.washElapsed = Math.min(
      config.washDuration,
      parallel.slotTimers.washElapsed + dt
    );
    timers.washElapsed = parallel.slotTimers.washElapsed;
    timers.washRemaining = Math.max(0, config.washDuration - timers.washElapsed);
    const p = config.washDuration > 0 ? timers.washElapsed / config.washDuration : 1;
    washPart.cleanliness = clamp(12 + p * 73, 0, 85);
    washPart.wetness = clamp(washPart.wetness + dt * 32, 0, 96);
    washPart.temperature = approach(washPart.temperature, metrics.washTemp, 3.5, dt);
    peakWashTemp = Math.max(peakWashTemp, metrics.washTemp);
    if (timers.washRemaining <= 0.001) washDone = true;
  }

  if (rinsePart) {
    parallel.slotTimers.rinseElapsed = Math.min(
      config.rinseDuration,
      parallel.slotTimers.rinseElapsed + dt
    );
    timers.rinseElapsed = parallel.slotTimers.rinseElapsed;
    timers.rinseRemaining = Math.max(0, config.rinseDuration - timers.rinseElapsed);
    const p = config.rinseDuration > 0 ? timers.rinseElapsed / config.rinseDuration : 1;
    rinsePart.cleanliness = clamp(85 + p * 15, 85, 100);
    rinsePart.wetness = clamp(rinsePart.wetness + dt * 15, 85, 98);
    rinsePart.temperature = approach(rinsePart.temperature, metrics.rinseTemp, 4.0, dt);
    peakRinseTemp = Math.max(peakRinseTemp, metrics.rinseTemp);
    if (timers.rinseRemaining <= 0.001) rinseDone = true;
  }

  if (dryPart) {
    parallel.slotTimers.dryElapsed = Math.min(
      config.dryDuration,
      parallel.slotTimers.dryElapsed + dt
    );
    timers.dryElapsed = parallel.slotTimers.dryElapsed;
    timers.dryRemaining = Math.max(0, config.dryDuration - timers.dryElapsed);
    const p = config.dryDuration > 0 ? timers.dryElapsed / config.dryDuration : 1;
    dryPart.wetness = clamp((1 - p) * 98, 0, 98);
    dryPart.temperature = approach(dryPart.temperature, metrics.dryTemp, 5.0, dt);
    peakDryTemp = Math.max(peakDryTemp, metrics.dryTemp);
    if (timers.dryRemaining <= 0.001) {
      dryPart.wetness = 0;
      dryDone = true;
    }
  }

  return {
    allDone: washDone && rinseDone && dryDone,
    peakWashTemp,
    peakRinseTemp,
    peakDryTemp,
  };
}
