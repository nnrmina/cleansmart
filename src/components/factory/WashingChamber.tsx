import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { STATION_COORDS } from '../../types/simulation';
import { FACTORY_COLORS } from './FactoryMaterials';
import { StationNameplate } from './StationNameplate';
import { SteamEffect } from './SteamEffect';
import { WaterSpray } from './WaterSpray';

export const WashingChamber: React.FC = () => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  const cx = STATION_COORDS.WASH_CENTER_X;
  const isActive = snapshot.actuators.washingPump;
  const hasFault =
    snapshot.faults.washingPumpFailure ||
    snapshot.faults.lowWaterLevel ||
    snapshot.faults.tempSensorFailure;
  const waterFrac = Math.max(0.04, snapshot.metrics.waterLevel / 100);

  const beaconColor = hasFault
    ? FACTORY_COLORS.statusRed
    : isActive
      ? FACTORY_COLORS.statusGreen
      : FACTORY_COLORS.statusOff;

  const handleSelectChamber = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setSelectedEquipment({
      id: 'station-washing',
      name: 'Məntəqə 1: Yüksək Təzyiqli Yuma Kamerası',
      category: 'Təmizləmə Məntəqəsi',
      status: hasFault ? 'XƏTA' : isActive ? 'YUMA AKTİVDİR' : 'GÖZLƏMƏDƏ',
      specs: {
        'Yuma Nasosu (P-101)': isActive ? `AKTİV (${snapshot.metrics.pumpPressureBar.toFixed(1)} bar)` : 'SÖNÜLÜ',
        'Su Temperaturu': snapshot.faults.tempSensorFailure
          ? 'SENSOR XƏTASI'
          : `${snapshot.metrics.washTemp.toFixed(1)} °C (Hədəf ${snapshot.config.washTargetTemp}°C)`,
        'Çən Səviyyəsi': `${snapshot.metrics.waterLevel.toFixed(1)} %`,
        'Püskürdücülər': '6 ədəd Yüksək Təzyiqli Başlıq',
        'Yuma Müddəti': `${snapshot.config.washDuration} san`,
      },
      description:
        'Paslanmayan polad yuma kamerası: 6 püskürdücü başlıq, yüksək təzyiqli sirkulyasiya nasosu, su toplama çəni və ultrasəs səviyyə sensoru ilə təchiz olunub.',
    });
  };

  return (
    <group
      position={[cx, 0, 0]}
      onClick={handleSelectChamber}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredEquipment('Məntəqə 1: Yuma Kamerası (P-101)');
      }}
      onPointerOut={() => setHoveredEquipment(null)}
    >
      {/* Stainless Steel Structural Pillars (4 corners) */}
      {[
        [-1.55, -1.2],
        [1.55, -1.2],
        [-1.55, 1.2],
        [1.55, 1.2],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 1.65, pz]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 3.3, 0.14]} />
          <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {/* Heavy Base Pedestal & Liquid Collection Tray / Sump */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.16, 0.84, 2.35]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainlessDark} metalness={0.78} roughness={0.34} />
      </mesh>
      {/* Inner Water Collection Basin */}
      <mesh position={[0, 0.85, 0]} receiveShadow>
        <boxGeometry args={[2.85, 0.06, 2.0]} />
        <meshStandardMaterial
          color={isActive ? '#0284c7' : '#1e293b'}
          metalness={0.3}
          roughness={0.18}
          transparent
          opacity={isActive ? 0.85 : 0.95}
        />
      </mesh>

      {/* Rear Stainless Enclosure Wall */}
      <mesh position={[0, 2.05, -1.18]} castShadow receiveShadow>
        <boxGeometry args={[3.16, 2.42, 0.1]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.84} roughness={0.28} />
      </mesh>

      {/* Left & Right Side Walls with Conveyor Portal Cutouts */}
      {[-1.55, 1.55].map((sx, idx) => (
        <group key={idx} position={[sx, 0, 0]}>
          {/* Upper header above conveyor portal */}
          <mesh position={[0, 2.68, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 1.15, 2.38]} />
            <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.84} roughness={0.28} />
          </mesh>
          {/* Front & rear side cheeks beside conveyor */}
          <mesh position={[0, 1.48, -0.92]} castShadow>
            <boxGeometry args={[0.1, 1.25, 0.54]} />
            <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.84} roughness={0.28} />
          </mesh>
          <mesh position={[0, 1.48, 0.92]} castShadow>
            <boxGeometry args={[0.1, 1.25, 0.54]} />
            <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.84} roughness={0.28} />
          </mesh>
          {/* Flexible dark rubber splash curtains above conveyor portal */}
          <mesh position={[0, 2.02, 0]}>
            <boxGeometry args={[0.04, 0.24, 1.26]} />
            <meshStandardMaterial color="#0f172a" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Top Roof Enclosure & Station Identification Accent Band */}
      <mesh position={[0, 3.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.26, 0.16, 2.5]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh position={[0, 3.16, 1.24]}>
        <boxGeometry args={[3.0, 0.14, 0.05]} />
        <meshStandardMaterial color={FACTORY_COLORS.washAccent} metalness={0.4} roughness={0.35} />
      </mesh>
      <StationNameplate
        title="MƏNTƏQƏ 01 • YUMA"
        subtitle="TƏZYİQLİ SU İLƏ YUMA • 40°C"
        accentHex="#0284c7"
        position={[0, 3.58, 1.24]}
      />

      {/* Status Indicator Light Bar on Top Front */}
      <mesh position={[0, 3.84, 1.21]}>
        <boxGeometry args={[1.4, 0.09, 0.12]} />
        <meshStandardMaterial
          color={beaconColor}
          emissive={beaconColor}
          emissiveIntensity={isActive || hasFault ? 2.2 : 0.1}
        />
      </mesh>

      {/* Front Transparent Tempered Glass Inspection Door + Aluminum Frame + Handle */}
      <group position={[0, 2.02, 1.2]}>
        <mesh>
          <boxGeometry args={[2.86, 2.05, 0.04]} />
          <meshPhysicalMaterial
            color="#d8f3ff"
            transparent
            opacity={0.24}
            roughness={0.08}
            metalness={0.05}
            transmission={0.5}
            depthWrite={false}
          />
        </mesh>
        {/* Top & bottom glass trim bars */}
        <mesh position={[0, 1.04, 0.02]}>
          <boxGeometry args={[2.94, 0.07, 0.06]} />
          <meshStandardMaterial color={FACTORY_COLORS.frameSteel} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, -1.04, 0.02]}>
          <boxGeometry args={[2.94, 0.07, 0.06]} />
          <meshStandardMaterial color={FACTORY_COLORS.frameSteel} metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Chrome inspection door handle */}
        <mesh position={[1.18, 0, 0.08]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.42, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.15} />
        </mesh>
      </group>

      {/* Internal Overhead Spray Manifolds & 6 Brass Spray Nozzles */}
      {[-0.45, 0.45].map((mz, mIdx) => (
        <group key={mIdx} position={[0, 2.95, mz]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.045, 0.045, 2.4, 12]} />
            <meshStandardMaterial color={FACTORY_COLORS.pipeBlue} metalness={0.7} roughness={0.3} />
          </mesh>
          {[-0.75, 0, 0.75].map((nx, nIdx) => (
            <group key={nIdx} position={[nx, -0.1, 0]}>
              <mesh>
                <cylinderGeometry args={[0.04, 0.025, 0.14, 10]} />
                <meshStandardMaterial color={FACTORY_COLORS.brass} metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* External Process Water Tank (TK-101) behind chamber with live visible water level */}
      <group position={[-0.65, 0, -2.05]}>
        {/* Tank stainless bottom & top caps */}
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.64, 0.66, 0.2, 24]} />
          <meshStandardMaterial color={FACTORY_COLORS.frameSteel} metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.72, 0]} castShadow>
          <cylinderGeometry args={[0.64, 0.64, 0.14, 24]} />
          <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.82} roughness={0.28} />
        </mesh>
        {/* Translucent sight-wall shell */}
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[0.62, 0.62, 1.5, 24]} />
          <meshPhysicalMaterial
            color="#bae6fd"
            transparent
            opacity={0.28}
            roughness={0.12}
            depthWrite={false}
          />
        </mesh>
        {/* Live Water Column reflecting actual waterLevel % */}
        <mesh position={[0, 0.2 + (waterFrac * 1.4) / 2, 0]}>
          <cylinderGeometry args={[0.57, 0.57, waterFrac * 1.4, 24]} />
          <meshStandardMaterial
            color={snapshot.metrics.waterLevel < 20 ? '#ef4444' : '#0284c7'}
            emissive={snapshot.metrics.waterLevel < 20 ? '#991b1b' : '#0369a1'}
            emissiveIntensity={0.35}
            transparent
            opacity={0.82}
            roughness={0.15}
          />
        </mesh>
      </group>

      {/* External High-Pressure Washing Pump (P-101) + Circulation Piping */}
      <group position={[0.75, 0, -1.95]}>
        {/* Concrete/steel pump skid */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[1.1, 0.16, 0.78]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
        </mesh>
        {/* Centrifugal pump motor */}
        <mesh position={[0.15, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.64, 20]} />
          <meshStandardMaterial
            color={snapshot.faults.washingPumpFailure ? '#b91c1c' : '#0284c7'}
            metalness={0.68}
            roughness={0.3}
          />
        </mesh>
        {/* Pump volute housing */}
        <mesh position={[-0.28, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.18, 20]} />
          <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.85} roughness={0.25} />
        </mesh>
        {/* Vertical delivery riser pipe into chamber roof */}
        <mesh position={[-0.28, 1.85, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 2.75, 14]} />
          <meshStandardMaterial color={FACTORY_COLORS.pipeBlue} metalness={0.72} roughness={0.28} />
        </mesh>
        {/* Horizontal overhead elbow pipe entering chamber */}
        <mesh position={[-0.28, 3.18, 0.45]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.95, 14]} />
          <meshStandardMaterial color={FACTORY_COLORS.pipeBlue} metalness={0.72} roughness={0.28} />
        </mesh>
        {/* Suction pipe from water tank to pump */}
        <mesh position={[-0.78, 0.42, -0.05]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.9, 14]} />
          <meshStandardMaterial color={FACTORY_COLORS.pipeBlue} metalness={0.72} roughness={0.28} />
        </mesh>
        {/* Drainage manifold & motorized drain valve */}
        <mesh position={[-0.1, 0.25, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.7, 12]} />
          <meshStandardMaterial color={FACTORY_COLORS.pipeDrain} metalness={0.65} roughness={0.4} />
        </mesh>
        <mesh position={[-0.1, 0.36, 0.5]}>
          <boxGeometry args={[0.16, 0.16, 0.16]} />
          <meshStandardMaterial
            color={snapshot.actuators.drainageValve ? FACTORY_COLORS.statusGreen : '#334155'}
            emissive={snapshot.actuators.drainageValve ? FACTORY_COLORS.statusGreen : '#000000'}
            emissiveIntensity={snapshot.actuators.drainageValve ? 0.9 : 0}
          />
        </mesh>
      </group>

      {/* Active High-Pressure Washing Spray Particle System */}
      <WaterSpray
        active={isActive}
        mode="wash"
        originX={0}
        speedMultiplier={snapshot.config.simulationSpeed}
      />

      {/* Warm Vapor / Steam rising during 40°C washing */}
      <SteamEffect
        active={isActive}
        position={[0, 1.5, 0]}
        tint="#bae6fd"
        speedMultiplier={snapshot.config.simulationSpeed}
      />

      {/* Interior wash chamber illumination when active */}
      {isActive && <pointLight position={[0, 2.3, 0]} intensity={2.6} distance={4.5} color="#38bdf8" />}
    </group>
  );
};
