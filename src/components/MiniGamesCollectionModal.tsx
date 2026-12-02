import React from 'react';
import { AstraCosmosBackground } from './AstraCosmosBackground';
import {
  CheckCircle2,
  Coins,
  Gamepad2,
  Lock,
  Play,
  Shield,
  Snowflake,
  Sparkles,
  Timer,
  Trophy,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import {
  MysteryChestPowerUp,
  MysteryMiniGameDef,
  MysteryMiniGamesProgress,
} from '../types/game';
import {
  ALL_MILESTONE_LEVELS,
  getMiniGameForMilestoneLevel,
  MYSTERY_MINI_GAMES,
} from '../utils/miniGames';
import { MINI_GAME_VISUALS } from './MiniGameCardArt';

interface MiniGamesCollectionModalProps {
  visible: boolean;
  progress: MysteryMiniGamesProgress;
  testUnlockAll: boolean;
  onToggleTestUnlockAll: () => void;
  onPlayMiniGame: (game: MysteryMiniGameDef) => void;
  onClose: () => void;
}

const POWERUP_META: Record<
  MysteryChestPowerUp,
  { label: string; icon: React.ReactNode }
> = {
  turbo: {
    label: '+1 Turbo',
    icon: <Zap className="h-3 w-3 text-emerald-300" />,
  },
  shield: {
    label: '+1 Shield',
    icon: <Shield className="h-3 w-3 text-cyan-300" />,
  },
  freeze: {
    label: '+1 Freeze',
    icon: <Snowflake className="h-3 w-3 text-sky-300" />,
  },
  lucky: {
    label: '+1 Lucky',
    icon: <Sparkles className="h-3 w-3 text-amber-300" />,
  },
};

export const MiniGamesCollectionModal: React.FC<MiniGamesCollectionModalProps> = ({
  visible,
  progress,
  testUnlockAll,
  onToggleTestUnlockAll,
  onPlayMiniGame,
  onClose,
}) => {
  if (!visible) return null;

  const unlockedCount = testUnlockAll
    ? MYSTERY_MINI_GAMES.length
    : progress.unlockedIds.length;

  return (
    <div className="astra-cosmos-modal fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4">
      <AstraCosmosBackground variant="starfield" />
      <div className="astra-cosmos-modal-shade" aria-hidden="true" />
      <div className="w-full max-w-4xl max-h-[85vh] rounded-2xl border-2 border-amber-400/50 bg-[#0b1228] shadow-2xl flex flex-col overflow-hidden relative z-10 astra-cosmos-panel">
        {/* Compact Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5 shrink-0 bg-[#0e1733]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-400/35 to-orange-500/25 text-amber-300 shadow">
              <Gamepad2 className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-black tracking-wide text-white truncate">
                MYSTERY MINI-GAMES ARCADE
              </h2>
              <p className="text-[11px] font-semibold text-slate-300 truncate">
                {unlockedCount}/4 Unlocked · {progress.totalWins} Wins · 20 Milestones (Lv 5–100)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTestUnlockAll}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                testUnlockAll
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                  : 'border-amber-400/65 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
              }`}
            >
              <Unlock className="h-3.5 w-3.5" />
              <span>{testUnlockAll ? 'Test Mode: ON' : 'Test Mode: Unlock All'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Mini-Games Collection"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Full 20-Milestone Lv 5..100 Map Strip — No Scrollbar Needed */}
        <div className="border-b border-slate-800/90 bg-[#090f22] px-4 py-2 shrink-0">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400">
            <span>All 20 Level Milestones (Lv 5 → Lv 100)</span>
            <span className="text-amber-300">Click any milestone to launch</span>
          </div>
          <div className="grid grid-cols-10 gap-1">
            {ALL_MILESTONE_LEVELS.map((lvl) => {
              const g = getMiniGameForMilestoneLevel(lvl);
              const vis = MINI_GAME_VISUALS[g.id];
              const isOpen =
                testUnlockAll || progress.unlockedIds.includes(g.id);
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onPlayMiniGame(g)}
                  title={`Lv ${lvl}: ${g.title}`}
                  className={`flex items-center justify-center rounded-md border py-1 font-mono-num text-[10px] font-black transition-transform hover:scale-105 cursor-pointer ${
                    isOpen
                      ? vis.pillColorClass
                      : 'border-slate-800 bg-slate-900/90 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  Lv{lvl}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2x2 Grid of the 4 High-Adrenaline Arcade Hits (Fits inside 85vh cleanly) */}
        <div className="p-3 sm:p-4 flex-1 min-h-0 flex flex-col justify-center">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {MYSTERY_MINI_GAMES.map((game) => {
              const milestoneUnlocked = progress.unlockedIds.includes(game.id);
              const isUnlocked = milestoneUnlocked || testUnlockAll;
              const wins = progress.completedCounts[game.id] ?? 0;
              const best = progress.bestScores[game.id] ?? 0;
              const visual = MINI_GAME_VISUALS[game.id];
              const puMeta = POWERUP_META[game.rewardPowerUp];

              return (
                <div
                  key={game.id}
                  className={`flex flex-col justify-between overflow-hidden rounded-xl border-2 transition-all ${
                    isUnlocked
                      ? `${visual.borderClass} bg-[#101a38] shadow-lg`
                      : 'border-slate-700/90 bg-[#0e162e]'
                  }`}
                >
                  {/* Illustrated Banner */}
                  <div
                    className={`flex items-center gap-2.5 border-b border-white/10 p-2.5 ${visual.gradientClass}`}
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-amber-300/65 shadow-md">
                      {visual.thumbnailArt}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider ${visual.badgeTextClass}`}
                        >
                          {visual.themeLabel} · {game.unlockMilestoneLabel}
                        </span>
                        {wins > 0 ? (
                          <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 px-1.5 py-0.5 text-[9px] font-black text-emerald-200 shrink-0">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            <span>{wins}W</span>
                          </span>
                        ) : isUnlocked ? (
                          <span className="rounded bg-cyan-500/20 border border-cyan-400/50 px-1.5 py-0.5 text-[9px] font-black text-cyan-200 shrink-0">
                            {testUnlockAll && !milestoneUnlocked ? 'TEST' : 'OPEN'}
                          </span>
                        ) : (
                          <Lock className="h-3 w-3 text-amber-300 shrink-0" />
                        )}
                      </div>

                      <h3 className="mt-0.5 font-display text-sm sm:text-base font-black tracking-wide text-white truncate">
                        {game.title}
                      </h3>
                      <p className="text-[11px] font-semibold text-slate-200 truncate">
                        {visual.shortRule}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
                    <div className="flex items-center gap-1.5 flex-wrap font-mono-num">
                      <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 font-bold text-slate-200">
                        <Timer className="h-3 w-3 text-rose-300" />
                        <span>{game.durationSec}s</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-black text-amber-300">
                        <Coins className="h-3 w-3" />
                        <span>+{game.rewardCoins}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 font-bold text-slate-200">
                        {puMeta.icon}
                        <span>{puMeta.label}</span>
                      </span>
                      {best > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-black text-cyan-300">
                          <Trophy className="h-3 w-3" />
                          <span>{best}</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onPlayMiniGame(game)}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-black tracking-wide shadow active:scale-95 cursor-pointer shrink-0 whitespace-nowrap ${
                        isUnlocked
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          : 'border border-cyan-400/70 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30'
                      }`}
                    >
                      <Play
                        className={`h-3 w-3 ${
                          isUnlocked ? 'fill-slate-950' : 'fill-cyan-100'
                        }`}
                      />
                      <span>{isUnlocked ? 'Play' : 'Play / Test'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-800 px-4 py-2.5 shrink-0 bg-[#0b1228]">
          <span className="text-[11px] font-medium text-slate-400 truncate">
            4 high-adrenaline arcade events rotating every 5 levels up to Level 100
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-1.5 text-xs font-black text-white hover:bg-slate-800 cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
