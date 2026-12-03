import * as THREE from 'three';

export interface RoyalMidnightBackground {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  resize: (aspect: number) => void;
  update: (deltaSeconds: number) => void;
  dispose: () => void;
}

const WIDTH = 1280;
const MIN_HEIGHT = 720;
const MAX_HEIGHT = 1700;
const BACKDROP_Z = -28;

function tracePalace(ctx: CanvasRenderingContext2D, x: number, baseline: number, scale: number, opacity: number) {
  ctx.save();
  ctx.translate(x, baseline);
  ctx.scale(scale, scale);
  ctx.globalAlpha = opacity;
  ctx.fillStyle = '#183454';
  ctx.beginPath();
  ctx.moveTo(-270, 0);
  ctx.lineTo(-270, -52);
  ctx.quadraticCurveTo(-245, -62, -226, -54);
  ctx.lineTo(-226, -105);
  ctx.quadraticCurveTo(-220, -122, -214, -105);
  ctx.lineTo(-214, -76);
  ctx.lineTo(-188, -76);
  ctx.lineTo(-188, -142);
  ctx.quadraticCurveTo(-180, -161, -172, -142);
  ctx.lineTo(-172, -92);
  ctx.quadraticCurveTo(-145, -120, -118, -92);
  ctx.lineTo(-118, -58);
  ctx.lineTo(-90, -58);
  ctx.lineTo(-90, -174);
  ctx.quadraticCurveTo(-82, -195, -74, -174);
  ctx.lineTo(-74, -105);
  ctx.quadraticCurveTo(-38, -136, 0, -105);
  ctx.lineTo(0, -72);
  ctx.lineTo(42, -72);
  ctx.lineTo(42, -128);
  ctx.quadraticCurveTo(50, -146, 58, -128);
  ctx.lineTo(58, -72);
  ctx.lineTo(96, -72);
  ctx.lineTo(96, -160);
  ctx.quadraticCurveTo(105, -181, 114, -160);
  ctx.lineTo(114, -96);
  ctx.quadraticCurveTo(145, -120, 176, -96);
  ctx.lineTo(176, -58);
  ctx.lineTo(208, -58);
  ctx.lineTo(208, -118);
  ctx.quadraticCurveTo(216, -136, 224, -118);
  ctx.lineTo(224, -54);
  ctx.quadraticCurveTo(250, -66, 270, -48);
  ctx.lineTo(270, 0);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = opacity * 0.55;
  ctx.fillStyle = '#29496b';
  for (const archX of [-155, -18, 126]) {
    ctx.beginPath();
    ctx.moveTo(archX - 19, -4);
    ctx.lineTo(archX - 19, -44);
    ctx.quadraticCurveTo(archX, -82, archX + 19, -44);
    ctx.lineTo(archX + 19, -4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawWispyMist(ctx: CanvasRenderingContext2D, y: number, phase: number, alpha: number, width: number) {
  ctx.save();
  ctx.filter = 'blur(30px)';
  ctx.globalAlpha = alpha;
  const gradient = ctx.createLinearGradient(0, y - 28, 0, y + 38);
  gradient.addColorStop(0, 'rgba(115,165,211,0)');
  gradient.addColorStop(0.42, 'rgba(112,158,205,0.48)');
  gradient.addColorStop(1, 'rgba(34,66,105,0)');
  ctx.strokeStyle = gradient;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  // Separate edge wisps deliberately leave the board's central backdrop clear.
  ctx.beginPath();
  ctx.moveTo(-70, y + Math.sin(phase) * 9);
  ctx.bezierCurveTo(WIDTH * 0.10, y - 24 + Math.cos(phase * 0.8) * 11, WIDTH * 0.20, y + 18 + Math.sin(phase * 0.7) * 8, WIDTH * 0.34, y - 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(WIDTH * 0.66, y + Math.sin(phase + 0.8) * 8);
  ctx.bezierCurveTo(WIDTH * 0.78, y - 22 + Math.cos(phase * 0.9) * 8, WIDTH * 0.90, y + 16 + Math.sin(phase) * 9, WIDTH + 70, y - 4);
  ctx.stroke();
  ctx.restore();
}

function paintRoyalMidnightPanorama(canvas: HTMLCanvasElement, aspect: number) {
  const height = THREE.MathUtils.clamp(WIDTH / Math.max(0.42, aspect), MIN_HEIGHT, MAX_HEIGHT);
  canvas.width = WIDTH;
  canvas.height = Math.round(height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create Royal Midnight background canvas');
  const h = canvas.height;

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#081326');
  sky.addColorStop(0.42, '#102644');
  sky.addColorStop(0.76, '#0c1e36');
  sky.addColorStop(1, '#071326');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, h);

  const leftAtmosphere = ctx.createRadialGradient(125, h * 0.62, 12, 125, h * 0.62, WIDTH * 0.48);
  leftAtmosphere.addColorStop(0, 'rgba(57,105,158,0.46)');
  leftAtmosphere.addColorStop(1, 'rgba(12,27,49,0)');
  ctx.fillStyle = leftAtmosphere;
  ctx.fillRect(0, 0, WIDTH, h);

  const rightAtmosphere = ctx.createRadialGradient(WIDTH - 125, h * 0.60, 12, WIDTH - 125, h * 0.60, WIDTH * 0.46);
  rightAtmosphere.addColorStop(0, 'rgba(49,94,148,0.42)');
  rightAtmosphere.addColorStop(1, 'rgba(8,20,39,0)');
  ctx.fillStyle = rightAtmosphere;
  ctx.fillRect(0, 0, WIDTH, h);

  const centerQuiet = ctx.createRadialGradient(WIDTH * 0.5, h * 0.52, 45, WIDTH * 0.5, h * 0.52, WIDTH * 0.37);
  centerQuiet.addColorStop(0, 'rgba(3,10,23,0.88)');
  centerQuiet.addColorStop(0.58, 'rgba(5,14,29,0.54)');
  centerQuiet.addColorStop(1, 'rgba(5,14,29,0)');
  ctx.fillStyle = centerQuiet;
  ctx.fillRect(0, 0, WIDTH, h);

  const skylineY = h * 0.86;
  tracePalace(ctx, 112, skylineY, 0.82, 0.96);
  tracePalace(ctx, WIDTH - 112, skylineY - 5, 0.78, 0.92);

  drawWispyMist(ctx, h * 0.43, 0.7, 0.34, Math.max(38, h * 0.055));
  drawWispyMist(ctx, h * 0.61, 1.9, 0.25, Math.max(46, h * 0.07));
  drawWispyMist(ctx, h * 0.77, 2.8, 0.16, Math.max(42, h * 0.06));

  const horizonHaze = ctx.createLinearGradient(0, h * 0.66, 0, h);
  horizonHaze.addColorStop(0, 'rgba(18,39,67,0)');
  horizonHaze.addColorStop(0.66, 'rgba(23,48,78,0.34)');
  horizonHaze.addColorStop(1, 'rgba(5,13,26,0.68)');
  ctx.fillStyle = horizonHaze;
  ctx.fillRect(0, h * 0.66, WIDTH, h * 0.34);

  const vignette = ctx.createRadialGradient(WIDTH * 0.5, h * 0.48, h * 0.14, WIDTH * 0.5, h * 0.48, WIDTH * 0.78);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.72, 'rgba(1,5,14,0.10)');
  vignette.addColorStop(1, 'rgba(1,4,12,0.38)');
  ctx.fillStyle = vignette;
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
  mesh.position.z = -28;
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
      drift = (drift + Math.min(deltaSeconds, 0.08) * 0.000018) % 0.002;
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
