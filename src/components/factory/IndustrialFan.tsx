import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { FACTORY_COLORS } from './FactoryMaterials';

interface IndustrialFanProps {
  position: [number, number, number];
  scale?: number;
}

export const IndustrialFan: React.FC<IndustrialFanProps> = ({ position, scale = 1 }) => {
  const bladesRef = useRef<THREE.Group | null>(null);

  useFrame(() => {
    const snap = useSimulationStore.getState().snapshot;
    if (bladesRef.current) {
      bladesRef.current.rotation.y = snap.metrics.fanAngle;
    }
  });

  return (
    <group position={position} scale={scale}>
      {/* Outer cylindrical steel blower shroud */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.52, 0.56, 0.34, 24, 1, true]} />
        <meshStandardMaterial
          color={FACTORY_COLORS.frameSteel}
          metalness={0.78}
          roughness={0.32}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Top flange collar */}
      <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.52, 0.035, 10, 24]} />
        <meshStandardMaterial color={FACTORY_COLORS.stainless} metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Protective safety guard rings */}
      {[0.22, 0.38].map((r, idx) => (
        <mesh key={idx} position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.012, 8, 24]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {/* Cross guard struts */}
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[1.02, 0.02, 0.025]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.18, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[1.02, 0.02, 0.025]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Rotating Impeller Hub + 6 Pitched Metal Blades */}
      <group ref={bladesRef} position={[0, 0.02, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.14, 16]} />
          <meshStandardMaterial color="#f97316" metalness={0.6} roughness={0.35} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const angle = (i / 6) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, angle, 0]}>
              <mesh position={[0.27, 0, 0]} rotation={[0.42, 0, 0]} castShadow>
                <boxGeometry args={[0.34, 0.02, 0.14]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};
