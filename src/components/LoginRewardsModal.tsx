import React from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  Lock,
  Shield,
  Snowflake,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { LoginRewardsState, MysteryChestPowerUp } from '../types/game';
import {
  isLoginRewardClaimableToday,
  SEVEN_DAY_REWARDS,
} from '../utils/dailyRewards';

interface LoginRewardsModalProps {
  visible: boolean;
  loginState: LoginRewardsState;
  onClaimToday: () => void;
  onClose: () => void;
}

const POWERUP_LABEL: Record<
  MysteryChestPowerUp,
  { text: string; icon: React.ReactNode }
> = {
  turbo: {
    text: '+1 Turbo',
    icon: <Zap className="h-3 w-3 text-emerald-300" />,
  },
  shield: {
    text: '+1 Shield',
    icon: <Shield className="h-3 w-3 text-cyan-300" />,
  },
  freeze: {
    text: '+1 Freeze',
    icon: <Snowflake className="h-3 w-3 text-sky-300" />,
  },
  lucky: {
    text: '+1 Lucky',
    icon: <Sparkles className="h-3 w-3 text-amber-300" />,
  },
};

export const LoginRewardsModal: React.FC<LoginRewardsModalProps> = ({
  visible,
  loginState,
  onClaimToday,
  onClose,
}) => {
  if (!visible) return null;

  const canClaimToday = isLoginRewardClaimableToday(loginState);
  const claimedCount = loginState.claimedDays.filter(Boolean).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060918]/86 p-3 sm:p-5">
      <div className="w-full max-w-xl rounded-2xl border border-amber-400/35 bg-[#0b1228]/98 p-5 sm:p-6 shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/45 bg-amber-400/15 text-amber-300">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                7-Day Login Rewards
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {canClaimToday
                  ? `Day ${loginState.currentDayIndex + 1} Reward Ready to Claim!`
                  : `${claimedCount}/7 Days Claimed · Next reward unlocks tomorrow`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close 7-Day Login Rewards"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 7-Day Grid (Days 1-6 + Day 7 Mega Bonus) */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 overflow-y-auto pr-0.5">
          {SEVEN_DAY_REWARDS.map((item, idx) => {
            const isClaimed = Boolean(loginState.claimedDays[idx]);
            const isCurrentReady = canClaimToday && idx === loginState.currentDayIndex;
            const isDay7 = item.day === 7;
            const powerMeta = item.powerUp ? POWERUP_LABEL[item.powerUp] : null;

            return (
              <div
                key={item.day}
                className={`rounded-xl border p-3 flex flex-col justify-between gap-2 transition-colors ${
                  isDay7 ? 'col-span-2 sm:col-span-3' : ''
                } ${
                  isClaimed
                    ? 'border-emerald-500/35 bg-emerald-950/25'
                    : isCurrentReady
                    ? 'border-amber-400 bg-amber-500/12 shadow-lg'
                    : 'border-slate-800 bg-slate-900/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider ${
                      isClaimed
                        ? 'text-emerald-300'
                        : isCurrentReady
                        ? 'text-amber-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {isDay7 && <Crown className="h-3.5 w-3.5 text-amber-300" />}
                    <span>Day {item.day}</span>
                  </span>

                  {isClaimed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : isCurrentReady ? (
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                      READY
                    </span>
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  )}
                </div>

                <div>
                  <div className="font-display text-xs sm:text-sm font-bold text-white">
                    {item.title}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 border border-amber-400/30 px-1.5 py-0.5 font-mono-num text-amber-300">
                      <Coins className="h-3 w-3" />
                      <span>+{item.coins}</span>
                    </span>
                    {powerMeta && (
                      <span className="inline-flex items-center gap-1 rounded bg-slate-800/90 border border-slate-700 px-1.5 py-0.5 text-slate-200">
                        {powerMeta.icon}
                        <span>{powerMeta.text}</span>
                      </span>
                    )}
                    {item.grantChest && (
                      <span className="inline-flex items-center gap-1 rounded bg-purple-500/15 border border-purple-400/35 px-1.5 py-0.5 text-purple-200">
                        <Gift className="h-3 w-3" />
                        <span>Chest</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer CTA */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 border-t border-slate-800 pt-3.5">
          <div className="text-xs text-slate-400 text-center sm:text-left">
            {canClaimToday
              ? 'Tap Claim to collect today’s bonus & keep your 7-day streak!'
              : 'Today’s login reward claimed. Come back tomorrow!'}
          </div>
          {canClaimToday ? (
            <button
              type="button"
              onClick={onClaimToday}
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 font-display text-sm font-bold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <Gift className="h-4 w-4" />
              <span>Claim Day {loginState.currentDayIndex + 1}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto rounded-xl border border-slate-700 bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer shrink-0"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
