import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Coins,
  Crown,
  Dices,
  Flame,
  Orbit,
  Sparkles,
} from 'lucide-react';
import { MysteryMiniGameId } from '../types/game';

export interface MiniGameVisualStyle {
  gradientClass: string;
  borderClass: string;
  iconBgClass: string;
  badgeTextClass: string;
  shortRule: string;
  icon: React.ReactNode;
  previewArt: React.ReactNode;
}

export const MINI_GAME_VISUALS: Record<MysteryMiniGameId, MiniGameVisualStyle> = {
  trap_dash: {
    gradientClass: 'bg-gradient-to-br from-amber-500/25 via-orange-600/20 to-slate-900',
    borderClass: 'border-amber-400/45',
    iconBgClass: 'bg-amber-400/20 border-amber-300/60 text-amber-300',
    badgeTextClass: 'text-amber-300',
    shortRule: 'Swipe 3 lanes · Grab coins · Dodge spike traps!',
    icon: <AlertTriangle className="h-5 w-5" />,
    previewArt: (
      <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-rose-400/60 bg-rose-500/30 text-rose-200">
          ▲
        </span>
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-amber-300 bg-amber-400 text-slate-950">
          ★
        </span>
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-cyan-300/70 bg-cyan-500/30 text-cyan-100">
          GO
        </span>
      </div>
    ),
  },
  lucky_sixes: {
    gradientClass: 'bg-gradient-to-br from-cyan-500/25 via-sky-600/20 to-slate-900',
    borderClass: 'border-cyan-400/45',
    iconBgClass: 'bg-cyan-400/20 border-cyan-300/60 text-cyan-300',
    badgeTextClass: 'text-cyan-300',
    shortRule: '15s rapid rolls · Land 5s (+1) & Lucky 6s (+2)!',
    icon: <Dices className="h-5 w-5" />,
    previewArt: (
      <div className="flex items-center gap-1.5 font-mono-num text-xs font-extrabold">
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-emerald-300/70 bg-emerald-500/25 text-emerald-200">
          5
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-amber-300 bg-amber-400 text-slate-950 shadow">
          6
        </span>
      </div>
    ),
  },
  banana_dodge: {
    gradientClass: 'bg-gradient-to-br from-yellow-500/25 via-amber-500/20 to-slate-900',
    borderClass: 'border-yellow-400/45',
    iconBgClass: 'bg-yellow-400/20 border-yellow-300/60 text-yellow-300',
    badgeTextClass: 'text-yellow-300',
    shortRule: 'Catch golden bananas · Dodge slippery peels!',
    icon: <Sparkles className="h-5 w-5" />,
    previewArt: (
      <div className="flex items-center gap-1.5 text-xs font-extrabold">
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-yellow-300/60 bg-yellow-500/25">
          🍌
        </span>
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-cyan-300/70 bg-cyan-500/25 text-[10px] text-cyan-200">
          +2
        </span>
      </div>
    ),
  },
  boss_chase: {
    gradientClass: 'bg-gradient-to-br from-orange-500/25 via-red-600/20 to-slate-900',
    borderClass: 'border-orange-400/45',
    iconBgClass: 'bg-orange-400/20 border-orange-300/60 text-orange-300',
    badgeTextClass: 'text-orange-300',
    shortRule: 'Tap glowing Treasure Vaults · Avoid Lion Rex!',
    icon: <Crown className="h-5 w-5" />,
    previewArt: (
      <div className="flex items-center gap-1.5 text-xs font-extrabold">
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-amber-300/70 bg-amber-500/30">
          🎁
        </span>
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-rose-400/70 bg-rose-600/35">
          🦁
        </span>
      </div>
    ),
  },
  ladder_sprint: {
    gradientClass: 'bg-gradient-to-br from-emerald-500/25 via-teal-600/20 to-slate-900',
    borderClass: 'border-emerald-400/45',
    iconBgClass: 'bg-emerald-400/20 border-emerald-300/60 text-emerald-300',
    badgeTextClass: 'text-emerald-300',
    shortRule: 'Alternate Left/Right taps · Climb 18 rungs fast!',
    icon: <ArrowUpRight className="h-5 w-5" />,
    previewArt: (
      <div className="flex flex-col gap-0.5 rounded-md border border-emerald-400/45 bg-emerald-950/70 px-2 py-1">
        <div className="h-1 w-6 rounded bg-amber-400" />
        <div className="h-1 w-6 rounded bg-emerald-300" />
        <div className="h-1 w-6 rounded bg-amber-400" />
      </div>
    ),
  },
  warp_portal: {
    gradientClass: 'bg-gradient-to-br from-blue-500/25 via-indigo-600/20 to-slate-900',
    borderClass: 'border-blue-400/45',
    iconBgClass: 'bg-blue-400/20 border-blue-300/60 text-blue-300',
    badgeTextClass: 'text-blue-300',
    shortRule: 'Tap cyan Warp Portals · Avoid red Glitch traps!',
    icon: <Orbit className="h-5 w-5" />,
    previewArt: (
      <div className="grid grid-cols-2 gap-1">
        <span className="h-3 w-3 rounded-sm bg-cyan-400" />
        <span className="h-3 w-3 rounded-sm bg-slate-700" />
        <span className="h-3 w-3 rounded-sm bg-rose-500" />
        <span className="h-3 w-3 rounded-sm bg-cyan-300" />
      </div>
    ),
  },
  coin_rush: {
    gradientClass: 'bg-gradient-to-br from-amber-400/25 via-purple-600/20 to-slate-900',
    borderClass: 'border-amber-300/50',
    iconBgClass: 'bg-amber-400/20 border-amber-300/60 text-amber-300',
    badgeTextClass: 'text-amber-300',
    shortRule: 'Tap falling Coins (+1) & Diamonds (+2) · Skip Bombs!',
    icon: <Coins className="h-5 w-5" />,
    previewArt: (
      <div className="flex items-center gap-1 text-[10px] font-extrabold">
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-amber-200 bg-amber-400 text-slate-950">
          +1
        </span>
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-cyan-200 bg-cyan-400 text-slate-950">
          💎
        </span>
      </div>
    ),
  },
  danger_run: {
    gradientClass: 'bg-gradient-to-br from-rose-500/25 via-red-700/20 to-slate-900',
    borderClass: 'border-rose-400/45',
    iconBgClass: 'bg-rose-400/20 border-rose-300/60 text-rose-300',
    badgeTextClass: 'text-rose-300',
    shortRule: 'Tap JUMP to clear rushing hazards & grab sky stars!',
    icon: <Flame className="h-5 w-5" />,
    previewArt: (
      <div className="flex items-center gap-1.5 text-xs font-extrabold">
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-amber-200 bg-amber-400 text-slate-950">
          ★
        </span>
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-rose-300 bg-rose-600 text-white">
          🦁
        </span>
      </div>
    ),
  },
};
