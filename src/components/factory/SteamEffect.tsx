import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SteamEffectProps {
  active: boolean;
  position: [number, number, number];
  tint?: string;
  speedMultiplier?: number;
}

const STEAM_COUNT = 26;

export const SteamEffect: React.FC<SteamEffectProps> = ({
  active,
  position,
  tint = '#e2f1ff',
  speedMultiplier = 1,
}) => {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const puffs = useMemo(
    () =>
      Array.from({ length: STEAM_COUNT }).map(() => ({
        phase: Math.random(),
        speed: 0.25 + Math.random() * 0.28,
        offsetX: (Math.random() - 0.5) * 2.1,
        offsetZ: (Math.random() - 0.5) * 1.3,
        driftX: (Math.random() - 0.5) * 0.35,
        baseSize: 0.14 + Math.random() * 0.16,
      })),
    []
  );

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (!active) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;

    const dt = Math.min(delta, 0.08) * speedMultiplier;
    for (let i = 0; i < STEAM_COUNT; i++) {
      const p = puffs[i];
      p.phase = (p.phase + dt * p.speed) % 1;
      const t = p.phase;
      const scale = p.baseSize * (0.5 + t * 1.6) * Math.sin(t * Math.PI);

      dummy.position.set(
        p.offsetX + p.driftX * t,
        t * 1.45,
        p.offsetZ + Math.sin(t * 5 + i) * 0.12
      );
      dummy.scale.setScalar(Math.max(0.001, scale));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={position}>
      <instancedMesh ref={meshRef} args={[undefined, undefined, STEAM_COUNT]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={tint}
          transparent
          opacity={0.22}
          depthWrite={false}
          roughness={0.95}
        />
      </instancedMesh>
    </group>
  );
};
