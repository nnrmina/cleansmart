import {
  FaultType,
  MetalPart,
  ProcessMetrics,
  SensorHealthMode,
  SensorId,
  SensorReading,
  SensorStatus,
  STATION_COORDS,
  SystemState,
} from '../types/simulation';

const SENSOR_ZONE_HALF_WIDTH = 0.65;
const SIGNAL_DELAY_SECONDS = 3.0;

export const MIN_WATER_LEVEL_CRITICAL = 20;
export const MIN_WATER_LEVEL_WARNING = 35;
export const OVERHEAT_CRITICAL_TEMP = 90;
export const OVERHEAT_WARNING_TEMP = 78;

export const ALL_SENSOR_IDS: SensorId[] = [
  'partPresence',
  'inputConveyor',
  'washEntry',
  'washExit',
  'rinseEntry',
  'rinseExit',
  'dryEntry',
  'dryExit',
  'waterLevel',
  'washTemp',
  'rinseTemp',
  'dryTemp',
  'emergencyStop',
];

export interface SensorDiagnosticRuntime {
  healthModes: Record<SensorId, SensorHealthMode>;
  stuckValues: Partial<Record<SensorId, number | boolean>>;
  lastUpdateTimes: Record<SensorId, number>;
  delayBuffers: Record<SensorId, Array<{ simTime: number; value: number | boolean }>>;
}

export function createInitialSensorHealth(): Record<SensorId, SensorHealthMode> {
  return {
    partPresence: 'NORMAL',
    inputConveyor: 'NORMAL',
    washEntry: 'NORMAL',
    washExit: 'NORMAL',
    rinseEntry: 'NORMAL',
    rinseExit: 'NORMAL',
    dryEntry: 'NORMAL',
    dryExit: 'NORMAL',
    waterLevel: 'NORMAL',
    washTemp: 'NORMAL',
    rinseTemp: 'NORMAL',
    dryTemp: 'NORMAL',
    emergencyStop: 'NORMAL',
  };
}

export function createSensorDiagnosticRuntime(): SensorDiagnosticRuntime {
  const lastUpdateTimes = {} as Record<SensorId, number>;
  const delayBuffers = {} as Record<SensorId, Array<{ simTime: number; value: number | boolean }>>;
  for (const id of ALL_SENSOR_IDS) {
    lastUpdateTimes[id] = 0;
    delayBuffers[id] = [];
  }
  return {
    healthModes: createInitialSensorHealth(),
    stuckValues: {},
    lastUpdateTimes,
    delayBuffers,
  };
}

function isPartInZone(parts: MetalPart[], zoneX: number, halfWidth = SENSOR_ZONE_HALF_WIDTH): boolean {
  return parts.some(
    (p) =>
      p.stage !== 'COMPLETED' &&
      p.stage !== 'FAILED' &&
      Math.abs(p.x - zoneX) <= halfWidth &&
      Math.abs(p.z) <= 0.35
  );
}

function applyDiagnostics(
  id: SensorId,
  rawValue: number | boolean,
  baseStatus: SensorStatus,
  simTime: number,
  runtime?: SensorDiagnosticRuntime
): {
  value: number | boolean | null;
  status: SensorStatus;
  health: SensorHealthMode;
  lastUpdateSimTime: number;
  diagnosticMessage: string;
} {
  if (!runtime) {
    return {
      value: rawValue,
      status: baseStatus,
      health: 'NORMAL',
      lastUpdateSimTime: simTime,
      diagnosticMessage: 'Normal işləmə',
    };
  }

  const health = runtime.healthModes[id] ?? 'NORMAL';

  if (health === 'NORMAL') {
    runtime.lastUpdateTimes[id] = simTime;
    return {
      value: rawValue,
      status: baseStatus,
      health: 'NORMAL',
      lastUpdateSimTime: simTime,
      diagnosticMessage: 'Normal siqnal — gecikməsiz yenilənir',
    };
  }

  if (health === 'SIGNAL_LOSS') {
    return {
      value: null,
      status: 'FAULT',
      health: 'SIGNAL_LOSS',
      lastUpdateSimTime: runtime.lastUpdateTimes[id],
      diagnosticMessage: 'Siqnal itkisi (Open-Circuit) — ölçüm əldə olunmur',
    };
  }

  if (health === 'STUCK_SIGNAL') {
    if (runtime.stuckValues[id] === undefined) {
      runtime.stuckValues[id] = rawValue;
    }
    return {
      value: runtime.stuckValues[id] as number | boolean,
      status: 'FAULT',
      health: 'STUCK_SIGNAL',
      lastUpdateSimTime: runtime.lastUpdateTimes[id],
      diagnosticMessage: 'Donmuş siqnal — sensor göstəricisi dəyişmir',
    };
  }

  if (health === 'OUT_OF_RANGE') {
    const oorValue =
      typeof rawValue === 'number'
        ? id === 'waterLevel'
          ? 185.0
          : 999.9
        : true;
    runtime.lastUpdateTimes[id] = simTime;
    return {
      value: oorValue,
      status: 'FAULT',
      health: 'OUT_OF_RANGE',
      lastUpdateSimTime: simTime,
      diagnosticMessage: 'Həddən kənar ölçüm — fiziki diapazondan kənar',
    };
  }

  // DELAYED_SIGNAL
  const buf = runtime.delayBuffers[id];
  const lastSample = buf[buf.length - 1];
  if (!lastSample || simTime - lastSample.simTime >= 0.2) {
    buf.push({ simTime, value: rawValue });
    if (buf.length > 40) buf.shift();
  }
  const delayed =
    buf.find((sample) => simTime - sample.simTime >= SIGNAL_DELAY_SECONDS) ?? buf[0];
  const reportedValue = delayed ? delayed.value : rawValue;
  const reportedTime = delayed ? delayed.simTime : runtime.lastUpdateTimes[id];
  runtime.lastUpdateTimes[id] = reportedTime;

  return {
    value: reportedValue,
    status: baseStatus === 'FAULT' ? 'FAULT' : 'WARNING',
    health: 'DELAYED_SIGNAL',
    lastUpdateSimTime: reportedTime,
    diagnosticMessage: `Gecikmiş siqnal (~${SIGNAL_DELAY_SECONDS.toFixed(0)}s gecikmə)`,
  };
}

export function evaluateSensors(
  parts: MetalPart[],
  activePart: MetalPart | null,
  metrics: ProcessMetrics,
  faults: Record<FaultType, boolean>,
  simTime = 0,
  runtime?: SensorDiagnosticRuntime
): Record<SensorId, SensorReading> {
  const hasPresentPart =
    !faults.missingComponent &&
    (isPartInZone(parts, STATION_COORDS.SPAWN_X, 0.75) ||
      (activePart !== null && activePart.x <= STATION_COORDS.INPUT_SENSOR_X));

  const atInput = !faults.missingComponent && isPartInZone(parts, STATION_COORDS.INPUT_SENSOR_X);
  const atWashEntry = isPartInZone(parts, STATION_COORDS.WASH_ENTRY_X);
  const atWashExit = isPartInZone(parts, STATION_COORDS.WASH_EXIT_X);
  const atRinseEntry = isPartInZone(parts, STATION_COORDS.RINSE_ENTRY_X);
  const atRinseExit = isPartInZone(parts, STATION_COORDS.RINSE_EXIT_X);
  const atDryEntry = isPartInZone(parts, STATION_COORDS.DRY_ENTRY_X);
  const atDryExit = isPartInZone(parts, STATION_COORDS.DRY_EXIT_X);

  const waterBaseStatus: SensorStatus =
    faults.lowWaterLevel || metrics.waterLevel < MIN_WATER_LEVEL_CRITICAL
      ? 'FAULT'
      : metrics.waterLevel < MIN_WATER_LEVEL_WARNING
        ? 'WARNING'
        : 'ACTIVE';

  const washTempBaseStatus: SensorStatus = faults.tempSensorFailure
    ? 'FAULT'
    : metrics.washTemp > 65
      ? 'WARNING'
      : 'ACTIVE';

  const rinseTempBaseStatus: SensorStatus = faults.tempSensorFailure
    ? 'FAULT'
    : metrics.rinseTemp > 45
      ? 'WARNING'
      : 'ACTIVE';

  const dryTempBaseStatus: SensorStatus =
    faults.tempSensorFailure || faults.heaterOverheating || metrics.dryTemp >= OVERHEAT_CRITICAL_TEMP
      ? 'FAULT'
      : metrics.dryTemp >= OVERHEAT_WARNING_TEMP
        ? 'WARNING'
        : 'ACTIVE';

  const partPresenceBaseStatus: SensorStatus = faults.missingComponent
    ? 'FAULT'
    : hasPresentPart
      ? 'ACTIVE'
      : 'INACTIVE';

  const eStopBaseStatus: SensorStatus = faults.emergencyStop ? 'FAULT' : 'INACTIVE';

  const makeReading = (
    id: SensorId,
    name: string,
    shortName: string,
    station: SensorReading['station'],
    rawValue: number | boolean,
    baseStatus: SensorStatus,
    position: [number, number, number],
    description: string,
    unit?: string
  ): SensorReading => {
    const diag = applyDiagnostics(id, rawValue, baseStatus, simTime, runtime);
    return {
      id,
      name,
      shortName,
      station,
      rawValue,
      value: diag.value,
      status: diag.status,
      unit,
      position,
      description,
      health: diag.health,
      lastUpdateSimTime: diag.lastUpdateSimTime,
      diagnosticMessage: diag.diagnosticMessage,
    };
  };

  return {
    partPresence: makeReading(
      'partPresence',
      'Detal Mövcudluq Sensoru',
      'S01 Detal Girişi',
      'INPUT',
      hasPresentPart,
      partPresenceBaseStatus,
      [STATION_COORDS.SPAWN_X, 1.45, 0.78],
      'Yükləmə zonasında metal detalın olub-olmadığını yoxlayan induktiv sensor.'
    ),
    inputConveyor: makeReading(
      'inputConveyor',
      'Giriş Konveyer Sensoru',
      'S02 Giriş Konveyeri',
      'INPUT',
      atInput,
      atInput ? 'ACTIVE' : 'INACTIVE',
      [STATION_COORDS.INPUT_SENSOR_X, 1.45, 0.78],
      'Detalın giriş konveyeri boyunca hərəkətini izləyən optik sensor.'
    ),
    washEntry: makeReading(
      'washEntry',
      'Yuma Giriş Sensoru',
      'S03 Yuma Giriş',
      'WASHING',
      atWashEntry,
      atWashEntry ? 'ACTIVE' : 'INACTIVE',
      [STATION_COORDS.WASH_ENTRY_X, 1.5, 0.85],
      'Yuma kamerasının giriş qapısındakı optik baryer.'
    ),
    washExit: makeReading(
      'washExit',
      'Yuma Çıxış Sensoru',
      'S04 Yuma Çıxış',
      'WASHING',
      atWashExit,
      atWashExit ? 'ACTIVE' : 'INACTIVE',
      [STATION_COORDS.WASH_EXIT_X, 1.5, 0.85],
      'Detalın Yuma kamerasından çıxışını təsdiqləyən optik sensor.'
    ),
    rinseEntry: makeReading(
      'rinseEntry',
      'Yaxalama Giriş Sensoru',
      'S05 Yaxalama Giriş',
      'RINSING',
      atRinseEntry,
      atRinseEntry ? 'ACTIVE' : 'INACTIVE',
      [STATION_COORDS.RINSE_ENTRY_X, 1.5, 0.85],
      'Yaxalama kamerasının girişində yerləşən optik sensor.'
    ),
    rinseExit: makeReading(
      'rinseExit',
      'Yaxalama Çıxış Sensoru',
      'S06 Yaxalama Çıxış',
      'RINSING',
      atRinseExit,
      atRinseExit ? 'ACTIVE' : 'INACTIVE',
      [STATION_COORDS.RINSE_EXIT_X, 1.5, 0.85],
      'Detalın Yaxalama kamerasından çıxışını izləyən sensor.'
    ),
    dryEntry: makeReading(
      'dryEntry',
      'Qurutma Giriş Sensoru',
      'S07 Qurutma Giriş',
      'DRYING',
      atDryEntry,
      atDryEntry ? 'ACTIVE' : 'INACTIVE',
      [STATION_COORDS.DRY_ENTRY_X, 1.5, 0.85],
      'İsti hava qurutma kamerasının girişindəki optik sensor.'
    ),
    dryExit: makeReading(
      'dryExit',
      'Qurutma Çıxış Sensoru',
      'S08 Qurutma Çıxış',
      'DRYING',
      atDryExit,
      atDryExit ? 'ACTIVE' : 'INACTIVE',
      [STATION_COORDS.DRY_EXIT_X, 1.5, 0.85],
      'Qurudulmuş detalın çıxışını qeyd edən optik sensor.'
    ),
    waterLevel: makeReading(
      'waterLevel',
      'Su Səviyyəsi Sensoru',
      'S09 Su Səviyyəsi',
      'UTILITY',
      Number(metrics.waterLevel.toFixed(1)),
      waterBaseStatus,
      [-5.15, 1.85, -2.05],
      'Əsas su çənindəki su miqdarını (%) ölçən ultrasəs sensoru.',
      '%'
    ),
    washTemp: makeReading(
      'washTemp',
      'Yuma Temperatur Sensoru',
      'S10 Yuma Temp.',
      'WASHING',
      faults.tempSensorFailure ? -99.9 : Number(metrics.washTemp.toFixed(1)),
      washTempBaseStatus,
      [-3.3, 3.45, 0.9],
      'Yuma kamerasındakı suyun temperaturunu (°C) ölçən PT100 sensoru.',
      '°C'
    ),
    rinseTemp: makeReading(
      'rinseTemp',
      'Yaxalama Temperatur Sensoru',
      'S11 Yaxalama Temp.',
      'RINSING',
      faults.tempSensorFailure ? -99.9 : Number(metrics.rinseTemp.toFixed(1)),
      rinseTempBaseStatus,
      [1.2, 3.45, 0.9],
      'Təmiz yaxalama suyunun temperaturunu (°C) ölçən sensor.',
      '°C'
    ),
    dryTemp: makeReading(
      'dryTemp',
      'Qurutma Temperatur Sensoru',
      'S12 Qurutma Temp.',
      'DRYING',
      faults.tempSensorFailure ? -99.9 : Number(metrics.dryTemp.toFixed(1)),
      dryTempBaseStatus,
      [5.7, 3.45, 0.9],
      'Qurutma kamerasında isti hava temperaturunu (°C) izləyən termocüt.',
      '°C'
    ),
    emergencyStop: makeReading(
      'emergencyStop',
      'Təcili Dayanma Sensoru',
      'S13 Təcili Dayanma',
      'SAFETY',
      faults.emergencyStop,
      eStopBaseStatus,
      [-8.6, 1.32, 2.34],
      'Qırmızı Təcili Dayanma (E-Stop) düyməsinin təhlükəsizlik dövrəsi.'
    ),
  };
}

export function isSensorFaultMode(mode: SensorHealthMode): boolean {
  return mode === 'SIGNAL_LOSS' || mode === 'OUT_OF_RANGE' || mode === 'STUCK_SIGNAL';
}

/**
 * Evaluates whether a degraded/failed sensor diagnostic requires tripping safety logic.
 */
export function detectSensorDiagnosticTrip(
  state: SystemState,
  healthModes: Record<SensorId, SensorHealthMode>
): { sensorId: SensorId; mode: SensorHealthMode; mappedFault: FaultType } | null {
  if (healthModes.emergencyStop === 'SIGNAL_LOSS' || healthModes.emergencyStop === 'OUT_OF_RANGE') {
    return {
      sensorId: 'emergencyStop',
      mode: healthModes.emergencyStop,
      mappedFault: 'emergencyStop',
    };
  }

  if (
    isSensorFaultMode(healthModes.waterLevel) &&
    (state === 'WASHING' || state === 'RINSING')
  ) {
    return {
      sensorId: 'waterLevel',
      mode: healthModes.waterLevel,
      mappedFault: 'lowWaterLevel',
    };
  }

  if (isSensorFaultMode(healthModes.washTemp) && state === 'WASHING') {
    return {
      sensorId: 'washTemp',
      mode: healthModes.washTemp,
      mappedFault: 'tempSensorFailure',
    };
  }

  if (isSensorFaultMode(healthModes.rinseTemp) && state === 'RINSING') {
    return {
      sensorId: 'rinseTemp',
      mode: healthModes.rinseTemp,
      mappedFault: 'tempSensorFailure',
    };
  }

  if (isSensorFaultMode(healthModes.dryTemp) && state === 'DRYING') {
    return {
      sensorId: 'dryTemp',
      mode: healthModes.dryTemp,
      mappedFault: 'tempSensorFailure',
    };
  }

  if (
    (healthModes.partPresence === 'SIGNAL_LOSS' || healthModes.partPresence === 'OUT_OF_RANGE') &&
    state === 'LOADING'
  ) {
    return {
      sensorId: 'partPresence',
      mode: healthModes.partPresence,
      mappedFault: 'missingComponent',
    };
  }

  return null;
}
