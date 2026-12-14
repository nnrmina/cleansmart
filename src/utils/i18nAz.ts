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
  TRANSFER_TO_RINSE: 'KEÇİD → DURULAMA',
  RINSING: 'DURULAMA',
  TRANSFER_TO_DRY: 'KEÇİD → QURUTMA',
  DRYING: 'QURUTMA',
  UNLOADING: 'ÇIXIŞ',
  COMPLETED: 'TAMAMLANDI',
  PAUSED: 'FASİLƏ',
  ERROR: 'XƏTA',
  EMERGENCY_STOP: 'TƏCİLİ DAYANMA',
};

export const STAGE_DESCRIPTIONS_AZ: Record<SystemState, string> = {
  IDLE: 'Gözləmə — Dövrə başlamağa hazırdır',
  LOADING: 'M-001 konveyeri detalı Yuma kamerasına daşıyır',
  WASHING: 'Mərhələ 1: Yuma (P-101 nasosu aktivdir)',
  TRANSFER_TO_RINSE: 'Detal Yumadan Durulamaya ötürülür',
  RINSING: 'Mərhələ 2: Durulama (SV-201 klapanı açıqdır)',
  TRANSFER_TO_DRY: 'Detal Durulamadan Qurutmaya ötürülür',
  DRYING: 'Mərhələ 3: Qurutma (FN-301 və HT-301 aktivdir)',
  UNLOADING: 'Detal QC-401 lazer skaneri ilə çıxışa yönəldilir',
  COMPLETED: 'Partiya istehsal dövrü tamamlandı',
  PAUSED: 'Proses dayandırılıb — mexanizmlər təhlükəsiz söndürülüb',
  ERROR: 'Təhlükəsizlik kilidi aktivdir — təsdiq və sıfırlama tələb olunur',
  EMERGENCY_STOP: 'E-STOP dövrəsi açıqdır — bütün mexanizmlər kilidlənib',
};

export const SENSOR_STATUS_AZ: Record<SensorStatus, string> = {
  ACTIVE: 'AKTİV',
  INACTIVE: 'PASSİV',
  WARNING: 'XƏBƏRDARLIQ',
  FAULT: 'XƏTA',
};

export const PART_STAGE_AZ: Record<PartStage, string> = {
  QUEUED: 'NÖVBƏDƏ',
  INPUT: 'GİRİŞ',
  WASHING: 'YUMA',
  TRANSFER_TO_RINSE: 'KEÇİD',
  RINSING: 'DURULAMA',
  TRANSFER_TO_DRY: 'KEÇİD',
  DRYING: 'QURUTMA',
  OUTPUT: 'ÇIXIŞ',
  COMPLETED: 'TAMAMLANDI',
  FAILED: 'XƏTALI',
};

export const PART_VARIANT_AZ: Record<'flange' | 'housing' | 'gear', string> = {
  flange: 'CNC Metal Flanes',
  housing: 'Ərintili Korpus Bloku',
  gear: 'Dişli Çarx',
};

export const WARNING_LIGHT_AZ: Record<WarningLightMode, string> = {
  OFF: 'SÖNÜLÜ',
  GREEN: 'YAŞIL',
  YELLOW: 'SARI',
  RED: 'QIRMIZI',
};

export const LOG_CATEGORY_AZ: Record<LogCategory, string> = {
  INFO: 'MƏLUMAT',
  SUCCESS: 'UĞURLU',
  WARNING: 'XƏBƏRDARLIQ',
  ERROR: 'XƏTA',
};

export const FAULT_SHORT_HINT_AZ: Record<FaultType, string> = {
  lowWaterLevel: 'TK-101 < 20% — quru işləmə qoruması',
  missingComponent: 'S01 açıqdır — yüklənmə bloklanıb',
  washingPumpFailure: 'P-101 artıq yüklənmə / təzyiq düşməsi',
  rinsingValveFailure: 'SV-201 sarğı / axın nasazlığı',
  fanFailure: 'FN-301 dayanması — HT-301 kəsilməsi',
  heaterOverheating: 'HT-301 > 90 °C termal kəsilmə',
  tempSensorFailure: 'S10–S12 RTD siqnal xətası',
  conveyorMotorFailure: 'M-001 VFD sürücü xətası',
  emergencyStop: 'S13 sərt E-Stop kəsilməsi',
};
