import { DailyMission, DailyMissionCategory, DailyMissionsState } from '../types/game';

const DAILY_MISSIONS_STORAGE_KEY = 'board_clash_daily_missions_v1';

interface MissionTemplate {
  idPrefix: string;
  category: DailyMissionCategory;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardPowerUp?: 'shield' | 'turbo' | 'lucky';
}

const SLOT_1_POOL: MissionTemplate[] = [
  {
    idPrefix: 'dice_roller',
    category: 'roll_dice',
    title: 'Dice Sprinter',
    description: 'Roll the dice 12 times in matches today',
    target: 12,
    rewardCoins: 60,
    rewardPowerUp: 'turbo',
  },
  {
    idPrefix: 'six_hunter',
    category: 'roll_sixes',
    title: 'Lucky Six Hunter',
    description: 'Roll 3 sixes during gameplay today',
    target: 3,
    rewardCoins: 80,
    rewardPowerUp: 'lucky',
  },
  {
    idPrefix: 'dice_marathon',
    category: 'roll_dice',
    title: 'Arena Roller',
    description: 'Roll the dice 16 times across any levels',
    target: 16,
    rewardCoins: 75,
    rewardPowerUp: 'shield',
  },
];

const SLOT_2_POOL: MissionTemplate[] = [
  {
    idPrefix: 'boost_sprinter',
    category: 'climb_or_boost',
    title: 'Boost & Portal Sprinter',
    description: 'Trigger 2 Boosts, Portals, or Tile Challenges',
    target: 2,
    rewardCoins: 75,
    rewardPowerUp: 'turbo',
  },
  {
    idPrefix: 'treasure_seeker',
    category: 'treasure_or_star',
    title: 'Treasure Seeker',
    description: 'Collect 2 Gold Stars or Mystery Chests',
    target: 2,
    rewardCoins: 85,
    rewardPowerUp: 'shield',
  },
  {
    idPrefix: 'boost_hopper',
    category: 'climb_or_boost',
    title: 'Jungle Hopper',
    description: 'Trigger 3 Boosts, Portals, or Tile Challenges today',
    target: 3,
    rewardCoins: 95,
    rewardPowerUp: 'lucky',
  },
];

const SLOT_3_POOL: MissionTemplate[] = [
  {
    idPrefix: 'level_victor',
    category: 'complete_level',
    title: 'Tile 100 Champion',
    description: 'Win 1 level by reaching Tile 100',
    target: 1,
    rewardCoins: 100,
    rewardPowerUp: 'shield',
  },
  {
    idPrefix: 'arena_challenger',
    category: 'boss_or_challenge',
    title: 'Boss & Arena Challenger',
    description: 'Win a match or complete a Boss Level (Lv 20/40/60/80/100)',
    target: 1,
    rewardCoins: 120,
    rewardPowerUp: 'lucky',
  },
  {
    idPrefix: 'double_victor',
    category: 'complete_level',
    title: 'Double Victory',
    description: 'Win 2 levels today across any tier',
    target: 2,
    rewardCoins: 140,
    rewardPowerUp: 'turbo',
  },
];

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function hashDateKey(dayKey: string): number {
  let hash = 0;
  for (let i = 0; i < dayKey.length; i++) {
    hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function createDailyMissionsForDay(dayKey = getLocalDateKey()): DailyMissionsState {
  const seed = hashDateKey(dayKey);
  const t1 = SLOT_1_POOL[seed % SLOT_1_POOL.length];
  const t2 = SLOT_2_POOL[(seed >> 2) % SLOT_2_POOL.length];
  const t3 = SLOT_3_POOL[(seed >> 4) % SLOT_3_POOL.length];

  const missions: DailyMission[] = [t1, t2, t3].map((tpl) => ({
    id: `${dayKey}_${tpl.idPrefix}`,
    category: tpl.category,
    title: tpl.title,
    description: tpl.description,
    target: tpl.target,
    progress: 0,
    claimed: false,
    rewardCoins: tpl.rewardCoins,
    rewardPowerUp: tpl.rewardPowerUp,
  }));

  return { dayKey, missions };
}

export function saveDailyMissionsState(state: DailyMissionsState): void {
  try {
    localStorage.setItem(DAILY_MISSIONS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

export function loadOrRefreshDailyMissions(): DailyMissionsState {
  const todayKey = getLocalDateKey();
  try {
    const raw = localStorage.getItem(DAILY_MISSIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyMissionsState>;
      if (
        parsed.dayKey === todayKey &&
        Array.isArray(parsed.missions) &&
        parsed.missions.length === 3
      ) {
        const sanitized: DailyMission[] = parsed.missions.map((m, idx) => {
          const rawTitle = typeof m.title === 'string' ? m.title : 'Daily Mission';
          const rawDesc = typeof m.description === 'string' ? m.description : '';
          const cleanTitle =
            rawTitle === 'Sky Climber' ? 'Boost & Portal Sprinter' : rawTitle;
          const cleanDesc = rawDesc.replace(/Climb 2 Ladders,/gi, 'Trigger 2').replace(/Use 3 Ladders,/gi, 'Trigger 3').replace(/Ladders,?\s*/gi, '');
          return {
            id: typeof m.id === 'string' ? m.id : `${todayKey}_m_${idx}`,
            category: m.category ?? 'roll_dice',
            title: cleanTitle,
            description: cleanDesc,
            target: Math.max(1, Number(m.target) || 1),
            progress: Math.max(0, Math.min(Math.max(1, Number(m.target) || 1), Number(m.progress) || 0)),
            claimed: Boolean(m.claimed),
            rewardCoins: Math.max(10, Number(m.rewardCoins) || 50),
            rewardPowerUp:
              m.rewardPowerUp === 'shield' ||
              m.rewardPowerUp === 'turbo' ||
              m.rewardPowerUp === 'lucky'
                ? m.rewardPowerUp
                : undefined,
          };
        });
        return { dayKey: todayKey, missions: sanitized };
      }
    }
  } catch {
    // Ignore storage read errors and generate fresh missions
  }

  const fresh = createDailyMissionsForDay(todayKey);
  saveDailyMissionsState(fresh);
  return fresh;
}
