import {
  ActuatorState,
  EquipmentMaintenanceRecord,
  FaultType,
  MaintenanceEquipmentId,
  MaintenanceRecommendation,
} from '../types/simulation';

export const MAINTENANCE_EQUIPMENT_IDS: MaintenanceEquipmentId[] = [
  'washingPump',
  'rinsingValve',
  'conveyorMotor',
  'dryingFan',
  'heatingElement',
];

function computeRecommendation(
  totalHours: number,
  lastMaintHours: number,
  intervalHours: number,
  faultCount: number
): MaintenanceRecommendation {
  const hoursSince = totalHours - lastMaintHours;
  const remaining = intervalHours - hoursSince;
  if (remaining <= 0 || faultCount >= 3) return 'SERVICE_REQUIRED';
  if (remaining <= intervalHours * 0.15 || faultCount >= 2) return 'DUE_SOON';
  return 'OK';
}

export function createInitialMaintenanceRecords(
  persisted?: Partial<Record<MaintenanceEquipmentId, Partial<EquipmentMaintenanceRecord>>> | null
): Record<MaintenanceEquipmentId, EquipmentMaintenanceRecord> {
  const today = new Date().toISOString().slice(0, 10);

  const defaults: Record<MaintenanceEquipmentId, EquipmentMaintenanceRecord> = {
    washingPump: {
      id: 'washingPump',
      name: 'Yuma Nasosu',
      code: 'P-101',
      operatingSeconds: 0,
      baselineHours: 142.5,
      serviceIntervalHours: 500,
      activationCount: 0,
      faultCount: 0,
      lastMaintenanceDate: today,
      lastMaintenanceHours: 0,
      recommendation: 'OK',
      isActiveNow: false,
      hasActiveFaultNow: false,
    },
    rinsingValve: {
      id: 'rinsingValve',
      name: 'Yaxalama Klapanı',
      code: 'SV-201',
      operatingSeconds: 0,
      baselineHours: 98.0,
      serviceIntervalHours: 800,
      activationCount: 0,
      faultCount: 0,
      lastMaintenanceDate: today,
      lastMaintenanceHours: 0,
      recommendation: 'OK',
      isActiveNow: false,
      hasActiveFaultNow: false,
    },
    conveyorMotor: {
      id: 'conveyorMotor',
      name: 'Konveyer Mühərriki',
      code: 'M-001',
      operatingSeconds: 0,
      baselineHours: 310.0,
      serviceIntervalHours: 1000,
      activationCount: 0,
      faultCount: 0,
      lastMaintenanceDate: today,
      lastMaintenanceHours: 0,
      recommendation: 'OK',
      isActiveNow: false,
      hasActiveFaultNow: false,
    },
    dryingFan: {
      id: 'dryingFan',
      name: 'Qurutma Ventilyatoru',
      code: 'FN-301',
      operatingSeconds: 0,
      baselineHours: 215.0,
      serviceIntervalHours: 600,
      activationCount: 0,
      faultCount: 0,
      lastMaintenanceDate: today,
      lastMaintenanceHours: 0,
      recommendation: 'OK',
      isActiveNow: false,
      hasActiveFaultNow: false,
    },
    heatingElement: {
      id: 'heatingElement',
      name: 'Qızdırıcı Element Bloku',
      code: 'HT-301',
      operatingSeconds: 0,
      baselineHours: 355.0,
      serviceIntervalHours: 400,
      activationCount: 0,
      faultCount: 0,
      lastMaintenanceDate: today,
      lastMaintenanceHours: 0,
      recommendation: 'DUE_SOON',
      isActiveNow: false,
      hasActiveFaultNow: false,
    },
  };

  if (persisted) {
    for (const id of MAINTENANCE_EQUIPMENT_IDS) {
      const saved = persisted[id];
      if (saved) {
        defaults[id] = {
          ...defaults[id],
          operatingSeconds: typeof saved.operatingSeconds === 'number' ? saved.operatingSeconds : 0,
          activationCount: typeof saved.activationCount === 'number' ? saved.activationCount : 0,
          faultCount: typeof saved.faultCount === 'number' ? saved.faultCount : 0,
          lastMaintenanceDate:
            typeof saved.lastMaintenanceDate === 'string' ? saved.lastMaintenanceDate : today,
          lastMaintenanceHours:
            typeof saved.lastMaintenanceHours === 'number' ? saved.lastMaintenanceHours : 0,
        };
      }
      const rec = defaults[id];
      const totalH = rec.baselineHours + rec.operatingSeconds / 3600;
      rec.recommendation = computeRecommendation(
        totalH,
        rec.lastMaintenanceHours,
        rec.serviceIntervalHours,
        rec.faultCount
      );
    }
  }

  return defaults;
}

export function stepMaintenanceRecords(
  records: Record<MaintenanceEquipmentId, EquipmentMaintenanceRecord>,
  prevActuators: ActuatorState,
  actuators: ActuatorState,
  faults: Record<FaultType, boolean>,
  dt: number
): void {
  const faultMap: Record<MaintenanceEquipmentId, boolean> = {
    washingPump: faults.washingPumpFailure,
    rinsingValve: faults.rinsingValveFailure,
    conveyorMotor: faults.conveyorMotorFailure,
    dryingFan: faults.fanFailure,
    heatingElement: faults.heaterOverheating,
  };

  for (const id of MAINTENANCE_EQUIPMENT_IDS) {
    const rec = records[id];
    const activeNow = actuators[id];
    const wasActive = prevActuators[id];

    rec.isActiveNow = activeNow;
    rec.hasActiveFaultNow = faultMap[id];

    if (activeNow) {
      rec.operatingSeconds += dt;
    }
    if (activeNow && !wasActive) {
      rec.activationCount += 1;
    }

    const totalHours = rec.baselineHours + rec.operatingSeconds / 3600;
    rec.recommendation = computeRecommendation(
      totalHours,
      rec.lastMaintenanceHours,
      rec.serviceIntervalHours,
      rec.faultCount
    );
  }
}

export function incrementMaintenanceFault(
  records: Record<MaintenanceEquipmentId, EquipmentMaintenanceRecord>,
  faultType: FaultType
): void {
  const map: Partial<Record<FaultType, MaintenanceEquipmentId>> = {
    washingPumpFailure: 'washingPump',
    rinsingValveFailure: 'rinsingValve',
    conveyorMotorFailure: 'conveyorMotor',
    fanFailure: 'dryingFan',
    heaterOverheating: 'heatingElement',
  };
  const target = map[faultType];
  if (!target) return;
  const rec = records[target];
  rec.faultCount += 1;
  const totalHours = rec.baselineHours + rec.operatingSeconds / 3600;
  rec.recommendation = computeRecommendation(
    totalHours,
    rec.lastMaintenanceHours,
    rec.serviceIntervalHours,
    rec.faultCount
  );
}

export function markEquipmentMaintained(
  records: Record<MaintenanceEquipmentId, EquipmentMaintenanceRecord>,
  id: MaintenanceEquipmentId
): void {
  const rec = records[id];
  const totalHours = rec.baselineHours + rec.operatingSeconds / 3600;
  rec.lastMaintenanceHours = Number(totalHours.toFixed(4));
  rec.lastMaintenanceDate = new Date().toISOString().slice(0, 10);
  rec.faultCount = 0;
  rec.recommendation = 'OK';
}
