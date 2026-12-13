import { FaultRecord, FaultType, ProcessMetrics, SystemState } from '../types/simulation';
import { MIN_WATER_LEVEL_CRITICAL, OVERHEAT_CRITICAL_TEMP } from './SensorController';
import { isTransportState } from './StateMachine';

export const FAULT_CATALOG: Record<
  FaultType,
  {
    label: string;
    affectedComponent: string;
    severity: 'WARNING' | 'CRITICAL';
    message: string;
  }
> = {
  lowWaterLevel: {
    label: 'Aşağı Su Səviyyəsi',
    affectedComponent: 'Əsas Su Çəni (TK-101)',
    severity: 'CRITICAL',
    message: 'Su səviyyəsi minimum həddən (<20%) aşağı düşdü. Nasosun quru işləmə qoruması aktivləşdi.',
  },
  missingComponent: {
    label: 'Detal Aşkarlanmadı',
    affectedComponent: 'Giriş Detal Sensoru (S01)',
    severity: 'WARNING',
    message: 'Yükləmə zonasında metal detal tapılmadı. Dövrün başlanması bloklandı.',
  },
  washingPumpFailure: {
    label: 'Yuma Nasosu Nasazlığı',
    affectedComponent: 'Yüksək Təzyiqli Yuma Nasosu (P-101)',
    severity: 'CRITICAL',
    message: 'Yuma nasosunda təzyiq itkisi / yüklənmə aşkarlandı. Yuma mərhələsi dayandırıldı.',
  },
  rinsingValveFailure: {
    label: 'Yaxalama Klapanı Nasazlığı',
    affectedComponent: 'Təmiz Su Solenoid Klapanı (SV-201)',
    severity: 'CRITICAL',
    message: 'Yaxalama klapanı açılmadı və ya axın təsdiqlənmədi.',
  },
  fanFailure: {
    label: 'Qurutma Fanı Nasazlığı',
    affectedComponent: 'Sənaye Qurutma Ventilyatoru (FN-301)',
    severity: 'CRITICAL',
    message: 'Ventilyator dayandı. Təhlükəsizlik kilidi qızdırıcı elementləri dərhal söndürdü.',
  },
  heaterOverheating: {
    label: 'Qızdırıcı Həddən Artıq Qızdı',
    affectedComponent: 'Qurutma Qızdırıcı Bloku (HT-301)',
    severity: 'CRITICAL',
    message: 'Qurutma kamerasında temperatur 90°C həddini keçdi. Termal qoruma işə düşdü.',
  },
  tempSensorFailure: {
    label: 'Temperatur Sensoru Xətası',
    affectedComponent: 'Kamera Temperatur Sensorları (S10–S12)',
    severity: 'CRITICAL',
    message: 'Temperatur siqnalı kəsildi. Təhlükəsizlik üçün proses dayandırıldı.',
  },
  conveyorMotorFailure: {
    label: 'Konveyer Mühərriki Xətası',
    affectedComponent: 'Konveyer Mühərriki (M-001)',
    severity: 'CRITICAL',
    message: 'Konveyer ötürücüsündə dayanma aşkarlandı. Xəttin hərəkəti dayandırıldı.',
  },
  emergencyStop: {
    label: 'Təcili Dayanma Aktivdir',
    affectedComponent: 'Təcili Dayanma Dövrəsi (S13)',
    severity: 'CRITICAL',
    message: 'Təcili dayanma düyməsi basıldı. Bütün mexanizmlər dərhal söndürüldü.',
  },
};

export function createInitialFaultFlags(): Record<FaultType, boolean> {
  return {
    lowWaterLevel: false,
    missingComponent: false,
    washingPumpFailure: false,
    rinsingValveFailure: false,
    fanFailure: false,
    heaterOverheating: false,
    tempSensorFailure: false,
    conveyorMotorFailure: false,
    emergencyStop: false,
  };
}

export function createFaultRecord(type: FaultType, simTime: number): FaultRecord {
  const info = FAULT_CATALOG[type];
  return {
    id: `fault-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    label: info.label,
    affectedComponent: info.affectedComponent,
    severity: info.severity,
    timestamp: simTime,
    acknowledged: false,
    active: true,
    message: info.message,
  };
}

/**
 * Checks whether any currently active fault requires halting or blocking the current state.
 */
export function detectBlockingFault(
  state: SystemState,
  faults: Record<FaultType, boolean>,
  metrics: ProcessMetrics
): FaultType | null {
  if (faults.emergencyStop) return 'emergencyStop';

  if (faults.tempSensorFailure && (state === 'WASHING' || state === 'RINSING' || state === 'DRYING')) {
    return 'tempSensorFailure';
  }

  if (
    (faults.lowWaterLevel || metrics.waterLevel < MIN_WATER_LEVEL_CRITICAL) &&
    (state === 'WASHING' || state === 'RINSING')
  ) {
    return 'lowWaterLevel';
  }

  if (faults.washingPumpFailure && state === 'WASHING') {
    return 'washingPumpFailure';
  }

  if (faults.rinsingValveFailure && state === 'RINSING') {
    return 'rinsingValveFailure';
  }

  if (faults.fanFailure && state === 'DRYING') {
    return 'fanFailure';
  }

  if ((faults.heaterOverheating || metrics.dryTemp >= OVERHEAT_CRITICAL_TEMP) && state === 'DRYING') {
    return 'heaterOverheating';
  }

  if (faults.conveyorMotorFailure && isTransportState(state)) {
    return 'conveyorMotorFailure';
  }

  if (faults.missingComponent && state === 'LOADING') {
    return 'missingComponent';
  }

  return null;
}
