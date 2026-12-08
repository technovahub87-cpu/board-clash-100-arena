import React from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Coins,
  Crown,
  Disc,
  Flame,
  Gamepad2,
  Home,
  PackageOpen,
  RotateCcw,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { MatchResult } from '../types/game';

interface GameResultModalProps {
  result: MatchResult | null;
  winStreak: number;
  bestStreak: number;
  nextThemeName: string;
  claimableMissionsCount: number;
  unclaimedChestsCount: number;
  availableSpinsCount: number;
  milestoneMiniGameTitle?: string | null;
  onNextLevel: () => void;
  onInstantRematch: () => void;
  onSwitchMode: () => void;
  onOpenMissions: () => void;
  onOpenChests: () => void;
  onOpenSpin: () => void;
  onMainMenu: () => void;
}

export const GameResultModal: React.FC<GameResultModalProps> = ({
  result,
  winStreak,
  bestStreak,
  nextThemeName,
  claimableMissionsCount,
  unclaimedChestsCount,
  availableSpinsCount,
  milestoneMiniGameTitle,
  onNextLevel,
  onInstantRematch,
  onSwitchMode,
  onOpenMissions,
  onOpenChests,
  onOpenSpin,
  onMainMenu,
}) => {
  if (!result) return null;

  const isWin = result.winner === 'player';
  const isBossWin = isWin && Boolean(result.isBossLevel);
  const streakBonusCoins = result.streakBonusCoins ?? 0;
  const shownBestStreak = Math.max(bestStreak, result.bestStreak ?? 0);
  const lossMessage =
    result.lossReason === 'out_of_turns'
      ? `Turn limit reached on Tile ${result.playerTile}. Retry Level ${result.level} to beat the clock!`
      : `${result.rivalName} reached Tile 100 first (you finished on Tile ${result.playerTile}).`;

  return (
    <div className="astra-result-backdrop pointer-events-none fixed inset-0 z-40 flex items-center justify-end bg-[#060918]/18 p-2.5 sm:p-4">
      <div
        className={`astra-result-card pointer-events-auto w-full max-w-[min(390px,94vw)] max-h-[92dvh] overflow-y-auto rounded-2xl border bg-[#0d142c]/96 p-4 sm:p-5 shadow-[0_24px_80px_rgba(0,0,0,.62)] backdrop-blur-xl ${
          isBossWin
            ? 'border-amber-300 shadow-amber-500/20'
            : isWin
            ? 'border-amber-400/35'
            : 'border-rose-500/40'
        }`}
      >
        <div className="astra-result-header flex flex-col items-center text-center">
          <div
            className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border ${
              isBossWin
                ? 'border-amber-300 bg-amber-400/25 text-amber-200'
                : isWin
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                : 'border-rose-400/45 bg-rose-500/15 text-rose-300'
            }`}
          >
            {isBossWin ? (
              <Crown className="h-7 w-7" />
            ) : isWin ? (
              <Trophy className="h-7 w-7" />
            ) : (
              <AlertOctagon className="h-7 w-7" />
            )}
          </div>

          {isBossWin && (
            <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
              Boss Stage Conquered · +{result.bossCoinBonus ?? 0} Boss Bounty
            </div>
          )}

          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {isBossWin
              ? `Boss ${result.rivalName} Defeated!`
              : isWin
              ? 'Victory at Tile 100!'
              : 'Match Lost'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-300">
            {isBossWin
              ? `Level ${result.level} Boss cleared! Extra virtual coins awarded. Next arena: ${nextThemeName}.`
              : isWin
              ? `Level ${result.level} (${result.difficulty}) cleared! Next arena: ${nextThemeName}.`
              : lossMessage}
          </p>
          {isWin && winStreak >= 2 && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-200">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>
                {winStreak} Win Streak Celebration!
                {streakBonusCoins > 0 ? ` +${streakBonusCoins} Bonus Coins` : ''}
              </span>
            </div>
          )}
        </div>

        <div className="astra-result-stats mt-5 grid grid-cols-2 gap-3 border-y border-slate-800 py-4 text-left">
          <div>
            <div className="text-xs text-slate-400">Coins Earned</div>
            <div className="font-mono-num text-lg font-bold text-amber-300 inline-flex items-center gap-1.5">
              <Coins className="h-4 w-4" />
              <span>+{result.coinsEarned}</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Match Score</div>
            <div className="font-mono-num text-lg font-bold text-white">
              +{result.pointsEarned}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Win Streak (Best: {shownBestStreak})</div>
            <div className="font-mono-num text-base font-bold text-cyan-300 inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>
                {winStreak} {winStreak === 1 ? 'Win' : 'Wins'}
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Stars &amp; Shields</div>
            <div className="font-mono-num text-base font-bold text-emerald-300">
              {result.starsCollected} ★ · {result.trapsBlocked} Blocked
            </div>
          </div>
        </div>

        <div className="astra-result-actions mt-5 flex flex-col gap-2.5">
          {isWin ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onNextLevel}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-display text-base font-bold text-slate-950 transition-transform hover:bg-amber-300 active:scale-[0.98] cursor-pointer"
              >
                {milestoneMiniGameTitle && <Gamepad2 className="h-4 w-4 shrink-0" />}
                <span>
                  {milestoneMiniGameTitle
                    ? result.level >= 100
                      ? `Mystery Mini-Game: ${milestoneMiniGameTitle}`
                      : `Mystery Mini-Game → Level ${Math.min(100, result.level + 1)}`
                    : `Advance to Level ${Math.min(100, result.level + 1)}`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onInstantRematch}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-5 py-2.5 font-display text-sm font-bold text-cyan-200 transition-colors hover:bg-cyan-500/25 active:scale-[0.98] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Instant Rematch · Level {result.level}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onInstantRematch}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 px-5 py-3 font-display text-base font-bold text-white transition-transform hover:bg-rose-400 active:scale-[0.98] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Instant Rematch · Level {result.level}</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onMainMenu}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Main Menu</span>
            </button>

            <button
              type="button"
              onClick={onSwitchMode}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Users className="h-3.5 w-3.5" />
              <span>
                {result.mode === 'ai' ? 'Online Match' : 'Vs Smart AI'}
              </span>
            </button>
          </div>

          {unclaimedChestsCount > 0 && (
            <button
              type="button"
              onClick={onOpenChests}
              className="flex w-full items-center justify-between rounded-xl border border-cyan-400/60 bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-cyan-100 hover:bg-cyan-500/25 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <PackageOpen className="h-4 w-4 text-amber-300" />
                <span>Mystery Chest Unlocked!</span>
              </span>
              <span className="rounded bg-amber-400 px-2 py-0.5 font-mono-num text-[11px] font-bold text-slate-950">
                Open ({unclaimedChestsCount})
              </span>
            </button>
          )}

          {claimableMissionsCount > 0 && (
            <button
              type="button"
              onClick={onOpenMissions}
              className="flex w-full items-center justify-between rounded-xl border border-amber-400/55 bg-amber-500/12 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Target className="h-4 w-4 text-amber-300" />
                <span>Daily Mission Reward Ready!</span>
              </span>
              <span className="rounded bg-amber-400 px-2 py-0.5 font-mono-num text-[11px] font-bold text-slate-950">
                Claim ({claimableMissionsCount})
              </span>
            </button>
          )}

          {availableSpinsCount > 0 && (
            <button
              type="button"
              onClick={onOpenSpin}
              className="flex w-full items-center justify-between rounded-xl border border-emerald-400/55 bg-emerald-500/12 px-4 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Disc className="h-4 w-4 text-amber-300" />
                <span>Daily Lucky Spin Available!</span>
              </span>
              <span className="rounded bg-emerald-400 px-2 py-0.5 font-mono-num text-[11px] font-bold text-slate-950">
                Spin ({availableSpinsCount})
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
