import React, { useMemo } from 'react';
import * as THREE from 'three';

interface StationNameplateProps {
  title: string;
  subtitle: string;
  accentHex: string;
  position: [number, number, number];
}

export const StationNameplate: React.FC<StationNameplateProps> = ({
  title,
  subtitle,
  accentHex,
  position,
}) => {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 512, 96);

      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 14, 96);
      ctx.fillRect(498, 0, 14, 96);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 508, 92);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 34px "Segoe UI", Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 256, 36);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 20px Consolas, monospace';
      ctx.fillText(subtitle, 256, 70);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }, [title, subtitle, accentHex]);

  return (
    <group position={position}>
      <mesh position={[0, 0, -0.035]} castShadow>
        <boxGeometry args={[2.22, 0.4, 0.06]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh>
        <planeGeometry args={[2.15, 0.36]} />
        <meshStandardMaterial map={texture} roughness={0.35} metalness={0.25} />
      </mesh>
    </group>
  );
};
