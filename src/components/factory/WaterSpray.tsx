import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface WaterSprayProps {
  active: boolean;
  mode: 'wash' | 'rinse' | 'heat';
  originX: number;
  speedMultiplier?: number;
}

interface ParticleData {
  nozzleIdx: number;
  phase: number;
  speed: number;
  spreadX: number;
  spreadZ: number;
  size: number;
}

const PARTICLE_COUNTS = {
  wash: 180,
  rinse: 150,
  heat: 95,
};

export const WaterSpray: React.FC<WaterSprayProps> = ({
  active,
  mode,
  originX,
  speedMultiplier = 1,
}) => {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = PARTICLE_COUNTS[mode];

  const nozzleOffsets = useMemo<Array<[number, number, number]>>(() => {
    if (mode === 'wash') {
      return [
        [-0.75, 2.75, -0.45],
        [0, 2.82, -0.45],
        [0.75, 2.75, -0.45],
        [-0.75, 2.75, 0.45],
        [0, 2.82, 0.45],
        [0.75, 2.75, 0.45],
      ];
    }
    if (mode === 'rinse') {
      return [
        [-0.65, 2.8, 0],
        [-0.22, 2.8, 0],
        [0.22, 2.8, 0],
        [0.65, 2.8, 0],
      ];
    }
    // Hot air vents
    return [
      [-0.65, 2.75, -0.3],
      [0.65, 2.75, -0.3],
      [-0.65, 2.75, 0.3],
      [0.65, 2.75, 0.3],
    ];
  }, [mode]);

  const particles = useMemo<ParticleData[]>(() => {
    const arr: ParticleData[] = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        nozzleIdx: i % nozzleOffsets.length,
        phase: Math.random(),
        speed: mode === 'wash' ? 1.55 + Math.random() * 0.65 : mode === 'rinse' ? 1.2 + Math.random() * 0.4 : 0.75 + Math.random() * 0.45,
        spreadX: (Math.random() - 0.5) * (mode === 'wash' ? 0.55 : mode === 'rinse' ? 0.36 : 0.75),
        spreadZ: (Math.random() - 0.5) * (mode === 'wash' ? 0.55 : mode === 'rinse' ? 0.52 : 0.65),
        size: mode === 'wash' ? 0.032 + Math.random() * 0.025 : mode === 'rinse' ? 0.022 + Math.random() * 0.015 : 0.055 + Math.random() * 0.04,
      });
    }
    return arr;
  }, [count, mode, nozzleOffsets.length]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    if (!active) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;

    const dt = Math.min(delta, 0.08) * speedMultiplier;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      p.phase = (p.phase + dt * p.speed) % 1;
      const t = p.phase;
      const [nx, ny, nz] = nozzleOffsets[p.nozzleIdx];

      if (mode === 'wash') {
        // High-pressure fan spray aimed inward toward center workpiece + splash bounce near belt
        const fallY = ny - t * 1.75;
        const targetPull = 1 - t * 0.45;
        const x = originX + nx * targetPull + p.spreadX * t * 1.4;
        const z = nz * targetPull + p.spreadZ * t * 1.4;
        const y = fallY < 1.15 ? 1.15 + Math.sin((t - 0.85) * 18) * 0.14 : fallY;

        dummy.position.set(x, y, z);
        dummy.scale.set(p.size * 0.75, p.size * 3.4, p.size * 0.75);
        dummy.rotation.set(nz * 0.25, 0, -nx * 0.22);
      } else if (mode === 'rinse') {
        // Clean uniform misty curtain shower
        const y = ny - t * 1.68;
        const x = originX + nx + p.spreadX * t;
        const z = nz + p.spreadZ * t * 1.2;
        dummy.position.set(x, y, z);
        dummy.scale.set(p.size, p.size * 2.2, p.size);
        dummy.rotation.set(0, 0, 0);
      } else {
        // Swirling heated airflow streams descending and curling around the workpiece
        const swirl = t * Math.PI * 3.2 + p.nozzleIdx;
        const y = ny - t * 1.55;
        const x = originX + nx * (1 - t * 0.35) + Math.cos(swirl) * 0.28 * t + p.spreadX * 0.5;
        const z = nz * (1 - t * 0.35) + Math.sin(swirl) * 0.28 * t + p.spreadZ * 0.5;
        const fade = Math.sin(t * Math.PI);
        dummy.position.set(x, y, z);
        dummy.scale.set(p.size * (0.6 + fade), p.size * (1.8 * fade + 0.3), p.size * (0.6 + fade));
        dummy.rotation.set(0.3 * Math.sin(swirl), swirl, 0.2);
      }

      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  const color =
    mode === 'wash' ? '#38bdf8' : mode === 'rinse' ? '#e0f7ff' : '#fb923c';
  const emissive =
    mode === 'wash' ? '#0284c7' : mode === 'rinse' ? '#67e8f9' : '#f97316';
  const opacity = mode === 'wash' ? 0.85 : mode === 'rinse' ? 0.65 : 0.45;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      {mode === 'heat' ? (
        <octahedronGeometry args={[1, 0]} />
      ) : (
        <capsuleGeometry args={[0.5, 1.2, 4, 6]} />
      )}
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={mode === 'heat' ? 1.5 : 0.8}
        transparent
        opacity={opacity}
        depthWrite={false}
        roughness={0.15}
      />
    </instancedMesh>
  );
};
