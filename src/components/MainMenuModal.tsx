import React, { useState } from 'react';
import {
  ArrowLeft,
  Bot,
  CalendarCheck2,
  Check,
  Coins,
  Crown,
  Disc,
  Flame,
  Gamepad2,
  Globe,
  Grid,
  Languages,
  PackageOpen,
  Play,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Target,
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
  bestStreak: number;
  mode: GameMode;
  unlockedTokens: TokenStyleId[];
  selectedToken: TokenStyleId;
  muted: boolean;
  voiceLang: VoiceLanguage;
  claimableMissionsCount: number;
  unclaimedChestsCount: number;
  availableSpinsCount: number;
  loginRewardReady: boolean;
  unlockedMiniGamesCount: number;
  onSelectMode: (mode: GameMode) => void;
  onPlayLevel: (level: number) => void;
  onUnlockToken: (tokenId: TokenStyleId, cost: number) => void;
  onSelectToken: (tokenId: TokenStyleId) => void;
  onToggleMute: () => void;
  onToggleVoiceLang: () => void;
  onOpenSoundSettings: () => void;
  onOpenMissions: () => void;
  onOpenChests: () => void;
  onOpenSpin: () => void;
  onOpenLoginRewards: () => void;
  onOpenMiniGames: () => void;
}

type MenuView = 'home' | 'levels' | 'tokens';

export const MainMenuModal: React.FC<MainMenuModalProps> = ({
  visible,
  maxUnlockedLevel,
  coins,
  totalScore,
  winStreak,
  bestStreak,
  mode,
  unlockedTokens,
  selectedToken,
  muted,
  voiceLang,
  claimableMissionsCount,
  unclaimedChestsCount,
  availableSpinsCount,
  loginRewardReady,
  unlockedMiniGamesCount,
  onSelectMode,
  onPlayLevel,
  onUnlockToken,
  onSelectToken,
  onToggleMute,
  onToggleVoiceLang,
  onOpenSoundSettings,
  onOpenMissions,
  onOpenChests,
  onOpenSpin,
  onOpenLoginRewards,
  onOpenMiniGames,
}) => {
  const [view, setView] = useState<MenuView>('home');

  if (!visible) return null;

  const currentTheme = getThemeForLevel(maxUnlockedLevel);
  const equippedSkin =
    TOKEN_SKINS.find((t) => t.id === selectedToken) ?? TOKEN_SKINS[0];

  if (view === 'home') {
    return (
      <main className="astra-menu-screen" aria-label="Astra Roll main menu">
        <div className="astra-menu-art-stage">
          <picture className="astra-menu-picture">
            <source media="(max-width: 640px)" srcSet="/assets/aistudio/Astra Roll Fantasy Game Menu-2.png" />
            <img src="/assets/aistudio/Astra Roll Fantasy Game Menu-1.png" alt="Astra Roll fantasy game menu" draggable={false} />
          </picture>
          <button className="astra-menu-hotspot astra-hotspot-settings" type="button" aria-label="Settings" onClick={onOpenSoundSettings} />
          <button className="astra-menu-hotspot astra-hotspot-missions" type="button" aria-label="Daily Missions" onClick={onOpenMissions} />
          <button className="astra-menu-hotspot astra-hotspot-chests" type="button" aria-label="Mystery Chests" onClick={onOpenChests} />
          <button className="astra-menu-hotspot astra-hotspot-left-spin" type="button" aria-label="Lucky Spin" onClick={onOpenSpin} />
          <button className="astra-menu-hotspot astra-hotspot-play" type="button" aria-label="Play current level" onClick={() => onPlayLevel(maxUnlockedLevel)} />
          <button className="astra-menu-hotspot astra-hotspot-mini" type="button" aria-label="Mini Games" onClick={onOpenMiniGames} />
          <button className="astra-menu-hotspot astra-hotspot-boss" type="button" aria-label="Challenges" onClick={onOpenMiniGames} />
          <button className="astra-menu-hotspot astra-hotspot-levels" type="button" aria-label="Levels 1 to 100" onClick={() => setView('levels')} />
          <button className="astra-menu-hotspot astra-hotspot-shop" type="button" aria-label="Avatars and skins" onClick={() => setView('tokens')} />
          <button className="astra-menu-hotspot astra-hotspot-bottom-spin" type="button" aria-label="Spin rewards" onClick={onOpenSpin} />
          <button className="astra-menu-hotspot astra-hotspot-rewards" type="button" aria-label="7 day rewards" onClick={onOpenLoginRewards} />
          <button className="astra-menu-hotspot astra-hotspot-speaker" type="button" aria-label="Toggle sound" onClick={onToggleMute} />
          <span className="astra-menu-live-level">LV {maxUnlockedLevel}/100</span>
          <span className="astra-menu-live-coins">{coins.toLocaleString()}</span>
        </div>
      </main>
    );
  }
  return (
    <div className="menu-world astra-full-bleed-menu fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5">
      <div className="menu-panel astra-menu-shell astra-menu-content relative w-full max-w-5xl rounded-[1.65rem] border p-4 sm:p-6 shadow-2xl max-h-[94dvh] flex flex-col overflow-y-auto overflow-x-hidden">
        {/* Top Bar inside Menu */}
        <div className="menu-topbar flex items-center justify-between gap-3 pb-3 sm:pb-4 shrink-0">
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
            <div className="menu-brand-mark astra-brand-gem" aria-hidden="true"><Sparkles className="h-6 w-6 sm:h-7 sm:w-7" /></div>
            <div className="min-w-0">
              <h1 className="menu-brand-title truncate">ASTRA <span>ROLL</span></h1>
              <p className="menu-brand-subtitle truncate">ROLL · MOVE · CONQUER</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300 font-mono-num">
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
              onClick={onOpenSoundSettings}
              aria-label="Open sound settings"
              title="Sound Settings (Music, Voice & SFX)"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-amber-300 hover:bg-slate-800 cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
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

        {/* HOME VIEW — Zero Scrollbars at 100% Zoom */}
        {view === 'home' && (
          <div className="mt-3 flex flex-col gap-3 sm:gap-3.5">
            {/* Progress Strip */}
            <div className="menu-stats astra-stat-relics grid grid-cols-3 gap-2 rounded-2xl p-3 sm:p-4 text-center shrink-0">
              <div>
                <div className="text-[10px] font-semibold text-slate-400">Next Stage</div>
                <div className="font-mono-num text-sm sm:text-base font-black text-cyan-300">
                  Lv {maxUnlockedLevel}/100
                </div>
                <div className="text-[10px] font-semibold text-amber-300/90">
                  {getRankTierForLevel(maxUnlockedLevel).label} Tier
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-400">Total Score</div>
                <div className="font-mono-num text-sm sm:text-base font-black text-white">
                  {totalScore}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-400">Win Streak</div>
                <div className="font-mono-num text-sm sm:text-base font-black text-amber-300 inline-flex items-center justify-center gap-1">
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  <span>{winStreak}</span>
                </div>
                <div className="text-[10px] font-semibold text-slate-400">
                  Best: {bestStreak}
                  {winStreak >= 2 ? ' · Bonus On!' : ''}
                </div>
              </div>
            </div>

            {/* Game Mode Selector */}
            <div className="grid grid-cols-2 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSelectMode('ai')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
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
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  mode === 'online'
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                }`}
              >
                <Globe className="h-4 w-4" />
                <span>Online Match</span>
              </button>
            </div>

            {/* Primary Play CTA + Levels / Tokens Buttons */}
            <div className="flex flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onPlayLevel(maxUnlockedLevel)}
                className="menu-play-cta astra-play-gate flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-display text-sm sm:text-base font-black tracking-wide shadow-lg active:scale-[0.98] transition-all cursor-pointer"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                <span>
                  Play Level {maxUnlockedLevel} · {currentTheme.difficulty}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setView('levels')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Grid className="h-4 w-4 text-cyan-300" />
                  <span>Levels (1–100)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setView('tokens')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Crown className="h-4 w-4 text-amber-300" />
                  <span className="truncate">Avatars ({equippedSkin.name})</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenMissions}
                  className={`flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    claimableMissionsCount > 0
                      ? 'border-amber-400/60 bg-amber-500/12 text-amber-100 hover:bg-amber-500/20'
                      : 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Target className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">Daily Missions</span>
                  </span>
                  {claimableMissionsCount > 0 ? (
                    <span className="rounded-md bg-amber-400 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-slate-950 shrink-0">
                      {claimableMissionsCount} Ready!
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 shrink-0">3 Goals</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onOpenChests}
                  className={`flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    unclaimedChestsCount > 0
                      ? 'border-cyan-400/65 bg-cyan-500/12 text-cyan-100 hover:bg-cyan-500/20'
                      : 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <PackageOpen className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">Mystery Chests</span>
                  </span>
                  {unclaimedChestsCount > 0 ? (
                    <span className="rounded-md bg-amber-400 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-slate-950 shrink-0">
                      {unclaimedChestsCount} Open!
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 shrink-0">Rewards</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onOpenSpin}
                  className={`flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    availableSpinsCount > 0
                      ? 'border-amber-400/65 bg-amber-500/12 text-amber-100 hover:bg-amber-500/20'
                      : 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Disc className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">Lucky Spin</span>
                  </span>
                  {availableSpinsCount > 0 ? (
                    <span className="rounded-md bg-amber-400 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-slate-950 shrink-0">
                      {availableSpinsCount} Free!
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 shrink-0">Wheel</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onOpenLoginRewards}
                  className={`flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    loginRewardReady
                      ? 'border-emerald-400/65 bg-emerald-500/12 text-emerald-100 hover:bg-emerald-500/20'
                      : 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <CalendarCheck2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                    <span className="truncate">7-Day Rewards</span>
                  </span>
                  {loginRewardReady ? (
                    <span className="rounded-md bg-emerald-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950 shrink-0">
                      Claim!
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 shrink-0">Calendar</span>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenMiniGames}
                className="flex w-full items-center justify-between rounded-xl border border-cyan-400/55 bg-cyan-500/12 px-3.5 py-2 text-xs sm:text-sm font-black text-cyan-100 hover:bg-cyan-500/22 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Gamepad2 className="h-4 w-4 text-cyan-300" />
                  <span>Mystery Mini-Games</span>
                </span>
                <span className="font-mono-num text-xs font-black text-cyan-300">
                  {unlockedMiniGamesCount}/4 Unlocked · Lv 5–100
                </span>
              </button>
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
