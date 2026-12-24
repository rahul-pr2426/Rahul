import * as THREE from 'three';

/**
 * Generates a smooth, fully 3D sculpted puffy heart (zero flat extruded sides or blocky edges).
 * Based on a continuous spherical heart surface deformation so every viewing angle is silky smooth.
 */
export function createSculptedHeartGeometry(scale = 1): THREE.BufferGeometry {
  const segU = 42;
  const segV = 34;
  const geom = new THREE.SphereGeometry(1, segU, segV);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x;
    const ny = v.y;
    const nz = v.z;

    // Normalized spherical angles
    const lenXZ = Math.sqrt(nx * nx + nz * nz);
    const yNorm = ny; // -1..1

    // Smooth heart silhouette modulation in X and Y
    const topCleft = Math.max(0, yNorm);
    const dip = Math.exp(-Math.pow(nx * 2.4, 2)) * Math.pow(topCleft, 1.35) * 0.44;
    const lobeExpand = Math.sin(Math.max(0, (yNorm + 0.15) * 1.15) * Math.PI * 0.65) * 0.28;
    const bottomTaper = yNorm < 0 ? 1 - Math.pow(-yNorm, 1.35) * 0.72 : 1;

    const x = nx * (1.06 + lobeExpand) * bottomTaper * scale;
    const y = (yNorm * 1.02 - dip + (1 - Math.abs(nx)) * 0.08 * topCleft) * scale;

    // Smooth pillowy Z depth that tapers gently toward heart edges and bottom tip
    const edgeFactor = Math.max(0.25, 1 - 0.35 * Math.pow(yNorm < 0 ? -yNorm : 0, 1.3));
    const z = nz * 0.48 * edgeFactor * (1 + 0.12 * (1 - lenXZ)) * scale;

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  geom.center();
  return geom;
}

/**
 * Generates a high-resolution organic curved rose petal BufferGeometry with smooth
 * rounded edges, cupped belly, gently curled rim, and baked per-vertex rose gradient colors.
 */
export function createRosePetalGeometry(
  width = 0.72,
  height = 0.78,
  cup = 0.28,
  baseHex = '#580720',
  midHex = '#be185d',
  tipHex = '#fbcfe8'
): THREE.BufferGeometry {
  const segU = 20;
  const segV = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cBase = new THREE.Color(baseHex);
  const cMid = new THREE.Color(midHex);
  const cTip = new THREE.Color(tipHex);
  const tmpColor = new THREE.Color();

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = base attachment, 1 = soft outer edge

    // Smooth organic rounded rose-petal width profile
    const profile = Math.pow(Math.sin(Math.min(1, v * 0.92 + 0.08) * Math.PI * 0.88), 0.52);
    const y = v * height;

    // Smooth vertex color gradient from velvety dark throat to luminous petal edge
    if (v < 0.5) {
      tmpColor.lerpColors(cBase, cMid, v / 0.5);
    } else {
      tmpColor.lerpColors(cMid, cTip, Math.pow((v - 0.5) / 0.5, 1.25));
    }

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0..1
      const nu = (u - 0.5) * 2; // -1..1

      const x = nu * width * 0.5 * profile;

      // Soft cupped belly curving inward at base, plus delicate outward reflex curl near rim
      const belly = (1 - nu * nu * 0.85) * cup * Math.sin(v * Math.PI * 0.86);
      const lipReflex = Math.pow(Math.max(0, v - 0.6) / 0.4, 2.1) * (cup * 1.15);
      // Slight organic wave along the upper rim so petals don't look geometric
      const rimWave = Math.sin(nu * Math.PI * 1.5) * 0.018 * Math.pow(v, 2);
      const z = belly - lipReflex + rimWave;

      // Subtle rounded top curve
      const topArch = (1 - nu * nu) * 0.035 * Math.pow(v, 2);

      positions.push(x, y + topArch, z);
      uvs.push(u, v);
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a soft radial glow CanvasTexture for bokeh particles & halos.
 */
let cachedGlowTexture: THREE.CanvasTexture | null = null;
export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTexture) return cachedGlowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.22, 'rgba(255, 232, 240, 0.85)');
  grad.addColorStop(0.55, 'rgba(244, 150, 190, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  cachedGlowTexture = new THREE.CanvasTexture(canvas);
  return cachedGlowTexture;
}
