import * as THREE from 'three';

export interface LevelImageBackground {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  sourceUrl: string;
  resize: (aspect: number) => void;
  update: (deltaSeconds: number) => void;
  dispose: () => void;
}

// One artwork per ten-level zone. SHANDAR is intentionally excluded.
const LEVEL_BACKGROUND_IMAGES = [
  '/assets/WOW.jpg',     // Levels 1-10
  '/assets/SAHIHA.jpg',  // Levels 11-20
  '/assets/DARK.jpg',    // Levels 21-30
  '/assets/GLOW.jpg',    // Levels 31-40
  '/assets/NICE.jpg',    // Levels 41-50 (IMANANA.jpg is not in the repo yet)
  '/assets/VOLCA.jpg',   // Levels 51-60
] as const;

export function getLevelBackgroundImage(level: number): string | null {
  if (!Number.isFinite(level) || level < 1) return null;
  const zoneIndex = Math.floor((Math.floor(level) - 1) / 10);
  return LEVEL_BACKGROUND_IMAGES[zoneIndex] ?? null;
}

const BACKDROP_Z = -28;
const DESKTOP_TEXTURE_WIDTH = 2048;
const MOBILE_TEXTURE_WIDTH = 1536;
const MIN_TEXTURE_HEIGHT = 768;
const MAX_TEXTURE_HEIGHT = 2304;

function paintLevelImage(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  aspect: number,
  horizontalShift: number
) {
  const width = aspect < 0.9 ? MOBILE_TEXTURE_WIDTH : DESKTOP_TEXTURE_WIDTH;
  const height = Math.round(
    THREE.MathUtils.clamp(width / Math.max(0.42, aspect), MIN_TEXTURE_HEIGHT, MAX_TEXTURE_HEIGHT)
  );
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#071226';
  ctx.fillRect(0, 0, width, height);

  if (!image.complete || image.naturalWidth === 0 || image.naturalHeight === 0) return;

  // A softly blurred, dark cover fills unused space without stretching the source.
  const coverScale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const coverWidth = image.naturalWidth * coverScale;
  const coverHeight = image.naturalHeight * coverScale;
  ctx.save();
  ctx.filter = 'blur(28px) brightness(0.52) saturate(0.82)';
  ctx.drawImage(
    image,
    (width - coverWidth) * 0.5 - 32,
    (height - coverHeight) * 0.5 - 32,
    coverWidth + 64,
    coverHeight + 64
  );
  ctx.restore();
  ctx.fillStyle = 'rgba(3, 9, 22, 0.24)';
  ctx.fillRect(0, 0, width, height);

  // Keep the source artwork proportional. A controlled horizontal shift moves
  // its central palace/architecture toward an outer reveal instead of directly
  // behind the board; the blurred underlay safely fills the exposed edge.
  const containScale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const imageWidth = image.naturalWidth * containScale;
  const imageHeight = image.naturalHeight * containScale;
  const imageX = (width - imageWidth) * 0.5 + width * horizontalShift;
  const imageY = (height - imageHeight) * 0.5;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
  ctx.shadowBlur = Math.max(10, width * 0.012);
  ctx.drawImage(image, imageX, imageY, imageWidth, imageHeight);
  ctx.restore();

  // A wide, feathered center lane keeps the board, numerals and royal frame
  // readable while leaving stronger artwork detail visible on both sides.
  const horizontalFocus = ctx.createLinearGradient(0, 0, width, 0);
  horizontalFocus.addColorStop(0, 'rgba(3, 8, 20, 0.10)');
  horizontalFocus.addColorStop(0.18, 'rgba(3, 8, 20, 0.16)');
  horizontalFocus.addColorStop(0.32, 'rgba(3, 8, 20, 0.42)');
  horizontalFocus.addColorStop(0.43, 'rgba(3, 8, 20, 0.66)');
  horizontalFocus.addColorStop(0.57, 'rgba(3, 8, 20, 0.66)');
  horizontalFocus.addColorStop(0.68, 'rgba(3, 8, 20, 0.42)');
  horizontalFocus.addColorStop(0.82, 'rgba(3, 8, 20, 0.16)');
  horizontalFocus.addColorStop(1, 'rgba(3, 8, 20, 0.10)');
  ctx.fillStyle = horizontalFocus;
  ctx.fillRect(0, 0, width, height);

  const centerVignette = ctx.createRadialGradient(
    width * 0.5, height * 0.53, height * 0.045,
    width * 0.5, height * 0.53, width * 0.43
  );
  centerVignette.addColorStop(0, 'rgba(2, 7, 18, 0.48)');
  centerVignette.addColorStop(0.46, 'rgba(3, 8, 20, 0.30)');
  centerVignette.addColorStop(0.76, 'rgba(3, 9, 22, 0.08)');
  centerVignette.addColorStop(1, 'rgba(3, 9, 22, 0)');
  ctx.fillStyle = centerVignette;
  ctx.fillRect(0, 0, width, height);

  const edgeShade = ctx.createRadialGradient(
    width * 0.5, height * 0.5, width * 0.22,
    width * 0.5, height * 0.5, width * 0.78
  );
  edgeShade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  edgeShade.addColorStop(1, 'rgba(1, 5, 15, 0.30)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, width, height);
}

export function createLevelImageBackground(
  aspect: number,
  maxAnisotropy = 8,
  imageUrl: string
): LevelImageBackground {
  const canvas = document.createElement('canvas');
  const image = new Image();
  image.decoding = 'async';

  // Alternate the reveal side by zone so the composition does not feel static
  // across every arena. The first WOW zone reveals its centerpiece to the right.
  const zoneIndex = Math.max(0, LEVEL_BACKGROUND_IMAGES.indexOf(imageUrl as (typeof LEVEL_BACKGROUND_IMAGES)[number]));
  const horizontalShift = (zoneIndex % 2 === 0 ? -1 : 1) * (aspect < 0.9 ? 0.075 : 0.13);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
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
  mesh.name = 'TenLevelImageBackdrop';
  mesh.position.z = BACKDROP_Z;
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  let disposed = false;
  let currentAspect = aspect;
  const repaint = () => {
    if (disposed) return;
    paintLevelImage(canvas, image, currentAspect, horizontalShift);
    texture.needsUpdate = true;
  };

  image.onload = repaint;
  image.onerror = () => {
    // Preserve the dark navy scene clear color if an optional image is unavailable.
  };
  image.src = imageUrl;
  repaint();

  return {
    mesh,
    sourceUrl: imageUrl,
    resize: (nextAspect: number) => {
      if (disposed || !Number.isFinite(nextAspect) || nextAspect <= 0) return;
      currentAspect = nextAspect;
      repaint();
    },
    update: (_deltaSeconds: number) => {
      // Static artwork: no per-frame canvas repaint, shader or extra draw calls.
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
