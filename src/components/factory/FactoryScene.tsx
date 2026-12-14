import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Camera, DoorClosed, DoorOpen, Eye, EyeOff, Info, X } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';
import { CameraPreset } from '../../types/simulation';
import { UI_TEXT } from '../../utils/i18n';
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
  default: { pos: [0, 7.6, 15.2], target: [0, 1.5, -0.3], label: 'Overview' },
  washing: { pos: [-4.5, 3.4, 6.4], target: [-4.5, 1.75, 0], label: 'Yuma' },
  rinsing: { pos: [0.0, 3.4, 6.4], target: [0.0, 1.75, 0], label: 'Durulama' },
  drying: { pos: [4.5, 3.4, 6.4], target: [4.5, 1.75, 0], label: 'Qurutma' },
  top: { pos: [0, 18.5, 2.2], target: [0, 1.0, -0.3], label: 'Top' },
  front: { pos: [0, 3.0, 15.5], target: [0, 1.8, 0], label: 'Front' },
  side: { pos: [-16.2, 4.4, 2.6], target: [0, 1.6, 0], label: 'Side' },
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
  const doorsOpen = useSimulationStore((s) => s.snapshot.doorsOpen);
  const toggleChamberDoor = useSimulationStore((s) => s.toggleChamberDoor);
  const closeAllDoors = useSimulationStore((s) => s.closeAllDoors);
  const language = useSimulationStore((s) => s.language);
  const t = UI_TEXT[language];
  const anyDoorOpen = doorsOpen.washing || doorsOpen.rinsing || doorsOpen.drying;

  return (
    <div className="relative w-full h-full bg-[#171C22] overflow-hidden select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_PRESETS.default.pos, fov: 42, near: 0.1, far: 120 }}
        onPointerMissed={() => setSelectedEquipment(null)}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }}
      >
        <color attach="background" args={['#14191F']} />
        <fog attach="fog" args={['#14191F', 26, 56]} />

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

      {/* Top-Left Industrial Camera Control Strip */}
      <div className="absolute top-2.5 left-2.5 flex items-center bg-[#222A32] border border-[#394550] divide-x divide-[#394550]">
        <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#9AA7B2] px-2 py-1 bg-[#1C232A]">
          <Camera className="w-3 h-3" />
          CAM
        </span>
        {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => {
          const active = cameraPreset === key;
          return (
            <button
              key={key}
              onClick={() => setCameraPreset(key)}
              className={`px-2 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-[#1D2D3D] text-[#7CB5E8]'
                  : 'text-[#9AA7B2] hover:bg-[#262F38] hover:text-[#E0E6EB]'
              }`}
            >
              {t.cameras[key]}
            </button>
          );
        })}
        <button
          onClick={toggleSensorBeams}
          title="Toggle photoelectric sensor beams"
          className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium transition-colors ${
            showSensorBeams
              ? 'bg-[#1C3026] text-[#66C792]'
              : 'text-[#9AA7B2] hover:bg-[#262F38] hover:text-[#E0E6EB]'
          }`}
        >
          {showSensorBeams ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          <span>{t.beamsLabel}</span>
        </button>
        <button
          onClick={() => (anyDoorOpen ? closeAllDoors() : toggleChamberDoor('washing'))}
          title="Toggle chamber safety inspection doors"
          className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium transition-colors ${
            anyDoorOpen
              ? 'bg-[#361E20] text-[#E87A7A]'
              : 'text-[#9AA7B2] hover:bg-[#262F38] hover:text-[#E0E6EB]'
          }`}
        >
          {anyDoorOpen ? <DoorOpen className="w-3 h-3" /> : <DoorClosed className="w-3 h-3" />}
          <span>{t.doorsLabel}</span>
        </button>
      </div>

      {/* Hover Status Readout */}
      {hoveredEquipment && (
        <div className="absolute bottom-2.5 left-2.5 pointer-events-none bg-[#222A32] border border-[#394550] text-[#E0E6EB] text-[11px] font-mono px-2.5 py-1">
          {hoveredEquipment} <span className="text-[#9AA7B2]">{t.clickInspect}</span>
        </div>
      )}

      {/* Selected Equipment Technical Inspector Panel */}
      {selectedEquipment && (
        <div className="absolute top-12 right-2.5 w-72 bg-[#222A32] border border-[#394550] text-xs z-20">
          <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#1C232A] border-b border-[#394550]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#9AA7B2]">
                <Info className="w-3 h-3 text-[#559CD6]" />
                {selectedEquipment.category}
              </div>
              <h4 className="text-xs font-semibold text-[#E0E6EB] mt-0.5 truncate">
                {selectedEquipment.name}
              </h4>
            </div>
            <button
              onClick={() => setSelectedEquipment(null)}
              className="text-[#9AA7B2] hover:text-[#E0E6EB] p-1 hover:bg-[#262F38]"
              aria-label="Close inspector"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-2.5 space-y-2">
            <div className="flex items-center justify-between bg-[#262F38] border border-[#394550] px-2 py-1 text-[11px]">
              <span className="text-[#9AA7B2]">Status</span>
              <span className="font-mono font-semibold text-[#E0E6EB]">
                {selectedEquipment.status}
              </span>
            </div>
            <div className="border border-[#394550] bg-[#171C22] divide-y divide-[#394550]">
              {Object.entries(selectedEquipment.specs).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2 px-2 py-1 text-[11px]">
                  <span className="text-[#9AA7B2]">{k}</span>
                  <span className="font-mono text-[#E0E6EB] text-right">{v}</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#9AA7B2] leading-relaxed">
              {selectedEquipment.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
