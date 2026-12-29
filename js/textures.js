import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createRng(seed = 2027) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 1. Warm Honeyed Oak Theatre Stage Planks Texture (Albedo + Grain Bump!)
function createStageWoodMaps() {
  const size = 512;
  const alb = makeCanvas(size, size);
  const actx = alb.getContext('2d');
  const bmp = makeCanvas(size, size);
  const bctx = bmp.getContext('2d');
  const rng = createRng(5127);

  const g = actx.createRadialGradient(256, 256, 20, 256, 256, 360);
  g.addColorStop(0.0, '#8d5630');
  g.addColorStop(0.6, '#65391d');
  g.addColorStop(1.0, '#361a0c');
  actx.fillStyle = g;
  actx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Horizontal stage plank seams + subtle wood grain
  const planks = 8;
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    actx.fillStyle = p % 2 === 0 ? 'rgba(255, 210, 150, 0.05)' : 'rgba(18, 7, 2, 0.09)';
    actx.fillRect(0, y0, size, ph);

    actx.fillStyle = 'rgba(22, 9, 3, 0.55)';
    actx.fillRect(0, y0, size, 2.5);
    bctx.fillStyle = '#282828';
    bctx.fillRect(0, y0, size, 3);

    for (let i = 0; i < 24; i++) {
      const gy = y0 + 4 + rng() * (ph - 8);
      actx.strokeStyle = rng() > 0.5 ? 'rgba(255, 205, 145, 0.11)' : 'rgba(30, 12, 4, 0.16)';
      actx.lineWidth = 1 + rng() * 2.5;
      actx.beginPath();
      actx.moveTo(0, gy);
      actx.bezierCurveTo(170, gy + (rng() - 0.5) * 8, 340, gy + (rng() - 0.5) * 8, size, gy);
      actx.stroke();
    }
  }

  // Inlaid brass stage front edge trim strip
  actx.strokeStyle = 'rgba(248, 206, 102, 0.55)';
  actx.lineWidth = 5;
  actx.beginPath();
  actx.arc(256, 256, 232, 0, Math.PI * 2);
  actx.stroke();

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bmp);
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

// 2. Plush Pleated Velvet Jazz-Club Theatre Curtain Backdrop
function createVelvetCurtainTexture() {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Vertical sumptuous plum-burgundy stage curtain folds
  const folds = 14;
  const fw = w / folds;
  for (let i = 0; i < folds; i++) {
    const x0 = i * fw;
    const fg = ctx.createLinearGradient(x0, 0, x0 + fw, 0);
    fg.addColorStop(0.0, '#190b1f');
    fg.addColorStop(0.32, '#41183b');
    fg.addColorStop(0.55, '#59204a');
    fg.addColorStop(0.85, '#270f2b');
    fg.addColorStop(1.0, '#140818');
    ctx.fillStyle = fg;
    ctx.fillRect(x0, 0, fw + 1, h);
  }

  // Warm overhead theatrical spotlight vignette falloff
  const vg = ctx.createRadialGradient(256, 175, 25, 256, 256, 330);
  vg.addColorStop(0.0, 'rgba(255, 210, 140, 0.24)');
  vg.addColorStop(0.55, 'rgba(120, 48, 92, 0.06)');
  vg.addColorStop(1.0, 'rgba(8, 3, 12, 0.72)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 3. Soft Matte-Clay / Satin Vinyl Micro-Grain Bump Map (Makes 3D Characters Feel Like Designer Vinyl Art Toys!)
function createVinylClayBump() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = createRng(7711);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const v = Math.floor(110 + rng() * 36);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rng() * size, rng() * size, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

// 4. Soft Additive Spotlight / Bokeh Glow Sprite
function createGlowTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(255,255,255,0.96)');
  g.addColorStop(0.35, 'rgba(255,230,156,0.48)');
  g.addColorStop(1.0, 'rgba(255,190,100,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 5. Lush Warm Theatrical Softbox Dome PMREM (Makes Glossy Vinyl Eyes, Cheeks & Brass Gleam Like Pixar!)
function createStageEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();

  const domeCanvas = makeCanvas(512, 256);
  const dctx = domeCanvas.getContext('2d');
  const vg = dctx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0.0, '#fff4dc');
  vg.addColorStop(0.28, '#ffcf8f');
  vg.addColorStop(0.54, '#7d3a5e');
  vg.addColorStop(0.80, '#2a1228');
  vg.addColorStop(1.0, '#120814');
  dctx.fillStyle = vg;
  dctx.fillRect(0, 0, 512, 256);

  const lights = [
    [140, 54, 115, 'rgba(255, 252, 240, 0.92)'],
    [372, 62, 105, 'rgba(255, 206, 138, 0.78)'],
    [256, 30, 140, 'rgba(255, 242, 210, 0.80)'],
    [70, 145, 70, 'rgba(128, 224, 255, 0.45)'],
    [440, 145, 70, 'rgba(255, 132, 178, 0.48)'],
  ];
  for (const [bx, by, br, col] of lights) {
    const bg = dctx.createRadialGradient(bx, by, 3, bx, by, br);
    bg.addColorStop(0, col);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = bg;
    dctx.beginPath();
    dctx.arc(bx, by, br, 0, Math.PI * 2);
    dctx.fill();
  }

  const domeTex = new THREE.CanvasTexture(domeCanvas);
  domeTex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 20),
    new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide })
  );
  s.add(dome);

  const rt = pmrem.fromScene(s, 0.04);
  domeTex.dispose();
  pmrem.dispose();
  return rt.texture;
}

export function createChoirTextures(renderer) {
  const wood = createStageWoodMaps();
  return {
    stageWood: wood.map,
    stageBump: wood.bumpMap,
    curtain: createVelvetCurtainTexture(),
    vinylBump: createVinylClayBump(),
    glow: createGlowTexture(),
    envMap: createStageEnvMap(renderer),
  };
}
