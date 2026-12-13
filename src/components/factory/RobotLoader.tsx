import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { STATION_COORDS } from '../../types/simulation';
import { FACTORY_COLORS } from './FactoryMaterials';

/**
 * Articulated 6-Axis Industrial Robot Loader (RB-01)
 * Positioned beside the input loading bay to pick raw parts from the feeder rack
 * and place them smoothly onto the input conveyor.
 */
export const RobotLoader: React.FC = () => {
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  const turretRef = useRef<THREE.Group | null>(null);
  const lowerArmRef = useRef<THREE.Group | null>(null);
  const upperArmRef = useRef<THREE.Group | null>(null);
  const gripperLeftRef = useRef<THREE.Mesh | null>(null);
  const gripperRightRef = useRef<THREE.Mesh | null>(null);

  useFrame(() => {
    const { robotPhase, robotProgress } = useSimulationStore.getState().snapshot.metrics;
    const smooth = 0.5 - 0.5 * Math.cos(robotProgress * Math.PI);

    let turretY = 0; // 0 = facing conveyor (+Z), -1.35 = facing side feeder rack
    let shoulderX = 0.25;
    let elbowX = 0.55;
    let gripGap = 0.14;

    if (robotPhase === 'IDLE') {
      turretY = -0.55;
      shoulderX = 0.15;
      elbowX = 0.72;
      gripGap = 0.14;
    } else if (robotPhase === 'PICKING') {
      turretY = THREE.MathUtils.lerp(-0.55, -1.45, smooth);
      shoulderX = THREE.MathUtils.lerp(0.15, 0.62, smooth);
      elbowX = THREE.MathUtils.lerp(0.72, 0.35, smooth);
      gripGap = THREE.MathUtils.lerp(0.14, 0.06, smooth);
    } else if (robotPhase === 'PLACING') {
      turretY = THREE.MathUtils.lerp(-1.45, 0.0, smooth);
      shoulderX = THREE.MathUtils.lerp(0.62, 0.52, smooth);
      elbowX = THREE.MathUtils.lerp(0.35, 0.42, smooth);
      gripGap = smooth > 0.8 ? 0.14 : 0.06;
    } else if (robotPhase === 'RETURNING') {
      turretY = THREE.MathUtils.lerp(0.0, -0.55, smooth);
      shoulderX = THREE.MathUtils.lerp(0.52, 0.15, smooth);
      elbowX = THREE.MathUtils.lerp(0.42, 0.72, smooth);
      gripGap = 0.14;
    }

    if (turretRef.current) turretRef.current.rotation.y = turretY;
    if (lowerArmRef.current) lowerArmRef.current.rotation.x = shoulderX;
    if (upperArmRef.current) upperArmRef.current.rotation.x = elbowX;
    if (gripperLeftRef.current) gripperLeftRef.current.position.x = -gripGap;
    if (gripperRightRef.current) gripperRightRef.current.position.x = gripGap;
  });

  const handleSelect = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    const { robotPhase } = useSimulationStore.getState().snapshot.metrics;
    const phaseAz =
      robotPhase === 'PICKING'
        ? 'DETAL GÖTÜRÜR'
        : robotPhase === 'PLACING'
          ? 'KONVEYERƏ QOYUR'
          : robotPhase === 'RETURNING'
            ? 'BAŞLANĞICA QAYIDIR'
            : 'GÖZLƏMƏDƏ';

    setSelectedEquipment({
      id: 'robot-rb01',
      name: 'Sənaye Robot Yükləyici Qolu (RB-01)',
      category: 'Avtomatik Yükləmə Robotu',
      status: phaseAz,
      specs: {
        Oxlar: '6-Oxlu Sənaye Manipulyatoru',
        Yükqaldırma: '12 kq (Pnevmatik Tutqac)',
        Güc: '0.85 kW Servo Sürücülər',
        Təkrarlanma: '±0.05 mm',
      },
      description:
        'Xam metal detalları yan stenddən götürərək avtomatik şəkildə giriş konveyerinə yerləşdirən proqramlaşdırılmış sənaye robot qolu.',
    });
  };

  return (
    <group
      position={[STATION_COORDS.SPAWN_X, 0, -1.65]}
      onClick={handleSelect}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredEquipment('Sənaye Robot Yükləyici Qolu (RB-01)');
      }}
      onPointerOut={() => setHoveredEquipment(null)}
    >
      {/* Heavy Steel Robot Pedestal */}
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.48, 0.64, 20]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.38} />
      </mesh>
      {/* Yellow safety ring around base */}
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.035, 10, 24]} />
        <meshStandardMaterial color={FACTORY_COLORS.safetyYellow} roughness={0.4} />
      </mesh>

      {/* Rotating Turret Waist */}
      <group ref={turretRef} position={[0, 0.66, 0]}>
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.34, 0.36, 18]} />
          <meshStandardMaterial color="#f97316" metalness={0.55} roughness={0.32} />
        </mesh>

        {/* Shoulder Joint + Lower Boom Arm */}
        <group ref={lowerArmRef} position={[0, 0.34, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.15, 0.15, 0.42, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[0.18, 1.24, 0.2]} />
            <meshStandardMaterial color="#f97316" metalness={0.55} roughness={0.3} />
          </mesh>

          {/* Elbow Joint + Upper Forearm */}
          <group ref={upperArmRef} position={[0, 1.22, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.12, 0.12, 0.34, 14]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.48, 0.06]} castShadow>
              <boxGeometry args={[0.13, 0.96, 0.14]} />
              <meshStandardMaterial color="#fb923c" metalness={0.55} roughness={0.3} />
            </mesh>

            {/* Wrist + Pneumatic Parallel Gripper */}
            <group position={[0, 0.98, 0.08]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.09, 0.09, 0.16, 14]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.1, 0]}>
                <boxGeometry args={[0.34, 0.06, 0.1]} />
                <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
              </mesh>
              <mesh ref={gripperLeftRef} position={[-0.12, 0.22, 0]} castShadow>
                <boxGeometry args={[0.04, 0.2, 0.08]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh ref={gripperRightRef} position={[0.12, 0.22, 0]} castShadow>
                <boxGeometry args={[0.04, 0.2, 0.08]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* Side Raw-Parts Feeder Table beside Robot */}
      <group position={[-1.45, 0, -0.15]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.85, 0.9, 0.85]} />
          <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.92, 0]} receiveShadow>
          <boxGeometry args={[0.9, 0.05, 0.9]} />
          <meshStandardMaterial color={FACTORY_COLORS.stainlessDark} metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
};
