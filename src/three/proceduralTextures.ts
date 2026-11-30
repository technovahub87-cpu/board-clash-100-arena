import * as THREE from 'three';
import { LevelTheme, TileType, TurnOwner } from '../types/game';

export function createTileTopTexture(
  tileNumber: number,
  tileType: TileType,
  theme: LevelTheme,
  maxAnisotropy: number,
  linkTo?: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  let bgTop = `#${theme.tileBaseHex.toString(16).padStart(6, '0')}`;
  let bgBot = `#${theme.tileAltHex.toString(16).padStart(6, '0')}`;
  let borderCol = `#${theme.tileBorderHex.toString(16).padStart(6, '0')}`;
  let numColor = theme.tileTextHex;
  let badgeText = '';
  let badgeColor = '#cbd5e1';

  if (tileType === 'start') {
    bgTop = '#0e4873';
    bgBot = '#092a47';
    borderCol = '#38bdf8';
    numColor = '#e0f2fe';
    badgeText = 'START';
    badgeColor = '#38bdf8';
  } else if (tileType === 'finish') {
    bgTop = '#854d0e';
    bgBot = '#451a03';
    borderCol = '#facc15';
    numColor = '#fef08a';
    badgeText = 'GOAL 100';
    badgeColor = '#facc15';
  } else if (tileType === 'boost') {
    bgTop = '#065f46';
    bgBot = '#022c22';
    borderCol = '#34d399';
    numColor = '#ecfdf5';
    badgeText = 'BOOST +2';
    badgeColor = '#34d399';
  } else if (tileType === 'ladder') {
    bgTop = '#0f766e';
    bgBot = '#042f2e';
    borderCol = '#5eead4';
    numColor = '#f0fdfa';
    badgeText = `LADDER→${linkTo ?? ''}`;
    badgeColor = '#5eead4';
  } else if (tileType === 'snake') {
    bgTop = '#6b21a8';
    bgBot = '#3b0764';
    borderCol = '#e879f9';
    numColor = '#fdf4ff';
    badgeText = `SNAKE→${linkTo ?? ''}`;
    badgeColor = '#f0abfc';
  } else if (tileType === 'lion') {
    bgTop = '#9a3412';
    bgBot = '#431407';
    borderCol = '#fb923c';
    numColor = '#fff7ed';
    badgeText = 'LION BITE';
    badgeColor = '#fdba74';
  } else if (tileType === 'mud') {
    bgTop = '#573b22';
    bgBot = '#2e1d0f';
    borderCol = '#d97706';
    numColor = '#fef3c7';
    badgeText = 'MUD SLOW';
    badgeColor = '#fbbf24';
  } else if (tileType === 'portal') {
    bgTop = '#1d4ed8';
    bgBot = '#1e1b4b';
    borderCol = '#60a5fa';
    numColor = '#eff6ff';
    badgeText = `WARP → ${linkTo ?? ''}`;
    badgeColor = '#93c5fd';
  } else if (tileType === 'gotostart') {
    bgTop = '#450a0a';
    bgBot = '#1c0505';
    borderCol = '#ef4444';
    numColor = '#fecaca';
    badgeText = 'GO TO 1';
    badgeColor = '#fca5a5';
  } else if (tileType === 'trap') {
    bgTop = '#881337';
    bgBot = '#4c0519';
    borderCol = '#fb7185';
    numColor = '#fff1f2';
    badgeText = 'TRAP -2';
    badgeColor = '#fda4af';
  } else if (tileType === 'star') {
    bgTop = '#854d0e';
    bgBot = '#422006';
    borderCol = '#fbbf24';
    numColor = '#fef9c3';
    badgeText = 'STAR +50';
    badgeColor = '#fde047';
  } else if (tileType === 'chest') {
    bgTop = '#6d28d9';
    bgBot = '#2e1065';
    borderCol = '#facc15';
    numColor = '#fef9c3';
    badgeText = 'CHEST ?';
    badgeColor = '#fde047';
  } else if (tileType === 'wind') {
    bgTop = '#0e7490';
    bgBot = '#083344';
    borderCol = '#22d3ee';
    numColor = '#ecfeff';
    const windDelta = linkTo !== undefined ? linkTo - tileNumber : 3;
    badgeText = windDelta >= 0 ? `WIND +${windDelta}` : `WIND ${windDelta}`;
    badgeColor = windDelta >= 0 ? '#67e8f9' : '#fbbf24';
  } else if (tileNumber % 2 === 0) {
    const tmp = bgTop;
    bgTop = bgBot;
    bgBot = tmp;
  }

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (tileType !== 'normal') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size * 0.72, 0);
    ctx.lineTo(0, size * 0.72);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp inner border
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = tileType === 'normal' ? 6 : 11;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  // Corner ticks
  ctx.fillStyle = borderCol;
  const tick = 16;
  ctx.fillRect(10, 10, tick, 6);
  ctx.fillRect(10, 10, 6, tick);
  ctx.fillRect(size - 10 - tick, 10, tick, 6);
  ctx.fillRect(size - 16, 10, 6, tick);
  ctx.fillRect(10, size - 16, tick, 6);
  ctx.fillRect(10, size - 10 - tick, 6, tick);
  ctx.fillRect(size - 10 - tick, size - 16, tick, 6);
  ctx.fillRect(size - 16, size - 10 - tick, 6, tick);

  // Type emblem at top
  if (tileType === 'star') {
    drawStar(ctx, size / 2, 56, 5, 22, 10, '#fde047');
  } else if (tileType === 'boost') {
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 20, 64);
    ctx.lineTo(size / 2, 44);
    ctx.lineTo(size / 2 + 20, 64);
    ctx.moveTo(size / 2 - 14, 78);
    ctx.lineTo(size / 2, 62);
    ctx.lineTo(size / 2 + 14, 78);
    ctx.stroke();
  } else if (tileType === 'ladder') {
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(size / 2 - 14, 34);
    ctx.lineTo(size / 2 - 14, 78);
    ctx.moveTo(size / 2 + 14, 34);
    ctx.lineTo(size / 2 + 14, 78);
    ctx.moveTo(size / 2 - 14, 46);
    ctx.lineTo(size / 2 + 14, 46);
    ctx.moveTo(size / 2 - 14, 62);
    ctx.lineTo(size / 2 + 14, 62);
    ctx.stroke();
  } else if (tileType === 'snake') {
    ctx.strokeStyle = '#f0abfc';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 18, 42);
    ctx.bezierCurveTo(size / 2 + 24, 42, size / 2 - 24, 74, size / 2 + 18, 74);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(size / 2 - 18, 42, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (tileType === 'lion') {
    // Triple claw slash
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    [-16, 0, 16].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(size / 2 + dx - 8, 38);
      ctx.lineTo(size / 2 + dx + 8, 76);
      ctx.stroke();
    });
  } else if (tileType === 'mud') {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(size / 2, 60, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size / 2 - 18, 44, 6, 0, Math.PI * 2);
    ctx.arc(size / 2 + 20, 46, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tileType === 'portal') {
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(size / 2, 56, 20, 0, Math.PI * 1.7);
    ctx.stroke();
    ctx.strokeStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(size / 2, 56, 11, 0.5, Math.PI * 2);
    ctx.stroke();
  } else if (tileType === 'gotostart') {
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 + 18, 40);
    ctx.lineTo(size / 2 - 4, 56);
    ctx.lineTo(size / 2 + 18, 72);
    ctx.moveTo(size / 2 - 4, 40);
    ctx.lineTo(size / 2 - 22, 56);
    ctx.lineTo(size / 2 - 4, 72);
    ctx.stroke();
  } else if (tileType === 'trap') {
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2, 36);
    ctx.lineTo(size / 2 + 22, 74);
    ctx.lineTo(size / 2 - 22, 74);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(size / 2 - 3, 48, 6, 12);
    ctx.fillRect(size / 2 - 3, 64, 6, 5);
  } else if (tileType === 'finish') {
    drawCrown(ctx, size / 2, 58, '#facc15');
  } else if (tileType === 'chest') {
    // Treasure chest icon + sparkle
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(size / 2 - 22, 46, 44, 28);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(size / 2 - 24, 42, 48, 10);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(size / 2 - 5, 50, 10, 14);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(size / 2 - 3, 52, 6, 8);
  } else if (tileType === 'wind') {
    // Swirling wind gust lines
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 26, 46);
    ctx.lineTo(size / 2 + 16, 46);
    ctx.arc(size / 2 + 16, 40, 6, Math.PI / 2, -Math.PI * 0.75, true);
    ctx.moveTo(size / 2 - 22, 60);
    ctx.lineTo(size / 2 + 24, 60);
    ctx.moveTo(size / 2 - 16, 74);
    ctx.lineTo(size / 2 + 14, 74);
    ctx.arc(size / 2 + 14, 80, 6, -Math.PI / 2, Math.PI * 0.75, false);
    ctx.stroke();
  }

  // Crisp, ultra-readable Tile Number (1..100)
  const hasBadge = badgeText.length > 0;
  const numY = hasBadge ? 128 : 130;
  const fontSize = tileNumber === 100 ? 86 : tileNumber >= 10 ? 102 : 114;

  ctx.font = `700 ${fontSize}px "Chakra Petch", "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillText(String(tileNumber), size / 2 + 3, numY + 4);

  ctx.fillStyle = numColor;
  ctx.fillText(String(tileNumber), size / 2, numY);

  if (hasBadge) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.68)';
    ctx.fillRect(18, size - 56, size - 36, 38);
    ctx.font = `700 24px "Chakra Petch", sans-serif`;
    ctx.fillStyle = badgeColor;
    ctx.fillText(badgeText, size / 2, size - 36);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
  color: string
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy + 16);
  ctx.lineTo(cx - 30, cy - 12);
  ctx.lineTo(cx - 12, cy + 2);
  ctx.lineTo(cx, cy - 18);
  ctx.lineTo(cx + 12, cy + 2);
  ctx.lineTo(cx + 30, cy - 12);
  ctx.lineTo(cx + 26, cy + 16);
  ctx.closePath();
  ctx.fill();
}

export function createDiceFaceTexture(
  value: number,
  maxAnisotropy: number,
  owner: TurnOwner
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 18, size / 2, size / 2, 165);
  if (owner === 'player') {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#cffafe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#06b6d4';
  } else {
    grad.addColorStop(0, '#3b151a');
    grad.addColorStop(1, '#1c0a0d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#f97316';
  }

  ctx.lineWidth = 16;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  const pips: Record<number, [number, number][]> = {
    1: [[0.5, 0.5]],
    2: [
      [0.28, 0.28],
      [0.72, 0.72],
    ],
    3: [
      [0.28, 0.28],
      [0.5, 0.5],
      [0.72, 0.72],
    ],
    4: [
      [0.28, 0.28],
      [0.72, 0.28],
      [0.28, 0.72],
      [0.72, 0.72],
    ],
    5: [
      [0.28, 0.28],
      [0.72, 0.28],
      [0.5, 0.5],
      [0.28, 0.72],
      [0.72, 0.72],
    ],
    6: [
      [0.28, 0.24],
      [0.72, 0.24],
      [0.28, 0.5],
      [0.72, 0.5],
      [0.28, 0.76],
      [0.72, 0.76],
    ],
  };

  let pipColor = '#0f172a';
  if (owner === 'player') {
    pipColor = value === 6 ? '#f59e0b' : value === 1 ? '#0284c7' : '#0f172a';
  } else {
    pipColor = value === 6 ? '#facc15' : value === 1 ? '#fb7185' : '#fff7ed';
  }
  const radius = value === 1 ? 30 : 21;

  for (const [nx, ny] of pips[value] || []) {
    const px = nx * size;
    const py = ny * size;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fillStyle = pipColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px - radius * 0.22, py - radius * 0.22, radius * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createSkyDomeTexture(theme: LevelTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.55, theme.skyBottom);
  grad.addColorStop(1, theme.skyTop);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createArenaFloorTexture(
  theme: LevelTheme,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const groundCol = `#${theme.groundHex.toString(16).padStart(6, '0')}`;
  const lineCol = `#${theme.gridLineHex.toString(16).padStart(6, '0')}`;

  ctx.fillStyle = groundCol;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = lineCol;
  ctx.globalAlpha = 0.2;
  ctx.lineWidth = 2;

  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(22, 22);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.2)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
