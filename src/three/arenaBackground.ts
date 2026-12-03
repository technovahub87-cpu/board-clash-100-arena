import * as THREE from 'three';

export interface RoyalMidnightBackground {
  texture: THREE.CanvasTexture;
  update: (deltaSeconds: number) => void;
  dispose: () => void;
}

const WIDTH = 1536;
const HEIGHT = 768;

function tracePalace(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseline: number,
  scale: number,
  opacity: number
) {
  ctx.save();
  ctx.translate(x, baseline);
  ctx.scale(scale, scale);
  ctx.globalAlpha = opacity;
  ctx.fillStyle = '#09172d';
  ctx.beginPath();

  // A continuous, irregular skyline silhouette: layered roofs, slender spires,
  // recessed arches and broken parapets. No primitive 3D props are used.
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

  // Deep, soft arch recesses keep the silhouette from reading as toy blocks.
  ctx.globalAlpha = opacity * 0.42;
  ctx.fillStyle = '#142746';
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

function drawWispyMist(
  ctx: CanvasRenderingContext2D,
  y: number,
  phase: number,
  alpha: number,
  width: number
) {
  ctx.save();
  ctx.filter = 'blur(25px)';
  ctx.globalAlpha = alpha;
  const gradient = ctx.createLinearGradient(0, y - 24, 0, y + 34);
  gradient.addColorStop(0, 'rgba(99,150,204,0)');
  gradient.addColorStop(0.42, 'rgba(100,145,190,0.34)');
  gradient.addColorStop(1, 'rgba(24,49,82,0)');
  ctx.strokeStyle = gradient;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-80, y + Math.sin(phase) * 10);
  ctx.bezierCurveTo(
    WIDTH * 0.18, y - 24 + Math.cos(phase * 0.8) * 12,
    WIDTH * 0.34, y + 20 + Math.sin(phase * 0.7) * 9,
    WIDTH * 0.49, y - 2
  );
  ctx.bezierCurveTo(
    WIDTH * 0.64, y - 23 + Math.cos(phase * 0.9) * 8,
    WIDTH * 0.82, y + 18 + Math.sin(phase) * 10,
    WIDTH + 80, y - 4
  );
  ctx.stroke();
  ctx.restore();
}

function paintRoyalMidnightPanorama(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create Royal Midnight background canvas');

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#050c1b');
  sky.addColorStop(0.34, '#09172d');
  sky.addColorStop(0.68, '#0b1c35');
  sky.addColorStop(1, '#071326');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subdued distant sapphire atmosphere, weighted toward the far edges.
  const leftAtmosphere = ctx.createRadialGradient(150, 390, 20, 150, 390, 520);
  leftAtmosphere.addColorStop(0, 'rgba(35,77,124,0.30)');
  leftAtmosphere.addColorStop(1, 'rgba(12,27,49,0)');
  ctx.fillStyle = leftAtmosphere;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const rightAtmosphere = ctx.createRadialGradient(1390, 360, 15, 1390, 360, 500);
  rightAtmosphere.addColorStop(0, 'rgba(34,67,111,0.25)');
  rightAtmosphere.addColorStop(1, 'rgba(8,20,39,0)');
  ctx.fillStyle = rightAtmosphere;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // The central viewing corridor is deliberately kept darker and quieter.
  const centerQuiet = ctx.createRadialGradient(
    WIDTH * 0.5, HEIGHT * 0.53, 70,
    WIDTH * 0.5, HEIGHT * 0.53, WIDTH * 0.43
  );
  centerQuiet.addColorStop(0, 'rgba(3,10,23,0.92)');
  centerQuiet.addColorStop(0.56, 'rgba(5,14,29,0.72)');
  centerQuiet.addColorStop(1, 'rgba(5,14,29,0)');
  ctx.fillStyle = centerQuiet;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Distant, low-contrast architecture stays near the panorama edges.
  tracePalace(ctx, 165, 650, 1.03, 0.72);
  tracePalace(ctx, 1370, 644, 0.88, 0.62);
  tracePalace(ctx, 440, 690, 0.48, 0.22);
  tracePalace(ctx, 1090, 686, 0.52, 0.20);

  // Wispy, feathered atmospheric bands; the center receives very little alpha.
  drawWispyMist(ctx, 335, 0.7, 0.22, 48);
  drawWispyMist(ctx, 470, 1.9, 0.15, 62);
  drawWispyMist(ctx, 590, 2.8, 0.09, 54);

  // Soft distance haze dissolves the skyline into the night rather than
  // outlining it. The board remains the brightest and sharpest subject.
  const horizonHaze = ctx.createLinearGradient(0, 500, 0, HEIGHT);
  horizonHaze.addColorStop(0, 'rgba(18,39,67,0)');
  horizonHaze.addColorStop(0.72, 'rgba(13,29,51,0.48)');
  horizonHaze.addColorStop(1, 'rgba(5,13,26,0.88)');
  ctx.fillStyle = horizonHaze;
  ctx.fillRect(0, 500, WIDTH, HEIGHT - 500);

  const vignette = ctx.createRadialGradient(
    WIDTH * 0.5, HEIGHT * 0.48, HEIGHT * 0.18,
    WIDTH * 0.5, HEIGHT * 0.48, WIDTH * 0.72
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.72, 'rgba(1,5,14,0.14)');
  vignette.addColorStop(1, 'rgba(1,4,12,0.62)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  return canvas;
}

export function createRoyalMidnightBackground(): RoyalMidnightBackground {
  const canvas = paintRoyalMidnightPanorama();
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 1;
  texture.needsUpdate = true;

  let drift = 0;
  return {
    texture,
    update: (deltaSeconds: number) => {
      // Extremely slow panoramic drift: atmospheric, not attention-grabbing.
      drift = (drift + Math.min(deltaSeconds, 0.08) * 0.000035) % 1;
      texture.offset.x = drift;
    },
    dispose: () => {
      texture.dispose();
      canvas.width = 1;
      canvas.height = 1;
    },
  };
}
