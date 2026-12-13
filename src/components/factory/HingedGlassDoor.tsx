import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { ChamberKey } from '../../types/simulation';
import { FACTORY_COLORS } from './FactoryMaterials';

interface HingedGlassDoorProps {
  chamber: ChamberKey;
  glassTint: string;
}

export const HingedGlassDoor: React.FC<HingedGlassDoorProps> = ({ chamber, glassTint }) => {
  const isOpen = useSimulationStore((s) => s.snapshot.doorsOpen[chamber]);
  const toggleChamberDoor = useSimulationStore((s) => s.toggleChamberDoor);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  const pivotRef = useRef<THREE.Group | null>(null);

  useFrame((_, delta) => {
    if (!pivotRef.current) return;
    const targetRot = isOpen ? -Math.PI * 0.42 : 0;
    const t = 1 - Math.exp(-8 * Math.min(delta, 0.1));
    pivotRef.current.rotation.y = THREE.MathUtils.lerp(pivotRef.current.rotation.y, targetRot, t);
  });

  const handleDoorClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    toggleChamberDoor(chamber);
  };

  return (
    <group ref={pivotRef} position={[-1.46, 2.02, 1.2]}>
      {/* Left hinges */}
      {[-0.7, 0.7].map((hy, i) => (
        <mesh key={i} position={[0, hy, 0.03]}>
          <cylinderGeometry args={[0.035, 0.035, 0.16, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {/* Door panel offset by +1.46 so rotation pivots cleanly at left hinge */}
      <group position={[1.46, 0, 0]}>
        <mesh>
          <boxGeometry args={[2.86, 2.05, 0.04]} />
          <meshPhysicalMaterial
            color={glassTint}
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.05}
            transmission={0.5}
            depthWrite={false}
          />
        </mesh>
        {/* Top & bottom frame bars */}
        <mesh position={[0, 1.04, 0.02]}>
          <boxGeometry args={[2.94, 0.07, 0.06]} />
          <meshStandardMaterial
            color={isOpen ? FACTORY_COLORS.statusRed : FACTORY_COLORS.frameSteel}
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, -1.04, 0.02]}>
          <boxGeometry args={[2.94, 0.07, 0.06]} />
          <meshStandardMaterial color={FACTORY_COLORS.frameSteel} metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Interactive Chrome Door Handle — click to open/close safety door */}
        <mesh
          position={[1.18, 0, 0.09]}
          castShadow
          onClick={handleDoorClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredEquipment(
              isOpen
                ? `Inspection Door (${chamber.toUpperCase()}) — OPEN [Click handle to CLOSE]`
                : `Inspection Door (${chamber.toUpperCase()}) — CLOSED [Click handle to OPEN / Test Interlock]`
            );
          }}
          onPointerOut={() => setHoveredEquipment(null)}
        >
          <cylinderGeometry args={[0.03, 0.03, 0.48, 12]} />
          <meshStandardMaterial
            color={isOpen ? '#f59e0b' : '#e2e8f0'}
            metalness={0.92}
            roughness={0.18}
          />
        </mesh>
      </group>
    </group>
  );
};
