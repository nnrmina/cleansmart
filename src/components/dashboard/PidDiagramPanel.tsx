import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { STATION_COORDS } from '../../types/simulation';
import { STATE_LABELS_AZ } from '../../utils/i18nAz';

/**
 * Interactive Live SCADA P&ID + FSM Schematic
 * Shows real-time pipe flow, tank levels, active equipment, moving metal parts,
 * and allows clicking any chamber to focus the 3D camera.
 */
export const PidDiagramPanel: React.FC = () => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const setCameraPreset = useSimulationStore((s) => s.setCameraPreset);

  const { actuators, metrics, parts, state, faults, config } = snapshot;

  // Map 3D conveyor X [-10.4 .. +10.4] -> SVG X [80 .. 920]
  const mapX = (worldX: number) =>
    80 +
    ((worldX - STATION_COORDS.CONVEYOR_START_X) /
      (STATION_COORDS.CONVEYOR_END_X - STATION_COORDS.CONVEYOR_START_X)) *
      840;

  const activeParts = parts.filter((p) => p.stage !== 'QUEUED' && p.stage !== 'COMPLETED');
  const waterFrac = Math.max(0.05, Math.min(1, metrics.waterLevel / 100));

  return (
    <div className="h-full flex flex-col px-4 py-1.5 overflow-hidden">
      <div className="flex items-center justify-between text-[11px] mb-1 shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-cyan-300">
            Canlı P&ID Boru / Avtomatika Sxemi
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[10px] text-slate-200">
            FSM: {STATE_LABELS_AZ[state]}
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[10px] text-cyan-300">
            Rejim: {config.operationMode === 'PARALLEL' ? 'PARALEL (3x)' : 'ARDICIL (1x)'}
          </span>
        </div>
        <span className="text-[10px] text-slate-400">
          3D kameranı yaxınlaşdırmaq üçün sxemdə istənilən məntəqəyə klikləyin
        </span>
      </div>

      <div className="flex-1 min-h-0 bg-[#0a0f17] border border-slate-800 rounded-md p-1 flex items-center justify-center overflow-hidden">
        <svg viewBox="0 0 1000 155" className="w-full h-full max-h-[145px]" preserveAspectRatio="xMidYMid meet">
          <defs>
            <style>{`
              @keyframes flowDash {
                to { stroke-dashoffset: -24; }
              }
              .pipe-flow {
                stroke-dasharray: 6 6;
                animation: flowDash 0.65s linear infinite;
              }
            `}</style>
          </defs>

          {/* Main Conveyor Belt Rail */}
          <line x1="65" y1="112" x2="935" y2="112" stroke="#334155" strokeWidth="8" strokeLinecap="round" />
          <line
            x1="65"
            y1="112"
            x2="935"
            y2="112"
            stroke={actuators.conveyorMotor ? '#10b981' : '#475569'}
            strokeWidth="3"
            className={actuators.conveyorMotor ? 'pipe-flow' : ''}
          />

          {/* Robot Loader RB-01 */}
          <g onClick={() => setCameraPreset('side')} className="cursor-pointer">
            <rect
              x="76"
              y="42"
              width="78"
              height="48"
              rx="6"
              fill="#111827"
              stroke={metrics.robotPhase !== 'IDLE' ? '#f97316' : '#334155'}
              strokeWidth="2"
            />
            <text x="115" y="62" textAnchor="middle" fill="#fdba74" fontSize="10" fontWeight="bold">
              ROBOT RB-01
            </text>
            <text x="115" y="78" textAnchor="middle" fill="#94a3b8" fontSize="9">
              {metrics.robotPhase !== 'IDLE' ? 'YÜKLƏYİR' : 'GÖZLƏYİR'}
            </text>
            <line x1="115" y1="90" x2="115" y2="108" stroke="#64748b" strokeWidth="2" strokeDasharray="3 3" />
          </g>

          {/* Tank TK-101 + Wash Pipe */}
          <g>
            <rect x="188" y="34" width="44" height="56" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <rect
              x="191"
              y={88 - waterFrac * 48}
              width="38"
              height={waterFrac * 48}
              rx="2"
              fill={metrics.waterLevel < 20 ? '#ef4444' : '#0284c7'}
              opacity="0.85"
            />
            <text x="210" y="27" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="bold">
              TK-101 ({metrics.waterLevel.toFixed(0)}%)
            </text>
            {/* Pump P-101 circle + pipe to Washing Chamber */}
            <path
              d="M 232 62 L 260 62 L 260 40 L 325 40 L 325 52"
              fill="none"
              stroke={actuators.washingPump ? '#38bdf8' : '#334155'}
              strokeWidth="3"
              className={actuators.washingPump ? 'pipe-flow' : ''}
            />
            <circle
              cx="260"
              cy="62"
              r="11"
              fill="#0f172a"
              stroke={faults.washingPumpFailure ? '#ef4444' : actuators.washingPump ? '#10b981' : '#64748b'}
              strokeWidth="2"
            />
            <text x="260" y="65" textAnchor="middle" fill="#e2e8f0" fontSize="8" fontWeight="bold">
              P1
            </text>
          </g>

          {/* STATION 1: WASHING CHAMBER */}
          <g onClick={() => setCameraPreset('washing')} className="cursor-pointer">
            <rect
              x="280"
              y="52"
              width="120"
              height="68"
              rx="7"
              fill={actuators.washingPump ? '#082f49' : '#111827'}
              stroke={
                faults.washingPumpFailure || faults.lowWaterLevel
                  ? '#ef4444'
                  : actuators.washingPump
                    ? '#38bdf8'
                    : '#334155'
              }
              strokeWidth="2.2"
            />
            <text x="340" y="70" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="bold">
              1. YUMA
            </text>
            <text x="340" y="86" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
              {faults.tempSensorFailure ? 'XƏTA' : `${metrics.washTemp.toFixed(1)}°C`} •{' '}
              {actuators.washingPump ? `${metrics.pumpPressureBar.toFixed(1)}bar` : 'OFF'}
            </text>
          </g>

          {/* Clean Water Valve SV-201 + Pipe to Rinsing Chamber */}
          <g>
            <path
              d="M 432 24 L 505 24 L 505 52"
              fill="none"
              stroke={actuators.rinsingValve ? '#22d3ee' : '#334155'}
              strokeWidth="3"
              className={actuators.rinsingValve ? 'pipe-flow' : ''}
            />
            <rect
              x="442"
              y="14"
              width="40"
              height="20"
              rx="4"
              fill="#0f172a"
              stroke={faults.rinsingValveFailure ? '#ef4444' : actuators.rinsingValve ? '#22d3ee' : '#64748b'}
              strokeWidth="1.8"
            />
            <text x="462" y="27" textAnchor="middle" fill="#a5f3fc" fontSize="8.5" fontWeight="bold">
              SV-201
            </text>
          </g>

          {/* STATION 2: RINSING CHAMBER */}
          <g onClick={() => setCameraPreset('rinsing')} className="cursor-pointer">
            <rect
              x="445"
              y="52"
              width="120"
              height="68"
              rx="7"
              fill={actuators.rinsingValve ? '#083344' : '#111827'}
              stroke={
                faults.rinsingValveFailure || faults.lowWaterLevel
                  ? '#ef4444'
                  : actuators.rinsingValve
                    ? '#22d3ee'
                    : '#334155'
              }
              strokeWidth="2.2"
            />
            <text x="505" y="70" textAnchor="middle" fill="#22d3ee" fontSize="11" fontWeight="bold">
              2. YAXALAMA
            </text>
            <text x="505" y="86" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
              {faults.tempSensorFailure ? 'XƏTA' : `${metrics.rinseTemp.toFixed(1)}°C`} •{' '}
              {actuators.rinsingValve ? `${metrics.rinseFlowLpm.toFixed(0)}L/d` : 'BAĞLI'}
            </text>
          </g>

          {/* Drying Fan FN-301 & Heater HT-301 */}
          <g>
            <path
              d="M 670 34 L 670 52"
              fill="none"
              stroke={actuators.dryingFan ? '#fb923c' : '#334155'}
              strokeWidth="4"
              className={actuators.dryingFan ? 'pipe-flow' : ''}
            />
            <rect
              x="622"
              y="12"
              width="96"
              height="22"
              rx="4"
              fill="#0f172a"
              stroke={faults.fanFailure || faults.heaterOverheating ? '#ef4444' : actuators.heatingElement ? '#f97316' : '#64748b'}
              strokeWidth="1.8"
            />
            <text x="670" y="26" textAnchor="middle" fill="#fed7aa" fontSize="8.5" fontWeight="bold">
              FN-301 • HT-301
            </text>
          </g>

          {/* STATION 3: DRYING CHAMBER */}
          <g onClick={() => setCameraPreset('drying')} className="cursor-pointer">
            <rect
              x="610"
              y="52"
              width="120"
              height="68"
              rx="7"
              fill={actuators.heatingElement ? '#431407' : '#111827'}
              stroke={
                faults.fanFailure || faults.heaterOverheating
                  ? '#ef4444'
                  : actuators.heatingElement
                    ? '#f97316'
                    : '#334155'
              }
              strokeWidth="2.2"
            />
            <text x="670" y="70" textAnchor="middle" fill="#fb923c" fontSize="11" fontWeight="bold">
              3. QURUTMA
            </text>
            <text x="670" y="86" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
              {faults.tempSensorFailure ? 'XƏTA' : `${metrics.dryTemp.toFixed(1)}°C`} •{' '}
              {actuators.dryingFan ? 'FAN ON' : 'OFF'}
            </text>
          </g>

          {/* QC Laser Scanner Arch QC-401 */}
          <g onClick={() => setCameraPreset('front')} className="cursor-pointer">
            <rect
              x="768"
              y="44"
              width="82"
              height="52"
              rx="6"
              fill="#111827"
              stroke={metrics.qcScannerActive ? '#34d399' : '#334155'}
              strokeWidth="2"
            />
            <text x="809" y="64" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="bold">
              QC-401 LAZER
            </text>
            <text x="809" y="80" textAnchor="middle" fill="#cbd5e1" fontSize="9">
              {metrics.qcScannerActive
                ? 'SKAN EDİR'
                : metrics.lastQcScan
                  ? metrics.lastQcScan.passed
                    ? 'KEÇDİ ✓'
                    : 'RƏDD ✕'
                  : 'HAZIR'}
            </text>
            {metrics.qcScannerActive && (
              <line x1="809" y1="96" x2="809" y2="112" stroke="#34d399" strokeWidth="3" />
            )}
          </g>

          {/* Live Moving Metal Workpieces on Schematic */}
          {activeParts.map((part) => {
            const px = mapX(part.x);
            return (
              <g key={part.id} transform={`translate(${px}, 112)`}>
                <circle r="9" fill="#06b6d4" stroke="#f8fafc" strokeWidth="2" />
                <text y="24" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontFamily="monospace">
                  {part.serialNumber}
                </text>
              </g>
            );
          })}

          {/* Power & Water Live Strip */}
          <text x="935" y="28" textAnchor="end" fill="#94a3b8" fontSize="10" fontFamily="monospace">
            Güc: {metrics.energy.currentPowerKw.toFixed(2)} kW | Su: {metrics.energy.totalWaterLiters.toFixed(1)} L
          </text>
        </svg>
      </div>
    </div>
  );
};
