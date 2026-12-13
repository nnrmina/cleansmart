import * as THREE from 'three';

export const FACTORY_COLORS = {
  stainless: '#b8c4cf',
  stainlessDark: '#7a8796',
  frameSteel: '#26303d',
  frameDark: '#161d26',
  beltRubber: '#1f242b',
  safetyYellow: '#eab308',
  washAccent: '#0284c7',
  rinseAccent: '#06b6d4',
  dryAccent: '#f97316',
  pipeBlue: '#0ea5e9',
  pipeClean: '#38bdf8',
  pipeDrain: '#475569',
  brass: '#ca8a04',
  copper: '#b45309',
  floorBase: '#131922',
  statusGreen: '#10b981',
  statusYellow: '#f59e0b',
  statusRed: '#ef4444',
  statusOff: '#334155',
} as const;

export function createBeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle industrial rubber ribs / chevron texture
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = '#28303b';
      ctx.fillRect(x, 0, 8, 256);
      ctx.fillStyle = '#12161c';
      ctx.fillRect(x + 8, 0, 3, 256);
    }

    // Side tracking edges
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 14);
    ctx.fillRect(0, 242, 256, 14);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 1);
  return tex;
}
