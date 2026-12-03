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

  const isEvenTile = tileNumber % 2 === 0;
  let bgTop = isEvenTile ? '#1b5598' : '#123d78';
  let bgBot = isEvenTile ? '#092a59' : '#071f45';
  let borderCol = isEvenTile ? '#c6d7e8' : '#9fb6cf';
  let badgeText = '';
  let badgeColor = '#cbd5e1';

  if (tileType === 'start') {
    bgTop = '#0c4f82';
    bgBot = '#072745';
    borderCol = '#38bdf8';
    badgeText = 'START';
    badgeColor = '#7dd3fc';
  } else if (tileType === 'finish') {
    bgTop = '#8f5912';
    bgBot = '#421e05';
    borderCol = '#facc15';
    badgeText = 'GOAL';
    badgeColor = '#fde047';
  } else if (tileType === 'boost') {
    // Emerald Green Enamel
    bgTop = '#057a55';
    bgBot = '#022c22';
    borderCol = '#34d399';
    badgeText = 'BOOST +2';
    badgeColor = '#6ee7b7';
  } else if (tileType === 'riddle') {
    // Amethyst Purple Enamel
    bgTop = '#7e22ce';
    bgBot = '#3b0764';
    borderCol = '#d8b4fe';
    badgeText = 'RIDDLE';
    badgeColor = '#e9d5ff';
  } else if (tileType === 'puzzle') {
    // Deep Amethyst-Indigo Enamel
    bgTop = '#5b21b6';
    bgBot = '#1e1b4b';
    borderCol = '#c4b5fd';
    badgeText = 'PUZZLE';
    badgeColor = '#ddd6fe';
  } else if (tileType === 'minigame') {
    bgTop = '#9d1daa';
    bgBot = '#46064b';
    borderCol = '#f0abfc';
    badgeText = 'ARCADE';
    badgeColor = '#f5d0fe';
  } else if (tileType === 'risk') {
    bgTop = '#a34a08';
    bgBot = '#451208';
    borderCol = '#fbbf24';
    badgeText = 'RISK ±5';
    badgeColor = '#fde68a';
  } else if (tileType === 'clash') {
    // Deep Crimson with Restrained Gold Accents
    bgTop = '#8c1622';
    bgBot = '#3d070c';
    borderCol = '#e6c16a';
    badgeText = 'CLASH';
    badgeColor = '#fde047';
  } else if (tileType === 'lion') {
    // Deep Crimson Danger with Gold Accents
    bgTop = '#821132';
    bgBot = '#340612';
    borderCol = '#f59e0b';
    badgeText = 'LION -4';
    badgeColor = '#fdba74';
  } else if (tileType === 'mud') {
    bgTop = '#5e3f23';
    bgBot = '#2f1e0f';
    borderCol = '#f59e0b';
    badgeText = 'MUD';
    badgeColor = '#fcd34d';
  } else if (tileType === 'portal') {
    bgTop = '#1d4ed8';
    bgBot = '#1a1b4f';
    borderCol = '#60a5fa';
    badgeText = linkTo !== undefined ? `→ ${linkTo}` : 'WARP';
    badgeColor = '#93c5fd';
  } else if (tileType === 'gotostart') {
    // Deep Crimson Danger
    bgTop = '#7f1d1d';
    bgBot = '#2d060a';
    borderCol = '#f87171';
    badgeText = 'TO 1';
    badgeColor = '#fca5a5';
  } else if (tileType === 'trap') {
    // Ruby Red Enamel
    bgTop = '#9f1239';
    bgBot = '#4c0519';
    borderCol = '#fb7185';
    badgeText = 'TRAP -2';
    badgeColor = '#fda4af';
  } else if (tileType === 'star') {
    bgTop = '#854d0e';
    bgBot = '#422006';
    borderCol = '#fbbf24';
    badgeText = 'STAR +50';
    badgeColor = '#fde047';
  } else if (tileType === 'chest') {
    // Antique Gold Enamel
    bgTop = '#8e5a10';
    bgBot = '#3b2004';
    borderCol = '#fcd34d';
    badgeText = 'CHEST';
    badgeColor = '#fef08a';
  } else if (tileType === 'wind') {
    bgTop = '#0e7490';
    bgBot = '#083344';
    borderCol = '#22d3ee';
    const windDelta = linkTo !== undefined ? linkTo - tileNumber : 3;
    badgeText = windDelta >= 0 ? `WIND +${windDelta}` : `WIND ${windDelta}`;
    badgeColor = windDelta >= 0 ? '#67e8f9' : '#fbbf24';
  } else if (theme.id > 10 && tileType === 'normal') {
    bgTop = isEvenTile ? '#154787' : '#10376d';
    bgBot = isEvenTile ? '#092147' : '#071836';
  }

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(0.55, bgBot);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Controlled vitreous enamel sheen: gentle upper rim glow and lower depth
  // without harsh diagonal white glare or blown-out corners.
  const enamelSheen = ctx.createLinearGradient(0, 0, 0, size);
  enamelSheen.addColorStop(0, 'rgba(225, 242, 255, 0.17)');
  enamelSheen.addColorStop(0.22, 'rgba(170, 211, 255, 0.075)');
  enamelSheen.addColorStop(0.48, 'rgba(255, 255, 255, 0.015)');
  enamelSheen.addColorStop(1, 'rgba(2, 8, 22, 0.24)');
  ctx.fillStyle = enamelSheen;
  ctx.fillRect(0, 0, size, size);

  // Restrained polished-enamel reflection band: a soft studio strip, not a white wash.
  const reflectionBand = ctx.createLinearGradient(0, 0, size * 0.72, size * 0.34);
  reflectionBand.addColorStop(0, 'rgba(255,255,255,0.13)');
  reflectionBand.addColorStop(0.18, 'rgba(215,235,255,0.075)');
  reflectionBand.addColorStop(0.46, 'rgba(255,255,255,0.012)');
  reflectionBand.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = reflectionBand;
  ctx.fillRect(0, 0, size, size);

  // Subtle mineral stone grain and delicate gold filigree veins
  for (let i = 0; i < 120; i++) {
    const x = ((i * 73) % 247) + 4;
    const y = ((i * 139) % 247) + 4;
    const alpha = 0.018 + ((i * 17) % 4) * 0.006;
    ctx.fillStyle =
      i % 3 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(6,14,30,${alpha})`;
    ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 2));
  }
  ctx.save();
  ctx.globalAlpha = tileType === 'normal' ? 0.08 : 0.055;
  ctx.strokeStyle = '#e6bd5d';
  ctx.lineWidth = 1.2;
  for (let vein = 0; vein < 3; vein++) {
    const y = 38 + vein * 68;
    ctx.beginPath();
    ctx.moveTo(-8, y + 10);
    ctx.bezierCurveTo(60, y - 14, 132, y + 20, 264, y - 8);
    ctx.stroke();
  }
  ctx.restore();

  // Inner recessed ambient occlusion edge shadow framing the 3D bevel step-down
  const edgeAoTop = ctx.createLinearGradient(0, 0, 0, 34);
  edgeAoTop.addColorStop(0, 'rgba(2, 7, 20, 0.44)');
  edgeAoTop.addColorStop(1, 'rgba(2, 7, 20, 0)');
  ctx.fillStyle = edgeAoTop;
  ctx.fillRect(0, 0, size, 34);

  const edgeAoBot = ctx.createLinearGradient(0, size - 34, 0, size);
  edgeAoBot.addColorStop(0, 'rgba(2, 7, 20, 0)');
  edgeAoBot.addColorStop(1, 'rgba(2, 7, 20, 0.44)');
  ctx.fillStyle = edgeAoBot;
  ctx.fillRect(0, size - 34, size, 34);

  const edgeAoLeft = ctx.createLinearGradient(0, 0, 32, 0);
  edgeAoLeft.addColorStop(0, 'rgba(2, 7, 20, 0.36)');
  edgeAoLeft.addColorStop(1, 'rgba(2, 7, 20, 0)');
  ctx.fillStyle = edgeAoLeft;
  ctx.fillRect(0, 0, 32, size);

  const edgeAoRight = ctx.createLinearGradient(size - 32, 0, size, 0);
  edgeAoRight.addColorStop(0, 'rgba(2, 7, 20, 0)');
  edgeAoRight.addColorStop(1, 'rgba(2, 7, 20, 0.36)');
  ctx.fillStyle = edgeAoRight;
  ctx.fillRect(size - 32, 0, 32, size);

  // Platinum-blue inlay on normal sapphire tiles; gold remains a restrained accent.
  if (tileType === 'normal') {
    ctx.strokeStyle = 'rgba(205, 224, 244, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, size - 36, size - 36);
    ctx.strokeStyle = 'rgba(6, 18, 42, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(23, 23, size - 46, size - 46);
  } else {
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 6;
    ctx.strokeRect(15, 15, size - 30, size - 30);
    ctx.strokeStyle = 'rgba(230, 193, 106, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(21, 21, size - 42, size - 42);
  }

  // Corner L-brackets cleanly inside inner bevel shadow
  ctx.fillStyle = borderCol;
  const tick = 14;
  ctx.fillRect(16, 16, tick, 4);
  ctx.fillRect(16, 16, 4, tick);
  ctx.fillRect(size - 16 - tick, 16, tick, 4);
  ctx.fillRect(size - 20, 16, 4, tick);
  ctx.fillRect(16, size - 20, tick, 4);
  ctx.fillRect(16, size - 16 - tick, 4, tick);
  ctx.fillRect(size - 16 - tick, size - 20, tick, 4);
  ctx.fillRect(size - 20, size - 16 - tick, 4, tick);

  // Special tile vector icon (compact top zone so numeral & label never crowd)
  if (tileType === 'star') {
    drawStar(ctx, size / 2, 46, 5, 18, 8, '#fde047');
  } else if (tileType === 'boost') {
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 16, 49);
    ctx.lineTo(size / 2, 34);
    ctx.lineTo(size / 2 + 16, 49);
    ctx.moveTo(size / 2 - 11, 61);
    ctx.lineTo(size / 2, 48);
    ctx.lineTo(size / 2 + 11, 61);
    ctx.stroke();
  } else if (tileType === 'riddle') {
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(size / 2, 46, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f3e8ff';
    ctx.font = '900 24px "Chakra Petch", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', size / 2, 47);
  } else if (tileType === 'puzzle') {
    ctx.fillStyle = '#ddd6fe';
    ctx.fillRect(size / 2 - 15, 31, 12, 12);
    ctx.fillRect(size / 2 + 3, 31, 12, 12);
    ctx.fillRect(size / 2 - 15, 49, 12, 12);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(size / 2 + 3, 49, 12, 12);
  } else if (tileType === 'minigame') {
    ctx.fillStyle = '#f5d0fe';
    ctx.beginPath();
    ctx.roundRect(size / 2 - 20, 34, 40, 23, 7);
    ctx.fill();
    ctx.fillStyle = '#4a044e';
    ctx.fillRect(size / 2 - 13, 44, 9, 4);
    ctx.fillRect(size / 2 - 10.5, 41, 4, 9);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(size / 2 + 10, 45.5, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tileType === 'risk') {
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 10, 59);
    ctx.lineTo(size / 2 - 10, 33);
    ctx.lineTo(size / 2 - 18, 41);
    ctx.moveTo(size / 2 - 10, 33);
    ctx.lineTo(size / 2 - 2, 41);
    ctx.moveTo(size / 2 + 10, 33);
    ctx.lineTo(size / 2 + 10, 59);
    ctx.lineTo(size / 2 + 2, 51);
    ctx.moveTo(size / 2 + 10, 59);
    ctx.lineTo(size / 2 + 18, 51);
    ctx.stroke();
  } else if (tileType === 'clash') {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 15, 58);
    ctx.lineTo(size / 2 + 14, 33);
    ctx.moveTo(size / 2 + 15, 58);
    ctx.lineTo(size / 2 - 14, 33);
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(size / 2, 45.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tileType === 'lion') {
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    [-13, 0, 13].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(size / 2 + dx - 5, 32);
      ctx.lineTo(size / 2 + dx + 5, 60);
      ctx.stroke();
    });
  } else if (tileType === 'mud') {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(size / 2, 50, 21, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size / 2 - 14, 37, 4.5, 0, Math.PI * 2);
    ctx.arc(size / 2 + 15, 38, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tileType === 'portal') {
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(size / 2, 46, 16, 0, Math.PI * 1.7);
    ctx.stroke();
    ctx.strokeStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(size / 2, 46, 8.5, 0.5, Math.PI * 2);
    ctx.stroke();
  } else if (tileType === 'gotostart') {
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 + 14, 33);
    ctx.lineTo(size / 2 - 3, 46);
    ctx.lineTo(size / 2 + 14, 59);
    ctx.moveTo(size / 2 - 3, 33);
    ctx.lineTo(size / 2 - 17, 46);
    ctx.lineTo(size / 2 - 3, 59);
    ctx.stroke();
  } else if (tileType === 'trap') {
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 5.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2, 31);
    ctx.lineTo(size / 2 + 17, 59);
    ctx.lineTo(size / 2 - 17, 59);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(size / 2 - 2.5, 40, 5, 9);
    ctx.fillRect(size / 2 - 2.5, 51.5, 5, 4);
  } else if (tileType === 'finish') {
    drawCrown(ctx, size / 2, 45, '#fde047');
  } else if (tileType === 'chest') {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(size / 2 - 18, 39, 36, 21);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(size / 2 - 20, 35, 40, 8);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(size / 2 - 4, 42, 8, 11);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(size / 2 - 2.5, 44, 5, 6.5);
  } else if (tileType === 'wind') {
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 20, 38);
    ctx.lineTo(size / 2 + 13, 38);
    ctx.arc(size / 2 + 13, 33, 5, Math.PI / 2, -Math.PI * 0.75, true);
    ctx.moveTo(size / 2 - 16, 49);
    ctx.lineTo(size / 2 + 18, 49);
    ctx.moveTo(size / 2 - 13, 59);
    ctx.lineTo(size / 2 + 11, 59);
    ctx.arc(size / 2 + 11, 64, 5, -Math.PI / 2, Math.PI * 0.75, false);
    ctx.stroke();
  }

  // Layer 5: Controlled contact shadow bed directly beneath raised 3D metallic numerals
  const hasBadge = badgeText.length > 0;
  const bedCenterY = hasBadge ? 132 : 129;
  const needsStrongBed =
    tileType === 'chest' || tileType === 'finish' || tileType === 'star' || tileType === 'risk';
  const bedGrad = ctx.createRadialGradient(
    size / 2,
    bedCenterY,
    18,
    size / 2,
    bedCenterY,
    hasBadge ? 76 : 90
  );
  bedGrad.addColorStop(0, needsStrongBed ? 'rgba(5, 9, 22, 0.62)' : 'rgba(3, 8, 22, 0.42)');
  bedGrad.addColorStop(0.62, needsStrongBed ? 'rgba(5, 9, 22, 0.36)' : 'rgba(3, 8, 22, 0.18)');
  bedGrad.addColorStop(1, 'rgba(3, 8, 22, 0)');
  ctx.fillStyle = bedGrad;
  ctx.beginPath();
  ctx.arc(size / 2, bedCenterY, hasBadge ? 76 : 90, 0, Math.PI * 2);
  ctx.fill();

  if (hasBadge) {
    ctx.fillStyle = 'rgba(4, 10, 24, 0.86)';
    ctx.fillRect(19, size - 53, size - 38, 34);
    ctx.fillStyle = borderCol;
    ctx.fillRect(19, size - 53, size - 38, 2);
    ctx.font = '800 21px "Chakra Petch", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = badgeColor;
    ctx.fillText(badgeText, size / 2, size - 35);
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
