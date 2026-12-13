import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { STATION_COORDS } from '../../types/simulation';
import { createBeltTexture, FACTORY_COLORS } from './FactoryMaterials';

const ROLLER_COUNT = 34;

export const Conveyor: React.FC = () => {
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  const beltTexture = useMemo(() => createBeltTexture(), []);
  const rollerRefs = useRef<Array<THREE.Mesh | null>>([]);
  const motorIndicatorRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const length = STATION_COORDS.CONVEYOR_END_X - STATION_COORDS.CONVEYOR_START_X; // 20.8
  const rollerPositions = useMemo(() => {
    const arr: number[] = [];
    const start = STATION_COORDS.CONVEYOR_START_X + 0.35;
    const end = STATION_COORDS.CONVEYOR_END_X - 0.35;
    for (let i = 0; i < ROLLER_COUNT; i++) {
      arr.push(start + (i / (ROLLER_COUNT - 1)) * (end - start));
    }
    return arr;
  }, []);

  const legPositions = [-9.8, -6.4, -2.5, 2.5, 6.4, 9.8];

  useFrame(() => {
    const snap = useSimulationStore.getState().snapshot;
    beltTexture.offset.x = -snap.metrics.beltOffset * 0.5;
    const angle = snap.metrics.rollerAngle;
    for (let i = 0; i < rollerRefs.current.length; i++) {
      const m = rollerRefs.current[i];
      if (m) {
        m.rotation.z = -angle;
      }
    }
    if (motorIndicatorRef.current) {
      const active = snap.actuators.conveyorMotor;
      const fault = snap.faults.conveyorMotorFailure;
      motorIndicatorRef.current.color.set(
        fault ? FACTORY_COLORS.statusRed : active ? FACTORY_COLORS.statusGreen : FACTORY_COLORS.statusOff
      );
      motorIndicatorRef.current.emissive.set(
        fault ? FACTORY_COLORS.statusRed : active ? FACTORY_COLORS.statusGreen : '#000000'
      );
      motorIndicatorRef.current.emissiveIntensity = fault || active ? 1.8 : 0;
    }
  });

  const handleSelectConveyor = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    const snap = useSimulationStore.getState().snapshot;
    setSelectedEquipment({
      id: 'conveyor-m001',
      name: 'Konveyer Sistemi (M-001)',
      category: 'Daşıma Sistemi',
      status: snap.faults.conveyorMotorFailure
        ? 'XƏTA (MÜHƏRRİK DAYANIB)'
        : snap.actuators.conveyorMotor
          ? 'İŞLƏYİR'
          : 'DAYANIB',
      specs: {
        Uzunluq: '20.8 m (Miniatür Sənaye Xətti)',
        'Lent Sürəti': `${snap.config.conveyorSpeed.toFixed(2)} m/san`,
        Roliklər: `${ROLLER_COUNT} Paslanmayan Polad Rolik`,
        Mühərrik: '1.5 kW 3-Fazalı Reduktorlu Mühərrik',
        Sensorlar: '8 ədəd Optik / İnduktiv Sensor',
      },
      description:
        'Detalları giriş bölməsindən Yuma, Yaxalama, Qurutma kameralarına və çıxışa avtomatik daşıyan paslanmayan polad konveyer xətti.',
    });
  };

  return (
    <group
      onClick={handleSelectConveyor}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredEquipment('Konveyer Sistemi (M-001)');
      }}
      onPointerOut={() => setHoveredEquipment(null)}
    >
      {/* Main Moving Belt Surface */}
      <mesh position={[0, 1.03, 0]} receiveShadow castShadow>
        <boxGeometry args={[length - 0.3, 0.06, 1.18]} />
        <meshStandardMaterial map={beltTexture} roughness={0.78} metalness={0.15} />
      </mesh>

      {/* Side Stainless Frame Rails */}
      {[-0.68, 0.68].map((z, idx) => (
        <group key={idx} position={[0, 0.96, z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[length, 0.22, 0.1]} />
            <meshStandardMaterial
              color={FACTORY_COLORS.stainless}
              metalness={0.82}
              roughness={0.28}
            />
          </mesh>
          {/* Upper safety guide lip */}
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[length, 0.05, 0.04]} />
            <meshStandardMaterial
              color={FACTORY_COLORS.frameSteel}
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}

      {/* Rotating Steel Rollers along the Conveyor */}
      {rollerPositions.map((rx, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            rollerRefs.current[idx] = el;
          }}
          position={[rx, 0.95, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.085, 0.085, 1.24, 14]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#cbd5e1' : '#94a3b8'}
            metalness={0.88}
            roughness={0.24}
          />
        </mesh>
      ))}

      {/* Structural Support Legs & Crossbars */}
      {legPositions.map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0]}>
          {[-0.64, 0.64].map((lz, lIdx) => (
            <group key={lIdx} position={[0, 0, lz]}>
              <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.12, 0.88, 0.12]} />
                <meshStandardMaterial
                  color={FACTORY_COLORS.frameSteel}
                  metalness={0.7}
                  roughness={0.35}
                />
              </mesh>
              {/* Leveling foot pad */}
              <mesh position={[0, 0.03, 0]} receiveShadow>
                <cylinderGeometry args={[0.11, 0.13, 0.06, 12]} />
                <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.7} />
              </mesh>
            </group>
          ))}
          {/* Horizontal cross brace */}
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.08, 0.08, 1.24]} />
            <meshStandardMaterial
              color={FACTORY_COLORS.stainlessDark}
              metalness={0.75}
              roughness={0.32}
            />
          </mesh>
        </group>
      ))}

      {/* Input Loading Staging Shelf */}
      <group position={[STATION_COORDS.CONVEYOR_START_X - 0.35, 0.98, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.8, 0.08, 1.55]} />
          <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.35} />
        </mesh>
        <mesh position={[-0.38, 0.1, 0]}>
          <boxGeometry args={[0.06, 0.16, 1.55]} />
          <meshStandardMaterial color={FACTORY_COLORS.safetyYellow} roughness={0.4} />
        </mesh>
      </group>

      {/* Output Accumulation Tray */}
      <group position={[STATION_COORDS.CONVEYOR_END_X + 0.35, 0.98, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.08, 1.55]} />
          <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.35} />
        </mesh>
        <mesh position={[0.42, 0.1, 0]}>
          <boxGeometry args={[0.06, 0.16, 1.55]} />
          <meshStandardMaterial color={FACTORY_COLORS.statusGreen} roughness={0.4} />
        </mesh>
      </group>

      {/* Industrial VFD Conveyor Drive Motor (M-001) mounted at input end */}
      <group position={[-8.2, 0.56, 0.95]}>
        {/* Motor body */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.65, 20]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.65} roughness={0.35} />
        </mesh>
        {/* Gearbox housing */}
        <mesh position={[0.42, 0.12, -0.18]} castShadow>
          <boxGeometry args={[0.3, 0.34, 0.34]} />
          <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.3} />
        </mesh>
        {/* Terminal junction box */}
        <mesh position={[-0.08, 0.25, 0]} castShadow>
          <boxGeometry args={[0.22, 0.12, 0.2]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.45} />
        </mesh>
        {/* Motor status LED */}
        <mesh position={[-0.08, 0.33, 0.05]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial ref={motorIndicatorRef} color={FACTORY_COLORS.statusOff} />
        </mesh>
      </group>
    </group>
  );
};
