import React, { useEffect, useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Dices,
  Flame,
  Swords,
  Globe,
  Languages,
  Maximize2,
  Pause,
  Shield,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Target,
  Timer,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  GameMode,
  LevelTheme,
  PowerUpsState,
  TurnOwner,
  VoiceLanguage,
} from '../types/game';

interface GameHUDProps {
  level: number;
  theme: LevelTheme;
  mode: GameMode;
  rivalName: string;
  turn: TurnOwner;
  isBusy: boolean;
  isPaused: boolean;
  playerTile: number;
  rivalTile: number;
  turnsRemaining: number;
  coins: number;
  score: number;
  winStreak: number;
  lastRoll: number | null;
  pendingSixes: number[];
  statusBanner: string;
  powerUps: PowerUpsState;
  rivalFrozen: boolean;
  playerMudSlowed: boolean;
  rivalMudSlowed: boolean;
  muted: boolean;
  voiceLang: VoiceLanguage;
  isFinalStretch: boolean;
  claimableMissionsCount: number;
  isBossLevel: boolean;
  bossName: string;
  bossHealth: number;
  playerHealth: number;
  bossLives: number;
  playerLives: number;
  bossStrikeUsed: boolean;
  onBossStrike: () => void;
  onRollDice: () => void;
  onToggleTurbo: () => void;
  onToggleShield: () => void;
  onToggleFreeze: () => void;
  onToggleLucky: () => void;
  onSwitchMode: (mode: GameMode) => void;
  onResetCamera: () => void;
  onToggleMute: () => void;
  onToggleVoiceLang: () => void;
  onOpenSoundSettings: () => void;
  onOpenMissions: () => void;
  onPause: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  level,
  theme,
  mode,
  rivalName,
  turn,
  isBusy,
  isPaused,
  playerTile,
  rivalTile,
  turnsRemaining,
  coins,
  score,
  winStreak,
  lastRoll,
  pendingSixes,
  statusBanner,
  powerUps,
  rivalFrozen,
  playerMudSlowed,
  rivalMudSlowed,
  muted,
  voiceLang,
  isFinalStretch,
  claimableMissionsCount,
  isBossLevel,
  bossName,
  bossHealth,
  playerHealth,
  bossLives,
  playerLives,
  bossStrikeUsed,
  onBossStrike,
  onRollDice,
  onToggleTurbo,
  onToggleShield,
  onToggleFreeze,
  onToggleLucky,
  onSwitchMode,
  onResetCamera,
  onToggleMute,
  onToggleVoiceLang,
  onOpenSoundSettings,
  onOpenMissions,
  onPause,
}) => {
  const [statusOpen, setStatusOpen] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(orientation: landscape)').matches || window.innerWidth >= 768 : true
  );
  const [bannerVisible, setBannerVisible] = useState(Boolean(statusBanner));
  useEffect(() => {
    if (!statusBanner) {
      setBannerVisible(false);
      return;
    }
    setBannerVisible(true);
    const dismissTimer = window.setTimeout(() => setBannerVisible(false), 1050);
    return () => window.clearTimeout(dismissTimer);
  }, [statusBanner]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [actionPodCompact, setActionPodCompact] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 900px) and (orientation: landscape)').matches : false
  );

  useEffect(() => {
    const syncOrientationLayout = () => {
      setActionPodCompact(window.matchMedia('(max-width: 900px) and (orientation: landscape)').matches);
    };
    window.addEventListener('resize', syncOrientationLayout, { passive: true });
    window.addEventListener('orientationchange', syncOrientationLayout, { passive: true });
    return () => { window.removeEventListener('resize', syncOrientationLayout); window.removeEventListener('orientationchange', syncOrientationLayout); };
  }, []);

  // Give mobile players a clean board view after the level opens, while keeping
  // the compact level chip available for a manual show/hide at any time.
  useEffect(() => {
    const mobileLandscape = window.matchMedia('(max-width: 900px) and (orientation: landscape)').matches;
    setStatusOpen(true);
    if (!mobileLandscape) return;
    const hideTimer = window.setTimeout(() => setStatusOpen(false), 2600);
    return () => window.clearTimeout(hideTimer);
  }, [level, actionPodCompact]);

  const canPlayerAct = turn === 'player' && !isBusy && !isPaused;
  const totalPowerUpsLeft =
    powerUps.turboCount +
    powerUps.shieldCount +
    powerUps.freezeCount +
    powerUps.luckyCount;
  const isBonusSixRoll = turn === 'player' && pendingSixes.length > 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 p-2.5 sm:p-3.5">
      {/* Left-Side Collapsible Status Panel */}
      <aside className="astra-game-status-panel pointer-events-auto fixed left-2.5 top-2.5 sm:left-3.5 sm:top-3.5 z-30">
        {statusOpen ? (
          <div className="w-52 sm:w-56 rounded-2xl border border-slate-700/85 bg-[#0a1024]/94 p-2.5 shadow-2xl flex flex-col gap-2">
            {/* Level Header + Hide Button */}
            <div className="flex items-start justify-between gap-1.5 border-b border-slate-800 pb-2">
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-bold text-white leading-tight">
                  Lv {level} · <span className="text-amber-300">{theme.difficulty}</span>
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-300 leading-snug mt-0.5">
                  {theme.name}
                </div>
                {isFinalStretch && (
                  <div className="mt-1 inline-flex items-center gap-1 rounded bg-rose-500/20 border border-rose-400/50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-200">
                    <Flame className="h-2.5 w-2.5 text-amber-300" />
                    <span>85+ Danger Zone</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setStatusOpen(false)}
                className="flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-1 text-[10px] font-semibold text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                title="Hide Status Panel"
                aria-label="Hide status panel"
              >
                <ChevronLeft className="h-3 w-3" />
                <span>Hide</span>
              </button>
            </div>

            {/* Race Progress */}
            <div className="flex flex-col gap-1 text-[11px] border-b border-slate-800 pb-2">
              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1.5 font-semibold text-cyan-200 truncate">
                  <span className="inline-block h-2 w-2 shrink-0 rounded-sm bg-cyan-400" aria-hidden="true" />
                  <span>You</span>
                  {playerMudSlowed && (
                    <span className="text-[9px] text-amber-400">(Mud)</span>
                  )}
                </span>
                <span className="font-mono-num font-bold text-white shrink-0">
                  {playerTile}/100
                </span>
              </div>

              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1.5 font-semibold text-rose-200 truncate">
                  <span className="inline-block h-2 w-2 shrink-0 rounded-sm bg-rose-500" aria-hidden="true" />
                  <span className="truncate">{rivalName}</span>
                  {rivalFrozen && (
                    <span className="text-[9px] text-sky-300">(Ice)</span>
                  )}
                  {rivalMudSlowed && !rivalFrozen && (
                    <span className="text-[9px] text-amber-400">(Mud)</span>
                  )}
                </span>
                <span className="font-mono-num font-bold text-white shrink-0">
                  {rivalTile}/100
                </span>
              </div>
            </div>

            {/* 2x2 Stats Grid: Score, Streak, Turns Left, Coins */}
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="rounded-lg border border-slate-800 bg-slate-900/75 px-2 py-1">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Score
                </div>
                <div className="font-mono-num font-bold text-white truncate">
                  {score}
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/75 px-2 py-1">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Streak
                </div>
                <div className="font-mono-num font-bold text-amber-300 flex items-center gap-1">
                  <Flame className="h-3 w-3 text-amber-400 shrink-0" />
                  <span>{winStreak}</span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/75 px-2 py-1">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Turns Left
                </div>
                <div
                  className={`font-mono-num font-bold flex items-center gap-1 ${
                    turnsRemaining <= 5 ? 'text-rose-400' : 'text-cyan-300'
                  }`}
                >
                  <Timer className="h-3 w-3 shrink-0" />
                  <span>{turnsRemaining}</span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/75 px-2 py-1">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Coins
                </div>
                <div className="font-mono-num font-bold text-amber-300 flex items-center gap-1">
                  <Coins className="h-3 w-3 shrink-0" />
                  <span>{coins}</span>
                </div>
              </div>
            </div>

            {/* Mode Toggle */}
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-700 bg-slate-900 p-0.5">
              <button
                type="button"
                disabled={isPaused}
                onClick={() => onSwitchMode('ai')}
                className={`flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  mode === 'ai'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bot className="h-3 w-3" />
                <span>Vs AI</span>
              </button>
              <button
                type="button"
                disabled={isPaused}
                onClick={() => onSwitchMode('online')}
                className={`flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  mode === 'online'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Globe className="h-3 w-3" />
                <span>Online</span>
              </button>
            </div>

            {/* Center 1-100 Board & Audio Utility Row */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onResetCamera}
                className="flex flex-1 min-w-0 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-1.5 text-[10px] sm:text-[11px] font-semibold text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                title="Re-center 1-100 Board View"
              >
                <Maximize2 className="h-3 w-3 text-cyan-300 shrink-0" />
                <span className="truncate">Reset View</span>
              </button>

              <button
                type="button"
                onClick={onToggleVoiceLang}
                aria-label={`Switch voice language (current: ${voiceLang === 'hi' ? 'Hindi' : 'English'})`}
                title={voiceLang === 'hi' ? 'Voice: Hindi (Switch to EN)' : 'Voice: English (Switch to HI)'}
                className="flex h-7 shrink-0 items-center gap-0.5 rounded-lg border border-slate-700 bg-slate-900 px-1.5 text-[10px] font-bold text-cyan-300 hover:bg-slate-800 cursor-pointer"
              >
                <Languages className="h-3 w-3 shrink-0" />
                <span>{voiceLang === 'hi' ? 'HI' : 'EN'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenSoundSettings}
                aria-label="Open sound settings"
                title="Sound Settings (Music, Voice & SFX)"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-amber-300 hover:bg-slate-800 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                )}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setStatusOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700/90 bg-[#0a1024]/94 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-slate-100 shadow-xl hover:bg-slate-900 cursor-pointer"
            title="Show Status Panel"
            aria-label="Show status panel"
          >
            <ChevronRight className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span className="font-mono-num text-cyan-300">Lv {level}</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-num text-white">{playerTile}/100</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-num text-amber-300">{turnsRemaining}T</span>
          </button>
        )}
      </aside>

      {/* Top-Right Missions & Pause Buttons */}
      <div className="astra-top-controls pointer-events-auto fixed right-2.5 top-2.5 sm:right-4 sm:top-3.5 z-30 flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenMissions}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 py-2 text-xs font-bold shadow-xl transition-colors cursor-pointer ${
            claimableMissionsCount > 0
              ? 'border-amber-400/75 bg-[#191b2e]/95 text-amber-200 hover:bg-amber-500/20'
              : 'border-slate-700/90 bg-[#0a1024]/94 text-slate-100 hover:border-amber-400/50 hover:bg-slate-900'
          }`}
          title="Open Daily Missions"
          aria-label="Open Daily Missions"
        >
          <Target className="h-3.5 w-3.5 text-amber-300" />
          <span className="hidden sm:inline">Missions</span>
          {claimableMissionsCount > 0 && (
            <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono-num text-[10px] font-bold leading-none text-slate-950">
              {claimableMissionsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onPause}
          className="flex items-center gap-1.5 rounded-xl border border-slate-700/90 bg-[#0a1024]/94 px-3 py-2 text-xs font-bold text-white shadow-xl hover:border-amber-400/60 hover:bg-slate-900 transition-colors cursor-pointer"
          title="Pause Match (Esc)"
          aria-label="Pause game"
        >
          <Pause className="h-3.5 w-3.5 text-amber-300" />
          <span>Pause</span>
        </button>
      </div>

      {/* Top-Center Event Status Strip (never blocks Tiles 1-20 or side controls) */}
      {statusBanner && bannerVisible && (
        <div className="astra-quick-status-banner pointer-events-none fixed left-1/2 top-2.5 sm:top-3.5 -translate-x-1/2 z-20 max-w-[min(32rem,calc(100vw-27rem))] hidden md:flex justify-center">
          <div className="rounded-lg border border-slate-700/80 bg-[#0a1024]/92 px-3 py-1.5 text-xs font-medium text-slate-100 shadow-lg text-center line-clamp-2 leading-snug">
            {statusBanner}
          </div>
        </div>
      )}

      {/* Side ROLL DICE Action Pod (Right edge on desktop, wide bottom dock on mobile) */}
      <aside
        className={`astra-roll-dice-pod ${actionPodCompact ? 'is-compact' : ''} pointer-events-auto fixed right-2.5 bottom-2.5 sm:right-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 w-48 rounded-2xl border bg-[#0a1024]/95 p-2.5 shadow-2xl flex flex-col gap-2 transition-colors ${
          isFinalStretch ? 'border-rose-400/80' : 'border-slate-700/90'
        }`}
      >
        <button
          type="button"
          className="astra-action-toggle"
          onClick={() => setActionPodCompact((value) => !value)}
          aria-label={actionPodCompact ? 'Expand game controls' : 'Minimize game controls'}
          aria-expanded={!actionPodCompact}
          title={actionPodCompact ? 'Expand controls' : 'Minimize controls'}
        >
          {actionPodCompact ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {isFinalStretch && (
          <div className="flex items-center justify-center gap-1 rounded-md border border-rose-500/40 bg-rose-950/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-200">
            <Flame className="h-2.5 w-2.5 text-amber-300 shrink-0" />
            <span>85–99 FINALE</span>
          </div>
        )}

        {/* Turn & Die Indicator */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div
              className={`h-7 w-7 shrink-0 rounded-lg border flex items-center justify-center font-mono-num text-xs font-bold ${
                turn === 'player'
                  ? 'border-cyan-400 bg-cyan-50 text-slate-950'
                  : 'border-orange-500 bg-[#2e1014] text-amber-200'
              }`}
            >
              {lastRoll ?? '·'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] sm:text-xs font-bold text-white leading-tight truncate">
                {isPaused
                  ? 'Paused'
                  : turn === 'player'
                  ? pendingSixes.length === 1
                    ? 'Bonus (6×1)'
                    : pendingSixes.length === 2
                    ? 'Last Bonus!'
                    : 'Your Turn'
                  : rivalName}
              </div>
              <div className="text-[10px] text-slate-300 leading-tight font-mono-num">
                {pendingSixes.length > 0
                  ? `Streak: ${pendingSixes.join('+')}`
                  : '3×6 = Crash!'}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile readable status line (wraps cleanly up to 2 lines, no cramped truncation) */}
        {statusBanner && (
          <div className="md:hidden rounded-md bg-slate-900/92 border border-slate-800 px-2.5 py-1 text-[11px] font-medium leading-snug text-slate-100 text-center line-clamp-2">
            {statusBanner}
          </div>
        )}

        {/* Always-Accessible ROLL DICE CTA */}
        <button
          type="button"
          onClick={onRollDice}
          disabled={!canPlayerAct}
          className={`astra-roll-primary flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-3 font-display text-sm font-bold tracking-wide transition-all cursor-pointer ${
            canPlayerAct
              ? isBonusSixRoll
                ? 'bg-emerald-400 text-slate-950 shadow-lg hover:bg-emerald-300 active:scale-[0.97]'
                : 'bg-amber-400 text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.97]'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          <Dices className="h-4 w-4" />
          <span className="astra-roll-label">
            {isPaused
              ? 'PAUSED'
              : turn === 'rival'
              ? 'RIVAL TURN'
              : isBusy
              ? 'ROLLING...'
              : isBonusSixRoll
              ? 'BONUS ROLL'
              : 'ROLL DICE'}
          </span>
        </button>

        {isBossLevel && (
          <button
            type="button"
            onClick={onBossStrike}
            disabled={!canPlayerAct || bossStrikeUsed || bossHealth <= 0}
            className="astra-boss-strike-button flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 font-display text-xs font-black tracking-wider transition-all cursor-pointer"
            title={bossStrikeUsed ? 'Boss strike used this turn' : 'Strike the boss once this turn'}
          >
            <Swords className="h-4 w-4" />
            <span>{bossStrikeUsed ? 'STRIKE USED' : 'BOSS STRIKE'}</span>
          </button>
        )}

        {isBossLevel && (
          <div className="astra-boss-mini-hud">
            <div className="flex items-center justify-between gap-1 text-[9px] font-black uppercase tracking-wide">
              <span className="truncate text-rose-200">{bossName}</span>
              <span className="shrink-0 text-rose-100">{bossHealth}</span>
            </div>
            <div className="astra-boss-health-track"><span className="astra-boss-health-fill" style={{ width: `${bossHealth}%` }} /></div>
            <div className="mt-1 flex items-center justify-between text-[8px] font-black text-rose-100"><span>BOSS</span><span>{bossLives}/3 CHANCES</span></div>
            <div className="mt-1 flex items-center justify-between text-[8px] font-bold text-cyan-200">
              <span>HERO HP</span><span>{playerHealth}</span>
            </div>
            <div className="astra-hero-health-track"><span style={{ width: `${playerHealth}%` }} /></div>
            <div className="mt-1 flex items-center justify-between gap-1 text-[8px] font-black text-cyan-100"><span>HERO CHANCES</span><span>{playerLives}/3</span></div>
          </div>
        )}

        {/* Collapsible Power-Ups Toggle */}
        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          aria-expanded={drawerOpen}
        >
          <span>Power-Ups ({totalPowerUpsLeft})</span>
          {drawerOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {/* Collapsible Power-Ups Stack */}
        {drawerOpen && (
          <div className="flex flex-col gap-1.5 border-t border-slate-800 pt-2">
            <button
              type="button"
              onClick={onToggleTurbo}
              disabled={!canPlayerAct || (powerUps.turboCount <= 0 && !powerUps.turboArmed)}
              className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                powerUps.turboArmed
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : powerUps.turboCount > 0 && canPlayerAct
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400/60'
                  : 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-emerald-400" />
                {powerUps.turboArmed ? 'Turbo On' : 'Turbo +2'}
              </span>
              <span className="font-mono-num">×{powerUps.turboCount}</span>
            </button>

            <button
              type="button"
              onClick={onToggleShield}
              disabled={!canPlayerAct || (powerUps.shieldCount <= 0 && !powerUps.shieldArmed)}
              className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                powerUps.shieldArmed
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : powerUps.shieldCount > 0 && canPlayerAct
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/60'
                  : 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-cyan-400" />
                {powerUps.shieldArmed ? 'Shield On' : 'Shield'}
              </span>
              <span className="font-mono-num">×{powerUps.shieldCount}</span>
            </button>

            <button
              type="button"
              onClick={onToggleFreeze}
              disabled={!canPlayerAct || powerUps.freezeCount <= 0 || rivalFrozen}
              className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                powerUps.freezeCount > 0 && canPlayerAct && !rivalFrozen
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-400/60'
                  : 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Snowflake className="h-3.5 w-3.5 text-sky-300" />
                {rivalFrozen ? 'Frozen' : 'Freeze'}
              </span>
              <span className="font-mono-num">×{powerUps.freezeCount}</span>
            </button>

            <button
              type="button"
              onClick={onToggleLucky}
              disabled={!canPlayerAct || (powerUps.luckyCount <= 0 && !powerUps.luckyArmed)}
              className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                powerUps.luckyArmed
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : powerUps.luckyCount > 0 && canPlayerAct
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-400/60'
                  : 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                {powerUps.luckyArmed ? 'Lucky On' : 'Lucky'}
              </span>
              <span className="font-mono-num">×{powerUps.luckyCount}</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
