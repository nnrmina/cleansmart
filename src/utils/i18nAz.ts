import {
  FaultType,
  LogCategory,
  PartStage,
  SensorStatus,
  SystemState,
  WarningLightMode,
} from '../types/simulation';

export const STATE_LABELS_AZ: Record<SystemState, string> = {
  IDLE: 'GÖZLƏMƏDƏ',
  LOADING: 'YÜKLƏNMƏ',
  WASHING: 'YUMA',
  TRANSFER_TO_RINSE: 'YAXALAMAYA KEÇİD',
  RINSING: 'YAXALAMA',
  TRANSFER_TO_DRY: 'QURUTMAYA KEÇİD',
  DRYING: 'QURUTMA',
  UNLOADING: 'BOŞALTMADA',
  COMPLETED: 'TAMAMLANDI',
  PAUSED: 'FASİLƏ',
  ERROR: 'XƏTA',
  EMERGENCY_STOP: 'TƏCİLİ DAYANMA',
};

export const STAGE_DESCRIPTIONS_AZ: Record<SystemState, string> = {
  IDLE: 'Sistem hazırdır — Başlat düyməsini gözləyir',
  LOADING: 'Detal giriş konveyerindən Yuma kamerasına daşınır',
  WASHING: 'Mərhələ 1: Yüksək təzyiqli su ilə yuma',
  TRANSFER_TO_RINSE: 'Detal Yaxalama kamerasına ötürülür',
  RINSING: 'Mərhələ 2: Təmiz su ilə yaxalama',
  TRANSFER_TO_DRY: 'Detal Qurutma kamerasına ötürülür',
  DRYING: 'Mərhələ 3: İsti hava ilə qurutma',
  UNLOADING: 'Hazır detal çıxış konveyerinə çıxarılır',
  COMPLETED: 'Bütün partiya uğurla təmizləndi',
  PAUSED: 'Proses müvəqqəti saxlanılıb',
  ERROR: 'Təhlükəsizlik xətası aşkarlandı',
  EMERGENCY_STOP: 'Təcili dayanma aktivdir — bütün qurğular söndürülüb',
};

export const SENSOR_STATUS_AZ: Record<SensorStatus, string> = {
  ACTIVE: 'AKTİV',
  INACTIVE: 'PASSİV',
  WARNING: 'XƏBƏRDARLIQ',
  FAULT: 'XƏTA',
};

export const PART_STAGE_AZ: Record<PartStage, string> = {
  QUEUED: 'Növbədə',
  INPUT: 'Girişdə',
  WASHING: 'Yuyulur',
  TRANSFER_TO_RINSE: 'Yaxalamaya gedir',
  RINSING: 'Yaxalanır',
  TRANSFER_TO_DRY: 'Qurutmaya gedir',
  DRYING: 'Qurudulur',
  OUTPUT: 'Çıxışda',
  COMPLETED: 'Hazırdır',
  FAILED: 'Dayandırılıb',
};

export const PART_VARIANT_AZ: Record<'flange' | 'housing' | 'gear', string> = {
  flange: 'Metal Flanş',
  housing: 'Korpus Bloku',
  gear: 'Dişli Çarx',
};

export const WARNING_LIGHT_AZ: Record<WarningLightMode, string> = {
  OFF: 'SÖNÜLÜ',
  GREEN: 'YAŞIL (NORMAL)',
  YELLOW: 'SARI (DİQQƏT)',
  RED: 'QIRMIZI (XƏTA)',
};

export const LOG_CATEGORY_AZ: Record<LogCategory, string> = {
  INFO: 'MƏLUMAT',
  SUCCESS: 'UĞURLU',
  WARNING: 'XƏBƏRDARLIQ',
  ERROR: 'XƏTA',
};

export const FAULT_SHORT_HINT_AZ: Record<FaultType, string> = {
  lowWaterLevel: 'Çəndə su 20%-dən aşağı düşür, nasos dayanır',
  missingComponent: 'Konveyerdə detal yoxdur, başlama bloklanır',
  washingPumpFailure: 'Yuma nasosu dayanır, yuma prosesi kəsilir',
  rinsingValveFailure: 'Təmiz su klapanı açılmır, yaxalama dayanır',
  fanFailure: 'Ventilyator dayanır → qızdırıcı dərhal sönür',
  heaterOverheating: 'İstilik 90°C-ni keçir, qızdırıcı kəsilir',
  tempSensorFailure: 'Temperatur ölçümü itir, sistem qorunur',
  conveyorMotorFailure: 'Konveyer mühərriki dayanır, hərəkət kəsilir',
  emergencyStop: 'Bütün mexanizmlər dərhal təhlükəsiz dayanır',
};
