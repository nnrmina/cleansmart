import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { STATION_COORDS } from '../../types/simulation';
import { FACTORY_COLORS } from './FactoryMaterials';
import { StationNameplate } from './StationNameplate';
import { WaterSpray } from './WaterSpray';

export const RinsingChamber: React.FC = () => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  const cx = STATION_COORDS.RINSE_CENTER_X;
  const isActive = snapshot.actuators.rinsingValve;
  const hasFault =
    snapshot.faults.rinsingValveFailure ||
    snapshot.faults.lowWaterLevel ||
    snapshot.faults.tempSensorFailure;

  const beaconColor = hasFault
    ? FACTORY_COLORS.statusRed
    : isActive
      ? FACTORY_COLORS.statusGreen
      : FACTORY_COLORS.statusOff;

  const handleSelectChamber = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setSelectedEquipment({
      id: 'station-rinsing',
      name: 'Məntəqə 2: Təmiz Su Yaxalama Kamerası',
      category: 'Yaxalama Məntəqəsi',
      status: hasFault ? 'XƏTA' : isActive ? 'YAXALAMA AKTİVDİR' : 'GÖZLƏMƏDƏ',
      specs: {
        'Solenoid Klapan (SV-201)': isActive
          ? `AÇIQ (${snapshot.metrics.rinseFlowLpm.toFixed(1)} L/dəq)`
          : 'BAĞLI',
        'Su Temperaturu': snapshot.faults.tempSensorFailure
          ? 'SENSOR XƏTASI'
          : `${snapshot.metrics.rinseTemp.toFixed(1)} °C (Hədəf ${snapshot.config.rinseTargetTemp}°C)`,
        'Püskürdücülər': '4 ədəd Təmiz Su Duman Başlığı',
        'Yaxalama Müddəti': `${snapshot.config.rinseDuration} san`,
        'Kilidləmə': 'Yuma nasosu ilə eyni anda işləmir',
      },
      description:
        'Yuyulmuş detalın üzərindəki qalıqları təmiz su dumanı ilə durulayan, solenoid klapanla (SV-201) idarə olunan paslanmayan polad yaxalama kamerası.',
    });
  };

  return (
    <group
      position={[cx, 0, 0]}
      onClick={handleSelectChamber}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredEquipment('Məntəqə 2: Yaxalama Kamerası (SV-201)');
      }}
      onPointerOut={() => setHoveredEquipment(null)}
    >
      {/* 4 Stainless Structural Corner Pillars */}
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

      {/* Base Sump & Clean Water Collection Pan */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.16, 0.84, 2.35]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainlessDark} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.85, 0]} receiveShadow>
        <boxGeometry args={[2.85, 0.06, 2.0]} />
        <meshStandardMaterial
          color={isActive ? '#22d3ee' : '#1e293b'}
          metalness={0.25}
          roughness={0.14}
          transparent
          opacity={isActive ? 0.82 : 0.95}
        />
      </mesh>

      {/* Rear Wall */}
      <mesh position={[0, 2.05, -1.18]} castShadow receiveShadow>
        <boxGeometry args={[3.16, 2.42, 0.1]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.84} roughness={0.28} />
      </mesh>

      {/* Left & Right Side Walls with Conveyor Portals */}
      {[-1.55, 1.55].map((sx, idx) => (
        <group key={idx} position={[sx, 0, 0]}>
          <mesh position={[0, 2.68, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 1.15, 2.38]} />
            <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.84} roughness={0.28} />
          </mesh>
          <mesh position={[0, 1.48, -0.92]} castShadow>
            <boxGeometry args={[0.1, 1.25, 0.54]} />
            <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.84} roughness={0.28} />
          </mesh>
          <mesh position={[0, 1.48, 0.92]} castShadow>
            <boxGeometry args={[0.1, 1.25, 0.54]} />
            <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.84} roughness={0.28} />
          </mesh>
          <mesh position={[0, 2.02, 0]}>
            <boxGeometry args={[0.04, 0.24, 1.26]} />
            <meshStandardMaterial color="#0f172a" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Top Roof & Cyan Rinsing Identification Stripe */}
      <mesh position={[0, 3.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.26, 0.16, 2.5]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh position={[0, 3.16, 1.24]}>
        <boxGeometry args={[3.0, 0.14, 0.05]} />
        <meshStandardMaterial color={FACTORY_COLORS.rinseAccent} metalness={0.4} roughness={0.35} />
      </mesh>
      <StationNameplate
        title="MƏNTƏQƏ 02 • DURULAMA"
        subtitle="TƏMİZ SU İLƏ DURULAMA • 25°C"
        accentHex="#06b6d4"
        position={[0, 3.58, 1.24]}
      />

      {/* Top Status Light Bar */}
      <mesh position={[0, 3.84, 1.21]}>
        <boxGeometry args={[1.4, 0.09, 0.12]} />
        <meshStandardMaterial
          color={beaconColor}
          emissive={beaconColor}
          emissiveIntensity={isActive || hasFault ? 2.2 : 0.1}
        />
      </mesh>

      {/* Front Transparent Glass Door */}
      <group position={[0, 2.02, 1.2]}>
        <mesh>
          <boxGeometry args={[2.86, 2.05, 0.04]} />
          <meshPhysicalMaterial
            color="#ecfeff"
            transparent
            opacity={0.22}
            roughness={0.07}
            metalness={0.05}
            transmission={0.55}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 1.04, 0.02]}>
          <boxGeometry args={[2.94, 0.07, 0.06]} />
          <meshStandardMaterial color={FACTORY_COLORS.frameSteel} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, -1.04, 0.02]}>
          <boxGeometry args={[2.94, 0.07, 0.06]} />
          <meshStandardMaterial color={FACTORY_COLORS.frameSteel} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[1.18, 0, 0.08]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.42, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.15} />
        </mesh>
      </group>

      {/* Internal Clean Water Spray Header + 4 Stainless Precision Nozzles */}
      <group position={[0, 2.95, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 2.2, 12]} />
          <meshStandardMaterial color={FACTORY_COLORS.pipeClean} metalness={0.78} roughness={0.22} />
        </mesh>
        {[-0.65, -0.22, 0.22, 0.65].map((nx, idx) => (
          <mesh key={idx} position={[nx, -0.1, 0]}>
            <cylinderGeometry args={[0.032, 0.022, 0.14, 10]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
          </mesh>
        ))}
      </group>

      {/* Rear Clean Water Buffer Tank (TK-201) + Solenoid Control Valve (SV-201) */}
      <group position={[0, 0, -1.98]}>
        {/* Clean water vertical stainless vessel */}
        <mesh position={[-0.55, 0.92, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.48, 1.75, 22]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.24} />
        </mesh>
        {/* Sight glass strip on tank */}
        <mesh position={[-0.55, 0.92, 0.48]}>
          <boxGeometry args={[0.12, 1.25, 0.04]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={0.45}
            roughness={0.2}
          />
        </mesh>

        {/* Clean supply riser pipe */}
        <mesh position={[0.32, 1.65, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 3.05, 14]} />
          <meshStandardMaterial color={FACTORY_COLORS.pipeClean} metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Horizontal manifold entry */}
        <mesh position={[0.32, 3.16, 0.42]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.88, 14]} />
          <meshStandardMaterial color={FACTORY_COLORS.pipeClean} metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Pipe bridge from tank to valve */}
        <mesh position={[-0.12, 1.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.86, 12]} />
          <meshStandardMaterial color={FACTORY_COLORS.pipeClean} metalness={0.75} roughness={0.25} />
        </mesh>

        {/* Solenoid Control Valve Assembly (SV-201) with energized coil LED */}
        <group position={[0.32, 1.2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.24, 0.24]} />
            <meshStandardMaterial color={FACTORY_COLORS.brass} metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh position={[0.2, 0.06, 0]} castShadow>
            <boxGeometry args={[0.2, 0.26, 0.2]} />
            <meshStandardMaterial
              color={
                snapshot.faults.rinsingValveFailure
                  ? FACTORY_COLORS.statusRed
                  : isActive
                    ? '#06b6d4'
                    : '#1e293b'
              }
              emissive={
                snapshot.faults.rinsingValveFailure
                  ? FACTORY_COLORS.statusRed
                  : isActive
                    ? '#22d3ee'
                    : '#000000'
              }
              emissiveIntensity={snapshot.faults.rinsingValveFailure || isActive ? 1.5 : 0}
            />
          </mesh>
        </group>

        {/* Drainage return pipe */}
        <mesh position={[0.1, 0.25, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.65, 12]} />
          <meshStandardMaterial color={FACTORY_COLORS.pipeDrain} metalness={0.65} roughness={0.4} />
        </mesh>
      </group>

      {/* Active Clean Water Fine-Mist Rinse Spray */}
      <WaterSpray
        active={isActive}
        mode="rinse"
        originX={0}
        speedMultiplier={snapshot.config.simulationSpeed}
      />

      {isActive && <pointLight position={[0, 2.3, 0]} intensity={2.4} distance={4.2} color="#a5f3fc" />}
    </group>
  );
};
