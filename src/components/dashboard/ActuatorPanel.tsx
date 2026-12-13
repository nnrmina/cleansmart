import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { WARNING_LIGHT_AZ } from '../../utils/i18nAz';

export const ActuatorPanel: React.FC = () => {
  const { actuators, metrics, faults } = useSimulationStore((s) => s.snapshot);

  const items = [
    {
      tag: 'P-101',
      label: 'Yuma Nasosu / Wash Pump',
      active: actuators.washingPump,
      fault: faults.washingPumpFailure,
      reading: actuators.washingPump ? `${metrics.pumpPressureBar.toFixed(1)} bar` : 'INACTIVE',
    },
    {
      tag: 'SV-201',
      label: 'Durulama / Rinse Valve',
      active: actuators.rinsingValve,
      fault: faults.rinsingValveFailure,
      reading: actuators.rinsingValve ? `${metrics.rinseFlowLpm.toFixed(1)} L/min` : 'INACTIVE',
    },
    {
      tag: 'M-001',
      label: 'Conveyor Motor',
      active: actuators.conveyorMotor,
      fault: faults.conveyorMotorFailure,
      reading: actuators.conveyorMotor ? 'ACTIVE' : 'INACTIVE',
    },
    {
      tag: 'FN-301',
      label: 'Qurutma Fanı / Dry Fan',
      active: actuators.dryingFan,
      fault: faults.fanFailure,
      reading: actuators.dryingFan ? `${metrics.airflowM3h.toFixed(0)} m³/h` : 'INACTIVE',
    },
    {
      tag: 'HT-301',
      label: 'Qızdırıcı / Heater Bank',
      active: actuators.heatingElement,
      fault: faults.heaterOverheating,
      reading: actuators.heatingElement ? 'ACTIVE (6 kW)' : 'INACTIVE',
    },
    {
      tag: 'DV-102',
      label: 'Drainage Valve',
      active: actuators.drainageValve,
      fault: false,
      reading: actuators.drainageValve ? 'OPEN' : 'CLOSED',
    },
    {
      tag: 'LT-01',
      label: 'Warning Stack Light',
      active: actuators.warningLight !== 'OFF',
      fault: actuators.warningLight === 'RED',
      reading: WARNING_LIGHT_AZ[actuators.warningLight],
    },
    {
      tag: 'AL-01',
      label: 'Audible Alarm',
      active: actuators.alarmSystem,
      fault: actuators.alarmSystem,
      reading: actuators.alarmSystem ? 'ACTIVE' : 'INACTIVE',
    },
  ];

  return (
    <div className="border border-[#394550] bg-[#171C22]">
      <table className="w-full text-left border-collapse text-[11px]">
        <thead>
          <tr className="bg-[#262F38] text-[#9AA7B2] border-b border-[#394550] text-[10px] uppercase">
            <th className="py-1.5 px-2 font-semibold">Tag</th>
            <th className="py-1.5 px-1.5 font-semibold">Actuator</th>
            <th className="py-1.5 px-2 font-semibold text-right">State</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#394550]">
          {items.map((item) => {
            const statusClass = item.fault
              ? 'bg-[#361E20] text-[#E87A7A] border-[#C94444]'
              : item.active
                ? 'bg-[#1C3026] text-[#66C792] border-[#389E68]'
                : 'bg-[#222A32] text-[#9AA7B2] border-[#394550]';

            return (
              <tr key={item.tag} className="hover:bg-[#222A32]">
                <td className="py-1.5 px-2 font-mono text-[10px] text-[#7CB5E8] whitespace-nowrap">
                  {item.tag}
                </td>
                <td className="py-1.5 px-1.5 text-[#E0E6EB] truncate max-w-[115px]" title={item.label}>
                  {item.label}
                </td>
                <td className="py-1.5 px-2 text-right whitespace-nowrap">
                  <span
                    className={`inline-block px-1.5 py-0.5 border font-mono text-[9px] font-semibold tabular-nums ${statusClass}`}
                  >
                    {item.fault && !item.active ? 'FAULT' : item.reading}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
