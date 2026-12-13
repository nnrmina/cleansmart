import React from 'react';
import {
  Bell,
  Cog,
  Droplet,
  Fan,
  Flame,
  Lightbulb,
  Waves,
  Wrench,
} from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { WARNING_LIGHT_AZ } from '../../utils/i18nAz';

export const ActuatorPanel: React.FC = () => {
  const { actuators, metrics, faults } = useSimulationStore((s) => s.snapshot);

  const items = [
    {
      label: 'Yuma Nasosu (P-101)',
      hint: '1-ci kamerada təzyiqli su vurur',
      active: actuators.washingPump,
      fault: faults.washingPumpFailure,
      detail: actuators.washingPump ? `${metrics.pumpPressureBar.toFixed(1)} bar` : 'SÖNÜLÜ',
      icon: Waves,
    },
    {
      label: 'Yaxalama Klapanı (SV-201)',
      hint: '2-ci kameraya təmiz su açır',
      active: actuators.rinsingValve,
      fault: faults.rinsingValveFailure,
      detail: actuators.rinsingValve ? `${metrics.rinseFlowLpm.toFixed(1)} L/d` : 'BAĞLI',
      icon: Droplet,
    },
    {
      label: 'Konveyer Mühərriki (M-001)',
      hint: 'Detalları kameralar arası daşıyır',
      active: actuators.conveyorMotor,
      fault: faults.conveyorMotorFailure,
      detail: actuators.conveyorMotor ? 'İŞLƏYİR' : 'DAYANIB',
      icon: Cog,
    },
    {
      label: 'Qurutma Fanı (FN-301)',
      hint: '3-cü kamerada isti havanı dövr etdirir',
      active: actuators.dryingFan,
      fault: faults.fanFailure,
      detail: actuators.dryingFan ? `${metrics.airflowM3h.toFixed(0)} m³/s` : 'SÖNÜLÜ',
      icon: Fan,
    },
    {
      label: 'Qızdırıcı Element (HT-301)',
      hint: 'Qurutma üçün havanı 60°C-ə qızdırır',
      active: actuators.heatingElement,
      fault: faults.heaterOverheating,
      detail: actuators.heatingElement ? 'AKTİV (6 kW)' : 'SÖNÜLÜ',
      icon: Flame,
    },
    {
      label: 'Drenaj Klapanı (DV-102)',
      hint: 'İstifadə olunan suyu çənə axıdır',
      active: actuators.drainageValve,
      fault: false,
      detail: actuators.drainageValve ? 'AÇIQ' : 'BAĞLI',
      icon: Wrench,
    },
    {
      label: 'Siqnal İşıq Qülləsi',
      hint: 'Yaşıl: normal, Sarı: fasilə, Qırmızı: xəta',
      active: actuators.warningLight !== 'OFF',
      fault: actuators.warningLight === 'RED',
      detail: WARNING_LIGHT_AZ[actuators.warningLight],
      icon: Lightbulb,
    },
    {
      label: 'Səsli Siqnal Sistemi',
      hint: 'Qəza və ya E-Stop zamanı xəbərdar edir',
      active: actuators.alarmSystem,
      fault: actuators.alarmSystem,
      detail: actuators.alarmSystem ? 'HƏYƏCAN' : 'SƏSSİZ',
      icon: Bell,
    },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-300">
          İcra Mexanizmləri (8)
        </span>
        <span className="text-[10px] text-emerald-400">Təhlükəsiz kilidli</span>
      </div>

      <div className="space-y-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const statusStyle = item.fault
            ? 'bg-red-500/20 text-red-300 border-red-500/50'
            : item.active
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-slate-800/80 text-slate-400 border-slate-700/70';

          return (
            <div
              key={item.label}
              title={item.hint}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-slate-900/70 border border-slate-800/80 text-[11px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    item.fault
                      ? 'text-red-400'
                      : item.active
                        ? 'text-emerald-400'
                        : 'text-slate-500'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-slate-200 truncate font-medium">{item.label}</div>
                  <div className="text-[9px] text-slate-500 truncate">{item.hint}</div>
                </div>
              </div>
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border shrink-0 ${statusStyle}`}
              >
                {item.fault && !item.active ? 'XƏTA' : item.detail}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
