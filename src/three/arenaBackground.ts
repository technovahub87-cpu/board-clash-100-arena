import * as THREE from 'three';

export interface RoyalMidnightBackground {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  resize: (aspect: number) => void;
  update: (deltaSeconds: number) => void;
  dispose: () => void;
}

const WIDTH = 1536;
const MIN_HEIGHT = 768;
const MAX_HEIGHT = 1800;
const BACKDROP_Z = -28;

function roundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width * 0.5, height * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRidge(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  y: number,
  amplitude: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, y + amplitude * 0.32);
  ctx.bezierCurveTo(
    width * 0.13, y - amplitude * 0.28,
    width * 0.22, y + amplitude * 0.62,
    width * 0.36, y + amplitude * 0.08
  );
  ctx.bezierCurveTo(
    width * 0.48, y - amplitude * 0.34,
    width * 0.56, y + amplitude * 0.48,
    width * 0.68, y + amplitude * 0.04
  );
  ctx.bezierCurveTo(
    width * 0.81, y - amplitude * 0.24,
    width * 0.89, y + amplitude * 0.56,
    width, y - amplitude * 0.02
  );
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSpire(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  color: string,
  alpha: number,
  goldAccent = false
) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(108,145,180,0.22)';
  ctx.lineWidth = 1.5;

  // A tapered, slightly curved royal minaret with a lantern crown.
  ctx.beginPath();
  ctx.moveTo(-25, 0);
  ctx.lineTo(-19, -106);
  ctx.quadraticCurveTo(-15, -122, -9, -128);
  ctx.lineTo(-7, -160);
  ctx.quadraticCurveTo(0, -174, 7, -160);
  ctx.lineTo(9, -128);
  ctx.quadraticCurveTo(16, -121, 19, -106);
  ctx.lineTo(25, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-32, -103);
  ctx.quadraticCurveTo(0, -122, 32, -103);
  ctx.lineTo(28, -91);
  ctx.lineTo(-28, -91);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-14, -129);
  ctx.quadraticCurveTo(0, -146, 14, -129);
  ctx.stroke();

  ctx.fillStyle = goldAccent ? 'rgba(204,174,119,0.62)' : 'rgba(125,158,190,0.30)';
  for (const wy of [-78, -52, -27]) {
    ctx.beginPath();
    ctx.ellipse(0, wy, 4.2, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (goldAccent) {
    ctx.strokeStyle = 'rgba(211,178,120,0.30)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -174);
    ctx.lineTo(0, -188);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPalace(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  opacity: number,
  palette: { body: string; edge: string; window: string }
) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.globalAlpha = opacity;

  const body = palette.body;
  const edge = palette.edge;
  const window = palette.window;
  const fill = (top: string, bottom: string, yTop: number, yBottom: number) => {
    const g = ctx.createLinearGradient(0, yTop, 0, yBottom);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
  };

  // Broad lower palace mass with softly stepped rooflines.
  ctx.fillStyle = fill('#29496b', '#101f37', -205, 0);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-255, 0);
  ctx.lineTo(-255, -82);
  ctx.quadraticCurveTo(-218, -98, -181, -82);
  ctx.lineTo(-181, -132);
  ctx.quadraticCurveTo(-150, -150, -119, -132);
  ctx.lineTo(-119, -91);
  ctx.lineTo(-74, -91);
  ctx.lineTo(-74, -178);
  ctx.quadraticCurveTo(-38, -202, 0, -178);
  ctx.quadraticCurveTo(38, -202, 74, -178);
  ctx.lineTo(74, -91);
  ctx.lineTo(119, -91);
  ctx.lineTo(119, -132);
  ctx.quadraticCurveTo(150, -150, 181, -132);
  ctx.lineTo(181, -82);
  ctx.quadraticCurveTo(218, -98, 255, -82);
  ctx.lineTo(255, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Central domed hall.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-88, -91);
  ctx.lineTo(-88, -151);
  ctx.quadraticCurveTo(-74, -181, -48, -185);
  ctx.quadraticCurveTo(-28, -231, 0, -237);
  ctx.quadraticCurveTo(28, -231, 48, -185);
  ctx.quadraticCurveTo(74, -181, 88, -151);
  ctx.lineTo(88, -91);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(155,181,207,0.20)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-45, -185);
  ctx.quadraticCurveTo(0, -246, 45, -185);
  ctx.stroke();

  // Side pavilions, each with a curved roof and small finial.
  for (const side of [-1, 1]) {
    const sx = side * 151;
    ctx.fillStyle = fill('#345678', '#142943', -160, -2);
    ctx.beginPath();
    ctx.moveTo(sx - 49, -78);
    ctx.lineTo(sx - 49, -132);
    ctx.quadraticCurveTo(sx - 39, -160, sx, -168);
    ctx.quadraticCurveTo(sx + 39, -160, sx + 49, -132);
    ctx.lineTo(sx + 49, -78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx, -168);
    ctx.lineTo(sx, -186);
    ctx.stroke();
  }

  // Recessed arches and warm, restrained window lights.
  ctx.fillStyle = 'rgba(5,14,27,0.70)';
  ctx.strokeStyle = 'rgba(115,151,183,0.24)';
  ctx.lineWidth = 1.4;
  for (const wx of [-205, -151, -93, -46, 0, 46, 93, 151, 205]) {
    const wy = wx === 0 ? -112 : wx === -46 || wx === 46 ? -111 : -66;
    const ww = wx === 0 ? 12 : 8;
    const wh = wx === 0 ? 36 : 25;
    ctx.beginPath();
    ctx.moveTo(wx - ww, 0);
    ctx.lineTo(wx - ww, wy);
    ctx.quadraticCurveTo(wx, wy - wh * 1.1, wx + ww, wy);
    ctx.lineTo(wx + ww, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = window;
    ctx.globalAlpha = opacity * 0.72;
    ctx.fillRect(wx - 1.3, wy + 9, 2.6, Math.max(6, wh * 0.38));
    ctx.globalAlpha = opacity;
    ctx.fillStyle = 'rgba(5,14,27,0.70)';
  }

  // Fine cornice bands catch a little moonlit blue and champagne.
  ctx.strokeStyle = 'rgba(145,173,198,0.25)';
  ctx.lineWidth = 2;
  for (const yy of [-84, -132]) {
    ctx.beginPath();
    ctx.moveTo(-248, yy);
    ctx.lineTo(248, yy);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(195,164,111,0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-88, -91);
  ctx.lineTo(88, -91);
  ctx.stroke();

  // Corner turrets with rounded onion domes, not hard cylinders.
  for (const tx of [-224, 224]) {
    ctx.fillStyle = '#1a3452';
    ctx.beginPath();
    ctx.moveTo(tx - 22, -74);
    ctx.lineTo(tx - 22, -143);
    ctx.quadraticCurveTo(tx - 19, -158, tx, -164);
    ctx.quadraticCurveTo(tx + 19, -158, tx + 22, -143);
    ctx.lineTo(tx + 22, -74);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx - 28, -143);
    ctx.quadraticCurveTo(tx, -184, tx + 28, -143);
    ctx.quadraticCurveTo(tx, -128, tx - 28, -143);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = window;
    ctx.globalAlpha = opacity * 0.55;
    ctx.beginPath();
    ctx.ellipse(tx, -109, 3, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawAtmosphericMist(
  ctx: CanvasRenderingContext2D,
  width: number,
  y: number,
  phase: number,
  strength: number,
  thickness: number
) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.filter = 'blur(24px)';
  const mist = ctx.createLinearGradient(0, y - thickness, 0, y + thickness);
  mist.addColorStop(0, 'rgba(88,132,177,0)');
  mist.addColorStop(0.38, 'rgba(102,148,190,0.32)');
  mist.addColorStop(0.58, 'rgba(167,153,126,0.12)');
  mist.addColorStop(1, 'rgba(40,76,116,0)');
  ctx.strokeStyle = mist;
  ctx.lineCap = 'round';
  ctx.lineWidth = thickness * 0.78;
  ctx.globalAlpha = strength;

  // Two long, feathered ribbons with a deliberate quiet gap behind the board.
  ctx.beginPath();
  ctx.moveTo(-100, y + Math.sin(phase) * 8);
  ctx.bezierCurveTo(
    width * 0.08, y - 22 + Math.cos(phase * 0.7) * 12,
    width * 0.19, y + 24 + Math.sin(phase * 0.8) * 10,
    width * 0.34, y - 4
  );
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(width * 0.66, y + Math.sin(phase + 0.9) * 7);
  ctx.bezierCurveTo(
    width * 0.80, y - 20 + Math.cos(phase * 0.8) * 10,
    width * 0.91, y + 22 + Math.sin(phase) * 9,
    width + 100, y - 3
  );
  ctx.stroke();
  ctx.restore();
}

function drawSubtleStars(ctx: CanvasRenderingContext2D, width: number, height: number) {
  // Deterministic, sparse star field. Keep the board's central lane almost empty.
  let seed = 73191;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 112; i++) {
    const side = random() < 0.5 ? 0 : 1;
    const x = side === 0 ? random() * width * 0.34 : width * (0.66 + random() * 0.34);
    const y = height * (0.035 + random() * 0.57);
    const radius = 0.45 + random() * 1.05;
    const alpha = 0.16 + random() * 0.30;
    ctx.fillStyle = `rgba(190,211,239,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (i % 19 === 0) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 5.5);
      glow.addColorStop(0, 'rgba(123,166,220,0.18)');
      glow.addColorStop(1, 'rgba(123,166,220,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, radius * 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function paintRoyalMidnightPanorama(canvas: HTMLCanvasElement, aspect: number) {
  const height = THREE.MathUtils.clamp(WIDTH / Math.max(0.42, aspect), MIN_HEIGHT, MAX_HEIGHT);
  canvas.width = WIDTH;
  canvas.height = Math.round(height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create Royal Midnight background canvas');
  const h = canvas.height;

  // Deep sapphire sky with a restrained moonlit gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#050b1c');
  sky.addColorStop(0.24, '#0a1730');
  sky.addColorStop(0.48, '#10264a');
  sky.addColorStop(0.68, '#132b50');
  sky.addColorStop(0.86, '#0b1d39');
  sky.addColorStop(1, '#061226');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, h);

  const moonGlow = ctx.createRadialGradient(WIDTH * 0.15, h * 0.48, 8, WIDTH * 0.15, h * 0.48, WIDTH * 0.40);
  moonGlow.addColorStop(0, 'rgba(91,137,202,0.40)');
  moonGlow.addColorStop(0.42, 'rgba(62,105,171,0.22)');
  moonGlow.addColorStop(0.72, 'rgba(37,73,130,0.09)');
  moonGlow.addColorStop(1, 'rgba(9,23,43,0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, WIDTH, h);

  const farGlow = ctx.createRadialGradient(WIDTH * 0.87, h * 0.54, 5, WIDTH * 0.87, h * 0.54, WIDTH * 0.38);
  farGlow.addColorStop(0, 'rgba(92,126,190,0.34)');
  farGlow.addColorStop(0.48, 'rgba(56,91,154,0.19)');
  farGlow.addColorStop(0.76, 'rgba(30,58,109,0.07)');
  farGlow.addColorStop(1, 'rgba(7,18,34,0)');
  ctx.fillStyle = farGlow;
  ctx.fillRect(0, 0, WIDTH, h);

  // A broad, restrained indigo bloom lifts the night sky without bleaching it.
  const indigoBloom = ctx.createRadialGradient(WIDTH * 0.50, h * 0.34, 6, WIDTH * 0.50, h * 0.34, WIDTH * 0.54);
  indigoBloom.addColorStop(0, 'rgba(47,79,145,0.20)');
  indigoBloom.addColorStop(0.46, 'rgba(31,59,117,0.12)');
  indigoBloom.addColorStop(1, 'rgba(8,19,42,0)');
  ctx.fillStyle = indigoBloom;
  ctx.fillRect(0, 0, WIDTH, h);

  // Tiny cool stars live mainly above and outside the board's central lane.
  drawSubtleStars(ctx, WIDTH, h);

  // Distant mountain and citadel ridges create scale behind the architecture.
  drawRidge(ctx, WIDTH, h, h * 0.70, h * 0.10, '#142b46', 0.44);
  drawRidge(ctx, WIDTH, h, h * 0.76, h * 0.075, '#10243d', 0.70);

  const farPalace = { body: '#203c5c', edge: 'rgba(104,143,178,0.22)', window: 'rgba(191,164,119,0.52)' };
  const nearPalace = { body: '#1b3554', edge: 'rgba(117,154,188,0.30)', window: 'rgba(216,181,125,0.72)' };

  // Layered skyline clusters are deliberately kept to the outer thirds.
  drawPalace(ctx, 115, h * 0.88, 0.72, 0.54, farPalace);
  drawSpire(ctx, 335, h * 0.83, 0.56, '#203b59', 0.48, false);
  drawPalace(ctx, 265, h * 0.91, 0.43, 0.78, nearPalace);
  drawSpire(ctx, 420, h * 0.84, 0.38, '#294866', 0.55, true);

  drawPalace(ctx, WIDTH - 115, h * 0.88, 0.76, 0.57, farPalace);
  drawSpire(ctx, WIDTH - 335, h * 0.83, 0.58, '#203b59', 0.50, false);
  drawPalace(ctx, WIDTH - 265, h * 0.91, 0.45, 0.80, nearPalace);
  drawSpire(ctx, WIDTH - 420, h * 0.84, 0.40, '#294866', 0.58, true);

  // Small distant keep silhouettes bridge the empty outer horizon without
  // intruding into the board's central visual lane.
  drawSpire(ctx, 55, h * 0.79, 0.34, '#294764', 0.34, false);
  drawSpire(ctx, WIDTH - 55, h * 0.79, 0.36, '#294764', 0.36, false);

  // Soft atmospheric horizon light, with a muted champagne undertone.
  const horizon = ctx.createLinearGradient(0, h * 0.62, 0, h * 0.96);
  horizon.addColorStop(0, 'rgba(40,72,108,0)');
  horizon.addColorStop(0.38, 'rgba(75,112,165,0.20)');
  horizon.addColorStop(0.62, 'rgba(64,91,142,0.16)');
  horizon.addColorStop(0.78, 'rgba(153,133,103,0.11)');
  horizon.addColorStop(1, 'rgba(8,20,37,0.52)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, h * 0.62, WIDTH, h * 0.38);

  // Three soft mist banks, feathered and split around the center.
  drawAtmosphericMist(ctx, WIDTH, h * 0.47, 0.6, 0.38, h * 0.050);
  drawAtmosphericMist(ctx, WIDTH, h * 0.64, 1.7, 0.32, h * 0.060);
  drawAtmosphericMist(ctx, WIDTH, h * 0.79, 2.6, 0.22, h * 0.054);

  // A broad central vignette protects tile contrast and numeral readability.
  const centerQuiet = ctx.createRadialGradient(WIDTH * 0.5, h * 0.55, h * 0.08, WIDTH * 0.5, h * 0.55, WIDTH * 0.40);
  centerQuiet.addColorStop(0, 'rgba(3,9,20,0.84)');
  centerQuiet.addColorStop(0.42, 'rgba(4,12,25,0.66)');
  centerQuiet.addColorStop(0.72, 'rgba(5,15,30,0.25)');
  centerQuiet.addColorStop(1, 'rgba(5,15,30,0)');
  ctx.fillStyle = centerQuiet;
  ctx.fillRect(0, 0, WIDTH, h);

  // A faint outer-edge bloom separates architecture from the navy sky.
  const edgeBloom = ctx.createRadialGradient(WIDTH * 0.5, h * 0.72, h * 0.05, WIDTH * 0.5, h * 0.72, WIDTH * 0.72);
  edgeBloom.addColorStop(0, 'rgba(0,0,0,0)');
  edgeBloom.addColorStop(0.70, 'rgba(0,0,0,0.02)');
  edgeBloom.addColorStop(1, 'rgba(1,5,14,0.32)');
  ctx.fillStyle = edgeBloom;
  ctx.fillRect(0, 0, WIDTH, h);
}

export function createRoyalMidnightBackground(aspect: number): RoyalMidnightBackground {
  const canvas = document.createElement('canvas');
  paintRoyalMidnightPanorama(canvas, aspect);

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.UVMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 1;
  texture.needsUpdate = true;

  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: 0xffffff,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'RoyalMidnightCameraBackdrop';
  mesh.position.z = BACKDROP_Z;
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  let drift = 0;
  return {
    mesh,
    resize: (nextAspect: number) => {
      paintRoyalMidnightPanorama(canvas, nextAspect);
      texture.needsUpdate = true;
    },
    update: (deltaSeconds: number) => {
      // Extremely slow texture drift gives the atmosphere life without
      // repainting the canvas or allocating anything per frame.
      drift = (drift + Math.min(deltaSeconds, 0.08) * 0.000012) % 0.0015;
      texture.offset.x = drift;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
      texture.dispose();
      canvas.width = 1;
      canvas.height = 1;
    },
  };
}
