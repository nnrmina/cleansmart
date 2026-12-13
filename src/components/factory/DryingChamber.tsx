import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { STATION_COORDS } from '../../types/simulation';
import { FACTORY_COLORS } from './FactoryMaterials';
import { IndustrialFan } from './IndustrialFan';
import { StationNameplate } from './StationNameplate';
import { SteamEffect } from './SteamEffect';
import { WaterSpray } from './WaterSpray';

export const DryingChamber: React.FC = () => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  const cx = STATION_COORDS.DRY_CENTER_X;
  const fanActive = snapshot.actuators.dryingFan;
  const heaterActive = snapshot.actuators.heatingElement;
  const isOverheating = snapshot.faults.heaterOverheating || snapshot.metrics.dryTemp >= 90;
  const hasFault =
    snapshot.faults.fanFailure || isOverheating || snapshot.faults.tempSensorFailure;

  const heatRatio = Math.max(0, Math.min(1, (snapshot.metrics.dryTemp - 25) / 55));
  const coilColor = isOverheating
    ? '#ef4444'
    : heaterActive
      ? '#f97316'
      : heatRatio > 0.2
        ? '#9a3412'
        : '#334155';
  const coilEmissiveIntensity = isOverheating ? 3.5 : heaterActive ? 2.4 : heatRatio * 0.9;

  const beaconColor = hasFault
    ? FACTORY_COLORS.statusRed
    : fanActive && heaterActive
      ? FACTORY_COLORS.statusGreen
      : FACTORY_COLORS.statusOff;

  const handleSelectChamber = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setSelectedEquipment({
      id: 'station-drying',
      name: 'Məntəqə 3: İsti Hava Qurutma Kamerası',
      category: 'Termal Qurutma Məntəqəsi',
      status: hasFault
        ? 'İSTİLİK / FAN XƏTASI'
        : heaterActive
          ? 'QIZDIRMA VƏ QURUTMA'
          : fanActive
            ? 'HAVALANDIRMA'
            : 'GÖZLƏMƏDƏ',
      specs: {
        'Ventilyatorlar (FN-301)': fanActive ? `İŞLƏYİR (${snapshot.metrics.airflowM3h.toFixed(0)} m³/s)` : 'SÖNÜLÜ',
        'Qızdırıcı Blok (HT-301)': heaterActive ? 'AKTİV (6 kW)' : 'SÖNÜLÜ (KİLİDLİ)',
        'Kamera Temperaturu': snapshot.faults.tempSensorFailure
          ? 'SENSOR XƏTASI'
          : `${snapshot.metrics.dryTemp.toFixed(1)} °C (Hədəf ${snapshot.config.dryTargetTemp}°C)`,
        'Təhlükəsizlik Həddi': '90.0 °C Avtomatik Termal Kəsmə',
        'Qurutma Müddəti': `${snapshot.config.dryDuration} san`,
      },
      description:
        'İki ədəd sənaye ventilyatoru, qızdırıcı elementlər, hava dövriyyə kanalları və həddən artıq qızma qoruması ilə təchiz olunmuş qurutma kamerası.',
    });
  };

  return (
    <group
      position={[cx, 0, 0]}
      onClick={handleSelectChamber}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredEquipment('Məntəqə 3: Qurutma Kamerası (FN-301 / HT-301)');
      }}
      onPointerOut={() => setHoveredEquipment(null)}
    >
      {/* 4 Insulated Corner Pillars */}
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

      {/* Insulated Lower Base Enclosure */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.16, 0.84, 2.35]} />
        <meshStandardMaterial color={FACTORY_COLORS.frameSteel} metalness={0.72} roughness={0.36} />
      </mesh>
      {/* Lower air-return perforated grate */}
      <mesh position={[0, 0.85, 0]} receiveShadow>
        <boxGeometry args={[2.8, 0.05, 1.95]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.5} />
      </mesh>

      {/* Rear Wall with External Air Recirculation Ducts */}
      <mesh position={[0, 2.05, -1.18]} castShadow receiveShadow>
        <boxGeometry args={[3.16, 2.42, 0.1]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.84} roughness={0.28} />
      </mesh>

      {/* Twin Vertical External Air Circulation Channels */}
      {[-0.75, 0.75].map((dx, idx) => (
        <group key={idx} position={[dx, 1.95, -1.55]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.55, 2.75, 0.48]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.3} />
          </mesh>
          {/* Upper duct elbow into roof plenum */}
          <mesh position={[0, 1.48, 0.35]} castShadow>
            <boxGeometry args={[0.55, 0.38, 0.72]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.3} />
          </mesh>
        </group>
      ))}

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
            <meshStandardMaterial color="#27272a" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Top Roof & Thermal Amber Identification Stripe */}
      <mesh position={[0, 3.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.26, 0.16, 2.5]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh position={[0, 3.16, 1.24]}>
        <boxGeometry args={[3.0, 0.14, 0.05]} />
        <meshStandardMaterial color={FACTORY_COLORS.dryAccent} metalness={0.4} roughness={0.35} />
      </mesh>
      <StationNameplate
        title="MƏNTƏQƏ 03 • QURUTMA"
        subtitle="İSTİ HAVA KONVEKSİYASI • 60°C"
        accentHex="#f97316"
        position={[0, 3.58, 1.24]}
      />

      {/* Top Status Light Bar */}
      <mesh position={[0, 3.84, 1.21]}>
        <boxGeometry args={[1.4, 0.09, 0.12]} />
        <meshStandardMaterial
          color={beaconColor}
          emissive={beaconColor}
          emissiveIntensity={fanActive || hasFault ? 2.2 : 0.1}
        />
      </mesh>

      {/* Twin Overhead Industrial Ventilation Fans (FN-301A / FN-301B) */}
      <IndustrialFan position={[-0.75, 3.53, 0]} />
      <IndustrialFan position={[0.75, 3.53, 0]} />

      {/* Internal Tubular Heating Element Coils (HT-301) — Upper & Rear Banks */}
      {[-0.55, 0, 0.55].map((hz, i) => (
        <mesh key={`top-${i}`} position={[0, 2.9, hz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.042, 0.042, 2.35, 12]} />
          <meshStandardMaterial
            color={coilColor}
            emissive={coilColor}
            emissiveIntensity={coilEmissiveIntensity}
            metalness={0.65}
            roughness={0.3}
          />
        </mesh>
      ))}
      {[1.55, 2.05, 2.55].map((hy, i) => (
        <mesh key={`rear-${i}`} position={[0, hy, -0.96]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.036, 0.036, 2.3, 12]} />
          <meshStandardMaterial
            color={coilColor}
            emissive={coilColor}
            emissiveIntensity={coilEmissiveIntensity}
            metalness={0.65}
            roughness={0.3}
          />
        </mesh>
      ))}

      {/* Front Heat-Resistant Transparent Glass Inspection Window */}
      <group position={[0, 2.02, 1.2]}>
        <mesh>
          <boxGeometry args={[2.86, 2.05, 0.04]} />
          <meshPhysicalMaterial
            color="#ffedd5"
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.05}
            transmission={0.5}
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

      {/* Active Swirling Hot-Air Airflow Particles */}
      <WaterSpray
        active={fanActive && (heaterActive || heatRatio > 0.15)}
        mode="heat"
        originX={0}
        speedMultiplier={snapshot.config.simulationSpeed}
      />

      {/* Warm Convection Steam Wisps during 60°C Drying */}
      <SteamEffect
        active={fanActive && heaterActive}
        position={[0, 1.4, 0]}
        tint="#fed7aa"
        speedMultiplier={snapshot.config.simulationSpeed}
      />

      {/* Warm Thermal Glow inside chamber when heating or overheating */}
      {(heaterActive || isOverheating) && (
        <pointLight
          position={[0, 2.35, 0]}
          intensity={isOverheating ? 4.5 : 3.0}
          distance={5.0}
          color={isOverheating ? '#ef4444' : '#fb923c'}
        />
      )}
    </group>
  );
};
