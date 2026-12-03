import * as THREE from 'three';

export interface LevelImageBackground {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  resize: (aspect: number) => void;
  update: (deltaSeconds: number) => void;
  dispose: () => void;
}

const BACKDROP_Z = -28;
const TEXTURE_WIDTH = 2048;
const MIN_TEXTURE_HEIGHT = 1024;
const MAX_TEXTURE_HEIGHT = 3072;
const IMAGE_URL = '/assets/IMMMM.jpg';

function paintLevelImage(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  aspect: number
) {
  const width = TEXTURE_WIDTH;
  const height = Math.round(THREE.MathUtils.clamp(width / Math.max(0.42, aspect), MIN_TEXTURE_HEIGHT, MAX_TEXTURE_HEIGHT));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#071226';
  ctx.fillRect(0, 0, width, height);

  if (!image.complete || image.naturalWidth === 0 || image.naturalHeight === 0) return;

  // Soft, darkened cover layer fills any aspect-ratio gaps without cropping
  // the crisp foreground artwork or introducing visible blank bars.
  const coverScale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const coverWidth = image.naturalWidth * coverScale;
  const coverHeight = image.naturalHeight * coverScale;
  ctx.save();
  ctx.filter = 'blur(30px) brightness(0.58) saturate(0.88)';
  ctx.drawImage(
    image,
    (width - coverWidth) * 0.5 - 34,
    (height - coverHeight) * 0.5 - 34,
    coverWidth + 68,
    coverHeight + 68
  );
  ctx.restore();
  ctx.fillStyle = 'rgba(4, 10, 24, 0.30)';
  ctx.fillRect(0, 0, width, height);

  // Contain the complete source image so its left/right royal details remain
  // visible on desktop and portrait mobile viewports.
  const containScale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const imageWidth = image.naturalWidth * containScale;
  const imageHeight = image.naturalHeight * containScale;
  const imageX = (width - imageWidth) * 0.5;
  const imageY = (height - imageHeight) * 0.5;
  ctx.drawImage(image, imageX, imageY, imageWidth, imageHeight);

  // Calm, dark center protects the 10x10 board and its raised numerals.
  const vignette = ctx.createRadialGradient(
    width * 0.5, height * 0.54, height * 0.055,
    width * 0.5, height * 0.54, width * 0.43
  );
  vignette.addColorStop(0, 'rgba(3, 8, 19, 0.64)');
  vignette.addColorStop(0.38, 'rgba(4, 10, 23, 0.48)');
  vignette.addColorStop(0.68, 'rgba(4, 11, 24, 0.18)');
  vignette.addColorStop(1, 'rgba(4, 11, 24, 0)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  const edgeShade = ctx.createRadialGradient(
    width * 0.5, height * 0.52, width * 0.22,
    width * 0.5, height * 0.52, width * 0.76
  );
  edgeShade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  edgeShade.addColorStop(1, 'rgba(1, 5, 15, 0.32)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, width, height);
}

export function createLevelImageBackground(
  aspect: number,
  maxAnisotropy = 8
): LevelImageBackground {
  const canvas = document.createElement('canvas');
  const image = new Image();
  image.decoding = 'async';

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.UVMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.max(1, Math.min(16, maxAnisotropy));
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
  mesh.name = 'Level01To10ImageBackdrop';
  mesh.position.z = BACKDROP_Z;
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  let disposed = false;
  let currentAspect = aspect;
  const repaint = () => {
    if (disposed) return;
    paintLevelImage(canvas, image, currentAspect);
    texture.needsUpdate = true;
  };

  image.onload = repaint;
  image.onerror = () => {
    // Keep the existing deep-navy clear color if the optional artwork fails.
  };
  image.src = IMAGE_URL;
  repaint();

  return {
    mesh,
    resize: (nextAspect: number) => {
      if (disposed || !Number.isFinite(nextAspect) || nextAspect <= 0) return;
      currentAspect = nextAspect;
      repaint();
    },
    update: (_deltaSeconds: number) => {
      // The source artwork stays still; no per-frame canvas work or GPU effects.
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      image.onload = null;
      image.onerror = null;
      image.src = '';
      geometry.dispose();
      material.dispose();
      texture.dispose();
      canvas.width = 1;
      canvas.height = 1;
    },
  };
}
