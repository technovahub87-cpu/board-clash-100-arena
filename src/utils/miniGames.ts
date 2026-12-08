import {
  MysteryMiniGameDef,
  MysteryMiniGameId,
  MysteryMiniGamesProgress,
} from '../types/game';

const MINI_GAMES_STORAGE_KEY = 'board_clash_mini_games_v1';

export const MYSTERY_MINI_GAMES: MysteryMiniGameDef[] = [
  {
    id: 'trap_dash',
    title: 'TEMPLE RUNNER',
    tagline: '3D Jungle Dash & Boulder Dodge',
    howToPlay:
      'Swipe, tap lanes, or use Arrow/Space keys to grab coins and jump or dodge rolling boulders, spike pits, and fallen trees!',
    durationSec: 16,
    targetScore: 10,
    accentColor: '#f59e0b',
    accentHex: 0xf59e0b,
    rewardCoins: 100,
    rewardPowerUp: 'turbo',
    unlockMilestoneLabel: 'Lv 5, 45, 85',
  },
  {
    id: 'lucky_sixes',
    title: 'DICE PLINKO JACKPOT',
    tagline: 'Bouncing Pegs & +200 Jackpot',
    howToPlay:
      'Aim across the top and tap/Space to drop glowing dice through bouncy pegs into +50 Coins, Boost, Shield, Freeze, or +200 JACKPOT!',
    durationSec: 15,
    targetScore: 10,
    accentColor: '#22d3ee',
    accentHex: 0x22d3ee,
    rewardCoins: 110,
    rewardPowerUp: 'lucky',
    unlockMilestoneLabel: 'Lv 10, 50, 90',
  },
  {
    id: 'banana_dodge',
    title: 'FRUIT SLASHER: BANANA RUSH',
    tagline: 'High-Speed Arcade Slicing',
    howToPlay:
      'Swipe/drag across flying bananas (+1), pineapples (+2), and diamonds (+3) for juicy combos—never slice red Spike Bombs!',
    durationSec: 16,
    targetScore: 12,
    accentColor: '#eab308',
    accentHex: 0xeab308,
    rewardCoins: 105,
    rewardPowerUp: 'shield',
    unlockMilestoneLabel: 'Lv 15, 55, 95',
  },
  {
    id: 'boss_chase',
    title: 'BOSS VAULT CANNON',
    tagline: 'Blast Vaults & Spare Lion Rex',
    howToPlay:
      'Aim your arcade cannon and tap/click to blast rolling vaults and bouncing chests! Avoid hitting roaring Lion Rex targets!',
    durationSec: 15,
    targetScore: 10,
    accentColor: '#f97316',
    accentHex: 0xf97316,
    rewardCoins: 125,
    rewardPowerUp: 'freeze',
    unlockMilestoneLabel: 'Lv 20, 60, 100',
  },
  {
    id: 'ladder_sprint',
    title: 'SKY LADDER SPRINT',
    tagline: 'Temple Climb · Perfect Foot Rhythm',
    howToPlay: 'Tap the left and right sides alternately to climb the glowing sky ladder. Keep the rhythm, reach the crown, and do not repeat the same foot!',
    durationSec: 15,
    targetScore: 10,
    accentColor: '#10b981',
    accentHex: 0x10b981,
    rewardCoins: 115,
    rewardPowerUp: 'turbo',
    unlockMilestoneLabel: 'Lv 25, 65',
  },
  {
    id: 'warp_portal',
    title: 'COSMIC WARP PORTAL',
    tagline: 'Portal Sync · Astral Gate Challenge',
    howToPlay: 'Watch for the glowing cyan portal and tap its gate before the signal shifts. Wrong gates drain your score!',
    durationSec: 15,
    targetScore: 10,
    accentColor: '#3b82f6',
    accentHex: 0x3b82f6,
    rewardCoins: 120,
    rewardPowerUp: 'lucky',
    unlockMilestoneLabel: 'Lv 30, 70',
  },
  {
    id: 'coin_rush',
    title: 'TREASURE RAIN RUSH',
    tagline: 'Golden Coins · Diamond Grab',
    howToPlay: 'Tap falling gold coins for +1 and glowing diamonds for +3. Build a combo and collect the treasure before it falls!',
    durationSec: 16,
    targetScore: 12,
    accentColor: '#fbbf24',
    accentHex: 0xfbbf24,
    rewardCoins: 130,
    rewardPowerUp: 'shield',
    unlockMilestoneLabel: 'Lv 35, 75',
  },
  {
    id: 'danger_run',
    title: 'VOLCANIC DANGER RUN',
    tagline: 'Lava Track · Three-Lane Dodge',
    howToPlay: 'Tap the left, center, or right lane to dodge falling volcanic hazards. Stay alive, keep moving, and earn clean-dodge points!',
    durationSec: 16,
    targetScore: 10,
    accentColor: '#fb7185',
    accentHex: 0xfb7185,
    rewardCoins: 140,
    rewardPowerUp: 'freeze',
    unlockMilestoneLabel: 'Lv 40, 80',
  },
];

export const ALL_MILESTONE_LEVELS: number[] = Array.from(
  { length: 20 },
  (_, idx) => (idx + 1) * 5
);

export function isMiniGameMilestoneLevel(level: number): boolean {
  return level >= 5 && level <= 100 && level % 5 === 0;
}

export function getMiniGameForMilestoneLevel(level: number): MysteryMiniGameDef {
  const stepIndex = Math.max(0, Math.floor(level / 5) - 1);
  return MYSTERY_MINI_GAMES[stepIndex % MYSTERY_MINI_GAMES.length];
}

export function getMilestonesForMiniGame(id: MysteryMiniGameId): number[] {
  return ALL_MILESTONE_LEVELS.filter(
    (lvl) => getMiniGameForMilestoneLevel(lvl).id === id
  );
}

export function getMiniGameById(id: MysteryMiniGameId): MysteryMiniGameDef {
  return MYSTERY_MINI_GAMES.find((g) => g.id === id) ?? MYSTERY_MINI_GAMES[0];
}

export function loadMiniGamesProgress(): MysteryMiniGamesProgress {
  const validIds = new Set<MysteryMiniGameId>(MYSTERY_MINI_GAMES.map((g) => g.id));
  try {
    const raw = localStorage.getItem(MINI_GAMES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MysteryMiniGamesProgress>;
      const unlockedIds = Array.isArray(parsed.unlockedIds)
        ? parsed.unlockedIds.filter((id): id is MysteryMiniGameId => validIds.has(id))
        : [];
      const completedCounts: Partial<Record<MysteryMiniGameId, number>> = {};
      const bestScores: Partial<Record<MysteryMiniGameId, number>> = {};

      if (parsed.completedCounts && typeof parsed.completedCounts === 'object') {
        for (const id of validIds) {
          const val = Number(parsed.completedCounts[id]);
          if (Number.isFinite(val) && val > 0) completedCounts[id] = Math.floor(val);
        }
      }
      if (parsed.bestScores && typeof parsed.bestScores === 'object') {
        for (const id of validIds) {
          const val = Number(parsed.bestScores[id]);
          if (Number.isFinite(val) && val > 0) bestScores[id] = Math.floor(val);
        }
      }

      const recomputedWins = Array.from(validIds).reduce(
        (acc, id) => acc + (completedCounts[id] ?? 0),
        0
      );

      return {
        unlockedIds,
        completedCounts,
        bestScores,
        totalWins: Math.max(recomputedWins, Math.floor(Number(parsed.totalWins) || 0)),
      };
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    unlockedIds: [],
    completedCounts: {},
    bestScores: {},
    totalWins: 0,
  };
}

export function saveMiniGamesProgress(progress: MysteryMiniGamesProgress): void {
  try {
    localStorage.setItem(MINI_GAMES_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage write errors
  }
}
