import {
  MysteryMiniGameDef,
  MysteryMiniGameId,
  MysteryMiniGamesProgress,
} from '../types/game';

const MINI_GAMES_STORAGE_KEY = 'board_clash_mini_games_v1';

export const MYSTERY_MINI_GAMES: MysteryMiniGameDef[] = [
  {
    id: 'trap_dash',
    title: 'Trap Dash',
    tagline: '3-Lane Sprint & Spike Dodge',
    howToPlay: 'Tap Left / Right lanes (or swipe / arrow keys) to grab gold coins and dodge spike traps!',
    durationSec: 16,
    targetScore: 8,
    accentColor: '#f59e0b',
    accentHex: 0xf59e0b,
    rewardCoins: 90,
    rewardPowerUp: 'turbo',
    unlockMilestoneLabel: 'Lv 5+',
  },
  {
    id: 'lucky_sixes',
    title: 'Lucky Sixes Fever',
    tagline: '15-Second Rapid Dice Burst',
    howToPlay: 'Tap ROLL fast (or press Space) to roll 5s (+1) and Lucky 6s (+2) before time runs out!',
    durationSec: 15,
    targetScore: 7,
    accentColor: '#22d3ee',
    accentHex: 0x22d3ee,
    rewardCoins: 100,
    rewardPowerUp: 'lucky',
    unlockMilestoneLabel: 'Lv 10+',
  },
  {
    id: 'banana_dodge',
    title: 'Banana Dodge',
    tagline: 'Slippery Peel Survival',
    howToPlay: 'Move across lanes to catch golden bananas (+1) while dodging falling slippery peels (-1)!',
    durationSec: 16,
    targetScore: 8,
    accentColor: '#eab308',
    accentHex: 0xeab308,
    rewardCoins: 85,
    rewardPowerUp: 'shield',
    unlockMilestoneLabel: 'Lv 15+',
  },
  {
    id: 'boss_chase',
    title: 'Boss Vault Chase',
    tagline: 'Outsmart Lion Rex',
    howToPlay: 'Tap glowing Treasure Vaults before Lion Rex chomps them! Avoid Lion Traps!',
    durationSec: 16,
    targetScore: 9,
    accentColor: '#f97316',
    accentHex: 0xf97316,
    rewardCoins: 110,
    rewardPowerUp: 'freeze',
    unlockMilestoneLabel: 'Lv 20+',
  },
  {
    id: 'ladder_sprint',
    title: 'Ladder Sprint',
    tagline: 'Rapid Rung Climb Challenge',
    howToPlay: 'Alternate tapping LEFT and RIGHT step buttons fast (or Left/Right arrows) to climb 18 rungs!',
    durationSec: 16,
    targetScore: 18,
    accentColor: '#10b981',
    accentHex: 0x10b981,
    rewardCoins: 95,
    rewardPowerUp: 'turbo',
    unlockMilestoneLabel: 'Lv 25+',
  },
  {
    id: 'warp_portal',
    title: 'Warp Portal Matrix',
    tagline: 'Cosmic Teleport Reflexes',
    howToPlay: 'Tap cyan Warp Portals (+1) as they light up on the 3x3 grid—never tap red Glitch Traps!',
    durationSec: 16,
    targetScore: 9,
    accentColor: '#60a5fa',
    accentHex: 0x60a5fa,
    rewardCoins: 100,
    rewardPowerUp: 'shield',
    unlockMilestoneLabel: 'Lv 30+',
  },
  {
    id: 'coin_rush',
    title: 'Coin Rush',
    tagline: 'Arcade Treasure Shower',
    howToPlay: 'Tap falling Coins (+1) and Diamonds (+2) across the arena! Watch out for Bombs (-2)!',
    durationSec: 15,
    targetScore: 12,
    accentColor: '#fbbf24',
    accentHex: 0xfbbf24,
    rewardCoins: 115,
    rewardPowerUp: 'lucky',
    unlockMilestoneLabel: 'Lv 35+',
  },
  {
    id: 'danger_run',
    title: 'Danger Run 85+',
    tagline: 'High-Tension Jump Runner',
    howToPlay: 'Tap JUMP (or Space) to leap over rushing Mud & Lion hazards and snatch floating Stars!',
    durationSec: 17,
    targetScore: 7,
    accentColor: '#fb7185',
    accentHex: 0xfb7185,
    rewardCoins: 120,
    rewardPowerUp: 'freeze',
    unlockMilestoneLabel: 'Lv 40+',
  },
];

export function isMiniGameMilestoneLevel(level: number): boolean {
  return level >= 5 && level % 5 === 0;
}

export function getMiniGameForMilestoneLevel(level: number): MysteryMiniGameDef {
  const stepIndex = Math.max(0, Math.floor(level / 5) - 1);
  return MYSTERY_MINI_GAMES[stepIndex % MYSTERY_MINI_GAMES.length];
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

      return {
        unlockedIds,
        completedCounts,
        bestScores,
        totalWins: Math.max(0, Math.floor(Number(parsed.totalWins) || 0)),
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
