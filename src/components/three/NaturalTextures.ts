import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

let cachedPetalTex: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null;
export function getBotanicalPetalTextures() {
  if (cachedPetalTex) return cachedPetalTex;

  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  // Neutral white/soft rose base so vertexColors multiply cleanly without darkening too much
  const grad = ctx.createLinearGradient(0, 512, 0, 0);
  grad.addColorStop(0, '#c8b6ba');
  grad.addColorStop(0.55, '#f2e4e6');
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Fine organic botanical petal veins radiating upward from petal throat
  for (let i = 0; i < 46; i++) {
    const startX = 256 + (Math.random() - 0.5) * 90;
    const endX = (i / 45) * 512 + (Math.random() - 0.5) * 18;
    const ctrlX = (startX + endX) * 0.5 + (Math.random() - 0.5) * 28;

    ctx.strokeStyle = `rgba(110, 45, 62, ${0.04 + Math.random() * 0.06})`;
    ctx.lineWidth = 0.8 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(startX, 512);
    ctx.quadraticCurveTo(ctrlX, 260, endX, 12);
    ctx.stroke();

    bctx.strokeStyle = `rgba(215, 215, 215, ${0.12 + Math.random() * 0.14})`;
    bctx.lineWidth = 1.2 + Math.random() * 1.6;
    bctx.beginPath();
    bctx.moveTo(startX, 512);
    bctx.quadraticCurveTo(ctrlX, 260, endX, 12);
    bctx.stroke();
  }

  // Soft velvety micro-grain
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const alpha = Math.random() * 0.045;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(80,20,35,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(bc);
  cachedPetalTex = { map, bump };
  return cachedPetalTex;
}

let cachedButtercream: { bump: THREE.CanvasTexture } | null = null;
export function getButtercreamTextures() {
  if (cachedButtercream) return cachedButtercream;
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 256);

  // Horizontal artisanal spatula buttercream texture
  for (let y = 0; y < 256; y += 3) {
    const v = 116 + Math.floor(Math.sin(y * 0.18) * 14 + (Math.random() - 0.5) * 12);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 512, 2);
  }
  const bump = new THREE.CanvasTexture(c);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 1);
  cachedButtercream = { bump };
  return cachedButtercream;
}

let cachedLinen: { bump: THREE.CanvasTexture } | null = null;
export function getLinenPaperTextures() {
  if (cachedLinen) return cachedLinen;
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 256; i += 2) {
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(i, 0, 1, 256);
    ctx.fillRect(0, i, 256, 1);
  }
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  const bump = new THREE.CanvasTexture(c);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(4, 4);
  cachedLinen = { bump };
  return cachedLinen;
}

let cachedQuartz: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null;
export function getRoseQuartzTextures() {
  if (cachedQuartz) return cachedQuartz;
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  const grad = ctx.createRadialGradient(200, 170, 20, 256, 256, 340);
  grad.addColorStop(0, '#fae2e2');
  grad.addColorStop(0.45, '#df9da4');
  grad.addColorStop(0.85, '#bd6f7c');
  grad.addColorStop(1, '#984c5b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft cloudy mineral marbling (zero harsh jagged strokes)
  for (let i = 0; i < 18; i++) {
    const cx = 60 + Math.random() * 390;
    const cy = 60 + Math.random() * 390;
    const r = 60 + Math.random() * 140;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255, 240, 242, 0.14)' : 'rgba(140, 58, 74, 0.1)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(bc);
  cachedQuartz = { map, bump };
  return cachedQuartz;
}
