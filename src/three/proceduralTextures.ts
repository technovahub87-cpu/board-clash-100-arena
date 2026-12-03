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
  let bgTop = isEvenTile ? '#184b8c' : '#123d75';
  let bgBot = isEvenTile ? '#0b254f' : '#081d40';
  let borderCol = isEvenTile ? '#e6c16a' : '#d6ad54';
  let badgeText = '';
  let badgeColor = '#cbd5e1';

  if (tileType === 'start') {
    bgTop = '#0e4d7b';
    bgBot = '#082947';
    borderCol = '#38bdf8';
    badgeText = 'START';
    badgeColor = '#7dd3fc';
  } else if (tileType === 'finish') {
    bgTop = '#996014';
    bgBot = '#472206';
    borderCol = '#facc15';
    badgeText = 'GOAL';
    badgeColor = '#fde047';
  } else if (tileType === 'boost') {
    // Emerald Green
    bgTop = '#057a55';
    bgBot = '#022c22';
    borderCol = '#34d399';
    badgeText = 'BOOST +2';
    badgeColor = '#6ee7b7';
  } else if (tileType === 'riddle') {
    // Amethyst Purple
    bgTop = '#7e22ce';
    bgBot = '#3b0764';
    borderCol = '#d8b4fe';
    badgeText = 'RIDDLE';
    badgeColor = '#e9d5ff';
  } else if (tileType === 'puzzle') {
    // Deep Amethyst-Indigo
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
    bgTop = '#b45309';
    bgBot = '#4b1109';
    borderCol = '#fbbf24';
    badgeText = 'RISK ±5';
    badgeColor = '#fde68a';
  } else if (tileType === 'clash') {
    // Deep Crimson with Gold Accents
    bgTop = '#991b1b';
    bgBot = '#450a0a';
    borderCol = '#fbbf24';
    badgeText = 'CLASH';
    badgeColor = '#fde047';
  } else if (tileType === 'lion') {
    // Deep Crimson Danger with Gold Accents
    bgTop = '#881337';
    bgBot = '#380714';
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
    // Ruby Red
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
    // Antique Gold
    bgTop = '#925e12';
    bgBot = '#3d2204';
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
    bgTop = isEvenTile ? '#174987' : '#123a70';
    bgBot = isEvenTile ? '#0b244c' : '#081b3b';
  }

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(0.55, bgBot);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Restrained enamel finish: gentle upper rim highlight and subtle lower depth
  // without harsh diagonal glare or crushed black corners.
  const enamelSheen = ctx.createLinearGradient(0, 0, 0, size);
  enamelSheen.addColorStop(0, 'rgba(210, 234, 255, 0.085)');
  enamelSheen.addColorStop(0.42, 'rgba(255, 255, 255, 0.01)');
  enamelSheen.addColorStop(1, 'rgba(3, 10, 26, 0.14)');
  ctx.fillStyle = enamelSheen;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.globalAlpha = 0.11;
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(10, 38);
  ctx.lineTo(size - 38, 10);
  ctx.stroke();
  ctx.restore();

  // Subtle mineral stone grain and delicate gold veins so surface has rich
  // material character while keeping numeral legibility dominant.
  for (let i = 0; i < 120; i++) {
    const x = ((i * 73) % 247) + 4;
    const y = ((i * 139) % 247) + 4;
    const alpha = 0.018 + ((i * 17) % 4) * 0.006;
    ctx.fillStyle =
      i % 3 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(6,14,30,${alpha})`;
    ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 2));
  }
  ctx.save();
  ctx.globalAlpha = tileType === 'normal' ? 0.085 : 0.06;
  ctx.strokeStyle = '#e9bd5c';
  ctx.lineWidth = 1.2;
  for (let vein = 0; vein < 3; vein++) {
    const y = 38 + vein * 68;
    ctx.beginPath();
    ctx.moveTo(-8, y + 10);
    ctx.bezierCurveTo(60, y - 14, 132, y + 20, 264, y - 8);
    ctx.stroke();
  }
  ctx.restore();

  // Double gold inlay on standard Sapphire tiles
  if (tileType === 'normal') {
    ctx.strokeStyle = 'rgba(235, 198, 110, 0.68)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, size - 36, size - 36);
    ctx.strokeStyle = 'rgba(8, 22, 48, 0.58)';
    ctx.lineWidth = 2;
    ctx.strokeRect(23, 23, size - 46, size - 46);
  }

  // Crisp inner perimeter border
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = tileType === 'normal' ? 6 : 10;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  // Corner L-brackets
  ctx.fillStyle = borderCol;
  const tick = 15;
  ctx.fillRect(10, 10, tick, 5);
  ctx.fillRect(10, 10, 5, tick);
  ctx.fillRect(size - 10 - tick, 10, tick, 5);
  ctx.fillRect(size - 15, 10, 5, tick);
  ctx.fillRect(10, size - 15, tick, 5);
  ctx.fillRect(10, size - 10 - tick, 5, tick);
  ctx.fillRect(size - 10 - tick, size - 15, tick, 5);
  ctx.fillRect(size - 15, size - 10 - tick, 5, tick);

  // Special tile vector icon (compact top zone so numeral & label never crowd)
  if (tileType === 'star') {
    drawStar(ctx, size / 2, 46, 5, 19, 8.5, '#fde047');
  } else if (tileType === 'boost') {
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 17, 50);
    ctx.lineTo(size / 2, 34);
    ctx.lineTo(size / 2 + 17, 50);
    ctx.moveTo(size / 2 - 12, 62);
    ctx.lineTo(size / 2, 49);
    ctx.lineTo(size / 2 + 12, 62);
    ctx.stroke();
  } else if (tileType === 'riddle') {
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(size / 2, 46, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f3e8ff';
    ctx.font = '900 26px "Chakra Petch", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', size / 2, 47);
  } else if (tileType === 'puzzle') {
    ctx.fillStyle = '#ddd6fe';
    ctx.fillRect(size / 2 - 16, 30, 13, 13);
    ctx.fillRect(size / 2 + 3, 30, 13, 13);
    ctx.fillRect(size / 2 - 16, 49, 13, 13);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 4;
    ctx.strokeRect(size / 2 + 3, 49, 13, 13);
  } else if (tileType === 'minigame') {
    ctx.fillStyle = '#f5d0fe';
    ctx.beginPath();
    ctx.roundRect(size / 2 - 21, 34, 42, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#4a044e';
    ctx.fillRect(size / 2 - 14, 44, 10, 4);
    ctx.fillRect(size / 2 - 11, 41, 4, 10);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(size / 2 + 10, 46, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tileType === 'risk') {
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 11, 60);
    ctx.lineTo(size / 2 - 11, 33);
    ctx.lineTo(size / 2 - 19, 41);
    ctx.moveTo(size / 2 - 11, 33);
    ctx.lineTo(size / 2 - 3, 41);
    ctx.moveTo(size / 2 + 11, 33);
    ctx.lineTo(size / 2 + 11, 60);
    ctx.lineTo(size / 2 + 3, 52);
    ctx.moveTo(size / 2 + 11, 60);
    ctx.lineTo(size / 2 + 19, 52);
    ctx.stroke();
  } else if (tileType === 'clash') {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 16, 59);
    ctx.lineTo(size / 2 + 15, 32);
    ctx.moveTo(size / 2 + 16, 59);
    ctx.lineTo(size / 2 - 15, 32);
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(size / 2, 46, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (tileType === 'lion') {
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    [-14, 0, 14].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(size / 2 + dx - 6, 31);
      ctx.lineTo(size / 2 + dx + 6, 61);
      ctx.stroke();
    });
  } else if (tileType === 'mud') {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(size / 2, 50, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size / 2 - 15, 37, 5, 0, Math.PI * 2);
    ctx.arc(size / 2 + 16, 38, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tileType === 'portal') {
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(size / 2, 46, 17, 0, Math.PI * 1.7);
    ctx.stroke();
    ctx.strokeStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(size / 2, 46, 9, 0.5, Math.PI * 2);
    ctx.stroke();
  } else if (tileType === 'gotostart') {
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 + 15, 33);
    ctx.lineTo(size / 2 - 3, 46);
    ctx.lineTo(size / 2 + 15, 59);
    ctx.moveTo(size / 2 - 3, 33);
    ctx.lineTo(size / 2 - 18, 46);
    ctx.lineTo(size / 2 - 3, 59);
    ctx.stroke();
  } else if (tileType === 'trap') {
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2, 30);
    ctx.lineTo(size / 2 + 18, 60);
    ctx.lineTo(size / 2 - 18, 60);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(size / 2 - 2.5, 40, 5, 10);
    ctx.fillRect(size / 2 - 2.5, 52, 5, 4);
  } else if (tileType === 'finish') {
    drawCrown(ctx, size / 2, 46, '#fde047');
  } else if (tileType === 'chest') {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(size / 2 - 19, 39, 38, 22);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(size / 2 - 21, 35, 42, 8);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(size / 2 - 4, 42, 8, 12);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(size / 2 - 2.5, 44, 5, 7);
  } else if (tileType === 'wind') {
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2 - 22, 38);
    ctx.lineTo(size / 2 + 14, 38);
    ctx.arc(size / 2 + 14, 33, 5, Math.PI / 2, -Math.PI * 0.75, true);
    ctx.moveTo(size / 2 - 18, 49);
    ctx.lineTo(size / 2 + 20, 49);
    ctx.moveTo(size / 2 - 14, 60);
    ctx.lineTo(size / 2 + 12, 60);
    ctx.arc(size / 2 + 12, 65, 5, -Math.PI / 2, Math.PI * 0.75, false);
    ctx.stroke();
  }

  // Recessed numeral bed vignette: provides natural dark contact shadow
  // beneath the physically raised 3D metallic gold numerals without flat duplicate text.
  const hasBadge = badgeText.length > 0;
  const bedCenterY = hasBadge ? 132 : 128;
  const needsStrongBed =
    tileType === 'chest' || tileType === 'finish' || tileType === 'star' || tileType === 'risk';
  const bedGrad = ctx.createRadialGradient(
    size / 2,
    bedCenterY,
    18,
    size / 2,
    bedCenterY,
    hasBadge ? 78 : 92
  );
  bedGrad.addColorStop(0, needsStrongBed ? 'rgba(6, 10, 24, 0.58)' : 'rgba(4, 10, 26, 0.36)');
  bedGrad.addColorStop(0.62, needsStrongBed ? 'rgba(6, 10, 24, 0.34)' : 'rgba(4, 10, 26, 0.16)');
  bedGrad.addColorStop(1, 'rgba(4, 10, 26, 0)');
  ctx.fillStyle = bedGrad;
  ctx.beginPath();
  ctx.arc(size / 2, bedCenterY, hasBadge ? 78 : 92, 0, Math.PI * 2);
  ctx.fill();

  if (hasBadge) {
    ctx.fillStyle = 'rgba(4, 10, 24, 0.82)';
    ctx.fillRect(16, size - 52, size - 32, 36);
    ctx.fillStyle = borderCol;
    ctx.fillRect(16, size - 52, size - 32, 2);
    ctx.font = '800 22px "Chakra Petch", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = badgeColor;
    ctx.fillText(badgeText, size / 2, size - 33);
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
  const biome = resolveAdventureBiome(theme.sceneryStyle, levelNum);
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  if (biome === 'sky_sanctuary') {
    // Ancient Sky Kingdom: Deep celestial twilight zenith transitioning into
    // atmospheric royal azure sky and warm golden-dawn horizon haze.
    const base = ctx.createLinearGradient(0, 0, 0, height);
    base.addColorStop(0, '#040c24');
    base.addColorStop(0.24, '#0b2254');
    base.addColorStop(0.45, '#163b78');
    base.addColorStop(0.56, '#2a4a78');
    base.addColorStop(0.67, '#644c52');
    base.addColorStop(0.79, '#2e2b4b');
    base.addColorStop(1, '#080e24');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);

    // Subtle upper-left solar horizon glow (aligned around u ≈ 0.70, facing -Z)
    const sunHalo = ctx.createRadialGradient(
      width * 0.7,
      height * 0.42,
      10,
      width * 0.7,
      height * 0.42,
      460
    );
    sunHalo.addColorStop(0, 'rgba(254, 232, 165, 0.34)');
    sunHalo.addColorStop(0.32, 'rgba(245, 174, 82, 0.16)');
    sunHalo.addColorStop(0.7, 'rgba(56, 134, 214, 0.06)');
    sunHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(0, 0, width, height);

    // Atmospheric twilight cloud bands in far sky
    let seed = 0x534b594b;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let b = 0; b < 6; b++) {
      ctx.save();
      ctx.beginPath();
      const baseY = 390 + b * 44;
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= width; x += 32) {
        const y =
          baseY +
          Math.sin((x / width) * Math.PI * 4 + b * 1.1) * 26 +
          Math.cos((x / width) * Math.PI * 8 - b) * 10;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        b >= 3 ? 'rgba(248, 198, 128, 0.065)' : 'rgba(120, 185, 255, 0.07)';
      ctx.lineWidth = 22 + (b % 3) * 10;
      ctx.stroke();
      ctx.restore();
    }

    // Restrained high-zenith stars (concentrated in upper 42% sky)
    for (let i = 0; i < 620; i++) {
      const x = random() * width;
      const y = random() * height * 0.44;
      const fade = Math.max(0, 1 - y / (height * 0.44));
      const r = i % 19 === 0 ? 1.6 + random() * 0.9 : 0.45 + random() * 0.65;
      ctx.fillStyle = i % 5 === 0 ? '#fde68a' : '#e0f2fe';
      ctx.globalAlpha = (0.25 + random() * 0.6) * fade;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }

  // Non-Sky-Kingdom biomes retain the clean deep midnight-blue nebula and starfield
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, '#020611');
  base.addColorStop(0.32, '#081b43');
  base.addColorStop(0.62, '#10163e');
  base.addColorStop(1, '#020611');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  const glow = (cx: number, cy: number, radius: number, colour: string) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, colour);
    g.addColorStop(0.42, colour.replace(/0\.\d+\)/, '0.16)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  };
  const clouds: Array<[number, number, number, string]> = [
    [220, 260, 470, 'rgba(24,151,255,0.55)'],
    [760, 660, 520, 'rgba(93,56,220,0.44)'],
    [1320, 260, 520, 'rgba(20,183,226,0.42)'],
    [1810, 690, 500, 'rgba(115,54,205,0.40)'],
    [1030, 500, 390, 'rgba(36,92,205,0.28)'],
  ];
  clouds.forEach(([x, y, radius, colour]) => {
    for (const offset of [-width, 0, width]) glow(x + offset, y, radius, colour);
  });

  for (let band = 0; band < 7; band++) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 250 + band * 58);
    for (let x = 0; x <= width; x += 24) {
      const wave =
        Math.sin((x / width) * Math.PI * 4 + band * 0.82) * 48 +
        Math.cos((x / width) * Math.PI * 9 - band) * 19;
      ctx.lineTo(x, 250 + band * 58 + wave);
    }
    ctx.strokeStyle =
      band % 2 === 0 ? 'rgba(65,174,255,0.075)' : 'rgba(166,105,255,0.065)';
    ctx.lineWidth = 18 + (band % 3) * 12;
    ctx.shadowColor = band % 2 === 0 ? '#278dff' : '#8d55ff';
    ctx.shadowBlur = 34;
    ctx.stroke();
    ctx.restore();
  }

  let seed = 0x41535452;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1500; i++) {
    const x = random() * width;
    const y = random() * height;
    const bright = i % 17 === 0;
    const radius = bright ? 2.0 + random() * 1.3 : 0.45 + random() * 0.8;
    if (bright) {
      const halo = ctx.createRadialGradient(x, y, 0, x, y, 22);
      halo.addColorStop(0, 'rgba(180,225,255,0.82)');
      halo.addColorStop(0.2, 'rgba(63,160,255,0.28)');
      halo.addColorStop(1, 'rgba(63,160,255,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(x - 22, y - 22, 44, 44);
    }
    ctx.fillStyle = i % 8 === 0 ? '#a9eaff' : '#eaf4ff';
    ctx.globalAlpha = bright ? 0.98 : 0.48 + random() * 0.42;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 28; i++) {
    const x = random() * width;
    const y = random() * height * 0.82;
    const reach = 7 + random() * 10;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(196,231,255,0.82)';
    ctx.shadowColor = '#48bfff';
    ctx.shadowBlur = 16;
    ctx.lineWidth = i % 4 === 0 ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(-reach, 0);
    ctx.lineTo(reach, 0);
    ctx.moveTo(0, -reach * 1.45);
    ctx.lineTo(0, reach * 1.45);
    ctx.stroke();
    ctx.restore();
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
