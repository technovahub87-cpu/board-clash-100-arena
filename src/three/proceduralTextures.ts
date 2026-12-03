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

  const ancientStoneBoard = true;
  const jewelPalettes: Array<[string, string, string]> = [
    ['#1c5794', '#071c3b', '#75caff'],
    ['#087e68', '#032d2b', '#67f0c4'],
    ['#6240a8', '#21113f', '#c5a6ff'],
    ['#a12c56', '#3d102b', '#ff9fca'],
    ['#087c9e', '#062b4a', '#72eaff'],
    ['#8b621e', '#30200b', '#ffd878'],
    ['#a23a27', '#3b1116', '#ffad83'],
    ['#2775a5', '#0a2448', '#a6e6ff'],
    ['#713bb0', '#251044', '#d4a8ff'],
    ['#087d80', '#032e3b', '#7af5ee'],
  ];
  const jewel = jewelPalettes[(Math.max(1, theme.id) - 1) % jewelPalettes.length];
  let bgTop = ancientStoneBoard && tileType === 'normal'
    ? jewel[0]
    : `#${theme.tileBaseHex.toString(16).padStart(6, '0')}`;
  let bgBot = ancientStoneBoard && tileType === 'normal'
    ? jewel[1]
    : `#${theme.tileAltHex.toString(16).padStart(6, '0')}`;
  let borderCol = tileType === 'normal'
    ? (ancientStoneBoard ? jewel[2] : '#d6b66a')
    : `#${theme.tileBorderHex.toString(16).padStart(6, '0')}`;
  let numColor = ancientStoneBoard && tileType === 'normal' ? '#ffe8a8' : theme.tileTextHex;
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
  } else if (tileType === 'riddle') {
    bgTop = '#0f766e';
    bgBot = '#042f2e';
    borderCol = '#5eead4';
    numColor = '#f0fdfa';
    badgeText = 'RIDDLE ?';
    badgeColor = '#5eead4';
  } else if (tileType === 'puzzle') {
    bgTop = '#4338ca';
    bgBot = '#1e1b4b';
    borderCol = '#a5b4fc';
    numColor = '#eef2ff';
    badgeText = 'PUZZLE ⚡';
    badgeColor = '#c7d2fe';
  } else if (tileType === 'minigame') {
    bgTop = '#a21caf';
    bgBot = '#4a044e';
    borderCol = '#f0abfc';
    numColor = '#fdf4ff';
    badgeText = 'ARCADE 15s';
    badgeColor = '#f5d0fe';
  } else if (tileType === 'risk') {
    bgTop = '#b45309';
    bgBot = '#450a0a';
    borderCol = '#fbbf24';
    numColor = '#fef3c7';
    badgeText = 'RISK ±5';
    badgeColor = '#fde68a';
  } else if (tileType === 'clash') {
    bgTop = '#be123c';
    bgBot = '#4c0519';
    borderCol = '#fbbf24';
    numColor = '#fff1f2';
    badgeText = 'CLASH ⚡';
    badgeColor = '#fde047';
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
  grad.addColorStop(0.48, bgBot);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Glossy jewel-metal reflection: a restrained cool highlight plus deep
  // lower shadow gives each tile a polished, coloured metal finish.
  const metalSheen = ctx.createLinearGradient(0, 0, size * 0.25, size);
  metalSheen.addColorStop(0, 'rgba(255,255,255,0.16)');
  metalSheen.addColorStop(0.22, 'rgba(255,255,255,0.045)');
  metalSheen.addColorStop(0.52, 'rgba(255,255,255,0)');
  metalSheen.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = metalSheen;
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8, 42);
  ctx.lineTo(size - 42, 8);
  ctx.stroke();
  ctx.restore();

  // Royal stone surface: subtle mineral grain and fine marble veins.
  // Kept on the existing 256px atlas to preserve mobile GPU memory.
  for (let i = 0; i < 150; i++) {
    const x = ((i * 73) % 251) + 2;
    const y = ((i * 139) % 251) + 2;
    const alpha = 0.025 + ((i * 17) % 5) * 0.008;
    ctx.fillStyle = i % 3 === 0
      ? `rgba(255,255,255,${alpha})`
      : `rgba(8,18,34,${alpha})`;
    ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 2));
  }
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#f8e7b2';
  ctx.lineWidth = 1.4;
  for (let vein = 0; vein < 4; vein++) {
    const y = 28 + vein * 57;
    ctx.beginPath();
    ctx.moveTo(-8, y + 12);
    ctx.bezierCurveTo(54, y - 18, 118, y + 26, 264, y - 10);
    ctx.stroke();
  }
  ctx.restore();

  // Soft central sheen gives the tile a polished carved-stone finish.
  const sheen = ctx.createRadialGradient(size * 0.34, size * 0.24, 4, size * 0.5, size * 0.5, 190);
  sheen.addColorStop(0, 'rgba(255,255,255,0.055)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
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

  // Double royal-gold inlay around the stone slab.
  if (tileType === 'normal') {
    ctx.strokeStyle = 'rgba(255,226,157,0.82)';
    ctx.lineWidth = 2;
    ctx.strokeRect(17, 17, size - 34, size - 34);
    ctx.strokeStyle = 'rgba(20,34,55,0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(23, 23, size - 46, size - 46);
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
  } else if (tileType === 'riddle') {
    // Glowing Paheli '?' medallion
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(size / 2, 56, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#99f6e4';
    ctx.font = '900 32px "Fredoka", "Poppins", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', size / 2, 58);
  } else if (tileType === 'puzzle') {
    // 2x2 glowing puzzle grid
    ctx.fillStyle = '#c7d2fe';
    ctx.fillRect(size / 2 - 20, 38, 16, 16);
    ctx.fillRect(size / 2 + 4, 38, 16, 16);
    ctx.fillRect(size / 2 - 20, 62, 16, 16);
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 5;
    ctx.strokeRect(size / 2 + 4, 62, 16, 16);
  } else if (tileType === 'minigame') {
    // Arcade joystick / star burst
    ctx.fillStyle = '#f5d0fe';
    ctx.beginPath();
    ctx.roundRect(size / 2 - 24, 42, 48, 28, 10);
    ctx.fill();
    ctx.fillStyle = '#4a044e';
    ctx.fillRect(size / 2 - 16, 53, 12, 5);
    ctx.fillRect(size / 2 - 12.5, 49.5, 5, 12);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(size / 2 + 11, 56, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tileType === 'risk') {
    // Twin up/down risk arrows
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 12, 72);
    ctx.lineTo(size / 2 - 12, 40);
    ctx.lineTo(size / 2 - 22, 50);
    ctx.moveTo(size / 2 - 12, 40);
    ctx.lineTo(size / 2 - 2, 50);
    ctx.moveTo(size / 2 + 12, 40);
    ctx.lineTo(size / 2 + 12, 72);
    ctx.lineTo(size / 2 + 2, 62);
    ctx.moveTo(size / 2 + 12, 72);
    ctx.lineTo(size / 2 + 22, 62);
    ctx.stroke();
  } else if (tileType === 'clash') {
    // Crossed lightning / duel clash emblem
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 20, 72);
    ctx.lineTo(size / 2 + 18, 40);
    ctx.moveTo(size / 2 + 20, 72);
    ctx.lineTo(size / 2 - 18, 40);
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(size / 2, 56, 7, 0, Math.PI * 2);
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

  // Dark enamel numerals with a crisp champagne outline stay readable on
  // every tile colour, including bright event tiles and the START/GOAL tiles.
  ctx.lineJoin = 'round';
  ctx.lineWidth = 15;
  ctx.strokeStyle = 'rgba(255, 224, 157, 0.98)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 12;
  ctx.strokeText(String(tileNumber), size / 2, numY);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(2, 10, 25, 0.98)';
  ctx.strokeText(String(tileNumber), size / 2, numY);

  const numberGradient = ctx.createLinearGradient(0, numY - 48, 0, numY + 48);
  // All tile numbers use the same high-contrast metallic champagne-gold
  // finish. Tile type colours remain on the tile surfaces and badge accents.
  const numberPalettes: Record<string, [string, string, string]> = {
    normal: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    start: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    finish: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    boost: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    riddle: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    puzzle: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    minigame: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    risk: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    clash: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    lion: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    mud: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    portal: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    gotostart: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    trap: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    star: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    chest: ['#fff4c8', '#f2c45f', '#8b4b0d'],
    wind: ['#fff4c8', '#f2c45f', '#8b4b0d'],
  };
  const numberStops = numberPalettes[tileType] ?? numberPalettes.normal;
  numberGradient.addColorStop(0, numberStops[0]);
  numberGradient.addColorStop(0.48, numberStops[1]);
  numberGradient.addColorStop(1, numberStops[2]);
  ctx.fillStyle = numberGradient;
  ctx.fillText(String(tileNumber), size / 2, numY);
  ctx.shadowBlur = 0;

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

export type AdventureBiomeId =
  | 'jungle_falls'
  | 'twilight_temple'
  | 'aztec_canyon'
  | 'pirate_lagoon'
  | 'glacier_aurora'
  | 'sky_sanctuary'
  | 'volcanic_caldera'
  | 'golden_savanna';

export function resolveAdventureBiome(
  sceneryStyle: LevelTheme['sceneryStyle'],
  levelNum = 1
): AdventureBiomeId {
  const lv = Math.max(1, levelNum);
  const cycle = Math.floor((lv - 1) / 6); // Shifts sub-biome as player progresses through 1-100

  if (sceneryStyle === 'savanna') {
    return cycle % 2 === 0 ? 'jungle_falls' : 'golden_savanna';
  }
  if (sceneryStyle === 'comic') {
    return 'twilight_temple';
  }
  if (sceneryStyle === 'canyon') {
    return 'aztec_canyon';
  }
  if (sceneryStyle === 'crystal') {
    return cycle % 2 === 0 ? 'pirate_lagoon' : 'glacier_aurora';
  }
  if (sceneryStyle === 'arcade') {
    return 'sky_sanctuary';
  }
  if (sceneryStyle === 'volcanic') {
    return 'volcanic_caldera';
  }
  return 'jungle_falls';
}

export interface BiomeAtmosphere {
  biome: AdventureBiomeId;
  bgHex: number;
  fogHex: number;
  fogDensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  keyLightHex: number;
  keyIntensity: number;
  rimLightHex: number;
  particleHex: number;
  deckHex: number;
  deckRimHex: number;
}

export function getBiomeAtmosphere(theme: LevelTheme, levelNum = 1): BiomeAtmosphere {
  const biome = resolveAdventureBiome(theme.sceneryStyle, levelNum);
  const isBoss = levelNum % 20 === 0;

  switch (biome) {
    case 'jungle_falls':
      return {
        biome,
        bgHex: isBoss ? 0x163826 : 0x266b4e,
        fogHex: isBoss ? 0x1e4a31 : 0x3b8c66,
        fogDensity: 0.0046,
        hemiSkyHex: 0xa7f3d0,
        hemiGroundHex: 0x1e3a1e,
        keyLightHex: 0xfff3c4,
        keyIntensity: 2.35,
        rimLightHex: 0x34d399,
        particleHex: 0xd9f99d,
        deckHex: 0x291c12,
        deckRimHex: 0xfbbf24,
      };
    case 'golden_savanna':
      return {
        biome,
        bgHex: 0xd97706,
        fogHex: 0xf59e0b,
        fogDensity: 0.0048,
        hemiSkyHex: 0xfde68a,
        hemiGroundHex: 0x78350f,
        keyLightHex: 0xffedd5,
        keyIntensity: 2.45,
        rimLightHex: 0xf97316,
        particleHex: 0xfef08a,
        deckHex: 0x3b2314,
        deckRimHex: 0xfbbf24,
      };
    case 'twilight_temple':
      return {
        biome,
        bgHex: 0x1a1440,
        fogHex: 0x2a1d5e,
        fogDensity: 0.0052,
        hemiSkyHex: 0xa78bfa,
        hemiGroundHex: 0x112a22,
        keyLightHex: 0xe9d5ff,
        keyIntensity: 2.15,
        rimLightHex: 0x2dd4bf,
        particleHex: 0xfde047,
        deckHex: 0x191436,
        deckRimHex: 0xc084fc,
      };
    case 'aztec_canyon':
      return {
        biome,
        bgHex: 0xc2541d,
        fogHex: 0xea7a3a,
        fogDensity: 0.0048,
        hemiSkyHex: 0x7dd3fc,
        hemiGroundHex: 0x7c2d12,
        keyLightHex: 0xffedd5,
        keyIntensity: 2.4,
        rimLightHex: 0xfde047,
        particleHex: 0xfed7aa,
        deckHex: 0x3a1d15,
        deckRimHex: 0xf97316,
      };
    case 'pirate_lagoon':
      return {
        biome,
        bgHex: 0x0ea5e9,
        fogHex: 0x38bdf8,
        fogDensity: 0.0044,
        hemiSkyHex: 0xbae6fd,
        hemiGroundHex: 0x0f766e,
        keyLightHex: 0xfffbeb,
        keyIntensity: 2.35,
        rimLightHex: 0x22d3ee,
        particleHex: 0xe0f2fe,
        deckHex: 0x1e293b,
        deckRimHex: 0x38bdf8,
      };
    case 'glacier_aurora':
      return {
        biome,
        bgHex: 0x0b2a47,
        fogHex: 0x14476e,
        fogDensity: 0.0048,
        hemiSkyHex: 0x7dd3fc,
        hemiGroundHex: 0x0c4a6e,
        keyLightHex: 0xe0f2fe,
        keyIntensity: 2.25,
        rimLightHex: 0x34d399,
        particleHex: 0xe0f2fe,
        deckHex: 0x0f253d,
        deckRimHex: 0x67e8f9,
      };
    case 'sky_sanctuary':
      return {
        biome,
        bgHex: 0x1d4ed8,
        fogHex: 0x60a5fa,
        fogDensity: 0.0045,
        hemiSkyHex: 0xbfdbfe,
        hemiGroundHex: 0x0f3b3b,
        keyLightHex: 0xfef9c3,
        keyIntensity: 2.3,
        rimLightHex: 0x34d399,
        particleHex: 0xfef08a,
        deckHex: 0x172554,
        deckRimHex: 0x34d399,
      };
    case 'volcanic_caldera':
      return {
        biome,
        bgHex: 0x2d0a0c,
        fogHex: 0x4c1010,
        fogDensity: 0.0054,
        hemiSkyHex: 0xfb923c,
        hemiGroundHex: 0x1f0707,
        keyLightHex: 0xfed7aa,
        keyIntensity: 2.25,
        rimLightHex: 0xfacc15,
        particleHex: 0xfb923c,
        deckHex: 0x221012,
        deckRimHex: 0xf97316,
      };
  }
}

export function createSkyDomeTexture(
  theme: LevelTheme,
  levelNum = 1
): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const biome = resolveAdventureBiome(theme.sceneryStyle, levelNum);
  const hueShift = ((levelNum * 13) % 30) - 15;
  const sunU = ((levelNum * 0.17) % 1) * width;

  // 1. Sky vertical atmospheric gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.72);
  if (biome === 'jungle_falls') {
    skyGrad.addColorStop(0, '#0c4a6e');
    skyGrad.addColorStop(0.32, '#14b8a6');
    skyGrad.addColorStop(0.55, '#fde68a');
    skyGrad.addColorStop(0.78, '#3b8c66');
    skyGrad.addColorStop(1, '#1b4332');
  } else if (biome === 'golden_savanna') {
    skyGrad.addColorStop(0, '#451a03');
    skyGrad.addColorStop(0.28, '#c2410c');
    skyGrad.addColorStop(0.52, '#f59e0b');
    skyGrad.addColorStop(0.75, '#fde047');
    skyGrad.addColorStop(1, '#92400e');
  } else if (biome === 'twilight_temple') {
    skyGrad.addColorStop(0, '#09071a');
    skyGrad.addColorStop(0.32, '#2e1065');
    skyGrad.addColorStop(0.56, '#6d28d9');
    skyGrad.addColorStop(0.8, '#0f766e');
    skyGrad.addColorStop(1, '#0b2924');
  } else if (biome === 'aztec_canyon') {
    skyGrad.addColorStop(0, '#075985');
    skyGrad.addColorStop(0.34, '#0ea5e9');
    skyGrad.addColorStop(0.58, '#fb923c');
    skyGrad.addColorStop(0.82, '#ea580c');
    skyGrad.addColorStop(1, '#7c2d12');
  } else if (biome === 'pirate_lagoon') {
    skyGrad.addColorStop(0, '#0369a1');
    skyGrad.addColorStop(0.35, '#0ea5e9');
    skyGrad.addColorStop(0.62, '#7dd3fc');
    skyGrad.addColorStop(0.84, '#2dd4bf');
    skyGrad.addColorStop(1, '#0f766e');
  } else if (biome === 'glacier_aurora') {
    skyGrad.addColorStop(0, '#020617');
    skyGrad.addColorStop(0.32, '#0c4a6e');
    skyGrad.addColorStop(0.58, '#155e75');
    skyGrad.addColorStop(0.82, '#38bdf8');
    skyGrad.addColorStop(1, '#082f49');
  } else if (biome === 'sky_sanctuary') {
    skyGrad.addColorStop(0, '#071b3d');
    skyGrad.addColorStop(0.24, '#174ea6');
    skyGrad.addColorStop(0.48, '#3b82c4');
    skyGrad.addColorStop(0.72, '#f4c66a');
    skyGrad.addColorStop(0.88, '#fff0bd');
    skyGrad.addColorStop(1, '#315b83');
  } else {
    skyGrad.addColorStop(0, '#120305');
    skyGrad.addColorStop(0.34, '#450a0a');
    skyGrad.addColorStop(0.58, '#991b1b');
    skyGrad.addColorStop(0.82, '#ea580c');
    skyGrad.addColorStop(1, '#2d0a0c');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Cinematic neon-cosmos sky inspired by the main menu. Every level keeps
  // a deep midnight base, then receives its own luminous biome-colour nebula.
  const nebulaColors: Record<string, [string, string]> = {
    jungle_falls: ['rgba(0,255,204,0.42)', 'rgba(35,117,255,0.30)'],
    golden_savanna: ['rgba(255,145,42,0.48)', 'rgba(255,205,92,0.28)'],
    twilight_temple: ['rgba(143,75,255,0.48)', 'rgba(27,153,255,0.34)'],
    aztec_canyon: ['rgba(255,112,47,0.44)', 'rgba(0,171,255,0.32)'],
    pirate_lagoon: ['rgba(0,224,255,0.44)', 'rgba(0,255,183,0.30)'],
    glacier_aurora: ['rgba(0,210,255,0.48)', 'rgba(69,255,187,0.34)'],
    sky_sanctuary: ['rgba(65,155,255,0.46)', 'rgba(255,198,92,0.30)'],
    volcanic_caldera: ['rgba(255,67,76,0.44)', 'rgba(255,146,45,0.32)'],
  };
  const nebula = nebulaColors[biome] ?? ['rgba(40,125,255,0.46)', 'rgba(130,65,255,0.30)'];
  const cosmicBase = ctx.createLinearGradient(0, 0, 0, height);
  cosmicBase.addColorStop(0, '#020611');
  cosmicBase.addColorStop(0.42, '#071b43');
  cosmicBase.addColorStop(0.78, '#080f2b');
  cosmicBase.addColorStop(1, '#020611');
  ctx.fillStyle = cosmicBase;
  ctx.fillRect(0, 0, width, height);

  const nebulaGlow = (cx: number, cy: number, radius: number, colour: string) => {
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    glow.addColorStop(0, colour);
    glow.addColorStop(0.46, colour.replace(/0\.\d+\)/, '0.16)'));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  };
  nebulaGlow(180 + (levelNum * 71) % 260, 145, 370, nebula[0]);
  nebulaGlow(780 - (levelNum * 43) % 230, 235, 330, nebula[1]);
  nebulaGlow(510, 390, 290, 'rgba(23,105,255,0.25)');

  // 720 crisp white/cyan stars, with a soft halo around the brightest points.
  for (let i = 0; i < 720; i++) {
    const sx = (i * 197 + levelNum * 43) % width;
    const sy = (i * 89 + levelNum * 17) % height;
    const bright = i % 13 === 0;
    const radius = bright ? 2.0 : i % 4 === 0 ? 1.15 : 0.62;
    if (bright) {
      const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, 13);
      halo.addColorStop(0, 'rgba(160,225,255,0.92)');
      halo.addColorStop(0.25, 'rgba(75,174,255,0.36)');
      halo.addColorStop(1, 'rgba(75,174,255,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(sx - 13, sy - 13, 26, 26);
    }
    ctx.fillStyle = i % 7 === 0 ? '#a8efff' : '#f5f9ff';
    ctx.globalAlpha = bright ? 1 : (i % 3 === 0 ? 0.88 : 0.62);
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // A few cross-shaped sparkle flares make the starfield visibly luminous.
  for (let i = 0; i < 18; i++) {
    const sx = (i * 251 + levelNum * 61) % width;
    const sy = (i * 137 + levelNum * 29) % 300 + 20;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.strokeStyle = 'rgba(220,245,255,0.88)';
    ctx.shadowColor = '#54cfff';
    ctx.shadowBlur = 12;
    ctx.lineWidth = i % 3 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
    ctx.moveTo(0, -10); ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();
  }

  if (biome === 'glacier_aurora') {
    for (let ribbon = 0; ribbon < 3; ribbon++) {
      const auraGrad = ctx.createLinearGradient(0, 50, 0, 195);
      auraGrad.addColorStop(0, 'rgba(52,211,153,0)');
      auraGrad.addColorStop(0.5, ribbon === 1 ? 'rgba(34,211,238,0.34)' : 'rgba(52,211,153,0.32)');
      auraGrad.addColorStop(1, 'rgba(167,139,250,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.moveTo(0, 150);
      for (let x = 0; x <= width; x += 16) {
        const ang = (x / width) * Math.PI * 2;
        const y =
          105 +
          ribbon * 18 +
          Math.sin(ang * (2 + ribbon) + levelNum * 0.5) * 28 +
          Math.cos(ang * 4) * 10;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, 200);
      ctx.lineTo(0, 200);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Cinematic silver moon with a blue-violet atmospheric halo.
  // The moon position shifts by level while remaining in the dark upper sky.
  const moonY = 132 + ((levelNum * 11) % 34);
  const moonRadius = 34;
  const moonHalo = ctx.createRadialGradient(sunU, moonY, 8, sunU, moonY, 142);
  moonHalo.addColorStop(0, 'rgba(185,220,255,0.34)');
  moonHalo.addColorStop(0.34, 'rgba(91,153,255,0.17)');
  moonHalo.addColorStop(1, 'rgba(30,65,150,0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(sunU, moonY, 142, 0, Math.PI * 2);
  ctx.fill();

  const moonSurface = ctx.createRadialGradient(
    sunU - 12, moonY - 13, 2,
    sunU + 2, moonY + 2, moonRadius
  );
  moonSurface.addColorStop(0, '#f4f7ff');
  moonSurface.addColorStop(0.58, '#c7d5ec');
  moonSurface.addColorStop(0.88, '#8198bd');
  moonSurface.addColorStop(1, '#435779');
  ctx.fillStyle = moonSurface;
  ctx.beginPath();
  ctx.arc(sunU, moonY, moonRadius, 0, Math.PI * 2);
  ctx.fill();

  // Soft crater basins and rim highlights make it read as a moon, not a sun dot.
  const craters = [
    [-12, -7, 7], [8, -14, 5], [14, 8, 8], [-5, 15, 5], [-20, 8, 3.5],
  ];
  craters.forEach(([dx, dy, radius], index) => {
    const crater = ctx.createRadialGradient(
      sunU + dx - radius * 0.25, moonY + dy - radius * 0.25, 1,
      sunU + dx, moonY + dy, radius
    );
    crater.addColorStop(0, 'rgba(53,72,105,0.34)');
    crater.addColorStop(0.72, 'rgba(75,94,128,0.24)');
    crater.addColorStop(1, 'rgba(238,244,255,0.18)');
    ctx.fillStyle = crater;
    ctx.beginPath();
    ctx.arc(sunU + dx, moonY + dy, radius, 0, Math.PI * 2);
    ctx.fill();
  });

  // A distant ringed planet adds a subtle space-opera silhouette near the edge.
  const planetX = (sunU + width * 0.43) % width;
  const planetY = 224 + ((levelNum * 7) % 24);
  ctx.save();
  ctx.translate(planetX, planetY);
  ctx.rotate(-0.22);
  ctx.strokeStyle = 'rgba(130,190,255,0.48)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  const planet = ctx.createRadialGradient(-5, -7, 1, 0, 0, 15);
  planet.addColorStop(0, '#c4d5ff');
  planet.addColorStop(0.65, '#687fc0');
  planet.addColorStop(1, '#273b73');
  ctx.fillStyle = planet;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Layered Painted Clouds (periodic wrap so seamless)
  const cloudColor =
    biome === 'volcanic_caldera'
      ? 'rgba(69, 10, 10, 0.45)'
      : biome === 'twilight_temple'
      ? 'rgba(139, 92, 246, 0.22)'
      : biome === 'golden_savanna'
      ? 'rgba(254, 215, 170, 0.38)'
      : 'rgba(255, 255, 255, 0.34)';
  ctx.fillStyle = cloudColor;
  for (let c = 0; c < 14; c++) {
    const cx = ((c * 79 + levelNum * 37) % width);
    const cy = 90 + ((c * 29 + hueShift + 100) % 105);
    const cw = 48 + (c % 4) * 20;
    const ch = 14 + (c % 3) * 6;
    [-width, 0, width].forEach((off) => {
      ctx.beginPath();
      ctx.ellipse(cx + off, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + off - cw * 0.45, cy + 4, cw * 0.6, ch * 0.8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + off + cw * 0.45, cy + 5, cw * 0.55, ch * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 5. Distant Horizon Mountain / Canopy / Temple / Volcano Silhouettes (3 parallax layers)
  const layers =
    biome === 'jungle_falls' || biome === 'twilight_temple'
      ? [
          { base: 258, amp: 34, freq: 3, col: biome === 'twilight_temple' ? '#1e1b4b' : '#1b4332' },
          { base: 274, amp: 24, freq: 5, col: biome === 'twilight_temple' ? '#11302b' : '#14532d' },
          { base: 292, amp: 14, freq: 9, col: biome === 'twilight_temple' ? '#09221d' : '#052e16' },
        ]
      : biome === 'aztec_canyon'
      ? [
          { base: 256, amp: 32, freq: 3, col: '#9a3412' },
          { base: 276, amp: 22, freq: 6, col: '#7c2d12' },
          { base: 294, amp: 12, freq: 8, col: '#431407' },
        ]
      : biome === 'pirate_lagoon'
      ? [
          { base: 264, amp: 26, freq: 2, col: '#0f766e' },
          { base: 280, amp: 14, freq: 4, col: '#115e59' },
          { base: 294, amp: 6, freq: 7, col: '#042f2e' },
        ]
      : biome === 'glacier_aurora'
      ? [
          { base: 252, amp: 42, freq: 4, col: '#38bdf8' },
          { base: 272, amp: 30, freq: 6, col: '#0284c7' },
          { base: 292, amp: 16, freq: 9, col: '#0c4a6e' },
        ]
      : biome === 'volcanic_caldera'
      ? [
          { base: 250, amp: 44, freq: 3, col: '#450a0a' },
          { base: 272, amp: 26, freq: 5, col: '#2b0606' },
          { base: 292, amp: 14, freq: 8, col: '#180303' },
        ]
      : [
          { base: 258, amp: 30, freq: 3, col: '#78350f' },
          { base: 276, amp: 20, freq: 5, col: '#451a03' },
          { base: 294, amp: 10, freq: 8, col: '#271204' },
        ];

  layers.forEach((layer, lIdx) => {
    ctx.fillStyle = layer.col;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 8) {
      const ang = (x / width) * Math.PI * 2;
      let wave =
        Math.sin(ang * layer.freq + levelNum * 0.7 + lIdx) * layer.amp +
        Math.sin(ang * (layer.freq * 2 + 1) - lIdx * 1.3) * (layer.amp * 0.45);
      if (biome === 'aztec_canyon' && lIdx === 1) {
        // Stepped flat-top desert mesas
        wave = Math.round(wave / 10) * 10;
      } else if (biome === 'glacier_aurora' && lIdx === 0) {
        // Sharp alpine peaks
        wave = Math.abs(wave) * -1.1 + layer.amp * 0.5;
      }
      ctx.lineTo(x, layer.base - wave);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  });

  // 6. Distant waterfalls on horizon for Jungle Falls / Sky Sanctuary
  if (biome === 'jungle_falls' || biome === 'sky_sanctuary') {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    for (let w = 0; w < 3; w++) {
      const wx = ((w * 340 + levelNum * 73) % (width - 40)) + 20;
      ctx.fillRect(wx, 255, 8, 52);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createArenaFloorTexture(
  theme: LevelTheme,
  maxAnisotropy: number,
  levelNum = 1
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const biome = resolveAdventureBiome(theme.sceneryStyle, levelNum);

  // Base rich organic fill (no repetitive grid!)
  if (biome === 'jungle_falls') {
    ctx.fillStyle = '#1b4332';
  } else if (biome === 'golden_savanna') {
    ctx.fillStyle = '#a16207';
  } else if (biome === 'twilight_temple') {
    ctx.fillStyle = '#132a24';
  } else if (biome === 'aztec_canyon') {
    ctx.fillStyle = '#9a3412';
  } else if (biome === 'pirate_lagoon') {
    ctx.fillStyle = '#0284c7';
  } else if (biome === 'glacier_aurora') {
    ctx.fillStyle = '#bae6fd';
  } else if (biome === 'sky_sanctuary') {
    ctx.fillStyle = '#355b43';
  } else {
    ctx.fillStyle = '#1c1010';
  }
  ctx.fillRect(0, 0, size, size);

  // Seamless organic terrain patches / moss / sand / ice / magma veins
  const patchColors: Record<AdventureBiomeId, string[]> = {
    jungle_falls: ['#2d6a4f', '#40916c', '#143625', '#3f6212'],
    golden_savanna: ['#ca8a04', '#854d0e', '#b45309', '#713f12'],
    twilight_temple: ['#1e3a34', '#2e1065', '#0f5132', '#1b4332'],
    aztec_canyon: ['#b45309', '#7c2d12', '#c2410c', '#ea580c'],
    pirate_lagoon: ['#0369a1', '#0ea5e9', '#14b8a6', '#38bdf8'],
    glacier_aurora: ['#e0f2fe', '#7dd3fc', '#f0f9ff', '#38bdf8'],
    sky_sanctuary: ['#496b45', '#6b7f4a', '#8b7650', '#315b49'],
    volcanic_caldera: ['#291515', '#450a0a', '#ea580c', '#f97316'],
  };

  const palette = patchColors[biome];
  for (let i = 0; i < 140; i++) {
    const px = ((i * 173 + levelNum * 31) % size);
    const py = ((i * 251 + levelNum * 53) % size);
    const rx = 18 + (i % 5) * 14;
    const ry = 14 + ((i * 3) % 5) * 11;
    ctx.fillStyle = palette[i % palette.length];
    ctx.globalAlpha = biome === 'volcanic_caldera' && i % 6 === 0 ? 0.42 : 0.28;
    [
      [0, 0],
      [size, 0],
      [-size, 0],
      [0, size],
      [0, -size],
    ].forEach(([ox, oy]) => {
      ctx.beginPath();
      ctx.ellipse(px + ox, py + oy, rx, ry, (i * 0.4) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Fine organic detail: jungle grass blades, ocean caustics, canyon cracks, or magma fissures
  ctx.globalAlpha = 0.35;
  if (biome === 'volcanic_caldera') {
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      let x = (i * 97) % size;
      let y = (i * 131) % size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += ((i + s) % 2 === 0 ? 1 : -1) * (18 + (s * 7) % 20);
        y += 22;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (biome === 'pirate_lagoon') {
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 42; i++) {
      const cx = (i * 83) % size;
      const cy = (i * 127) % size;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 + (i % 4) * 9, 0.2, Math.PI * 1.4);
      ctx.stroke();
    }
  } else if (biome === 'glacier_aurora') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 28; i++) {
      const x = (i * 113) % size;
      const y = (i * 71) % size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 36, y + 18);
      ctx.lineTo(x + 62, y + 6);
      ctx.stroke();
    }
  } else {
    // Grass / stone / leaf speckles
    for (let i = 0; i < 240; i++) {
      const gx = (i * 67 + levelNum * 19) % size;
      const gy = (i * 109 + levelNum * 29) % size;
      ctx.fillStyle = palette[(i + 1) % palette.length];
      ctx.fillRect(gx, gy, 4, 8);
    }
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(10, 10);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createFlowingWaterTexture(
  kind: 'water' | 'waterfall' | 'lava',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'lava') {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(
        (i * 53) % size,
        (i * 89) % size,
        14 + (i % 4) * 8,
        28 + (i % 3) * 10,
        0.3,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else if (kind === 'waterfall') {
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.5, '#38bdf8');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#bae6fd';
      ctx.globalAlpha = 0.48;
      ctx.fillRect((i * 37) % size, (i * 41) % size, 5 + (i % 4) * 3, 42 + (i % 5) * 14);
    }
  } else {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 48; i++) {
      ctx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#2dd4bf';
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 3;
      const x = (i * 47) % size;
      const y = (i * 61) % size;
      ctx.beginPath();
      ctx.arc(x, y, 16 + (i % 3) * 8, 0.2, Math.PI * 1.15);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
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
