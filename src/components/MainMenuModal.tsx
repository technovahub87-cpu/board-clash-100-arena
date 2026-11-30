import React, { useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Coins,
  Crown,
  Flame,
  Globe,
  Grid,
  Languages,
  Play,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getRankTierForLevel, getThemeForLevel, TOKEN_SKINS } from '../constants/themes';
import { GameMode, TokenStyleId, VoiceLanguage } from '../types/game';
import { LevelTierGrid } from './LevelTierGrid';

interface MainMenuModalProps {
  visible: boolean;
  maxUnlockedLevel: number;
  coins: number;
  totalScore: number;
  winStreak: number;
  mode: GameMode;
  unlockedTokens: TokenStyleId[];
  selectedToken: TokenStyleId;
  muted: boolean;
  voiceLang: VoiceLanguage;
  onSelectMode: (mode: GameMode) => void;
  onPlayLevel: (level: number) => void;
  onUnlockToken: (tokenId: TokenStyleId, cost: number) => void;
  onSelectToken: (tokenId: TokenStyleId) => void;
  onToggleMute: () => void;
  onToggleVoiceLang: () => void;
}

type MenuView = 'home' | 'levels' | 'tokens';

export const MainMenuModal: React.FC<MainMenuModalProps> = ({
  visible,
  maxUnlockedLevel,
  coins,
  totalScore,
  winStreak,
  mode,
  unlockedTokens,
  selectedToken,
  muted,
  voiceLang,
  onSelectMode,
  onPlayLevel,
  onUnlockToken,
  onSelectToken,
  onToggleMute,
  onToggleVoiceLang,
}) => {
  const [view, setView] = useState<MenuView>('home');

  if (!visible) return null;

  const currentTheme = getThemeForLevel(maxUnlockedLevel);
  const equippedSkin =
    TOKEN_SKINS.find((t) => t.id === selectedToken) ?? TOKEN_SKINS[0];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a18]/78 p-3 sm:p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-amber-400/25 bg-[#0b1228]/96 p-5 sm:p-6 shadow-2xl max-h-[92vh] flex flex-col">
        {/* Top Bar inside Menu */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {view !== 'home' && (
              <button
                type="button"
                onClick={() => setView('home')}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
                aria-label="Back to Start Screen"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-2xl font-bold text-white truncate">
                Board Clash: <span className="text-amber-400">100 Arena</span>
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                100% Free-to-Play Arcade · Virtual Coins Only
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-bold text-amber-300 font-mono-num">
              <Coins className="h-3.5 w-3.5" />
              <span>{coins}</span>
            </div>
            <button
              type="button"
              onClick={onToggleVoiceLang}
              aria-label={`Switch voice language (current: ${voiceLang === 'hi' ? 'Hindi' : 'English'})`}
              title={voiceLang === 'hi' ? 'Voice: Hindi (Switch to English)' : 'Voice: English (Switch to Hindi)'}
              className="flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 text-xs font-bold text-cyan-300 hover:bg-slate-800 cursor-pointer"
            >
              <Languages className="h-3.5 w-3.5 shrink-0" />
              <span>{voiceLang === 'hi' ? 'HI' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              )}
            </button>
          </div>
        </div>

        {/* HOME VIEW */}
        {view === 'home' && (
          <div className="mt-5 flex flex-col gap-5">
            {/* Progress Strip */}
            <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-center">
              <div>
                <div className="text-[11px] text-slate-400">Next Stage</div>
                <div className="font-mono-num text-base sm:text-lg font-bold text-cyan-300">
                  Lv {maxUnlockedLevel}/100
                </div>
                <div className="text-[10px] font-semibold text-amber-300/90">
                  {getRankTierForLevel(maxUnlockedLevel).label} Tier
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Total Score</div>
                <div className="font-mono-num text-base sm:text-lg font-bold text-white">
                  {totalScore}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Win Streak</div>
                <div className="font-mono-num text-base sm:text-lg font-bold text-amber-300 inline-flex items-center justify-center gap-1">
                  <Flame className="h-4 w-4 text-amber-400" />
                  <span>{winStreak}</span>
                </div>
              </div>
            </div>

            {/* Game Mode Selector */}
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-300">
                Match Mode
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectMode('ai')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all cursor-pointer ${
                    mode === 'ai'
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Bot className="h-4 w-4" />
                  <span>Vs Smart AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMode('online')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all cursor-pointer ${
                    mode === 'online'
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Globe className="h-4 w-4" />
                  <span>Online Match</span>
                </button>
              </div>
            </div>

            {/* Primary Play CTA + Levels / Tokens Buttons */}
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onPlayLevel(maxUnlockedLevel)}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-amber-400 px-6 py-3.5 font-display text-lg font-bold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Play className="h-5 w-5 fill-slate-950" />
                <span>
                  Play Level {maxUnlockedLevel} · {currentTheme.difficulty}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setView('levels')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Grid className="h-4 w-4 text-cyan-300" />
                  <span>Levels (1–100)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setView('tokens')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Crown className="h-4 w-4 text-amber-300" />
                  <span className="truncate">Avatars ({equippedSkin.name})</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 1-100 LEVELS GRID VIEW */}
        {view === 'levels' && (
          <LevelTierGrid
            activeLevel={maxUnlockedLevel}
            onSelectLevel={onPlayLevel}
          />
        )}

        {/* 3D TOKENS & CRYSTAL AVATARS VIEW */}
        {view === 'tokens' && (
          <div className="mt-4 flex flex-col min-h-0 flex-1">
            <p className="mb-3 text-xs text-slate-300">
              Unlock sculpted 3D Crystal Avatars (Friends &amp; Family) and Classic pieces using free virtual coins earned in matches.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto pr-1 max-h-[54vh]">
              {TOKEN_SKINS.map((skin) => {
                const isUnlocked = unlockedTokens.includes(skin.id);
                const isEquipped = selectedToken === skin.id;
                const canAfford = coins >= skin.cost;
                const isCrystal = skin.id.startsWith('crystal_');

                return (
                  <div
                    key={skin.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                      isEquipped
                        ? 'border-amber-400 bg-amber-400/10'
                        : 'border-slate-800 bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15"
                        style={{ backgroundColor: `${skin.badgeColor}22` }}
                      >
                        {isCrystal ? (
                          <Sparkles
                            className="h-5 w-5"
                            style={{ color: skin.badgeColor }}
                          />
                        ) : (
                          <Shield
                            className="h-5 w-5"
                            style={{ color: skin.badgeColor }}
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-sm font-bold text-white truncate">
                            {skin.name}
                          </span>
                          {isCrystal && (
                            <span className="rounded bg-cyan-500/15 border border-cyan-400/30 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300 shrink-0">
                              CRYSTAL
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {skin.subtitle}
                        </div>
                      </div>
                    </div>

                    {isEquipped ? (
                      <span className="flex items-center gap-1 rounded-lg bg-amber-400/20 px-2.5 py-1.5 text-xs font-bold text-amber-300 shrink-0">
                        <Check className="h-3.5 w-3.5" />
                        <span>Equipped</span>
                      </span>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectToken(skin.id)}
                        className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer shrink-0"
                      >
                        Equip
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUnlockToken(skin.id, skin.cost)}
                        className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold shrink-0 ${
                          canAfford
                            ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Coins className="h-3.5 w-3.5" />
                        <span>{skin.cost}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
