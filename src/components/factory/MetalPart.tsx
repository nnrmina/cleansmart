import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { MetalPart as MetalPartType } from '../../types/simulation';
import { PART_STAGE_AZ, PART_VARIANT_AZ } from '../../utils/i18nAz';

interface MetalPartProps {
  part: MetalPartType;
}

export const MetalPart: React.FC<MetalPartProps> = ({ part }) => {
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  // Dynamically interpolate appearance from oily/dirty raw metal -> gleaming brushed steel
  const { baseColor, roughness, metalness, emissive } = useMemo(() => {
    const cleanT = Math.max(0, Math.min(1, part.cleanliness / 100));
    const wetT = Math.max(0, Math.min(1, part.wetness / 100));
    const heatT = Math.max(0, Math.min(1, (part.temperature - 35) / 45));

    const dirtyColor = new THREE.Color('#5a5146');
    const cleanColor = new THREE.Color('#dbe4ee');
    const col = dirtyColor.lerp(cleanColor, cleanT);

    if (wetT > 0.1) {
      col.lerp(new THREE.Color('#93c5fd'), wetT * 0.22);
    }

    const r = THREE.MathUtils.lerp(0.62, 0.18, cleanT) * (1 - wetT * 0.45);
    const m = THREE.MathUtils.lerp(0.55, 0.94, cleanT);
    const em = new THREE.Color('#ea580c').multiplyScalar(heatT * 0.16);

    return { baseColor: col, roughness: Math.max(0.08, r), metalness: m, emissive: em };
  }, [part.cleanliness, part.wetness, part.temperature]);

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setSelectedEquipment({
      id: part.id,
      name: `Metal Detal ${part.serialNumber}`,
      category: 'Emal Olunan Sənaye Detalı',
      status: PART_STAGE_AZ[part.stage],
      specs: {
        Növ: PART_VARIANT_AZ[part.variant],
        Mövqe: `X = ${part.x.toFixed(2)} m`,
        Təmizlik: `${part.cleanliness.toFixed(0)} %`,
        'Səth Nəmliyi': `${part.wetness.toFixed(0)} %`,
        Temperatur: `${part.temperature.toFixed(1)} °C`,
      },
      description:
        'Avtomatik yuma, təmiz su ilə yaxalama və isti hava ilə qurutma mərhələlərindən keçən CNC metal detal.',
    });
  };

  return (
    <group
      position={[part.x, part.y, part.z]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredEquipment(`Metal Detal ${part.serialNumber} (${PART_STAGE_AZ[part.stage]})`);
      }}
      onPointerOut={() => setHoveredEquipment(null)}
    >
      {/* Pallet / fixture carrier ring */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.06, 0.72]} />
        <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.45} />
      </mesh>

      {part.variant === 'flange' && (
        <group position={[0, 0.06, 0]}>
          {/* Lower flange disc */}
          <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.31, 0.32, 0.14, 24]} />
            <meshStandardMaterial
              color={baseColor}
              metalness={metalness}
              roughness={roughness}
              emissive={emissive}
            />
          </mesh>
          {/* Central machined hub */}
          <mesh position={[0, 0.27, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.17, 0.2, 0.28, 24]} />
            <meshStandardMaterial
              color={baseColor}
              metalness={metalness}
              roughness={roughness}
              emissive={emissive}
            />
          </mesh>
          {/* Inner bore cavity */}
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.04, 18]} />
            <meshStandardMaterial color="#0f172a" roughness={0.8} />
          </mesh>
          {/* 6 perimeter bolt bosses */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 0.24, 0.16, Math.sin(a) * 0.24]}
                castShadow
              >
                <cylinderGeometry args={[0.028, 0.028, 0.05, 8]} />
                <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
              </mesh>
            );
          })}
        </group>
      )}

      {part.variant === 'housing' && (
        <group position={[0, 0.06, 0]}>
          {/* Main cast-aluminum manifold block */}
          <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.36, 0.48]} />
            <meshStandardMaterial
              color={baseColor}
              metalness={metalness}
              roughness={roughness}
              emissive={emissive}
            />
          </mesh>
          {/* Cooling fins / ribs */}
          {[-0.14, 0, 0.14].map((ox, i) => (
            <mesh key={i} position={[ox, 0.4, 0]} castShadow>
              <boxGeometry args={[0.06, 0.08, 0.46]} />
              <meshStandardMaterial
                color={baseColor}
                metalness={metalness}
                roughness={roughness}
                emissive={emissive}
              />
            </mesh>
          ))}
          {/* Side port cylinder */}
          <mesh position={[0, 0.2, 0.26]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.08, 16]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      )}

      {part.variant === 'gear' && (
        <group position={[0, 0.06, 0]}>
          {/* Gear wheel body */}
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.27, 0.27, 0.22, 24]} />
            <meshStandardMaterial
              color={baseColor}
              metalness={metalness}
              roughness={roughness}
              emissive={emissive}
            />
          </mesh>
          {/* Gear teeth around circumference */}
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 0.28, 0.14, Math.sin(a) * 0.28]}
                rotation={[0, -a, 0]}
                castShadow
              >
                <boxGeometry args={[0.08, 0.2, 0.055]} />
                <meshStandardMaterial
                  color={baseColor}
                  metalness={metalness}
                  roughness={roughness}
                  emissive={emissive}
                />
              </mesh>
            );
          })}
          {/* Upper shaft collar */}
          <mesh position={[0, 0.31, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.15, 0.16, 18]} />
            <meshStandardMaterial
              color={baseColor}
              metalness={metalness}
              roughness={roughness}
              emissive={emissive}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
