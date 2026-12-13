import React from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import { SensorId, SensorReading, SensorStatus } from '../../types/simulation';
import { SENSOR_STATUS_AZ } from '../../utils/i18nAz';
import { FACTORY_COLORS } from './FactoryMaterials';

const CONVEYOR_BEAM_SENSORS: ReadonlySet<SensorId> = new Set([
  'partPresence',
  'inputConveyor',
  'washEntry',
  'washExit',
  'rinseEntry',
  'rinseExit',
  'dryEntry',
  'dryExit',
]);

function statusColor(status: SensorStatus): string {
  switch (status) {
    case 'ACTIVE':
      return FACTORY_COLORS.statusGreen;
    case 'WARNING':
      return FACTORY_COLORS.statusYellow;
    case 'FAULT':
      return FACTORY_COLORS.statusRed;
    case 'INACTIVE':
    default:
      return '#475569';
  }
}

export const SensorVisual: React.FC = () => {
  const sensors = useSimulationStore((s) => s.snapshot.sensors);
  const showSensorBeams = useSimulationStore((s) => s.showSensorBeams);
  const setSelectedEquipment = useSimulationStore((s) => s.setSelectedEquipment);
  const setHoveredEquipment = useSimulationStore((s) => s.setHoveredEquipment);

  const sensorList = Object.values(sensors) as SensorReading[];

  const handleSelectSensor = (sensor: SensorReading, e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setSelectedEquipment({
      id: `sensor-${sensor.id}`,
      name: `${sensor.shortName} — ${sensor.name}`,
      category: 'Sənaye Sensoru',
      status: SENSOR_STATUS_AZ[sensor.status],
      specs: {
        'Sensor Kodu': sensor.id,
        'Canlı Göstərici':
          sensor.value === null
            ? 'SİQNAL İTKİSİ'
            : typeof sensor.value === 'boolean'
              ? sensor.value
                ? 'AŞKARLANDI (AKTİV)'
                : 'BOŞDUR (PASSİV)'
              : sensor.value === -99.9
                ? 'XƏTA'
                : `${sensor.value}${sensor.unit ?? ''}`,
        Diaqnostika: sensor.diagnosticMessage,
        Koordinat: `(${sensor.position[0].toFixed(1)}, ${sensor.position[1].toFixed(1)}, ${sensor.position[2].toFixed(1)})`,
      },
      description: sensor.description,
    });
  };

  return (
    <group>
      {sensorList.map((sensor) => {
        const [x, y, z] = sensor.position;
        const col = statusColor(sensor.status);
        const isLit = sensor.status !== 'INACTIVE';
        const isConveyorGate = CONVEYOR_BEAM_SENSORS.has(sensor.id);

        return (
          <group
            key={sensor.id}
            position={[x, y, z]}
            onClick={(e) => handleSelectSensor(sensor, e)}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredEquipment(`${sensor.shortName}: ${SENSOR_STATUS_AZ[sensor.status]}`);
            }}
            onPointerOut={() => setHoveredEquipment(null)}
          >
            {/* Sensor mounting bracket & housing */}
            <mesh castShadow>
              <boxGeometry args={[0.14, 0.18, 0.14]} />
              <meshStandardMaterial
                color={sensor.id === 'emergencyStop' ? '#991b1b' : '#eab308'}
                metalness={0.5}
                roughness={0.35}
              />
            </mesh>
            {/* Glowing Status LED Dome */}
            <mesh position={[0, 0.13, 0]}>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshStandardMaterial
                color={col}
                emissive={col}
                emissiveIntensity={isLit ? 2.4 : 0.15}
              />
            </mesh>

            {/* Support post down to conveyor rail for optical gates */}
            {isConveyorGate && (
              <>
                <mesh position={[0, -0.22, 0]}>
                  <cylinderGeometry args={[0.025, 0.025, 0.42, 8]} />
                  <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
                </mesh>
                {/* Opposite reflector post across the conveyor */}
                <mesh position={[0, -0.1, -z * 2]}>
                  <boxGeometry args={[0.08, 0.2, 0.08]} />
                  <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} />
                </mesh>
                {/* Optical Photoelectric Laser Beam */}
                {showSensorBeams && (
                  <mesh position={[0, -0.02, -z]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.012, 0.012, z * 1.92, 6]} />
                    <meshBasicMaterial
                      color={sensor.status === 'ACTIVE' ? '#10b981' : sensor.status === 'FAULT' ? '#ef4444' : '#38bdf8'}
                      transparent
                      opacity={sensor.status === 'ACTIVE' ? 0.85 : 0.25}
                    />
                  </mesh>
                )}
              </>
            )}
          </group>
        );
      })}
    </group>
  );
};
