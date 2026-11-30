import React from 'react';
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
  X,
  Zap,
} from 'lucide-react';
import {
  MysteryChestPowerUp,
  MysteryMiniGameDef,
  MysteryMiniGamesProgress,
} from '../types/game';
import { MYSTERY_MINI_GAMES } from '../utils/miniGames';
import { MINI_GAME_VISUALS } from './MiniGameCardArt';

interface MiniGamesCollectionModalProps {
  visible: boolean;
  progress: MysteryMiniGamesProgress;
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
  onPlayMiniGame,
  onClose,
}) => {
  if (!visible) return null;

  const unlockedCount = progress.unlockedIds.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060918]/88 p-3 sm:p-5">
      <div className="w-full max-w-3xl rounded-2xl border border-amber-400/40 bg-[#0b1228]/98 p-5 sm:p-6 shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-gradient-to-br from-amber-400/25 to-orange-500/15 text-amber-300 shadow">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                Mystery Mini-Games Arcade
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                {unlockedCount}/8 Milestone Unlocked · {progress.totalWins} Wins · Auto-triggers every 5 levels
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Mini-Games Collection"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Vibrant Arcade Cards Grid */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {MYSTERY_MINI_GAMES.map((game) => {
            const isUnlocked = progress.unlockedIds.includes(game.id);
            const wins = progress.completedCounts[game.id] ?? 0;
            const best = progress.bestScores[game.id] ?? 0;
            const visual = MINI_GAME_VISUALS[game.id];
            const puMeta = POWERUP_META[game.rewardPowerUp];

            return (
              <div
                key={game.id}
                className={`flex flex-col justify-between overflow-hidden rounded-xl border transition-all ${
                  isUnlocked
                    ? `${visual.borderClass} bg-slate-900/95 shadow-lg`
                    : 'border-slate-700/80 bg-slate-900/80'
                }`}
              >
                {/* Visual Preview Banner */}
                <div
                  className={`flex items-center justify-between gap-2.5 border-b border-white/10 px-3.5 py-2.5 ${visual.gradientClass}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${visual.iconBgClass}`}
                    >
                      {visual.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-white truncate">
                        {game.title}
                      </h3>
                      <p className={`text-[11px] font-semibold truncate ${visual.badgeTextClass}`}>
                        {game.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {visual.previewArt}
                  </div>
                </div>

                {/* Rules + Stats Body */}
                <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-slate-200 leading-snug">
                      {visual.shortRule}
                    </p>
                    {wins > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 shrink-0">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{wins}x</span>
                      </span>
                    ) : isUnlocked ? (
                      <span className="rounded-md border border-cyan-400/45 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200 shrink-0">
                        UNLOCKED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 shrink-0">
                        <Lock className="h-3 w-3 text-amber-300" />
                        <span>{game.unlockMilestoneLabel}</span>
                      </span>
                    )}
                  </div>

                  {/* Metadata Badges */}
                  <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-[11px]">
                    <div className="flex items-center gap-1.5 flex-wrap font-mono-num">
                      <span className="inline-flex items-center gap-1 rounded bg-slate-800/90 px-1.5 py-0.5 text-slate-300">
                        <Timer className="h-3 w-3 text-rose-300" />
                        <span>{game.durationSec}s</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 border border-amber-400/30 px-1.5 py-0.5 text-amber-300 font-bold">
                        <Coins className="h-3 w-3" />
                        <span>+{game.rewardCoins}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-slate-800/90 px-1.5 py-0.5 text-slate-200">
                        {puMeta.icon}
                        <span>{puMeta.label}</span>
                      </span>
                      {best > 0 && (
                        <span className="inline-flex items-center gap-1 rounded bg-cyan-500/15 border border-cyan-400/30 px-1.5 py-0.5 text-cyan-200">
                          <Trophy className="h-3 w-3" />
                          <span>{best}</span>
                        </span>
                      )}
                    </div>

                    {isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onPlayMiniGame(game)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow hover:bg-amber-300 active:scale-95 cursor-pointer shrink-0"
                      >
                        <Play className="h-3.5 w-3.5 fill-slate-950" />
                        <span>Play</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPlayMiniGame(game)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/60 bg-cyan-500/15 px-2.5 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 active:scale-95 cursor-pointer shrink-0"
                      >
                        <Play className="h-3 w-3 fill-cyan-200" />
                        <span>Play / Test Now</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 border-t border-slate-800 pt-3.5">
          <span className="text-xs text-slate-400 text-center sm:text-left">
            Auto-unlocks every 5 levels (Lv 5, 10, 15, 20...) · Test any mini-game right away!
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
