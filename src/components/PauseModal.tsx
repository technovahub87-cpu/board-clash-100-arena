import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Grid,
  Home,
  Pause,
  Play,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import { getRankTierForLevel, getThemeForLevel } from '../constants/themes';
import { LevelTierGrid } from './LevelTierGrid';

interface PauseModalProps {
  visible: boolean;
  level: number;
  claimableMissionsCount: number;
  onResume: () => void;
  onSelectLevel: (level: number) => void;
  onOpenMissions: () => void;
  onOpenSoundSettings: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  visible,
  level,
  claimableMissionsCount,
  onResume,
  onSelectLevel,
  onOpenMissions,
  onOpenSoundSettings,
  onMainMenu,
}) => {
  const [view, setView] = useState<'main' | 'levels'>('main');

  useEffect(() => {
    if (!visible) {
      setView('main');
    }
  }, [visible]);

  if (!visible) return null;

  const currentTheme = getThemeForLevel(level);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060a18]/82 p-3 sm:p-6">
      <div
        className={`w-full rounded-2xl border border-amber-400/25 bg-[#0b1228]/96 p-5 sm:p-6 shadow-2xl flex flex-col max-h-[90vh] ${
          view === 'levels' ? 'max-w-2xl' : 'max-w-sm'
        }`}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {view === 'levels' ? (
              <button
                type="button"
                onClick={() => setView('main')}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
                aria-label="Back to Pause Menu"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-400/15 text-amber-300">
                <Pause className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                {view === 'levels' ? 'Select Level (1–100)' : 'Game Paused'}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {getRankTierForLevel(level).label} Tier · Level {level} · {currentTheme.difficulty} · {currentTheme.name}
              </p>
            </div>
          </div>
        </div>

        {/* Main Pause Actions */}
        {view === 'main' && (
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-display text-base font-bold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              <span>Resume</span>
            </button>

            <button
              type="button"
              onClick={() => setView('levels')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Grid className="h-4 w-4 text-cyan-300" />
              <span>Select Level</span>
            </button>

            <button
              type="button"
              onClick={onOpenMissions}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Target className="h-4 w-4 text-amber-300" />
                <span>Daily Missions</span>
              </span>
              {claimableMissionsCount > 0 && (
                <span className="rounded-md bg-amber-400 px-2 py-0.5 font-mono-num text-[11px] font-bold text-slate-950">
                  {claimableMissionsCount} Ready
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSoundSettings}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4 text-amber-300" />
              <span>Sound Settings</span>
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <Home className="h-4 w-4 text-amber-300" />
              <span>Main Menu</span>
            </button>
          </div>
        )}

        {/* Inline 1-100 Level Selector */}
        {view === 'levels' && (
          <LevelTierGrid
            activeLevel={level}
            onSelectLevel={onSelectLevel}
          />
        )}
      </div>
    </div>
  );
};
