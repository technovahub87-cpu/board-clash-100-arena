import React from 'react';
import { AstraCosmosBackground } from './AstraCosmosBackground';
import {
  CheckCircle2,
  Coins,
  Gift,
  PackageOpen,
  Shield,
  Snowflake,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { MysteryChestEntry, MysteryChestPowerUp } from '../types/game';

interface MysteryChestModalProps {
  visible: boolean;
  chests: MysteryChestEntry[];
  lastOpenedChest: MysteryChestEntry | null;
  onOpenChest: (chestId: string) => void;
  onClose: () => void;
}

const CHEST_POWERUP_META: Record<
  MysteryChestPowerUp,
  { label: string; icon: React.ReactNode; badgeClass: string }
> = {
  turbo: {
    label: 'Turbo +2',
    icon: <Zap className="h-3.5 w-3.5 text-emerald-300" />,
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  },
  shield: {
    label: 'Shield',
    icon: <Shield className="h-3.5 w-3.5 text-cyan-300" />,
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
  },
  freeze: {
    label: 'Rival Freeze',
    icon: <Snowflake className="h-3.5 w-3.5 text-sky-300" />,
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  },
  lucky: {
    label: 'Lucky Surge',
    icon: <Sparkles className="h-3.5 w-3.5 text-amber-300" />,
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  },
};

export const MysteryChestModal: React.FC<MysteryChestModalProps> = ({
  visible,
  chests,
  lastOpenedChest,
  onOpenChest,
  onClose,
}) => {
  if (!visible) return null;

  const unclaimedChests = chests.filter((c) => !c.opened);
  const recentOpened = chests.filter((c) => c.opened && c.reward).slice(0, 4);
  const nextChest = unclaimedChests[0] ?? null;
  const activeReward = lastOpenedChest?.reward ?? null;
  const powerMeta = activeReward?.powerUp
    ? CHEST_POWERUP_META[activeReward.powerUp]
    : null;

  return (
    <div className="astra-cosmos-modal fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <AstraCosmosBackground variant="starfield" />
      <div className="astra-cosmos-modal-shade" aria-hidden="true" />
      <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-[#0b1228]/98 p-5 sm:p-6 shadow-2xl flex flex-col max-h-[90vh] relative z-10 astra-cosmos-panel">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/45 bg-amber-400/15 text-amber-300">
              <PackageOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                Mystery Chests
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {unclaimedChests.length > 0
                  ? `${unclaimedChests.length} Unopened ${
                      unclaimedChests.length === 1 ? 'Chest' : 'Chests'
                    } Ready!`
                  : 'Win streaks, milestone & boss levels unlock chests'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Mystery Chests"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="mt-4 flex flex-col gap-4 overflow-y-auto pr-0.5">
          {/* Newly Revealed Reward */}
          {lastOpenedChest && activeReward && (
            <div className="rounded-xl border border-amber-400/60 bg-amber-500/10 p-4 text-center">
              <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-300/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Chest Opened!</span>
              </div>
              <h3 className="mt-2 font-display text-lg font-bold text-white">
                {activeReward.label}
              </h3>
              <p className="mt-0.5 text-xs text-slate-300">
                From: {lastOpenedChest.reason}
              </p>

              <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 font-mono-num text-sm font-bold text-amber-300">
                  <Coins className="h-4 w-4" />
                  <span>+{activeReward.coins} Coins</span>
                </span>
                {powerMeta && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${powerMeta.badgeClass}`}
                  >
                    {powerMeta.icon}
                    <span>
                      +{activeReward.powerUpCount ?? 1} {powerMeta.label}
                    </span>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Next Unopened Chest */}
          {nextChest ? (
            <div className="rounded-xl border border-cyan-400/45 bg-slate-900/85 p-4 text-center">
              <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/45 bg-amber-400/15 text-amber-300">
                <Gift className="h-6 w-6" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Reward Chest Ready
              </div>
              <h3 className="mt-1 font-display text-base font-bold text-white">
                {nextChest.reason}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Tap to open for virtual coins and bonus arena power-ups!
              </p>
              <button
                type="button"
                onClick={() => onOpenChest(nextChest.id)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-display text-sm sm:text-base font-bold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer"
              >
                <PackageOpen className="h-4 w-4" />
                <span>Open Mystery Chest</span>
              </button>
            </div>
          ) : !lastOpenedChest ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-center">
              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-400">
                <Gift className="h-5 w-5" />
              </div>
              <div className="font-display text-sm font-bold text-white">
                No Unopened Chests Yet
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Build a 2+ Win Streak, clear every 5th level, or defeat a Boss Stage (Lv 20/40/60/80/100) to unlock Mystery Chests!
              </p>
            </div>
          ) : null}

          {/* Recent Opened History */}
          {recentOpened.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Recent Chest Rewards
              </div>
              <div className="flex flex-col gap-1.5">
                {recentOpened.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span className="truncate text-slate-200">{item.reason}</span>
                    </div>
                    <span className="font-mono-num font-bold text-amber-300 shrink-0">
                      +{item.reward?.coins ?? 0} Coins
                      {item.reward?.powerUp
                        ? ` · +1 ${item.reward.powerUp.toUpperCase()}`
                        : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 flex justify-end border-t border-slate-800 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
