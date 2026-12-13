import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { STATE_LABELS_AZ, WARNING_LIGHT_AZ } from '../../utils/i18nAz';
import { FACTORY_COLORS } from './FactoryMaterials';

export const FactoryInfrastructure: React.FC = () => {
  const snapshot = useSimulationStore((s) => s.snapshot);
  const triggerEmergencyStop = useSimulationStore((s) => s.triggerEmergencyStop);
  const releaseEmergencyStop = useSimulationStore((s) => s.releaseEmergencyStop);
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  const warningLight = snapshot.actuators.warningLight;
  const isEStop = snapshot.faults.emergencyStop || snapshot.state === 'EMERGENCY_STOP';

  const handleSelectCabinet = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setSelectedEquipment({
      id: 'mcc-cabinet-01',
      name: 'Əsas Elektrik və PLC İdarəetmə Şkafı (MCC-01)',
      category: 'Avtomatika və Enerji',
      status: STATE_LABELS_AZ[snapshot.state],
      specs: {
        Nəzarətçi: 'SmartClean Sənaye PLC v2.4',
        Qidalanma: '400V 3-Faza / 24V Təhlükəsizlik Dövrəsi',
        'Siqnal Qülləsi': WARNING_LIGHT_AZ[warningLight],
        'Səsli Siqnal': snapshot.actuators.alarmSystem ? 'HƏYƏCAN' : 'SƏSSİZ',
        'Təhlükəsizlik': isEStop ? 'AÇIQ (E-STOP BASILIB)' : 'NORMAL',
      },
      description:
        'Mərkəzi PLC kontrolleri, mühərrik sürücüləri, istilik təhlükəsizlik releləri və 3 rəngli siqnal işıq qülləsini özündə birləşdirən elektrik şkafı.',
    });
  };

  const handleToggleEStop = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (isEStop) {
      releaseEmergencyStop();
    } else {
      triggerEmergencyStop();
    }
  };

  return (
    <group>
      {/* Industrial Epoxy Concrete Factory Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[46, 28]} />
        <meshStandardMaterial color="#121821" roughness={0.76} metalness={0.18} />
      </mesh>

      {/* Subtle Technical Grid Lines on Floor */}
      <gridHelper args={[44, 44, '#1e293b', '#17202c']} position={[0, 0.005, 0]} />

      {/* Yellow Safety Perimeter Floor Markings around the Production Line */}
      {[
        { pos: [0, 0.01, 2.75] as [number, number, number], size: [23.6, 0.01, 0.14] as [number, number, number] },
        { pos: [0, 0.01, -3.55] as [number, number, number], size: [23.6, 0.01, 0.14] as [number, number, number] },
        { pos: [-11.8, 0.01, -0.4] as [number, number, number], size: [0.14, 0.01, 6.44] as [number, number, number] },
        { pos: [11.8, 0.01, -0.4] as [number, number, number], size: [0.14, 0.01, 6.44] as [number, number, number] },
      ].map((line, i) => (
        <mesh key={i} position={line.pos} receiveShadow>
          <boxGeometry args={line.size} />
          <meshStandardMaterial color={FACTORY_COLORS.safetyYellow} roughness={0.55} />
        </mesh>
      ))}

      {/* Back Structural Steel I-Beam Columns & Overhead Gantry Beam */}
      {[-11, -5.5, 0, 5.5, 11].map((cx, i) => (
        <group key={i} position={[cx, 0, -5.8]}>
          <mesh position={[0, 3.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.35, 7.2, 0.35]} />
            <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.42} />
          </mesh>
          {/* Steel base plate */}
          <mesh position={[0, 0.06, 0]} receiveShadow>
            <boxGeometry args={[0.62, 0.12, 0.62]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Overhead structural gantry beam */}
      <mesh position={[0, 6.8, -5.8]} castShadow>
        <boxGeometry args={[24, 0.42, 0.38]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.38} />
      </mesh>
      {/* Overhead high-bay industrial light fixtures */}
      {[-6, 0, 6].map((lx, i) => (
        <group key={i} position={[lx, 6.5, -1.2]}>
          <mesh>
            <boxGeometry args={[1.6, 0.12, 0.45]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.07, 0]}>
            <boxGeometry args={[1.45, 0.03, 0.36]} />
            <meshStandardMaterial
              color="#f8fafc"
              emissive="#e0f2fe"
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>
      ))}

      {/* Rear Cable Tray & Utility Piping Rack running along the production line */}
      <mesh position={[0, 3.8, -2.5]} castShadow>
        <boxGeometry args={[18.5, 0.1, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[0, 3.92, -2.55]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 18.2, 12]} />
        <meshStandardMaterial color={FACTORY_COLORS.pipeBlue} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 3.92, -2.42]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 18.2, 12]} />
        <meshStandardMaterial color={FACTORY_COLORS.dryAccent} metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Main Electrical & PLC Control Cabinet (MCC-01) at far rear-left */}
      <group
        position={[-11.6, 0, -2.2]}
        onClick={handleSelectCabinet}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredEquipment('Əsas PLC İdarəetmə Şkafı (MCC-01)');
        }}
        onPointerOut={() => setHoveredEquipment(null)}
      >
        {/* Cabinet body */}
        <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 2.5, 0.85]} />
          <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.32} />
        </mesh>
        {/* Base plinth */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[1.62, 0.16, 0.92]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.5} />
        </mesh>
        {/* Front HMI screen panel */}
        <mesh position={[-0.22, 1.72, 0.44]}>
          <boxGeometry args={[0.68, 0.46, 0.04]} />
          <meshStandardMaterial
            color="#0ea5e9"
            emissive={isEStop ? '#ef4444' : '#0284c7'}
            emissiveIntensity={0.85}
            roughness={0.2}
          />
        </mesh>
        {/* High-voltage warning triangle plaque */}
        <mesh position={[0.42, 1.72, 0.44]}>
          <boxGeometry args={[0.24, 0.24, 0.02]} />
          <meshStandardMaterial color={FACTORY_COLORS.safetyYellow} roughness={0.4} />
        </mesh>
        {/* Rotary main disconnect switch */}
        <mesh position={[0.42, 1.2, 0.45]}>
          <boxGeometry args={[0.18, 0.18, 0.06]} />
          <meshStandardMaterial color="#dc2626" roughness={0.35} />
        </mesh>

        {/* 3-Tier Industrial Stack Warning Light Tower on Cabinet Roof */}
        <group position={[0.45, 2.6, 0]}>
          {/* Pole */}
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.44, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Green lens (Normal operation) */}
          <mesh position={[0, 0.52, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.16, 16]} />
            <meshStandardMaterial
              color={FACTORY_COLORS.statusGreen}
              emissive={FACTORY_COLORS.statusGreen}
              emissiveIntensity={warningLight === 'GREEN' ? 2.8 : 0.08}
            />
          </mesh>
          {/* Yellow lens (Warning / Paused) */}
          <mesh position={[0, 0.7, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.16, 16]} />
            <meshStandardMaterial
              color={FACTORY_COLORS.statusYellow}
              emissive={FACTORY_COLORS.statusYellow}
              emissiveIntensity={warningLight === 'YELLOW' ? 2.8 : 0.08}
            />
          </mesh>
          {/* Red lens (Error / E-Stop) */}
          <mesh position={[0, 0.88, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.16, 16]} />
            <meshStandardMaterial
              color={FACTORY_COLORS.statusRed}
              emissive={FACTORY_COLORS.statusRed}
              emissiveIntensity={warningLight === 'RED' ? 3.5 : 0.08}
            />
          </mesh>
          {/* Top cap */}
          <mesh position={[0, 0.99, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.05, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} />
          </mesh>
        </group>
      </group>

      {/* Interactive Operator Emergency Stop Safety Pedestal (front-left) */}
      <group
        position={[-8.6, 0, 2.15]}
        onClick={handleToggleEStop}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredEquipment(
            isEStop
              ? 'Təcili Dayanma Düyməsi — Kilidi AÇMAQ üçün klikləyin'
              : 'Təcili Dayanma Düyməsi — E-Stop AKTİV etmək üçün klikləyin'
          );
        }}
        onPointerOut={() => setHoveredEquipment(null)}
      >
        {/* Base plate */}
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[0.42, 0.08, 0.42]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} />
        </mesh>
        {/* Safety yellow steel post */}
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[0.14, 1.2, 0.14]} />
          <meshStandardMaterial color={FACTORY_COLORS.safetyYellow} metalness={0.4} roughness={0.35} />
        </mesh>
        {/* E-Stop enclosure box */}
        <mesh position={[0, 1.32, 0]} castShadow>
          <boxGeometry args={[0.28, 0.24, 0.28]} />
          <meshStandardMaterial color={FACTORY_COLORS.safetyYellow} roughness={0.35} />
        </mesh>
        {/* Red Mushroom Emergency Stop Button (depresses when active) */}
        <mesh position={[0, isEStop ? 1.46 : 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.075, 0.09, 20]} />
          <meshStandardMaterial
            color="#dc2626"
            emissive="#ef4444"
            emissiveIntensity={isEStop ? 2.4 : 0.2}
            roughness={0.28}
          />
        </mesh>
      </group>
    </group>
  );
};
