import {
  LoginDayReward,
  LoginRewardsState,
  LuckySpinSegment,
  LuckySpinState,
} from '../types/game';
import { getLocalDateKey } from './dailyMissions';

const LUCKY_SPIN_STORAGE_KEY = 'board_clash_lucky_spin_v1';
const LOGIN_REWARDS_STORAGE_KEY = 'board_clash_login_rewards_v1';

export const LUCKY_SPIN_SEGMENTS: LuckySpinSegment[] = [
  {
    id: 'coins_80',
    label: '80 Virtual Coins',
    shortLabel: '80 Coins',
    coins: 80,
    colorHex: '#f59e0b',
    accentHex: '#fef3c7',
  },
  {
    id: 'shield_1',
    label: 'Shield +1 & 35 Coins',
    shortLabel: '+1 Shield',
    coins: 35,
    powerUp: 'shield',
    colorHex: '#06b6d4',
    accentHex: '#cffafe',
  },
  {
    id: 'coins_150',
    label: '150 Virtual Coins',
    shortLabel: '150 Coins',
    coins: 150,
    colorHex: '#eab308',
    accentHex: '#fef9c3',
  },
  {
    id: 'turbo_1',
    label: 'Turbo +1 & 35 Coins',
    shortLabel: '+1 Turbo',
    coins: 35,
    powerUp: 'turbo',
    colorHex: '#10b981',
    accentHex: '#d1fae5',
  },
  {
    id: 'chest_1',
    label: 'Mystery Chest & 40 Coins',
    shortLabel: 'Chest!',
    coins: 40,
    grantChest: true,
    colorHex: '#8b5cf6',
    accentHex: '#ede9fe',
  },
  {
    id: 'freeze_1',
    label: 'Freeze +1 & 35 Coins',
    shortLabel: '+1 Freeze',
    coins: 35,
    powerUp: 'freeze',
    colorHex: '#0ea5e9',
    accentHex: '#e0f2fe',
  },
  {
    id: 'lucky_1',
    label: 'Lucky Surge +1 & 35 Coins',
    shortLabel: '+1 Lucky',
    coins: 35,
    powerUp: 'lucky',
    colorHex: '#f97316',
    accentHex: '#ffedd5',
  },
  {
    id: 'jackpot_220',
    label: '220 Jackpot Coins!',
    shortLabel: '220 Coins',
    coins: 220,
    colorHex: '#e11d48',
    accentHex: '#ffe4e6',
  },
];

export const SEVEN_DAY_REWARDS: LoginDayReward[] = [
  { day: 1, title: 'Starter Coins', coins: 75 },
  { day: 2, title: 'Speed Pack', coins: 90, powerUp: 'turbo' },
  { day: 3, title: 'Shield Bundle', coins: 120, powerUp: 'shield' },
  { day: 4, title: 'Frost Stash', coins: 150, powerUp: 'freeze' },
  { day: 5, title: 'Treasure Day', coins: 180, grantChest: true },
  { day: 6, title: 'Lucky Boost', coins: 220, powerUp: 'lucky' },
  {
    day: 7,
    title: 'Day 7 Mega Bonus',
    coins: 400,
    powerUp: 'shield',
    grantChest: true,
  },
];

export function loadOrRefreshLuckySpin(): LuckySpinState {
  const todayKey = getLocalDateKey();
  try {
    const raw = localStorage.getItem(LUCKY_SPIN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LuckySpinState>;
      const bonusSpins = Math.max(0, Number(parsed.bonusSpins) || 0);
      if (parsed.dayKey === todayKey) {
        return {
          dayKey: todayKey,
          dailyFreeUsed: Boolean(parsed.dailyFreeUsed),
          bonusSpins,
          lastRewardLabel:
            typeof parsed.lastRewardLabel === 'string' ? parsed.lastRewardLabel : null,
        };
      }
      // New day: refresh daily free spin while preserving any earned bonus spins
      const refreshed: LuckySpinState = {
        dayKey: todayKey,
        dailyFreeUsed: false,
        bonusSpins,
        lastRewardLabel: null,
      };
      saveLuckySpinState(refreshed);
      return refreshed;
    }
  } catch {
    // Ignore storage read errors
  }
  const initial: LuckySpinState = {
    dayKey: todayKey,
    dailyFreeUsed: false,
    bonusSpins: 0,
    lastRewardLabel: null,
  };
  saveLuckySpinState(initial);
  return initial;
}

export function saveLuckySpinState(state: LuckySpinState): void {
  try {
    localStorage.setItem(LUCKY_SPIN_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

function parseDateKeyToUtcMs(dayKey: string): number | null {
  const parts = dayKey.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [y, m, d] = parts;
  return Date.UTC(y, m - 1, d);
}

function daysBetweenKeys(earlierKey: string, laterKey: string): number {
  const a = parseDateKeyToUtcMs(earlierKey);
  const b = parseDateKeyToUtcMs(laterKey);
  if (a === null || b === null) return 999;
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

export function loadOrRefreshLoginRewards(): LoginRewardsState {
  const todayKey = getLocalDateKey();
  try {
    const raw = localStorage.getItem(LOGIN_REWARDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LoginRewardsState>;
      const claimedDays =
        Array.isArray(parsed.claimedDays) && parsed.claimedDays.length === 7
          ? parsed.claimedDays.map((v) => Boolean(v))
          : [false, false, false, false, false, false, false];
      const idx = Math.max(0, Math.min(6, Number(parsed.currentDayIndex) || 0));
      const lastKey =
        typeof parsed.lastClaimDateKey === 'string' ? parsed.lastClaimDateKey : null;

      if (!lastKey) {
        return {
          currentDayIndex: 0,
          claimedDays: [false, false, false, false, false, false, false],
          lastClaimDateKey: null,
        };
      }

      const diff = daysBetweenKeys(lastKey, todayKey);
      if (diff <= 0) {
        // Same day as last claim
        return {
          currentDayIndex: idx,
          claimedDays,
          lastClaimDateKey: lastKey,
        };
      }

      if (diff === 1) {
        // Consecutive day!
        if (idx >= 6 && claimedDays[6]) {
          // Completed Day 7 yesterday -> cycle cleanly back to Day 1
          const cycled: LoginRewardsState = {
            currentDayIndex: 0,
            claimedDays: [false, false, false, false, false, false, false],
            lastClaimDateKey: lastKey,
          };
          saveLoginRewardsState(cycled);
          return cycled;
        }
        const nextIdx = claimedDays[idx] ? Math.min(6, idx + 1) : idx;
        const advanced: LoginRewardsState = {
          currentDayIndex: nextIdx,
          claimedDays,
          lastClaimDateKey: lastKey,
        };
        saveLoginRewardsState(advanced);
        return advanced;
      }

      // Streak missed -> reset cleanly to Day 1 ready to claim
      const reset: LoginRewardsState = {
        currentDayIndex: 0,
        claimedDays: [false, false, false, false, false, false, false],
        lastClaimDateKey: null,
      };
      saveLoginRewardsState(reset);
      return reset;
    }
  } catch {
    // Ignore storage read errors
  }

  const fresh: LoginRewardsState = {
    currentDayIndex: 0,
    claimedDays: [false, false, false, false, false, false, false],
    lastClaimDateKey: null,
  };
  saveLoginRewardsState(fresh);
  return fresh;
}

export function saveLoginRewardsState(state: LoginRewardsState): void {
  try {
    localStorage.setItem(LOGIN_REWARDS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

export function isLoginRewardClaimableToday(state: LoginRewardsState): boolean {
  const todayKey = getLocalDateKey();
  if (state.lastClaimDateKey === todayKey) return false;
  return !state.claimedDays[state.currentDayIndex];
}
