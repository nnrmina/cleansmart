import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Camera, Eye, EyeOff, Info, X } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { CameraPreset } from '../../types/simulation';
import { Conveyor } from './Conveyor';
import { DryingChamber } from './DryingChamber';
import { FactoryInfrastructure } from './FactoryInfrastructure';
import { MetalPart } from './MetalPart';
import { QualityScanner } from './QualityScanner';
import { RinsingChamber } from './RinsingChamber';
import { RobotLoader } from './RobotLoader';
import { SensorVisual } from './SensorVisual';
import { WashingChamber } from './WashingChamber';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  default: { pos: [0, 7.6, 15.2], target: [0, 1.5, -0.3], label: 'Ümumi' },
  washing: { pos: [-4.5, 3.4, 6.4], target: [-4.5, 1.75, 0], label: 'Yuma' },
  rinsing: { pos: [0.0, 3.4, 6.4], target: [0.0, 1.75, 0], label: 'Yaxalama' },
  drying: { pos: [4.5, 3.4, 6.4], target: [4.5, 1.75, 0], label: 'Qurutma' },
  top: { pos: [0, 18.5, 2.2], target: [0, 1.0, -0.3], label: 'Üstdən' },
  front: { pos: [0, 3.0, 15.5], target: [0, 1.8, 0], label: 'Öndən' },
  side: { pos: [-16.2, 4.4, 2.6], target: [0, 1.6, 0], label: 'Yandan' },
};

const CameraRig: React.FC = () => {
  const cameraPreset = useSimulationStore((s) => s.cameraPreset);
  const cameraResetNonce = useSimulationStore((s) => s.cameraResetNonce);
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isTransitioning = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.default.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.default.target));

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    isTransitioning.current = true;
  }, [cameraPreset, cameraResetNonce]);

  useFrame((_, delta) => {
    if (!isTransitioning.current || !controlsRef.current) return;
    const t = 1 - Math.exp(-5.5 * Math.min(delta, 0.1));
    camera.position.lerp(desiredPos.current, t);
    controlsRef.current.target.lerp(desiredTarget.current, t);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.04 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.04
    ) {
      isTransitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={3.2}
      maxDistance={28}
      maxPolarAngle={Math.PI / 2 - 0.04}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
};

export const FactoryScene: React.FC = () => {
  const parts = useSimulationStore((s) => s.snapshot.parts);
  const cameraPreset = useSimulationStore((s) => s.cameraPreset);
  const setCameraPreset = useSimulationStore((s) => s.setCameraPreset);
  const selectedEquipment = useSimulationStore((s) => s.selectedEquipment);
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const hoveredEquipment = useSimulationStore((s) => s.hoveredEquipment);
  const showSensorBeams = useSimulationStore((s) => s.showSensorBeams);
  const toggleSensorBeams = useSimulationStore((s) => s.toggleSensorBeams);

  return (
    <div className="relative w-full h-full bg-[#090d12] overflow-hidden select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_PRESETS.default.pos, fov: 42, near: 0.1, far: 120 }}
        onPointerMissed={() => setSelectedEquipment(null)}
      >
        <color attach="background" args={['#0b1017']} />
        <fog attach="fog" args={['#0b1017', 24, 52]} />

        {/* Industrial Studio Lighting */}
        <ambientLight intensity={0.42} color="#cbd5e1" />
        <hemisphereLight args={['#e0f2fe', '#1e293b', 0.65]} />
        <directionalLight
          position={[10, 16, 12]}
          intensity={1.75}
          color="#f8fafc"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-15}
          shadow-camera-right={15}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
          shadow-camera-near={1}
          shadow-camera-far={45}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-12, 8, -8]} intensity={0.75} color="#38bdf8" />

        {/* Procedural Offline Environment Reflections for Realistic Stainless Steel */}
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.4}
            position={[0, 8, 2]}
            scale={[18, 4, 1]}
            rotation={[Math.PI / 2, 0, 0]}
            color="#f0f9ff"
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            position={[-10, 4, 6]}
            scale={[8, 4, 1]}
            rotation={[0, Math.PI / 3, 0]}
            color="#bae6fd"
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            position={[10, 4, -6]}
            scale={[8, 4, 1]}
            rotation={[0, -Math.PI * 0.75, 0]}
            color="#fed7aa"
          />
        </Environment>

        {/* Complete 3D Production Line */}
        <FactoryInfrastructure />
        <Conveyor />
        <RobotLoader />
        <WashingChamber />
        <RinsingChamber />
        <DryingChamber />
        <QualityScanner />
        <SensorVisual />

        {/* Dynamic Metal Workpieces */}
        {parts.map((part) => (
          <MetalPart key={part.id} part={part} />
        ))}

        <CameraRig />
      </Canvas>

      {/* Top-Left Camera Controls Bar */}
      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 bg-[#0f1620]/90 backdrop-blur-md border border-slate-700/70 rounded-lg px-2 py-1.5 shadow-xl">
        <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-400 px-1.5">
          <Camera className="w-3.5 h-3.5" />
          Kamera
        </span>
        {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => {
          const active = cameraPreset === key;
          return (
            <button
              key={key}
              onClick={() => setCameraPreset(key)}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          );
        })}
        <div className="w-px h-4 bg-slate-700 mx-0.5" />
        <button
          onClick={toggleSensorBeams}
          title="Optik sensor şüalarını göstər / gizlət"
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors border ${
            showSensorBeams
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-800'
          }`}
        >
          {showSensorBeams ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          Şüalar
        </button>
      </div>

      {/* Hover Tooltip Pill */}
      {hoveredEquipment && (
        <div className="absolute bottom-3 left-3 pointer-events-none bg-[#0f1620]/92 backdrop-blur-md border border-cyan-500/40 text-cyan-100 text-xs px-3 py-1.5 rounded-md shadow-lg">
          {hoveredEquipment} — <span className="text-slate-400">Ətraflı məlumat üçün klikləyin</span>
        </div>
      )}

      {/* Selected Equipment Technical Inspector Card */}
      {selectedEquipment && (
        <div className="absolute top-14 right-3 w-72 bg-[#0f1620]/95 backdrop-blur-md border border-cyan-500/45 rounded-lg shadow-2xl p-3 text-xs z-20">
          <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2 mb-2">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-cyan-400 font-semibold">
                <Info className="w-3 h-3" />
                {selectedEquipment.category}
              </div>
              <h4 className="text-sm font-semibold text-white mt-0.5 leading-snug">
                {selectedEquipment.name}
              </h4>
            </div>
            <button
              onClick={() => setSelectedEquipment(null)}
              className="text-slate-400 hover:text-white p-0.5 rounded hover:bg-slate-800"
              aria-label="Bağla"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mb-2 flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded px-2 py-1">
            <span className="text-slate-400">Cari Status</span>
            <span className="font-mono font-semibold text-cyan-300">{selectedEquipment.status}</span>
          </div>
          <div className="space-y-1 mb-2">
            {Object.entries(selectedEquipment.specs).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2 text-[11px]">
                <span className="text-slate-400">{k}</span>
                <span className="font-mono text-slate-100 text-right">{v}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed border-t border-slate-800 pt-2">
            {selectedEquipment.description}
          </p>
        </div>
      )}
    </div>
  );
};
