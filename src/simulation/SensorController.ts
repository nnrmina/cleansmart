import {
  FaultType,
  MetalPart,
  ProcessMetrics,
  SensorId,
  SensorReading,
  SensorStatus,
  STATION_COORDS,
} from '../types/simulation';

const SENSOR_ZONE_HALF_WIDTH = 0.65;

export const MIN_WATER_LEVEL_CRITICAL = 20;
export const MIN_WATER_LEVEL_WARNING = 35;
export const OVERHEAT_CRITICAL_TEMP = 90;
export const OVERHEAT_WARNING_TEMP = 78;

function isPartInZone(parts: MetalPart[], zoneX: number, halfWidth = SENSOR_ZONE_HALF_WIDTH): boolean {
  return parts.some(
    (p) =>
      p.stage !== 'COMPLETED' &&
      p.stage !== 'FAILED' &&
      Math.abs(p.x - zoneX) <= halfWidth &&
      Math.abs(p.z) <= 0.35
  );
}

export function evaluateSensors(
  parts: MetalPart[],
  activePart: MetalPart | null,
  metrics: ProcessMetrics,
  faults: Record<FaultType, boolean>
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

  const waterStatus: SensorStatus =
    faults.lowWaterLevel || metrics.waterLevel < MIN_WATER_LEVEL_CRITICAL
      ? 'FAULT'
      : metrics.waterLevel < MIN_WATER_LEVEL_WARNING
        ? 'WARNING'
        : 'ACTIVE';

  const washTempStatus: SensorStatus = faults.tempSensorFailure
    ? 'FAULT'
    : metrics.washTemp > 65
      ? 'WARNING'
      : 'ACTIVE';

  const rinseTempStatus: SensorStatus = faults.tempSensorFailure
    ? 'FAULT'
    : metrics.rinseTemp > 45
      ? 'WARNING'
      : 'ACTIVE';

  const dryTempStatus: SensorStatus =
    faults.tempSensorFailure || faults.heaterOverheating || metrics.dryTemp >= OVERHEAT_CRITICAL_TEMP
      ? 'FAULT'
      : metrics.dryTemp >= OVERHEAT_WARNING_TEMP
        ? 'WARNING'
        : 'ACTIVE';

  const partPresenceStatus: SensorStatus = faults.missingComponent
    ? 'FAULT'
    : hasPresentPart
      ? 'ACTIVE'
      : 'INACTIVE';

  const eStopStatus: SensorStatus = faults.emergencyStop ? 'FAULT' : 'INACTIVE';

  return {
    partPresence: {
      id: 'partPresence',
      name: 'Detal Mövcudluq Sensoru',
      shortName: 'S01 Detal Girişi',
      station: 'INPUT',
      status: partPresenceStatus,
      value: hasPresentPart,
      position: [STATION_COORDS.SPAWN_X, 1.45, 0.78],
      description: 'Yükləmə zonasında metal detalın olub-olmadığını yoxlayan induktiv sensor.',
    },
    inputConveyor: {
      id: 'inputConveyor',
      name: 'Giriş Konveyer Sensoru',
      shortName: 'S02 Giriş Konveyeri',
      station: 'INPUT',
      status: atInput ? 'ACTIVE' : 'INACTIVE',
      value: atInput,
      position: [STATION_COORDS.INPUT_SENSOR_X, 1.45, 0.78],
      description: 'Detalın giriş konveyeri boyunca hərəkətini izləyən optik sensor.',
    },
    washEntry: {
      id: 'washEntry',
      name: 'Yuma Giriş Sensoru',
      shortName: 'S03 Yuma Giriş',
      station: 'WASHING',
      status: atWashEntry ? 'ACTIVE' : 'INACTIVE',
      value: atWashEntry,
      position: [STATION_COORDS.WASH_ENTRY_X, 1.5, 0.85],
      description: 'Yuma kamerasının giriş qapısındakı optik baryer.',
    },
    washExit: {
      id: 'washExit',
      name: 'Yuma Çıxış Sensoru',
      shortName: 'S04 Yuma Çıxış',
      station: 'WASHING',
      status: atWashExit ? 'ACTIVE' : 'INACTIVE',
      value: atWashExit,
      position: [STATION_COORDS.WASH_EXIT_X, 1.5, 0.85],
      description: 'Detalın Yuma kamerasından çıxışını təsdiqləyən optik sensor.',
    },
    rinseEntry: {
      id: 'rinseEntry',
      name: 'Yaxalama Giriş Sensoru',
      shortName: 'S05 Yaxalama Giriş',
      station: 'RINSING',
      status: atRinseEntry ? 'ACTIVE' : 'INACTIVE',
      value: atRinseEntry,
      position: [STATION_COORDS.RINSE_ENTRY_X, 1.5, 0.85],
      description: 'Yaxalama kamerasının girişində yerləşən optik sensor.',
    },
    rinseExit: {
      id: 'rinseExit',
      name: 'Yaxalama Çıxış Sensoru',
      shortName: 'S06 Yaxalama Çıxış',
      station: 'RINSING',
      status: atRinseExit ? 'ACTIVE' : 'INACTIVE',
      value: atRinseExit,
      position: [STATION_COORDS.RINSE_EXIT_X, 1.5, 0.85],
      description: 'Detalın Yaxalama kamerasından çıxışını izləyən sensor.',
    },
    dryEntry: {
      id: 'dryEntry',
      name: 'Qurutma Giriş Sensoru',
      shortName: 'S07 Qurutma Giriş',
      station: 'DRYING',
      status: atDryEntry ? 'ACTIVE' : 'INACTIVE',
      value: atDryEntry,
      position: [STATION_COORDS.DRY_ENTRY_X, 1.5, 0.85],
      description: 'İsti hava qurutma kamerasının girişindəki optik sensor.',
    },
    dryExit: {
      id: 'dryExit',
      name: 'Qurutma Çıxış Sensoru',
      shortName: 'S08 Qurutma Çıxış',
      station: 'DRYING',
      status: atDryExit ? 'ACTIVE' : 'INACTIVE',
      value: atDryExit,
      position: [STATION_COORDS.DRY_EXIT_X, 1.5, 0.85],
      description: 'Qurudulmuş detalın çıxışını qeyd edən optik sensor.',
    },
    waterLevel: {
      id: 'waterLevel',
      name: 'Su Səviyyəsi Sensoru',
      shortName: 'S09 Su Səviyyəsi',
      station: 'UTILITY',
      status: waterStatus,
      value: Number(metrics.waterLevel.toFixed(1)),
      unit: '%',
      position: [-5.15, 1.85, -2.05],
      description: 'Əsas su çənindəki su miqdarını (%) ölçən ultrasəs sensoru.',
    },
    washTemp: {
      id: 'washTemp',
      name: 'Yuma Temperatur Sensoru',
      shortName: 'S10 Yuma Temp.',
      station: 'WASHING',
      status: washTempStatus,
      value: faults.tempSensorFailure ? -99.9 : Number(metrics.washTemp.toFixed(1)),
      unit: '°C',
      position: [-3.3, 3.45, 0.9],
      description: 'Yuma kamerasındakı suyun temperaturunu (°C) ölçən PT100 sensoru.',
    },
    rinseTemp: {
      id: 'rinseTemp',
      name: 'Yaxalama Temperatur Sensoru',
      shortName: 'S11 Yaxalama Temp.',
      station: 'RINSING',
      status: rinseTempStatus,
      value: faults.tempSensorFailure ? -99.9 : Number(metrics.rinseTemp.toFixed(1)),
      unit: '°C',
      position: [1.2, 3.45, 0.9],
      description: 'Təmiz yaxalama suyunun temperaturunu (°C) ölçən sensor.',
    },
    dryTemp: {
      id: 'dryTemp',
      name: 'Qurutma Temperatur Sensoru',
      shortName: 'S12 Qurutma Temp.',
      station: 'DRYING',
      status: dryTempStatus,
      value: faults.tempSensorFailure ? -99.9 : Number(metrics.dryTemp.toFixed(1)),
      unit: '°C',
      position: [5.7, 3.45, 0.9],
      description: 'Qurutma kamerasında isti hava temperaturunu (°C) izləyən termocüt.',
    },
    emergencyStop: {
      id: 'emergencyStop',
      name: 'Təcili Dayanma Sensoru',
      shortName: 'S13 Təcili Dayanma',
      station: 'SAFETY',
      status: eStopStatus,
      value: faults.emergencyStop,
      position: [-8.6, 1.32, 2.34],
      description: 'Qırmızı Təcili Dayanma (E-Stop) düyməsinin təhlükəsizlik dövrəsi.',
    },
  };
}
