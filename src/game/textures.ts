import * as THREE from 'three';
import { LevelDef } from './types';

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates the high-resolution town road & sidewalk ground texture for a level.
 * Reveals wet dark slate asphalt, painted lane dashes, crosswalk stripes, and stone curbs
 * underneath the real-time 3D carved snow layer!
 */
export function createGroundTexture(level: LevelDef, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const half = level.worldHalfSize;
  const worldToPx = (wx: number, wz: number) => ({
    x: ((wx + half) / (half * 2)) * size,
    y: ((wz + half) / (half * 2)) * size,
  });
  const worldLen = (wl: number) => (wl / (half * 2)) * size;

  // Base snowy ground (for outer areas / parks)
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.1, size * 0.5, size * 0.5, size * 0.72);
  grad.addColorStop(0, '#eef4fa');
  grad.addColorStop(1, '#dce7f2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle snow grain
  for (let i = 0; i < 4200; i++) {
    const px = hash2d(i, 1.3) * size;
    const py = hash2d(i, 7.1) * size;
    const r = 0.8 + hash2d(i, 3.7) * 2.2;
    ctx.fillStyle = hash2d(i, 9.2) > 0.5 ? 'rgba(255,255,255,0.45)' : 'rgba(175,198,220,0.28)';
    ctx.fillRect(px, py, r, r);
  }

  // Draw sidewalk concrete borders underneath roads first
  for (const sw of level.sidewalks) {
    const p = worldToPx(sw.x - sw.w * 0.5, sw.z - sw.d * 0.5);
    const pw = worldLen(sw.w);
    const pd = worldLen(sw.d);
    ctx.fillStyle = '#8b8a88';
    ctx.fillRect(p.x, p.y, pw, pd);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x + 1, p.y + 1, pw - 2, pd - 2);
  }

  // Draw dark wet slate asphalt road beds
  for (const road of level.roads) {
    const p = worldToPx(road.x - road.w * 0.5, road.z - road.d * 0.5);
    const pw = worldLen(road.w);
    const pd = worldLen(road.d);

    // Subtle stone curb rim
    ctx.fillStyle = '#626973';
    ctx.fillRect(p.x - 4, p.y - 4, pw + 8, pd + 8);

    // Asphalt core
    ctx.fillStyle = '#333b45';
    ctx.fillRect(p.x, p.y, pw, pd);

    // Asphalt speckle grain for realistic texture
    const count = Math.floor((pw * pd) / 110);
    for (let i = 0; i < count; i++) {
      const gx = p.x + hash2d(i * 1.1 + road.x, road.z) * pw;
      const gy = p.y + hash2d(i * 2.3 + road.z, road.x) * pd;
      ctx.fillStyle = hash2d(i, 4.9) > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,20,28,0.14)';
      ctx.fillRect(gx, gy, 2.2, 2.2);
    }

    // Center dashed warm-cream lane markings
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 224, 172, 0.72)';
    ctx.lineWidth = Math.max(3, worldLen(0.16));
    ctx.setLineDash([worldLen(1.1), worldLen(1.0)]);
    ctx.beginPath();
    if (road.w >= road.d) {
      const c = worldToPx(road.x, road.z);
      ctx.moveTo(p.x + worldLen(2.6), c.y);
      ctx.lineTo(p.x + pw - worldLen(2.6), c.y);
    } else {
      const c = worldToPx(road.x, road.z);
      ctx.moveTo(c.x, p.y + worldLen(2.6));
      ctx.lineTo(c.x, p.y + pd - worldLen(2.6));
    }
    ctx.stroke();
    ctx.restore();
  }

  // Draw crisp crosswalk stripes near intersections
  ctx.fillStyle = 'rgba(235, 240, 246, 0.78)';
  for (let i = 0; i < level.roads.length; i++) {
    for (let j = i + 1; j < level.roads.length; j++) {
      const a = level.roads[i];
      const b = level.roads[j];
      const horiz = a.w > a.d ? a : b;
      const vert = a.w > a.d ? b : a;
      if (horiz.w <= horiz.d || vert.d <= vert.w) continue;
      const ix = vert.x;
      const iz = horiz.z;
      const inH = Math.abs(ix - horiz.x) <= horiz.w * 0.5 - 1 && Math.abs(iz - horiz.z) <= horiz.d * 0.5;
      const inV = Math.abs(iz - vert.z) <= vert.d * 0.5 - 1 && Math.abs(ix - vert.x) <= vert.w * 0.5;
      if (!inH || !inV) continue;

      const stripeCount = 5;
      const hw = vert.w * 0.44;
      const hd = horiz.d * 0.44;
      const cwOff = horiz.d * 0.58;
      // Draw subtle crosswalk bars on sides if space
      for (const side of [-1, 1]) {
        const cx = ix + side * (vert.w * 0.5 + cwOff * 0.25);
        if (Math.abs(cx - horiz.x) < horiz.w * 0.45) {
          for (let s = 0; s < stripeCount; s++) {
            const t = (s / (stripeCount - 1)) * 2 - 1;
            const pt = worldToPx(cx - 0.35, iz + t * (hd * 0.78) - 0.16);
            ctx.fillRect(pt.x, pt.y, worldLen(0.7), worldLen(0.32));
          }
        }
        const cz = iz + side * (horiz.d * 0.5 + cwOff * 0.25);
        if (Math.abs(cz - vert.z) < vert.d * 0.45) {
          for (let s = 0; s < stripeCount; s++) {
            const t = (s / (stripeCount - 1)) * 2 - 1;
            const pt = worldToPx(ix + t * (hw * 0.78) - 0.16, cz - 0.35);
            ctx.fillRect(pt.x, pt.y, worldLen(0.32), worldLen(0.7));
          }
        }
      }
    }
  }

  // Draw shimmering ice patches onto asphalt
  for (const ice of level.iceZones) {
    const c = worldToPx(ice.x, ice.z);
    const rx = worldLen(ice.rx);
    const ry = worldLen(ice.rz);
    const ig = ctx.createRadialGradient(c.x, c.y, rx * 0.15, c.x, c.y, Math.max(rx, ry));
    ig.addColorStop(0, 'rgba(135, 200, 240, 0.72)');
    ig.addColorStop(0.7, 'rgba(110, 178, 224, 0.45)');
    ig.addColorStop(1, 'rgba(110, 178, 224, 0)');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = ig;
    ctx.fill();
    ctx.strokeStyle = 'rgba(210, 240, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x - rx * 0.4, c.y - ry * 0.2);
    ctx.lineTo(c.x + rx * 0.25, c.y + ry * 0.3);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a delicate snow sparkle roughness texture (linear space)
 * so sunlit snow twinkles naturally without looking like plastic.
 */
export function createSnowRoughnessTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgb(218,218,218)';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = hash2d(i, 5.1) * size;
    const y = hash2d(i, 8.7) * size;
    const glisten = hash2d(i, 2.9);
    if (glisten > 0.88) {
      ctx.fillStyle = 'rgb(68,68,68)'; // bright micro-crystal glint
      ctx.fillRect(x, y, 2, 2);
    } else if (glisten > 0.45) {
      ctx.fillStyle = 'rgb(235,235,235)';
      ctx.fillRect(x, y, 3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

/**
 * Soft radial puff texture for snow spray, falling flakes, and chimney smoke.
 */
export function createSoftPuffTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 2, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(246,250,255,0.82)');
  grad.addColorStop(1, 'rgba(235,244,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft radial contact shadow decal to ground the truck, cars, and trees cleanly.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.08, size * 0.5, size * 0.5, size * 0.48);
  grad.addColorStop(0, 'rgba(22, 34, 52, 0.55)');
  grad.addColorStop(0.65, 'rgba(28, 42, 64, 0.24)');
  grad.addColorStop(1, 'rgba(28, 42, 64, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
