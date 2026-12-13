import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { STATION_COORDS } from '../../types/simulation';
import { FACTORY_COLORS } from './FactoryMaterials';

/**
 * Optical Laser Quality Control Scanner Arch (QC-401)
 * Straddles the output conveyor to inspect cleanliness & surface dryness of every finished part.
 */
export const QualityScanner: React.FC = () => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  const laserPlaneRef = useRef<THREE.Mesh | null>(null);

  const isScanning = snapshot.metrics.qcScannerActive;
  const lastQc = snapshot.metrics.lastQcScan;
  const scanColor = lastQc && !lastQc.passed ? FACTORY_COLORS.statusRed : '#10b981';

  useFrame((state) => {
    if (laserPlaneRef.current && isScanning) {
      laserPlaneRef.current.position.x = Math.sin(state.clock.elapsedTime * 14) * 0.16;
    }
  });

  const handleSelect = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setSelectedEquipment({
      id: 'qc-scanner-401',
      name: 'Optik Lazer Keyfiyyət Skaneri (QC-401)',
      category: 'Keyfiyyət Nəzarəti (QC)',
      status: isScanning ? 'SKAN EDİR' : lastQc ? (lastQc.passed ? 'SON: KEÇDİ' : 'SON: RƏDD') : 'GÖZLƏMƏDƏ',
      specs: {
        Texnologiya: '3D Lazer Profilometriya + Optik Kamera',
        'Təmizlik Həddi': '≥ 95%',
        'Nəmlik Həddi': '≤ 5%',
        'Keçən / Rədd': `${snapshot.stats.qcPassedCount} / ${snapshot.stats.qcRejectedCount}`,
        'Son Yoxlama': lastQc
          ? `${lastQc.partSerial} (${lastQc.cleanliness.toFixed(0)}% / ${lastQc.wetness.toFixed(0)}%)`
          : 'Hələ yoxdur',
      },
      description:
        'Çıxış konveyerində hər bir detalı lazer şüası ilə skan edərək səth təmizliyini və quruluğunu avtomatik təsdiqləyən keyfiyyət nəzarəti tağı.',
    });
  };

  return (
    <group
      position={[STATION_COORDS.QC_SCANNER_X, 0, 0]}
      onClick={handleSelect}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredEquipment('Optik Lazer Keyfiyyət Skaneri (QC-401)');
      }}
      onPointerOut={() => setHoveredEquipment(null)}
    >
      {/* Left & Right Arch Columns */}
      {[-0.86, 0.86].map((z, i) => (
        <mesh key={i} position={[0, 1.38, z]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 2.76, 0.18]} />
          <meshStandardMaterial color={FACTORY_COLORS.frameSteel} metalness={0.78} roughness={0.28} />
        </mesh>
      ))}

      {/* Overhead Optical Sensor Bridge */}
      <mesh position={[0, 2.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.28, 1.92]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.85} roughness={0.24} />
      </mesh>

      {/* Dual Optical Laser Camera Pods */}
      {[-0.35, 0.35].map((z, i) => (
        <mesh key={i} position={[0, 2.52, z]}>
          <cylinderGeometry args={[0.09, 0.11, 0.14, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}

      {/* Top Glowing QC Status Halo Strip */}
      <mesh position={[0, 2.89, 0]}>
        <boxGeometry args={[0.3, 0.08, 1.4]} />
        <meshStandardMaterial
          color={isScanning ? '#22d3ee' : scanColor}
          emissive={isScanning ? '#06b6d4' : scanColor}
          emissiveIntensity={isScanning ? 3.0 : lastQc ? 1.6 : 0.35}
        />
      </mesh>

      {/* Active Sweeping Laser Scan Curtain */}
      {isScanning && (
        <>
          <mesh ref={laserPlaneRef} position={[0, 1.78, 0]}>
            <planeGeometry args={[0.02, 1.38]} />
            <meshBasicMaterial
              color="#34d399"
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, 1.78, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.3, 1.38]} />
            <meshBasicMaterial
              color="#10b981"
              transparent
              opacity={0.24}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <pointLight position={[0, 2.2, 0]} intensity={2.2} distance={3.5} color="#34d399" />
        </>
      )}
      {/* 3D Industrial Reject / Brak Bin beside Output Conveyor (x = 8.35, z = +1.38) */}
      <group position={[0.95, 0, 1.38]}>
        {/* Bin base & four side walls */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.9, 0.95]} />
          <meshStandardMaterial color="#262f38" metalness={0.65} roughness={0.42} />
        </mesh>
        {/* Top red-industrial reject collar */}
        <mesh position={[0, 0.93, 0]}>
          <boxGeometry args={[1.1, 0.08, 1.0]} />
          <meshStandardMaterial color="#991b1b" metalness={0.4} roughness={0.38} />
        </mesh>
        {/* Pneumatic diverter pusher mounted opposite the bin */}
        <mesh position={[0, 1.15, -2.25]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.48, 12]} />
          <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.28} />
        </mesh>
      </group>
    </group>
  );
};
