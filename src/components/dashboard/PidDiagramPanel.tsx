import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';
import { STATION_COORDS } from '../../types/simulation';
import { STATE_LABELS_AZ } from '../../utils/i18nAz';

export const PidDiagramPanel: React.FC = () => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const setCameraPreset = useSimulationStore((s) => s.setCameraPreset);
  const language = useSimulationStore((s) => s.language);

  const { actuators, metrics, parts, state, faults, config } = snapshot;

  const mapX = (worldX: number) =>
    80 +
    ((worldX - STATION_COORDS.CONVEYOR_START_X) /
      (STATION_COORDS.CONVEYOR_END_X - STATION_COORDS.CONVEYOR_START_X)) *
      840;

  const activeParts = parts.filter((p) => p.stage !== 'QUEUED' && p.stage !== 'COMPLETED');
  const waterFrac = Math.max(0.05, Math.min(1, metrics.waterLevel / 100));

  return (
    <div className="h-full flex flex-col px-3 py-2 overflow-hidden bg-[#171C22]">
      <div className="flex items-center justify-between text-[11px] mb-1.5 shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#E0E6EB] uppercase tracking-wider text-[10px]">
            {UI_TEXT[language].panels.pidTitle}
          </span>
          <span className="px-2 py-0.5 bg-[#262F38] border border-[#394550] font-mono text-[10px] text-[#E0E6EB]">
            FSM: {STATE_LABELS_AZ[state]}
          </span>
          <span className="px-2 py-0.5 bg-[#262F38] border border-[#394550] font-mono text-[10px] text-[#9AA7B2]">
            MODE: {config.operationMode}
          </span>
        </div>
        <span className="text-[10px] font-mono text-[#9AA7B2]">
          POWER: {metrics.energy.currentPowerKw.toFixed(2)} kW | WATER:{' '}
          {metrics.energy.totalWaterLiters.toFixed(1)} L | Click station to focus camera
        </span>
      </div>

      <div className="flex-1 min-h-0 bg-[#1C232A] border border-[#394550] p-1 flex items-center justify-center overflow-hidden">
        <svg viewBox="0 0 1000 155" className="w-full h-full max-h-[168px]" preserveAspectRatio="xMidYMid meet">
          <defs>
            <style>{`
              @keyframes flowDash {
                to { stroke-dashoffset: -24; }
              }
              .pipe-flow {
                stroke-dasharray: 6 6;
                animation: flowDash 0.8s linear infinite;
              }
            `}</style>
          </defs>

          {/* Main Conveyor Belt Rail M-001 */}
          <line x1="65" y1="112" x2="935" y2="112" stroke="#394550" strokeWidth="8" />
          <line
            x1="65"
            y1="112"
            x2="935"
            y2="112"
            stroke={actuators.conveyorMotor ? '#389E68' : '#4B5A68'}
            strokeWidth="2.5"
            className={actuators.conveyorMotor ? 'pipe-flow' : ''}
          />
          <text x="68" y="132" fill="#9AA7B2" fontSize="9" fontFamily="monospace">
            M-001 CONVEYOR ({actuators.conveyorMotor ? `${config.conveyorSpeed.toFixed(1)} m/s` : '0.0 m/s'})
          </text>

          {/* Robot Loader RB-01 */}
          <g onClick={() => setCameraPreset('side')} className="cursor-pointer">
            <rect
              x="76"
              y="42"
              width="78"
              height="48"
              fill="#262F38"
              stroke={metrics.robotPhase !== 'IDLE' ? '#C98E2C' : '#394550'}
              strokeWidth="1.5"
            />
            <text x="115" y="61" textAnchor="middle" fill="#E0E6EB" fontSize="10" fontFamily="monospace" fontWeight="bold">
              RB-01
            </text>
            <text x="115" y="77" textAnchor="middle" fill="#9AA7B2" fontSize="9" fontFamily="monospace">
              {metrics.robotPhase !== 'IDLE' ? 'ACTIVE' : 'IDLE'}
            </text>
            <line x1="115" y1="90" x2="115" y2="108" stroke="#4B5A68" strokeWidth="1.5" strokeDasharray="3 3" />
          </g>

          {/* Tank TK-101 + Pump P-101 */}
          <g>
            <rect x="188" y="34" width="44" height="56" fill="#171C22" stroke="#394550" strokeWidth="1.5" />
            <rect
              x="190"
              y={88 - waterFrac * 50}
              width="40"
              height={waterFrac * 50}
              fill={metrics.waterLevel < 20 ? '#C94444' : '#3E7FB8'}
              opacity="0.85"
            />
            <text x="210" y="27" textAnchor="middle" fill="#9AA7B2" fontSize="9" fontFamily="monospace">
              TK-101 {metrics.waterLevel.toFixed(0)}%
            </text>
            <path
              d="M 232 62 L 260 62 L 260 40 L 325 40 L 325 52"
              fill="none"
              stroke={actuators.washingPump ? '#3E7FB8' : '#394550'}
              strokeWidth="2.5"
              className={actuators.washingPump ? 'pipe-flow' : ''}
            />
            <circle
              cx="260"
              cy="62"
              r="11"
              fill="#262F38"
              stroke={faults.washingPumpFailure ? '#C94444' : actuators.washingPump ? '#389E68' : '#4B5A68'}
              strokeWidth="1.8"
            />
            <text x="260" y="65" textAnchor="middle" fill="#E0E6EB" fontSize="8" fontFamily="monospace">
              P101
            </text>
          </g>

          {/* STATION 1: YUMA / WASHING */}
          <g onClick={() => setCameraPreset('washing')} className="cursor-pointer">
            <rect
              x="280"
              y="52"
              width="120"
              height="68"
              fill={actuators.washingPump ? '#1D2D3D' : '#262F38'}
              stroke={
                faults.washingPumpFailure || faults.lowWaterLevel
                  ? '#C94444'
                  : actuators.washingPump
                    ? '#3E7FB8'
                    : '#394550'
              }
              strokeWidth="1.8"
            />
            <text x="340" y="70" textAnchor="middle" fill="#E0E6EB" fontSize="10" fontWeight="bold">
              1. YUMA / WASH
            </text>
            <text x="340" y="86" textAnchor="middle" fill="#9AA7B2" fontSize="9.5" fontFamily="monospace">
              {faults.tempSensorFailure ? 'FAULT' : `${metrics.washTemp.toFixed(1)} °C`} |{' '}
              {actuators.washingPump ? `${metrics.pumpPressureBar.toFixed(1)} bar` : 'OFF'}
            </text>
          </g>

          {/* Clean Water Valve SV-201 */}
          <g>
            <path
              d="M 432 24 L 505 24 L 505 52"
              fill="none"
              stroke={actuators.rinsingValve ? '#559CD6' : '#394550'}
              strokeWidth="2.5"
              className={actuators.rinsingValve ? 'pipe-flow' : ''}
            />
            <rect
              x="440"
              y="14"
              width="44"
              height="20"
              fill="#262F38"
              stroke={faults.rinsingValveFailure ? '#C94444' : actuators.rinsingValve ? '#389E68' : '#4B5A68'}
              strokeWidth="1.5"
            />
            <text x="462" y="27" textAnchor="middle" fill="#E0E6EB" fontSize="8.5" fontFamily="monospace">
              SV-201
            </text>
          </g>

          {/* STATION 2: DURULAMA / RINSING */}
          <g onClick={() => setCameraPreset('rinsing')} className="cursor-pointer">
            <rect
              x="445"
              y="52"
              width="120"
              height="68"
              fill={actuators.rinsingValve ? '#1D2D3D' : '#262F38'}
              stroke={
                faults.rinsingValveFailure || faults.lowWaterLevel
                  ? '#C94444'
                  : actuators.rinsingValve
                    ? '#559CD6'
                    : '#394550'
              }
              strokeWidth="1.8"
            />
            <text x="505" y="70" textAnchor="middle" fill="#E0E6EB" fontSize="10" fontWeight="bold">
              2. DURULAMA / RINSE
            </text>
            <text x="505" y="86" textAnchor="middle" fill="#9AA7B2" fontSize="9.5" fontFamily="monospace">
              {faults.tempSensorFailure ? 'FAULT' : `${metrics.rinseTemp.toFixed(1)} °C`} |{' '}
              {actuators.rinsingValve ? `${metrics.rinseFlowLpm.toFixed(0)} L/min` : 'OFF'}
            </text>
          </g>

          {/* Fan FN-301 & Heater HT-301 */}
          <g>
            <path
              d="M 670 34 L 670 52"
              fill="none"
              stroke={actuators.dryingFan ? '#C98E2C' : '#394550'}
              strokeWidth="3"
              className={actuators.dryingFan ? 'pipe-flow' : ''}
            />
            <rect
              x="618"
              y="12"
              width="104"
              height="22"
              fill="#262F38"
              stroke={
                faults.fanFailure || faults.heaterOverheating
                  ? '#C94444'
                  : actuators.heatingElement
                    ? '#C98E2C'
                    : '#4B5A68'
              }
              strokeWidth="1.5"
            />
            <text x="670" y="26" textAnchor="middle" fill="#E0E6EB" fontSize="8.5" fontFamily="monospace">
              FN-301 / HT-301
            </text>
          </g>

          {/* STATION 3: QURUTMA / DRYING */}
          <g onClick={() => setCameraPreset('drying')} className="cursor-pointer">
            <rect
              x="610"
              y="52"
              width="120"
              height="68"
              fill={actuators.heatingElement ? '#332818' : '#262F38'}
              stroke={
                faults.fanFailure || faults.heaterOverheating
                  ? '#C94444'
                  : actuators.heatingElement
                    ? '#C98E2C'
                    : '#394550'
              }
              strokeWidth="1.8"
            />
            <text x="670" y="70" textAnchor="middle" fill="#E0E6EB" fontSize="10" fontWeight="bold">
              3. QURUTMA / DRY
            </text>
            <text x="670" y="86" textAnchor="middle" fill="#9AA7B2" fontSize="9.5" fontFamily="monospace">
              {faults.tempSensorFailure ? 'FAULT' : `${metrics.dryTemp.toFixed(1)} °C`} |{' '}
              {actuators.dryingFan ? `${metrics.airflowM3h.toFixed(0)} m³/h` : 'OFF'}
            </text>
          </g>

          {/* QC Laser Scanner QC-401 */}
          <g onClick={() => setCameraPreset('front')} className="cursor-pointer">
            <rect
              x="768"
              y="44"
              width="86"
              height="52"
              fill="#262F38"
              stroke={metrics.qcScannerActive ? '#389E68' : '#394550'}
              strokeWidth="1.5"
            />
            <text x="811" y="64" textAnchor="middle" fill="#E0E6EB" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
              QC-401
            </text>
            <text x="811" y="80" textAnchor="middle" fill="#9AA7B2" fontSize="9" fontFamily="monospace">
              {metrics.qcScannerActive
                ? 'SCANNING'
                : metrics.lastQcScan
                  ? metrics.lastQcScan.passed
                    ? 'PASS'
                    : 'REJECT'
                  : 'READY'}
            </text>
            {metrics.qcScannerActive && (
              <line x1="811" y1="96" x2="811" y2="112" stroke="#389E68" strokeWidth="2.5" />
            )}
          </g>

          {/* Live Moving Workpieces */}
          {activeParts.map((part) => {
            const px = mapX(part.x);
            return (
              <g key={part.id} transform={`translate(${px}, 112)`}>
                <rect x="-7" y="-7" width="14" height="14" fill="#3E7FB8" stroke="#E0E6EB" strokeWidth="1.5" />
                <text y="23" textAnchor="middle" fill="#E0E6EB" fontSize="8.5" fontFamily="monospace">
                  {part.serialNumber}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
