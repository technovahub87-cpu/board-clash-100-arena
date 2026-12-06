import {
  getLevelGroupTwist,
  getSpecialTwistForLevel,
  getThemeForLevel,
} from '../constants/themes';
import { TileData, TileType } from '../types/game';

export const TOTAL_TILES = 100;
const TILE_SPACING = 2.65;

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function getBoardCoordinates(tileNumber: number): {
  x: number;
  z: number;
  row: number;
  col: number;
} {
  const idx = tileNumber - 1;
  const row = Math.floor(idx / 10);
  const rawCol = idx % 10;
  const col = row % 2 === 0 ? rawCol : 9 - rawCol;

  const x = (col - 4.5) * TILE_SPACING;
  const z = (4.5 - row) * TILE_SPACING;
  return { x, z, row, col };
}

export function generateBoardTiles(level: number, matchSeed = 0): TileData[] {
  const rng = createRng(level * 9187 + 1337 + matchSeed * 7919);
  const theme = getThemeForLevel(level);
  const groupTwist = getLevelGroupTwist(level);
  const specialTwist = getSpecialTwistForLevel(level);

  const isEasy = level <= 20;
  const isHazardRush = groupTwist.id === 'hazard_rush';
  const isWarpChains = groupTwist.id === 'warp_chains';
  const isRivalStreaks = groupTwist.id === 'rival_streaks';
  const isGrandFinale = groupTwist.id === 'grand_finale';
  const isStampede = specialTwist?.kind === 'stampede';
  const isCoinRush = specialTwist?.kind === 'coin_rush';
  const isQuicksand = specialTwist?.kind === 'quicksand';
  const isBoss = specialTwist?.isBoss ?? false;

  const used = new Set<number>([1, 2, 99, 100]);
  const typeMap = new Map<number, TileType>();
  const linkMap = new Map<number, number>();

  const pickFreeInBand = (min: number, max: number, attempts = 60): number | null => {
    for (let i = 0; i < attempts; i++) {
      const candidate = min + Math.floor(rng() * (max - min + 1));
      if (candidate > 2 && candidate < 99 && !used.has(candidate)) {
        return candidate;
      }
    }
    return null;
  };

  // Interactive Tile Counts (Zero classic snakes or ladders!)
  // Dynamic shifts across levels 1-100: early levels friendly, later levels add Rival Clash & Risk!
  const riddleCount = isEasy ? 5 : isBoss ? 3 : 4;
  const puzzleCount = isEasy ? 4 : isGrandFinale ? 5 : 4;
  const miniGameTileCount = isCoinRush ? 4 : isEasy ? 2 : 3;
  const riskCount = level < 3 ? 0 : isHazardRush || isGrandFinale ? 4 : isEasy ? 2 : 3;
  const clashCount =
    level < 2 ? 0 : isRivalStreaks || isBoss || isGrandFinale ? 4 : isEasy ? 2 : 3;

  const boostCount = (isRivalStreaks ? 5 : 4) + (isStampede ? 1 : 0);
  const starCount =
    (isCoinRush ? 6 : isRivalStreaks ? 5 : isEasy ? 4 : 3) + (isBoss ? 1 : 0);
  const chestCount = isCoinRush ? 4 : 3;
  const windCount = isStampede ? 4 : isGrandFinale ? 2 : 0;

  const trapCount = Math.min(
    8,
    (isEasy ? 2 : 3) +
      Math.floor(level / 22) +
      (isHazardRush ? 1 : 0) +
      (isGrandFinale ? 1 : 0)
  );
  const mudCount = Math.min(
    6,
    (level >= 4 ? 2 : 1) +
      Math.floor(level / 32) +
      (isHazardRush || isQuicksand ? 2 : 0)
  );
  const lionCount = Math.min(
    6,
    (level >= 3 ? 2 : 1) +
      Math.floor(level / 34) +
      (isHazardRush || isStampede || isBoss ? 1 : 0)
  );
  // Cobra ambushes are a discoverable board event, not a dormant effect:
  // guarantee one early encounter and add more as the campaign gets harder.
  const cobraCount = Math.min(4, 1 + Math.floor(level / 30));
  const portalCount = Math.min(
    6,
    (level >= 5 ? 2 : 1) + (isWarpChains || isQuicksand ? 3 : 0)
  );
  const goToStartCount =
    level >= 8 || isHazardRush || isBoss
      ? level >= 75 || isBoss || isHazardRush
        ? 2
        : 1
      : 0;

  // 1. Place Riddles (Paheli / GK / Filmy / Visual ID)
  const riddleBands: [number, number][] = [
    [5, 19],
    [22, 39],
    [42, 60],
    [62, 78],
    [80, 92],
  ];
  for (let i = 0; i < riddleCount; i++) {
    const [bMin, bMax] = riddleBands[i % riddleBands.length];
    const t = pickFreeInBand(bMin, bMax);
    if (t) {
      used.add(t);
      typeMap.set(t, 'riddle');
    }
  }

  // 2. Place Timed Puzzles
  const puzzleBands: [number, number][] = [
    [8, 24],
    [26, 45],
    [47, 68],
    [70, 86],
    [87, 94],
  ];
  for (let i = 0; i < puzzleCount; i++) {
    const [bMin, bMax] = puzzleBands[i % puzzleBands.length];
    const t = pickFreeInBand(bMin, bMax);
    if (t) {
      used.add(t);
      typeMap.set(t, 'puzzle');
    }
  }

  // 3. Place On-Board 15s Arcade Mini-Game Tiles
  const miniGameBands: [number, number][] = [
    [14, 34],
    [40, 66],
    [70, 88],
    [25, 55],
  ];
  for (let i = 0; i < miniGameTileCount; i++) {
    const [bMin, bMax] = miniGameBands[i % miniGameBands.length];
    const t = pickFreeInBand(bMin, bMax);
    if (t) {
      used.add(t);
      typeMap.set(t, 'minigame');
    }
  }

  // 4. Place Rival Clash & Twist Tiles
  const clashBands: [number, number][] = [
    [12, 31],
    [35, 58],
    [61, 82],
    [83, 94],
  ];
  for (let i = 0; i < clashCount; i++) {
    const [bMin, bMax] = clashBands[i % clashBands.length];
    const t = pickFreeInBand(bMin, bMax);
    if (t) {
      used.add(t);
      typeMap.set(t, 'clash');
    }
  }

  // 5. Place Risk / Reward Gamble Tiles
  const riskBands: [number, number][] = [
    [18, 36],
    [42, 64],
    [68, 84],
    [85, 95],
  ];
  for (let i = 0; i < riskCount; i++) {
    const [bMin, bMax] = riskBands[i % riskBands.length];
    const t = pickFreeInBand(bMin, bMax);
    if (t) {
      used.add(t);
      typeMap.set(t, 'risk');
    }
  }

  // 6. Place Go To Start Danger Tiles
  for (let i = 0; i < goToStartCount; i++) {
    const t = pickFreeInBand(i === 0 ? 35 : 68, i === 0 ? 64 : 94);
    if (t) {
      used.add(t);
      typeMap.set(t, 'gotostart');
    }
  }

  // 7. Place Lion Bite & Mud Hazards
  for (let i = 0; i < lionCount; i++) {
    const t = pickFreeInBand(16, 95);
    if (t) {
      used.add(t);
      typeMap.set(t, 'lion');
    }
  }

  for (let i = 0; i < cobraCount; i++) {
    const bandStart = 18 + i * 22;
    const bandEnd = Math.min(95, bandStart + 20);
    const t = pickFreeInBand(bandStart, bandEnd, 120) ?? pickFreeInBand(18, 95, 120);
    if (t) { used.add(t); typeMap.set(t, 'cobra'); }
  }

  for (let i = 0; i < mudCount; i++) {
    const t = pickFreeInBand(12, 92);
    if (t) {
      used.add(t);
      typeMap.set(t, 'mud');
    }
  }

  // 8. Place Warp Portals
  const placedPortals: number[] = [];
  for (let i = 0; i < portalCount; i++) {
    const t = pickFreeInBand(10 + i * 11, Math.min(86, 30 + i * 14));
    if (t) {
      used.add(t);
      typeMap.set(t, 'portal');
      placedPortals.push(t);
    }
  }

  placedPortals.forEach((pTile, idx) => {
    const canChain =
      (isWarpChains || isQuicksand || isBoss) &&
      idx < placedPortals.length - 1 &&
      placedPortals[idx + 1] > pTile + 6 &&
      rng() < 0.72;
    if (canChain) {
      linkMap.set(pTile, placedPortals[idx + 1]);
    } else {
      const forwardJump = rng() < 0.65;
      const delta = (8 + Math.floor(rng() * 14)) * (forwardJump ? 1 : -1);
      const dest = Math.max(4, Math.min(97, pTile + delta));
      linkMap.set(pTile, dest === pTile ? Math.min(97, pTile + 9) : dest);
    }
  });

  // 9. Place Mystery Chests & Stampede Winds
  for (let i = 0; i < chestCount; i++) {
    const t = pickFreeInBand(15 + i * 22, Math.min(91, 35 + i * 24));
    if (t) {
      used.add(t);
      typeMap.set(t, 'chest');
    }
  }

  for (let i = 0; i < windCount; i++) {
    const t = pickFreeInBand(12 + i * 18, Math.min(90, 32 + i * 20));
    if (t) {
      used.add(t);
      typeMap.set(t, 'wind');
      const forward = rng() < 0.58;
      const delta = (3 + Math.floor(rng() * 4)) * (forward ? 1 : -1);
      const dest = Math.max(3, Math.min(97, t + delta));
      linkMap.set(t, dest === t ? Math.min(97, t + 3) : dest);
    }
  }

  // 10. Place Classic Boosts, Stars, and Red Traps
  for (let i = 0; i < boostCount; i++) {
    const t = pickFreeInBand(7, 91);
    if (t) {
      used.add(t);
      typeMap.set(t, 'boost');
    }
  }

  for (let i = 0; i < trapCount; i++) {
    const t = pickFreeInBand(11, 96);
    if (t) {
      used.add(t);
      typeMap.set(t, 'trap');
    }
  }

  for (let i = 0; i < starCount; i++) {
    const t = pickFreeInBand(6, 95);
    if (t) {
      used.add(t);
      typeMap.set(t, 'star');
    }
  }

  const tiles: TileData[] = [];
  for (let num = 1; num <= TOTAL_TILES; num++) {
    const coords = getBoardCoordinates(num);
    let type: TileType = typeMap.get(num) ?? 'normal';
    if (num === 1) type = 'start';
    if (num === 100) type = 'finish';

    tiles.push({
      number: num,
      type,
      linkTo: linkMap.get(num),
      ...coords,
    });
  }

  void theme;
  return tiles;
}

/**
 * Generates dynamic, non-fixed hidden surprise tile numbers across normal tiles
 * for each match & level (scaled from Lv 1 to Lv 100, never hardcoded to 7/17/27).
 */
export function generateDynamicSurpriseNumbers(
  tiles: TileData[],
  level: number,
  matchSeed: number
): Set<number> {
  const rng = createRng(level * 4999 + matchSeed * 313 + 71);
  const normalCandidates = tiles
    .filter((t) => t.type === 'normal' && t.number >= 4 && t.number <= 95)
    .map((t) => t.number);

  const bands: [number, number][] = [
    [4, 24],
    [25, 48],
    [49, 72],
    [73, 95],
  ];
  const targetCount = Math.min(
    normalCandidates.length,
    level <= 15 ? 6 : level <= 50 ? 8 : 10
  );
  const picked = new Set<number>();

  // Guarantee spread across zones while avoiding cliché fixed multiples
  bands.forEach(([bMin, bMax]) => {
    const zonePool = normalCandidates.filter(
      (n) => n >= bMin && n <= bMax && !picked.has(n)
    );
    if (zonePool.length > 0) {
      const idx = Math.floor(rng() * zonePool.length);
      picked.add(zonePool[idx]);
    }
  });

  let guard = 0;
  while (picked.size < targetCount && guard < 120) {
    guard += 1;
    const candidate =
      normalCandidates[Math.floor(rng() * normalCandidates.length)];
    if (candidate === undefined || picked.has(candidate)) continue;
    // Keep at least 2 tiles spacing so surprises feel exciting, not crowded
    const tooClose =
      picked.has(candidate - 1) ||
      picked.has(candidate + 1) ||
      picked.has(candidate - 2) ||
      picked.has(candidate + 2);
    if (!tooClose || guard > 70) {
      picked.add(candidate);
    }
  }

  return picked;
}
