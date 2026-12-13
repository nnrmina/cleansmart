import { MetalPart, STATION_COORDS, SystemState } from '../types/simulation';

const PART_VARIANTS: Array<MetalPart['variant']> = ['flange', 'housing', 'gear'];

export function createBatchParts(count: number, startSerial = 1): MetalPart[] {
  const parts: MetalPart[] = [];
  for (let i = 0; i < count; i++) {
    const num = startSerial + i;
    const serial = `PRT-${String(num).padStart(3, '0')}`;
    // Queue parts visibly along the input staging area behind spawn
    const queuedX = i === 0 ? STATION_COORDS.SPAWN_X : STATION_COORDS.SPAWN_X - 0.85 * Math.min(i, 2);
    const queuedZ = i === 0 ? 0 : (i % 2 === 1 ? -0.45 : 0.45);
    parts.push({
      id: `part-${num}-${Date.now()}-${i}`,
      serialNumber: serial,
      x: queuedX,
      y: STATION_COORDS.BELT_TOP_Y,
      z: i === 0 ? 0 : queuedZ,
      stage: 'QUEUED',
      cleanliness: 12,
      wetness: 0,
      temperature: 22,
      variant: PART_VARIANTS[(num - 1) % PART_VARIANTS.length],
    });
  }
  return parts;
}

export function getTargetXForState(state: SystemState): number | null {
  switch (state) {
    case 'LOADING':
      return STATION_COORDS.WASH_CENTER_X;
    case 'TRANSFER_TO_RINSE':
      return STATION_COORDS.RINSE_CENTER_X;
    case 'TRANSFER_TO_DRY':
      return STATION_COORDS.DRY_CENTER_X;
    case 'UNLOADING':
      return STATION_COORDS.UNLOAD_X;
    default:
      return null;
  }
}

export interface ConveyorStepResult {
  reachedTarget: boolean;
  newX: number;
  deltaX: number;
  beltDelta: number;
  rollerAngleDelta: number;
}

export function stepConveyorMotion(
  partX: number,
  state: SystemState,
  conveyorSpeed: number,
  motorRunning: boolean,
  dt: number
): ConveyorStepResult {
  const targetX = getTargetXForState(state);
  if (!motorRunning || targetX === null) {
    return {
      reachedTarget: false,
      newX: partX,
      deltaX: 0,
      beltDelta: 0,
      rollerAngleDelta: 0,
    };
  }

  const maxMove = Math.max(0.1, conveyorSpeed) * dt;
  const remaining = targetX - partX;

  if (remaining <= maxMove) {
    const deltaX = Math.max(0, remaining);
    return {
      reachedTarget: true,
      newX: targetX,
      deltaX,
      beltDelta: deltaX,
      rollerAngleDelta: deltaX / 0.12, // roller radius ~0.12m
    };
  }

  return {
    reachedTarget: false,
    newX: partX + maxMove,
    deltaX: maxMove,
    beltDelta: maxMove,
    rollerAngleDelta: maxMove / 0.12,
  };
}
