import { TileData, TileType } from '../types/game';

export const TOTAL_TILES = 100;
export const GRID_COLS = 10;
export const GRID_ROWS = 10;
export const TILE_SPACING = 2.65;

/**
 * Generates a deterministic-per-level 100-tile serpentine board (1 to 100)
 * featuring extra 3D Ladders & Snakes, Big Warp portals, Go-to-Start traps,
 * Lion Bite traps, Mud Slow traps, Boosts, Traps, and Stars.
 */
export function generateBoardTiles(level: number): TileData[] {
  let seed = 2027 + level * 7919;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const typeMap = new Map<number, TileType>();
  const linkMap = new Map<number, number>();
  typeMap.set(1, 'start');
  typeMap.set(100, 'finish');

  const isAvailable = (num: number) =>
    num >= 4 &&
    num <= 96 &&
    !typeMap.has(num) &&
    !Array.from(linkMap.values()).includes(num);

  const pickFreeInRange = (min: number, max: number): number | null => {
    for (let attempt = 0; attempt < 90; attempt++) {
      const n = min + Math.floor(nextRand() * (max - min + 1));
      if (isAvailable(n)) return n;
    }
    return null;
  };

  // 20-Level Chapter Mechanics + 5-Level Event & 20-Level Boss Modifiers
  const isClassic = level <= 20;
  const isHazardRush = level >= 21 && level <= 40;
  const isWarpChains = level >= 41 && level <= 60;
  const isRivalStreaks = level >= 61 && level <= 80;
  const isGrandFinale = level >= 81;

  const isBoss = level % 20 === 0;
  const eventSlot = !isBoss && level % 5 === 0 ? Math.floor((level % 20) / 5) : 0;
  const isStampede = eventSlot === 1;
  const isCoinRush = eventSlot === 2;
  const isQuicksand = eventSlot === 3;

  const ladderCount = (isClassic ? 6 : 5) + (isQuicksand ? 1 : 0);
  const snakeCount = Math.min(
    8,
    (isClassic ? (level === 1 ? 3 : 4) : isGrandFinale ? 6 : 5) + (isBoss ? 2 : 0)
  );
  const bigWarpCount = isWarpChains || isQuicksand ? 4 : isClassic ? 2 : 3;
  const goToStartCount =
    (isClassic ? (level <= 5 ? 0 : 1) : isHazardRush ? 2 : isGrandFinale ? 3 : 2) +
    (isBoss ? 1 : isCoinRush ? 1 : 0);
  const lionCount =
    (isClassic ? (level === 1 ? 0 : 2) : isHazardRush ? 5 : isGrandFinale ? 5 : 3) +
    (isBoss ? 2 : isStampede ? 2 : 0);
  const mudCount =
    (isClassic ? (level < 3 ? 0 : 2) : isHazardRush ? 5 : isGrandFinale ? 4 : 3) +
    (isBoss ? 1 : isQuicksand ? 3 : 0);
  const boostCount = (isClassic ? 7 : isRivalStreaks ? 7 : 5) + (isStampede ? 2 : 0);
  const trapCount =
    (isClassic ? 4 : isHazardRush ? 6 : isGrandFinale ? 6 : 5) +
    (isBoss ? 2 : isCoinRush ? 2 : 0);
  const starCount = (isRivalStreaks ? 9 : 7) + (isCoinRush ? 4 : 0);
  const chestCount = (level === 1 ? 2 : 3) + (isCoinRush ? 1 : 0);
  const windCount = isStampede ? 4 : level >= 6 ? 1 : 0;

  // 1. Extra 3D Ladders (climb +10 to +20)
  const ladderBands: [number, number][] = [
    [5, 16],
    [18, 30],
    [34, 48],
    [52, 66],
    [70, 82],
    [76, 86],
    [24, 38],
  ];
  for (let i = 0; i < ladderCount; i++) {
    const [bMin, bMax] = ladderBands[i % ladderBands.length];
    const start = pickFreeInRange(bMin, bMax);
    if (start) {
      const jump = 10 + Math.floor(nextRand() * 10);
      const dest = Math.min(96, start + jump);
      if (isAvailable(dest)) {
        typeMap.set(start, 'ladder');
        linkMap.set(start, dest);
      }
    }
  }

  // 2. Extra 3D Snakes (slide -10 to -20)
  const snakeBands: [number, number][] = [
    [20, 32],
    [36, 48],
    [50, 62],
    [65, 76],
    [79, 89],
    [90, 96],
    [16, 28],
    [84, 95],
  ];
  for (let i = 0; i < snakeCount; i++) {
    const [bMin, bMax] = snakeBands[i % snakeBands.length];
    const start = pickFreeInRange(bMin, bMax);
    if (start) {
      const drop = 10 + Math.floor(nextRand() * 10);
      const dest = Math.max(3, start - drop);
      if (isAvailable(dest)) {
        typeMap.set(start, 'snake');
        linkMap.set(start, dest);
      }
    }
  }

  // 3. Big Warp Portals (with 2-hop Linked Warp Chains in Levels 41-60 & Quicksand Surge 15/35/55/75/95!)
  if (isWarpChains || isQuicksand) {
    const chainStarts: [number, number][] = [
      [8, 18],
      [42, 54],
    ];
    for (const [cMin, cMax] of chainStarts) {
      const p1 = pickFreeInRange(cMin, cMax);
      const p2 = p1 ? pickFreeInRange(p1 + 14, Math.min(78, p1 + 24)) : null;
      const dest = p2 ? pickFreeInRange(p2 + 12, Math.min(96, p2 + 22)) : null;
      if (p1 && p2 && dest && p1 < p2 && p2 < dest) {
        typeMap.set(p1, 'portal');
        linkMap.set(p1, p2);
        typeMap.set(p2, 'portal');
        linkMap.set(p2, dest);
      }
    }
    // Plus 2 standalone portals
    for (let i = 0; i < 2; i++) {
      const start = pickFreeInRange(22 + i * 36, 36 + i * 36);
      if (start) {
        const dest = Math.min(97, start + 10 + Math.floor(nextRand() * 6));
        if (!typeMap.has(dest)) {
          typeMap.set(start, 'portal');
          linkMap.set(start, dest);
        }
      }
    }
  } else {
    for (let i = 0; i < bigWarpCount; i++) {
      const start = pickFreeInRange(10 + i * 26, 26 + i * 26);
      if (start) {
        const dest = Math.min(97, start + 9 + Math.floor(nextRand() * 6));
        if (!typeMap.has(dest)) {
          typeMap.set(start, 'portal');
          linkMap.set(start, dest);
        }
      }
    }
  }

  // 4. 'Go to Start' Traps (sends token back to Tile 1 unless Shielded)
  for (let i = 0; i < goToStartCount; i++) {
    const n = pickFreeInRange(36 + i * 20, 56 + i * 20);
    if (n) typeMap.set(n, 'gotostart');
  }

  // 5. Lion Bite Traps (-4 unless Shielded)
  for (let i = 0; i < lionCount; i++) {
    const n = pickFreeInRange(12 + i * 15, 25 + i * 15);
    if (n) typeMap.set(n, 'lion');
  }

  // 6. Mud / Slow Traps (-2 next roll)
  for (let i = 0; i < mudCount; i++) {
    const n = pickFreeInRange(10 + i * 16, 24 + i * 16);
    if (n) typeMap.set(n, 'mud');
  }

  // 7. Green Boost (+2)
  let placed = 0;
  let guard = 0;
  while (placed < boostCount && guard < 400) {
    guard++;
    const n = 3 + Math.floor(nextRand() * 92);
    if (isAvailable(n) && !typeMap.has(n - 1) && !typeMap.has(n + 1)) {
      typeMap.set(n, 'boost');
      placed++;
    }
  }

  // 8. Red Hazard Trap (-2)
  placed = 0;
  guard = 0;
  while (placed < trapCount && guard < 400) {
    guard++;
    const n = 7 + Math.floor(nextRand() * 89);
    if (
      isAvailable(n) &&
      !typeMap.has(n - 1) &&
      !typeMap.has(n + 1) &&
      typeMap.get(n - 2) !== 'boost'
    ) {
      typeMap.set(n, 'trap');
      placed++;
    }
  }

  // 9. Gold Stars (+50 pts)
  placed = 0;
  guard = 0;
  while (placed < starCount && guard < 400) {
    guard++;
    const n = 4 + Math.floor(nextRand() * 93);
    if (isAvailable(n)) {
      typeMap.set(n, 'star');
      placed++;
    }
  }

  // 10. Mystery Chests (surprise virtual coins, shield, or rival slowdown)
  for (let i = 0; i < chestCount; i++) {
    const bandMin = 12 + i * 22;
    const bandMax = Math.min(92, bandMin + 18);
    const n = pickFreeInRange(bandMin, bandMax);
    if (n) typeMap.set(n, 'chest');
  }

  // 11. Stampede Wind Tiles (push/pull + coin burst)
  for (let i = 0; i < windCount; i++) {
    const bandMin = 14 + i * 20;
    const bandMax = Math.min(90, bandMin + 16);
    const n = pickFreeInRange(bandMin, bandMax);
    if (n) {
      typeMap.set(n, 'wind');
      // Positive linkTo means push +3, negative/smaller means pull -2 (encoded via >0 vs 0 or linkTo delta)
      const push = nextRand() < 0.68 ? 3 : -2;
      linkMap.set(n, Math.max(2, Math.min(98, n + push)));
    }
  }

  const halfExtent = ((GRID_COLS - 1) * TILE_SPACING) / 2;
  const tiles: TileData[] = [];

  for (let i = 0; i < TOTAL_TILES; i++) {
    const number = i + 1;
    const row = Math.floor(i / GRID_COLS);
    const colInRow = i % GRID_COLS;
    const col = row % 2 === 0 ? colInRow : GRID_COLS - 1 - colInRow;

    const x = col * TILE_SPACING - halfExtent;
    const z = halfExtent - row * TILE_SPACING;

    tiles.push({
      number,
      type: typeMap.get(number) ?? 'normal',
      linkTo: linkMap.get(number),
      x,
      z,
      row,
      col,
    });
  }

  return tiles;
}
