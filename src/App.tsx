import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { DailyMissionsModal } from './components/DailyMissionsModal';
import { GameResultModal } from './components/GameResultModal';
import {
  CoinRainOverlay,
  CrashAlertBanner,
  DramaticEventBanner,
  FireworkSparkleOverlay,
  LevelTwistBanner,
} from './components/LevelTwistBanner';
import { LoginRewardsModal } from './components/LoginRewardsModal';
import { LuckySpinModal } from './components/LuckySpinModal';
import { MainMenuModal } from './components/MainMenuModal';
import { AstraCosmosBackground } from './components/AstraCosmosBackground';
import { MatchmakingModal } from './components/MatchmakingModal';
import { MiniGamesCollectionModal } from './components/MiniGamesCollectionModal';
import { MysteryChestModal } from './components/MysteryChestModal';
import { MysteryMiniGameModal } from './components/MysteryMiniGameModal';
import { PauseModal } from './components/PauseModal';
import { SoundSettingsModal } from './components/SoundSettingsModal';
import { SplashScreen } from './components/SplashScreen';
import { TileChallengeModal } from './components/TileChallengeModal';
import {
  getInitialPowerUpsForLevel,
  getLevelGroupTwist,
  getSpecialTwistForLevel,
  getThemeForLevel,
  getTurnLimitForLevel,
  ONLINE_RIVALS,
  TOKEN_SKINS,
} from './constants/themes';
import { ArenaEngine } from './three/ArenaEngine';
import {
  AudioSettings,
  DailyMissionCategory,
  DailyMissionsState,
  DramaticEventNotice,
  GameMode,
  GamePhase,
  LoginRewardsState,
  LuckySpinSegment,
  LuckySpinState,
  MatchResult,
  MysteryChestEntry,
  MysteryChestPowerUp,
  MysteryChestReward,
  MysteryMiniGameDef,
  MysteryMiniGamesProgress,
  PowerUpsState,
  RivalProfile,
  TileChallengeKind,
  TileChallengeResolution,
  TileData,
  TileType,
  TokenStyleId,
  TurnOwner,
  VoiceLanguage,
  VoiceStyleId,
} from './types/game';
import {
  generateBoardTiles,
  generateDynamicSurpriseNumbers,
  TOTAL_TILES,
} from './utils/boardGenerator';
import {
  getLocalDateKey,
  loadOrRefreshDailyMissions,
  saveDailyMissionsState,
} from './utils/dailyMissions';
import {
  isLoginRewardClaimableToday,
  loadOrRefreshLoginRewards,
  loadOrRefreshLuckySpin,
  saveLoginRewardsState,
  saveLuckySpinState,
  SEVEN_DAY_REWARDS,
} from './utils/dailyRewards';
import {
  getMiniGameForMilestoneLevel,
  isMiniGameMilestoneLevel,
  loadMiniGamesProgress,
  MYSTERY_MINI_GAMES,
  saveMiniGamesProgress,
} from './utils/miniGames';
import { soundEngine } from './utils/soundEngine';
import {
  ActiveTileChallenge,
  createChallengeForTile,
} from './utils/tileChallenges';
import {
  BOSS_TWIST_BANTER,
  BOSS_VICTORY_BANTER,
  CHAIN_REACTION_BANTER,
  CLASH_START_BANTER,
  DEFEAT_BANTER,
  FINAL_STRETCH_BANTER,
  MINIGAME_FAIL_BANTER,
  MINIGAME_START_BANTER,
  MINIGAME_WIN_BANTER,
  NEAR_MISS_BANTER,
  PLAYER_BOOST_BANTER,
  PLAYER_CLASH_STEAL_BANTER,
  PLAYER_HIT_BANTER,
  PLAYER_LION_BANTER,
  PLAYER_MUD_BANTER,
  PLAYER_PORTAL_BANTER,
  PLAYER_WIN_BANTER,
  PLAYER_WIND_BANTER,
  PUZZLE_START_BANTER,
  RIDDLE_START_BANTER,
  RISK_START_BANTER,
  RIVAL_LION_BANTER,
  RIVAL_MUD_BANTER,
  RIVAL_PORTAL_BANTER,
  RIVAL_SURGE_BANTER,
  RIVAL_TRAPPED_BANTER,
  RIVAL_WIND_HEADWIND_BANTER,
  RIVAL_WIND_TAILWIND_BANTER,
  SHIELD_BANTER,
  SURPRISE_REVEAL_BANTER,
  TRIPLE_SIX_PLAYER_BANTER,
  TRIPLE_SIX_RIVAL_BANTER,
  VICTORY_BANTER,
} from './utils/voiceBanter';

const STORAGE_KEY = 'board_clash_100_save_v1';

interface BonusPowerUpsPool {
  shield: number;
  turbo: number;
  lucky: number;
  freeze: number;
}

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  musicVolume: 65,
  voiceVolume: 90,
  sfxVolume: 85,
};

const TOKEN_ID_MIGRATION: Record<string, TokenStyleId> = {
  knight: 'savanna_lion',
  lion: 'savanna_lion',
  fox: 'swift_fox',
  crown: 'crown_rook',
  dragon: 'sky_dragon',
  crystal_boy: 'storm_falcon',
  crystal_girl: 'solar_phoenix',
  crystal_friend: 'astral_wolf',
  crystal_mom: 'chrono_monarch',
  crystal_dad: 'titan_golem',
  crystal_grandparent: 'abyss_hydra',
};
function migrateTokenId(value: unknown): TokenStyleId | null {
  if (typeof value !== 'string') return null;
  const id = TOKEN_ID_MIGRATION[value] ?? value;
  return TOKEN_SKINS.some((skin) => skin.id === id) ? id as TokenStyleId : null;
}

function clampPercent(val: unknown, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

interface SavedProgress {
  maxUnlockedLevel: number;
  coins: number;
  totalScore: number;
  winStreak: number;
  bestStreak: number;
  unlockedTokens: TokenStyleId[];
  selectedToken: TokenStyleId;
  voiceLanguage: VoiceLanguage;
  voiceStyle?: VoiceStyleId;
  audioSettings?: AudioSettings;
  bonusPowerUps?: Partial<BonusPowerUpsPool>;
  mysteryChests?: MysteryChestEntry[];
}

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      const winStreak = Math.max(0, parsed.winStreak ?? 0);
      const bestStreak = Math.max(winStreak, parsed.bestStreak ?? 0);
      const chests = Array.isArray(parsed.mysteryChests)
        ? parsed.mysteryChests.filter(
            (c): c is MysteryChestEntry =>
              Boolean(c) && typeof c.id === 'string' && typeof c.reason === 'string'
          )
        : [];
      const migratedUnlocked = Array.isArray(parsed.unlockedTokens)
        ? parsed.unlockedTokens.map(migrateTokenId).filter((id): id is TokenStyleId => id !== null)
        : [];
      return {
        maxUnlockedLevel: Math.max(1, Math.min(100, parsed.maxUnlockedLevel ?? 1)),
        coins: Math.max(0, parsed.coins ?? 50),
        totalScore: Math.max(0, parsed.totalScore ?? 0),
        winStreak,
        bestStreak,
        unlockedTokens: Array.from(new Set([...migratedUnlocked, 'savanna_lion' as TokenStyleId])),
        selectedToken: migrateTokenId(parsed.selectedToken) ?? 'savanna_lion',
        voiceLanguage: parsed.voiceLanguage === 'hi' ? 'hi' : 'en',
        voiceStyle:
          parsed.voiceStyle === 'masti_host' ||
          parsed.voiceStyle === 'natkhat_commentator' ||
          parsed.voiceStyle === 'chulbul_kid'
            ? parsed.voiceStyle
            : 'chulbul_kid',
        audioSettings: {
          musicVolume: clampPercent(
            parsed.audioSettings?.musicVolume,
            DEFAULT_AUDIO_SETTINGS.musicVolume
          ),
          voiceVolume: clampPercent(
            parsed.audioSettings?.voiceVolume,
            DEFAULT_AUDIO_SETTINGS.voiceVolume
          ),
          sfxVolume: clampPercent(
            parsed.audioSettings?.sfxVolume,
            DEFAULT_AUDIO_SETTINGS.sfxVolume
          ),
        },
        bonusPowerUps: {
          shield: Math.max(0, Number(parsed.bonusPowerUps?.shield) || 0),
          turbo: Math.max(0, Number(parsed.bonusPowerUps?.turbo) || 0),
          lucky: Math.max(0, Number(parsed.bonusPowerUps?.lucky) || 0),
          freeze: Math.max(0, Number(parsed.bonusPowerUps?.freeze) || 0),
        },
        mysteryChests: chests,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    maxUnlockedLevel: 1,
    coins: 50,
    totalScore: 0,
    winStreak: 0,
    bestStreak: 0,
    unlockedTokens: ['savanna_lion'],
    selectedToken: 'savanna_lion',
    voiceLanguage: 'en',
    voiceStyle: 'chulbul_kid',
    audioSettings: { ...DEFAULT_AUDIO_SETTINGS },
    bonusPowerUps: { shield: 0, turbo: 0, lucky: 0, freeze: 0 },
    mysteryChests: [],
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);

  const [initialSave] = useState<SavedProgress>(() => loadSavedProgress());
  const [maxUnlockedLevel, setMaxUnlockedLevel] = useState(
    initialSave.maxUnlockedLevel
  );
  const [coins, setCoins] = useState(initialSave.coins);
  const [unlockedTokens, setUnlockedTokens] = useState<TokenStyleId[]>(
    initialSave.unlockedTokens
  );
  const [selectedToken, setSelectedToken] = useState<TokenStyleId>(
    initialSave.selectedToken
  );

  const [webglLost, setWebglLost] = useState(false);
  const [phase, setPhase] = useState<GamePhase>('splash');
  const [level, setLevel] = useState(initialSave.maxUnlockedLevel);
  const [mode, setMode] = useState<GameMode>('ai');
  const [rivalProfile, setRivalProfile] = useState<RivalProfile>({
    name: 'Rival AI',
    title: 'Smart Bot',
    region: 'Local Arena',
    rating: 1650,
  });
  const [foundRival, setFoundRival] = useState<RivalProfile | null>(null);

  const [tiles, setTiles] = useState<TileData[]>(() =>
    generateBoardTiles(initialSave.maxUnlockedLevel)
  );
  const [turn, setTurn] = useState<TurnOwner>('player');
  const [isBusy, setIsBusy] = useState(false);
  const [playerTile, setPlayerTile] = useState(1);
  const [rivalTile, setRivalTile] = useState(1);
  const [turnsRemaining, setTurnsRemaining] = useState(() =>
    getTurnLimitForLevel(initialSave.maxUnlockedLevel)
  );
  const [score, setScore] = useState(initialSave.totalScore);
  const [winStreak, setWinStreak] = useState(initialSave.winStreak);
  const [bestStreak, setBestStreak] = useState(initialSave.bestStreak);
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [pendingSixes, setPendingSixes] = useState<number[]>([]);
  const [statusBanner, setStatusBanner] = useState('Race to Tile 100!');
  const [powerUps, setPowerUps] = useState<PowerUpsState>(() =>
    getInitialPowerUpsForLevel(initialSave.maxUnlockedLevel)
  );
  const [rivalFrozen, setRivalFrozen] = useState(false);
  const [playerMudSlowed, setPlayerMudSlowed] = useState(false);
  const [rivalMudSlowed, setRivalMudSlowed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [voiceLang, setVoiceLang] = useState<VoiceLanguage>(
    initialSave.voiceLanguage
  );
  const [voiceStyle, setVoiceStyle] = useState<VoiceStyleId>(
    initialSave.voiceStyle ?? 'chulbul_kid'
  );
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(
    () => initialSave.audioSettings ?? { ...DEFAULT_AUDIO_SETTINGS }
  );
  const [soundSettingsOpen, setSoundSettingsOpen] = useState(false);
  const [bonusPowerUps, setBonusPowerUps] = useState<BonusPowerUpsPool>(() => ({
    shield: initialSave.bonusPowerUps?.shield ?? 0,
    turbo: initialSave.bonusPowerUps?.turbo ?? 0,
    lucky: initialSave.bonusPowerUps?.lucky ?? 0,
    freeze: initialSave.bonusPowerUps?.freeze ?? 0,
  }));
  const [mysteryChests, setMysteryChests] = useState<MysteryChestEntry[]>(
    () => initialSave.mysteryChests ?? []
  );
  const [chestsOpen, setChestsOpen] = useState(false);
  const [lastOpenedChest, setLastOpenedChest] = useState<MysteryChestEntry | null>(
    null
  );
  const [dailyMissions, setDailyMissions] = useState<DailyMissionsState>(() =>
    loadOrRefreshDailyMissions()
  );
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [luckySpinState, setLuckySpinState] = useState<LuckySpinState>(() =>
    loadOrRefreshLuckySpin()
  );
  const [spinOpen, setSpinOpen] = useState(false);
  const [loginRewardsState, setLoginRewardsState] = useState<LoginRewardsState>(() =>
    loadOrRefreshLoginRewards()
  );
  const [loginRewardsOpen, setLoginRewardsOpen] = useState(false);
  const [miniGamesProgress, setMiniGamesProgress] = useState<MysteryMiniGamesProgress>(
    () => loadMiniGamesProgress()
  );
  const [miniGamesOpen, setMiniGamesOpen] = useState(false);
  const [testMiniGamesUnlockAll, setTestMiniGamesUnlockAll] = useState(false);
  const [activeMiniGame, setActiveMiniGame] = useState<{
    game: MysteryMiniGameDef;
    milestoneLevel: number | null;
    nextLevelAfter: number | null;
    isPractice: boolean;
    tileEventConfig?: {
      tileNumber: number;
      winSteps: number;
      winCoins: number;
      loseSteps: number;
    } | null;
  } | null>(null);
  const [activeTileChallenge, setActiveTileChallenge] =
    useState<ActiveTileChallenge | null>(null);
  const [showCoinRain, setShowCoinRain] = useState(false);
  const [showFireworks, setShowFireworks] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [bossHealth, setBossHealth] = useState(100);
  const [playerHealth, setPlayerHealth] = useState(100);
  const [bossLives, setBossLives] = useState(3);
  const [playerLives, setPlayerLives] = useState(3);
  const [bossStrikeUsed, setBossStrikeUsed] = useState(false);
  const [showLevelTwist, setShowLevelTwist] = useState(false);
  const [crashActor, setCrashActor] = useState<string | null>(null);
  const [dramaticEvent, setDramaticEvent] = useState<DramaticEventNotice | null>(null);
  const fireworksTimerRef = useRef<number | null>(null);

  // Refs for async turn safety
  const matchIdRef = useRef(0);
  const pausedRef = useRef(false);
  const missionsAutoPausedRef = useRef(false);
  const soundSettingsAutoPausedRef = useRef(false);
  const mutedRef = useRef(false);
  const pauseResolversRef = useRef<Array<() => void>>([]);
  const tileChallengeResolverRef = useRef<
    ((res: TileChallengeResolution | null) => void) | null
  >(null);
  const tileMiniGameResultRef = useRef<{ won: boolean; extraCoins: number } | null>(
    null
  );
  const tileMiniGameResolverRef = useRef<
    ((res: { won: boolean; extraCoins: number } | null) => void) | null
  >(null);
  const playerTileRef = useRef(1);
  const rivalTileRef = useRef(1);
  const turnsRemainingRef = useRef(
    getTurnLimitForLevel(initialSave.maxUnlockedLevel)
  );
  const scoreRef = useRef(initialSave.totalScore);
  const coinsRef = useRef(initialSave.coins);
  const maxUnlockedRef = useRef(initialSave.maxUnlockedLevel);
  const bonusPowerUpsRef = useRef<BonusPowerUpsPool>(bonusPowerUps);
  const mysteryChestsRef = useRef<MysteryChestEntry[]>(mysteryChests);
  const dailyMissionsRef = useRef<DailyMissionsState>(dailyMissions);
  const luckySpinRef = useRef<LuckySpinState>(luckySpinState);
  const loginRewardsRef = useRef<LoginRewardsState>(loginRewardsState);
  const miniGamesProgressRef = useRef<MysteryMiniGamesProgress>(miniGamesProgress);
  const matchPointsRef = useRef(0);
  const turnsRef = useRef(0);
  const starsRef = useRef(0);
  const trapsBlockedRef = useRef(0);
  const powerUpsRef = useRef<PowerUpsState>(
    getInitialPowerUpsForLevel(initialSave.maxUnlockedLevel)
  );
  const pendingSixesRef = useRef<number[]>([]);
  const rivalFrozenRef = useRef(false);
  const playerMudRef = useRef(false);
  const rivalMudRef = useRef(false);
  const tilesRef = useRef<TileData[]>(tiles);
  const levelRef = useRef(level);
  const modeRef = useRef(mode);
  const rivalProfileRef = useRef<RivalProfile>(rivalProfile);
  const rivalNameRef = useRef(rivalProfile.name);
  const winStreakRef = useRef(winStreak);
  const bestStreakRef = useRef(bestStreak);
  const lastAnnouncedGroupRef = useRef<number | null>(null);
  const tileStreakRef = useRef(0);
  const finalStretchAnnouncedRef = useRef(false);
  const bossTwistTriggeredRef = useRef(false);
  const bossHealthRef = useRef(100);
  const playerHealthRef = useRef(100);
  const bossLivesRef = useRef(3);
  const playerLivesRef = useRef(3);
  const bossStrikeUsedRef = useRef(false);
  const playerLastRollRef = useRef<number | null>(null);
  const curiosityCooldownRef = useRef(0);
  const lastMiniGameIdxRef = useRef(-1);
  const hiddenSurpriseTilesRef = useRef<Set<number>>(
    generateDynamicSurpriseNumbers(tiles, initialSave.maxUnlockedLevel, 0)
  );
  const isBusyRef = useRef(false);
  const turnRef = useRef<TurnOwner>('player');
  const phaseRef = useRef<GamePhase>('splash');

  tilesRef.current = tiles;
  levelRef.current = level;
  modeRef.current = mode;
  rivalProfileRef.current = rivalProfile;
  rivalNameRef.current = rivalProfile.name;
  winStreakRef.current = winStreak;
  bestStreakRef.current = bestStreak;
  phaseRef.current = phase;
  coinsRef.current = coins;
  maxUnlockedRef.current = maxUnlockedLevel;
  bonusPowerUpsRef.current = bonusPowerUps;
  mysteryChestsRef.current = mysteryChests;
  dailyMissionsRef.current = dailyMissions;
  luckySpinRef.current = luckySpinState;
  loginRewardsRef.current = loginRewardsState;
  miniGamesProgressRef.current = miniGamesProgress;
  mutedRef.current = muted;

  // Sync voice language, voice style, audio volumes & persist progress whenever profile/audio metrics change
  useEffect(() => {
    soundEngine.setVoiceLanguage(voiceLang);
    soundEngine.setVoiceStyle(voiceStyle);
    soundEngine.applyAudioSettings(audioSettings);
    try {
      const payload: SavedProgress = {
        maxUnlockedLevel,
        coins,
        totalScore: score,
        winStreak,
        bestStreak,
        unlockedTokens,
        selectedToken,
        voiceLanguage: voiceLang,
        voiceStyle,
        audioSettings,
        bonusPowerUps,
        mysteryChests,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [
    maxUnlockedLevel,
    coins,
    score,
    winStreak,
    bestStreak,
    unlockedTokens,
    selectedToken,
    voiceLang,
    voiceStyle,
    audioSettings,
    bonusPowerUps,
    mysteryChests,
  ]);

  useEffect(() => {
    saveDailyMissionsState(dailyMissions);
  }, [dailyMissions]);

  const theme = getThemeForLevel(level);
  const nextTheme = getThemeForLevel(Math.min(100, level + 1));
  const groupTwist = getLevelGroupTwist(level);
  const specialTwist = getSpecialTwistForLevel(level);

  useEffect(() => {
    if (!showLevelTwist) return;
    const t = window.setTimeout(() => setShowLevelTwist(false), 2800);
    return () => window.clearTimeout(t);
  }, [showLevelTwist, level]);

  useEffect(() => {
    if (!crashActor) return;
    const t = window.setTimeout(() => setCrashActor(null), 7200);
    return () => window.clearTimeout(t);
  }, [crashActor]);

  // Mount Three.js ArenaEngine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new ArenaEngine(mount, () => setWebglLost(true));
    engineRef.current = engine;

    const skin =
      TOKEN_SKINS.find((s) => s.id === selectedToken) ?? TOKEN_SKINS[0];
    engine.setPlayerTokenStyle(skin.id, skin.primaryHex, skin.accentHex);
    engine.loadLevel(tilesRef.current, getThemeForLevel(levelRef.current));

    return () => {
      matchIdRef.current += 1;
      if (fireworksTimerRef.current !== null) {
        window.clearTimeout(fireworksTimerRef.current);
        fireworksTimerRef.current = null;
      }
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2.5s Splash Screen -> Main Start Screen ('menu')
  useEffect(() => {
    if (phase !== 'splash') return;
    const timer = window.setTimeout(() => {
      setPhase('menu');
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const flushPauseWaiters = useCallback(() => {
    const waiters = pauseResolversRef.current.splice(0);
    waiters.forEach((resolve) => resolve());
  }, []);

  const waitWhilePaused = useCallback(async (matchId: number): Promise<boolean> => {
    if (matchIdRef.current !== matchId) return false;
    if (pausedRef.current) {
      await new Promise<void>((resolve) => {
        pauseResolversRef.current.push(resolve);
      });
    }
    return matchIdRef.current === matchId;
  }, []);

  const waitForTurnSync = useCallback(
    async (matchId: number, maxVoiceWaitMs = 4200): Promise<boolean> => {
      if (matchIdRef.current !== matchId) return false;
      await soundEngine.waitForVoiceFinish(maxVoiceWaitMs);
      return waitWhilePaused(matchId);
    },
    [waitWhilePaused]
  );

  const triggerFireworksOverlay = useCallback((durationMs = 3500) => {
    if (fireworksTimerRef.current !== null) {
      window.clearTimeout(fireworksTimerRef.current);
      fireworksTimerRef.current = null;
    }
    setShowFireworks(true);
    fireworksTimerRef.current = window.setTimeout(() => {
      fireworksTimerRef.current = null;
      setShowFireworks(false);
    }, durationMs);
  }, []);

  const clearFireworksOverlay = useCallback(() => {
    if (fireworksTimerRef.current !== null) {
      window.clearTimeout(fireworksTimerRef.current);
      fireworksTimerRef.current = null;
    }
    setShowFireworks(false);
  }, []);

  const pickRotatingMiniGame = useCallback((seedOffset = 0): MysteryMiniGameDef => {
    const total = MYSTERY_MINI_GAMES.length;
    let idx = Math.abs(seedOffset) % total;
    if (idx === lastMiniGameIdxRef.current) {
      idx = (idx + 1 + Math.floor(Math.random() * Math.max(1, total - 1))) % total;
    }
    lastMiniGameIdxRef.current = idx;
    return MYSTERY_MINI_GAMES[idx];
  }, []);

  const handlePause = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    pausedRef.current = true;
    setIsPaused(true);
    engineRef.current?.setPaused(true);
    soundEngine.setPaused(true);
  }, []);

  const handleResume = useCallback(() => {
    pausedRef.current = false;
    setIsPaused(false);
    engineRef.current?.setPaused(false);
    soundEngine.setPaused(false);
    flushPauseWaiters();
  }, [flushPauseWaiters]);

  const handleOpenSoundSettings = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (phaseRef.current === 'playing' && !pausedRef.current) {
      pausedRef.current = true;
      engineRef.current?.setPaused(true);
      soundSettingsAutoPausedRef.current = true;
    } else {
      soundSettingsAutoPausedRef.current = false;
    }
    setSoundSettingsOpen(true);
  }, []);

  const handleCloseSoundSettings = useCallback(() => {
    soundEngine.playClick();
    setSoundSettingsOpen(false);
    if (soundSettingsAutoPausedRef.current) {
      soundSettingsAutoPausedRef.current = false;
      if (phaseRef.current === 'playing' && !isPaused) {
        pausedRef.current = false;
        engineRef.current?.setPaused(false);
        flushPauseWaiters();
      }
    }
  }, [flushPauseWaiters, isPaused]);

  const handleChangeAudioSettings = useCallback((next: AudioSettings) => {
    soundEngine.unlock();
    setAudioSettings(next);
    soundEngine.applyAudioSettings(next);
  }, []);

  const handleSelectVoiceStyle = useCallback((style: VoiceStyleId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setVoiceStyle(style);
    soundEngine.setVoiceStyle(style);
  }, []);

  const handleResetAudioDefaults = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    const defaults = { ...DEFAULT_AUDIO_SETTINGS };
    setAudioSettings(defaults);
    soundEngine.applyAudioSettings(defaults);
    setVoiceStyle('chulbul_kid');
    soundEngine.setVoiceStyle('chulbul_kid');
  }, []);

  const awardBonusCoins = useCallback((amount: number) => {
    if (amount === 0) return;
    const nextCoins = Math.max(0, coinsRef.current + amount);
    coinsRef.current = nextCoins;
    setCoins(nextCoins);
  }, []);

  const recordMissionProgress = useCallback(
    (category: DailyMissionCategory, amount = 1) => {
      if (amount <= 0) return;
      const base =
        dailyMissionsRef.current.dayKey === getLocalDateKey()
          ? dailyMissionsRef.current
          : loadOrRefreshDailyMissions();

      let changed = false;
      let justCompleted = false;

      const updatedMissions = base.missions.map((mission) => {
        if (mission.category !== category || mission.progress >= mission.target) {
          return mission;
        }
        changed = true;
        const nextProgress = Math.min(mission.target, mission.progress + amount);
        if (nextProgress >= mission.target && mission.progress < mission.target) {
          justCompleted = true;
        }
        return { ...mission, progress: nextProgress };
      });

      if (!changed && base === dailyMissionsRef.current) return;

      const nextState: DailyMissionsState = {
        dayKey: base.dayKey,
        missions: updatedMissions,
      };
      dailyMissionsRef.current = nextState;
      setDailyMissions(nextState);
      saveDailyMissionsState(nextState);

      if (justCompleted) {
        soundEngine.playMissionComplete();
        soundEngine.speakCallout(
          'Awesome! Daily mission complete! Claim your reward!',
          'शाबाश! दैनिक लक्ष्य पूरा हो गया! इनाम ले लो!'
        );
      }
    },
    []
  );

  const handleOpenMissions = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (dailyMissionsRef.current.dayKey !== getLocalDateKey()) {
      const refreshed = loadOrRefreshDailyMissions();
      dailyMissionsRef.current = refreshed;
      setDailyMissions(refreshed);
    }
    if (phaseRef.current === 'playing' && !pausedRef.current) {
      pausedRef.current = true;
      engineRef.current?.setPaused(true);
      soundEngine.stopSpeech();
      missionsAutoPausedRef.current = true;
    } else {
      missionsAutoPausedRef.current = false;
    }
    setMissionsOpen(true);
  }, []);

  const handleCloseMissions = useCallback(() => {
    soundEngine.playClick();
    setMissionsOpen(false);
    if (missionsAutoPausedRef.current) {
      missionsAutoPausedRef.current = false;
      if (phaseRef.current === 'playing' && !isPaused) {
        pausedRef.current = false;
        engineRef.current?.setPaused(false);
        flushPauseWaiters();
      }
    }
  }, [flushPauseWaiters, isPaused]);

  const handleClaimMission = useCallback((missionId: string) => {
    soundEngine.unlock();
    const current =
      dailyMissionsRef.current.dayKey === getLocalDateKey()
        ? dailyMissionsRef.current
        : loadOrRefreshDailyMissions();

    const targetMission = current.missions.find((m) => m.id === missionId);
    if (
      !targetMission ||
      targetMission.claimed ||
      targetMission.progress < targetMission.target
    ) {
      return;
    }

    const updatedMissions = current.missions.map((m) =>
      m.id === missionId ? { ...m, claimed: true } : m
    );
    const nextState: DailyMissionsState = {
      dayKey: current.dayKey,
      missions: updatedMissions,
    };
    dailyMissionsRef.current = nextState;
    setDailyMissions(nextState);
    saveDailyMissionsState(nextState);

    const nextCoins = coinsRef.current + targetMission.rewardCoins;
    coinsRef.current = nextCoins;
    setCoins(nextCoins);

    if (targetMission.rewardPowerUp) {
      const rewardType = targetMission.rewardPowerUp;
      if (phaseRef.current === 'playing') {
        const nextPU: PowerUpsState = {
          ...powerUpsRef.current,
          shieldCount:
            powerUpsRef.current.shieldCount + (rewardType === 'shield' ? 1 : 0),
          turboCount:
            powerUpsRef.current.turboCount + (rewardType === 'turbo' ? 1 : 0),
          luckyCount:
            powerUpsRef.current.luckyCount + (rewardType === 'lucky' ? 1 : 0),
        };
        powerUpsRef.current = nextPU;
        setPowerUps(nextPU);
      } else {
        const nextPool: BonusPowerUpsPool = {
          shield: bonusPowerUpsRef.current.shield + (rewardType === 'shield' ? 1 : 0),
          turbo: bonusPowerUpsRef.current.turbo + (rewardType === 'turbo' ? 1 : 0),
          lucky: bonusPowerUpsRef.current.lucky + (rewardType === 'lucky' ? 1 : 0),
          freeze: bonusPowerUpsRef.current.freeze,
        };
        bonusPowerUpsRef.current = nextPool;
        setBonusPowerUps(nextPool);
      }
    }

    const wasAllClaimed = current.missions.every((m) => m.claimed);
    const nowAllClaimed = updatedMissions.every((m) => m.claimed);
    if (!wasAllClaimed && nowAllClaimed) {
      const spinBase =
        luckySpinRef.current.dayKey === getLocalDateKey()
          ? luckySpinRef.current
          : loadOrRefreshLuckySpin();
      const nextSpinState: LuckySpinState = {
        ...spinBase,
        bonusSpins: spinBase.bonusSpins + 1,
      };
      luckySpinRef.current = nextSpinState;
      setLuckySpinState(nextSpinState);
      saveLuckySpinState(nextSpinState);
    }

    soundEngine.playMissionClaim();
    soundEngine.speakCallout(
      !wasAllClaimed && nowAllClaimed
        ? 'Yay! All daily missions claimed! Bonus Lucky Spin unlocked!'
        : 'Yay! Daily mission reward claimed!',
      !wasAllClaimed && nowAllClaimed
        ? 'हुर्रे! सारे दैनिक इनाम मिल गए! बोनस लकी स्पिन खुला!'
        : 'हुर्रे! दैनिक इनाम मिल गया!'
    );
    if (phaseRef.current === 'playing') {
      setStatusBanner(
        `Mission Claimed: +${targetMission.rewardCoins} Coins${
          targetMission.rewardPowerUp
            ? ` & +1 ${targetMission.rewardPowerUp.toUpperCase()}`
            : ''
        }${!wasAllClaimed && nowAllClaimed ? ' · +1 Bonus Spin!' : '!'}`
      );
    }
  }, []);

  const handleOpenChests = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setLastOpenedChest(null);
    setChestsOpen(true);
  }, []);

  const handleCloseChests = useCallback(() => {
    soundEngine.playClick();
    setChestsOpen(false);
    setLastOpenedChest(null);
  }, []);

  const handleOpenMysteryChest = useCallback((chestId: string) => {
    soundEngine.unlock();
    const target = mysteryChestsRef.current.find((c) => c.id === chestId && !c.opened);
    if (!target) return;

    const rewardCatalog: MysteryChestReward[] = [
      { coins: 120, powerUp: 'shield', powerUpCount: 1, label: 'Golden Shield Stash' },
      { coins: 100, powerUp: 'turbo', powerUpCount: 1, label: 'Turbo Speed Bundle' },
      { coins: 110, powerUp: 'freeze', powerUpCount: 1, label: 'Frost Rival Pack' },
      { coins: 135, powerUp: 'lucky', powerUpCount: 1, label: 'Lucky Star Vault' },
      { coins: 160, label: 'Royal Coin Jackpot' },
    ];
    const pickedReward =
      rewardCatalog[Math.floor(Math.random() * rewardCatalog.length)];

    const openedEntry: MysteryChestEntry = {
      ...target,
      opened: true,
      reward: pickedReward,
    };

    const nextChests = mysteryChestsRef.current.map((c) =>
      c.id === chestId ? openedEntry : c
    );
    mysteryChestsRef.current = nextChests;
    setMysteryChests(nextChests);
    setLastOpenedChest(openedEntry);

    const nextCoins = coinsRef.current + pickedReward.coins;
    coinsRef.current = nextCoins;
    setCoins(nextCoins);

    if (pickedReward.powerUp) {
      const pKind: MysteryChestPowerUp = pickedReward.powerUp;
      const count = pickedReward.powerUpCount ?? 1;
      if (phaseRef.current === 'playing') {
        const nextPU: PowerUpsState = {
          ...powerUpsRef.current,
          shieldCount: powerUpsRef.current.shieldCount + (pKind === 'shield' ? count : 0),
          turboCount: powerUpsRef.current.turboCount + (pKind === 'turbo' ? count : 0),
          luckyCount: powerUpsRef.current.luckyCount + (pKind === 'lucky' ? count : 0),
          freezeCount: powerUpsRef.current.freezeCount + (pKind === 'freeze' ? count : 0),
        };
        powerUpsRef.current = nextPU;
        setPowerUps(nextPU);
      } else {
        const nextPool: BonusPowerUpsPool = {
          shield: bonusPowerUpsRef.current.shield + (pKind === 'shield' ? count : 0),
          turbo: bonusPowerUpsRef.current.turbo + (pKind === 'turbo' ? count : 0),
          lucky: bonusPowerUpsRef.current.lucky + (pKind === 'lucky' ? count : 0),
          freeze: bonusPowerUpsRef.current.freeze + (pKind === 'freeze' ? count : 0),
        };
        bonusPowerUpsRef.current = nextPool;
        setBonusPowerUps(nextPool);
      }
    }

    soundEngine.playChestReward();
    soundEngine.playFireworkBurst();
    soundEngine.speakCallout(
      'Woohoo! Mystery chest opened! Awesome reward!',
      'वाह! जादुई खज़ाना खुल गया! बढ़िया इनाम मिला!'
    );
  }, []);

  const grantDailyRewardBundle = useCallback(
    (
      rewardCoins: number,
      powerUp: MysteryChestPowerUp | undefined,
      grantChest: boolean | undefined,
      chestReason: string
    ) => {
      if (rewardCoins > 0) {
        const nextCoins = coinsRef.current + rewardCoins;
        coinsRef.current = nextCoins;
        setCoins(nextCoins);
      }

      if (powerUp) {
        if (phaseRef.current === 'playing') {
          const nextPU: PowerUpsState = {
            ...powerUpsRef.current,
            shieldCount: powerUpsRef.current.shieldCount + (powerUp === 'shield' ? 1 : 0),
            turboCount: powerUpsRef.current.turboCount + (powerUp === 'turbo' ? 1 : 0),
            luckyCount: powerUpsRef.current.luckyCount + (powerUp === 'lucky' ? 1 : 0),
            freezeCount: powerUpsRef.current.freezeCount + (powerUp === 'freeze' ? 1 : 0),
          };
          powerUpsRef.current = nextPU;
          setPowerUps(nextPU);
        } else {
          const nextPool: BonusPowerUpsPool = {
            shield: bonusPowerUpsRef.current.shield + (powerUp === 'shield' ? 1 : 0),
            turbo: bonusPowerUpsRef.current.turbo + (powerUp === 'turbo' ? 1 : 0),
            lucky: bonusPowerUpsRef.current.lucky + (powerUp === 'lucky' ? 1 : 0),
            freeze: bonusPowerUpsRef.current.freeze + (powerUp === 'freeze' ? 1 : 0),
          };
          bonusPowerUpsRef.current = nextPool;
          setBonusPowerUps(nextPool);
        }
      }

      if (grantChest) {
        const newChest: MysteryChestEntry = {
          id: `chest_reward_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          reason: chestReason,
          unlockedAt: new Date().toISOString(),
          opened: false,
        };
        const nextChests = [newChest, ...mysteryChestsRef.current];
        mysteryChestsRef.current = nextChests;
        setMysteryChests(nextChests);
      }
    },
    []
  );

  const handleOpenSpin = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    const refreshed = loadOrRefreshLuckySpin();
    luckySpinRef.current = refreshed;
    setLuckySpinState(refreshed);
    setSpinOpen(true);
  }, []);

  const handleCloseSpin = useCallback(() => {
    soundEngine.playClick();
    setSpinOpen(false);
  }, []);

  const handleCompleteSpin = useCallback(
    (segment: LuckySpinSegment) => {
      const current =
        luckySpinRef.current.dayKey === getLocalDateKey()
          ? luckySpinRef.current
          : loadOrRefreshLuckySpin();

      const nextState: LuckySpinState = !current.dailyFreeUsed
        ? {
            ...current,
            dailyFreeUsed: true,
            lastRewardLabel: segment.label,
          }
        : {
            ...current,
            bonusSpins: Math.max(0, current.bonusSpins - 1),
            lastRewardLabel: segment.label,
          };

      luckySpinRef.current = nextState;
      setLuckySpinState(nextState);
      saveLuckySpinState(nextState);

      grantDailyRewardBundle(
        segment.coins,
        segment.powerUp,
        segment.grantChest,
        'Daily Lucky Wheel!'
      );

      soundEngine.playChestReward();
      soundEngine.playFireworkBurst();
      soundEngine.speakCallout(
        'Woohoo! Lucky wheel reward won!',
        'वाह! लकी पहिया से बढ़िया इनाम मिला!'
      );
    },
    [grantDailyRewardBundle]
  );

  const handleOpenLoginRewards = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    const refreshed = loadOrRefreshLoginRewards();
    loginRewardsRef.current = refreshed;
    setLoginRewardsState(refreshed);
    setLoginRewardsOpen(true);
  }, []);

  const handleCloseLoginRewards = useCallback(() => {
    soundEngine.playClick();
    setLoginRewardsOpen(false);
  }, []);

  const handleClaimLoginReward = useCallback(() => {
    soundEngine.unlock();
    const current = loadOrRefreshLoginRewards();
    if (!isLoginRewardClaimableToday(current)) {
      loginRewardsRef.current = current;
      setLoginRewardsState(current);
      return;
    }

    const dayIdx = current.currentDayIndex;
    const reward = SEVEN_DAY_REWARDS[dayIdx] ?? SEVEN_DAY_REWARDS[0];
    const nextClaimedDays = current.claimedDays.map((claimed, i) =>
      i === dayIdx ? true : claimed
    );
    const nextState: LoginRewardsState = {
      currentDayIndex: dayIdx,
      claimedDays: nextClaimedDays,
      lastClaimDateKey: getLocalDateKey(),
    };
    loginRewardsRef.current = nextState;
    setLoginRewardsState(nextState);
    saveLoginRewardsState(nextState);

    grantDailyRewardBundle(
      reward.coins,
      reward.powerUp,
      reward.grantChest,
      `Day ${reward.day} Login Reward!`
    );

    if (reward.day === 7) {
      soundEngine.playChestReward();
      soundEngine.speakCallout(
        'Woohoo! Day seven mega login bonus claimed!',
        'वाह! सातवें दिन का महा लॉगिन इनाम मिल गया!'
      );
    } else {
      soundEngine.playMissionClaim();
      soundEngine.speakCallout(
        'Yay! Daily login reward claimed!',
        'हुर्रे! आज का लॉगिन इनाम मिल गया!'
      );
    }
  }, [grantDailyRewardBundle]);

  const handleOpenMiniGames = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setMiniGamesOpen(true);
  }, []);

  const handleCloseMiniGames = useCallback(() => {
    soundEngine.playClick();
    setMiniGamesOpen(false);
  }, []);

  const handlePlayPracticeMiniGame = useCallback((game: MysteryMiniGameDef) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setMiniGamesOpen(false);
    setActiveMiniGame({
      game,
      milestoneLevel: null,
      nextLevelAfter: null,
      isPractice: true,
    });
    engineRef.current?.playMiniGameBackdropPulse(game.accentHex);
  }, []);

  const handleCompleteMiniGame = useCallback(
    (
      won: boolean,
      achievedScore: number,
      extraBonus?: {
        extraCoins: number;
        extraPowerUp?: 'turbo' | 'shield' | 'freeze' | 'lucky';
      }
    ) => {
      if (!activeMiniGame) return;
      const { game, isPractice, tileEventConfig } = activeMiniGame;
      const curr = miniGamesProgressRef.current;

      const nextUnlocked =
        !isPractice && !tileEventConfig && !curr.unlockedIds.includes(game.id)
          ? [...curr.unlockedIds, game.id]
          : curr.unlockedIds;
      const prevBest = curr.bestScores[game.id] ?? 0;
      const prevWins = curr.completedCounts[game.id] ?? 0;

      const updated: MysteryMiniGamesProgress = {
        unlockedIds: nextUnlocked,
        bestScores: {
          ...curr.bestScores,
          [game.id]: Math.max(prevBest, achievedScore),
        },
        completedCounts: won
          ? {
              ...curr.completedCounts,
              [game.id]: prevWins + 1,
            }
          : curr.completedCounts,
        totalWins: won ? curr.totalWins + 1 : curr.totalWins,
      };

      miniGamesProgressRef.current = updated;
      setMiniGamesProgress(updated);
      saveMiniGamesProgress(updated);

      if (tileEventConfig) {
        tileMiniGameResultRef.current = {
          won,
          extraCoins: extraBonus?.extraCoins ?? 0,
        };
        if (won) {
          engineRef.current?.playMiniGameSuccessBurst(game.accentHex);
          soundEngine.playChestReward();
          soundEngine.playVictory();
        } else {
          soundEngine.playMiniGameFail();
        }
        return;
      }

      if (won) {
        const rewardCoins =
          (isPractice ? 35 : game.rewardCoins) + (extraBonus?.extraCoins ?? 0);
        const rewardPowerUp = isPractice
          ? extraBonus?.extraPowerUp
          : game.rewardPowerUp;
        grantDailyRewardBundle(
          rewardCoins,
          rewardPowerUp,
          false,
          `${game.title} Bonus`
        );
        if (!isPractice && extraBonus?.extraPowerUp && extraBonus.extraPowerUp !== game.rewardPowerUp) {
          grantDailyRewardBundle(0, extraBonus.extraPowerUp, false, 'Plinko Slot Bonus');
        }
        engineRef.current?.playMiniGameSuccessBurst(game.accentHex);
        soundEngine.playChestReward();
        soundEngine.playApplauseCheer();
        soundEngine.playFireworkBurst();
        triggerFireworksOverlay(4200);
        soundEngine.speakBanter(MINIGAME_WIN_BANTER);
      } else {
        soundEngine.playMiniGameFail();
        soundEngine.playComedyLaugh();
        soundEngine.speakBanter(MINIGAME_FAIL_BANTER);
      }
    },
    [activeMiniGame, grantDailyRewardBundle, triggerFireworksOverlay]
  );

  const startFreshMatch = useCallback(
    (targetLevel: number, targetMode: GameMode, rival: RivalProfile) => {
      matchIdRef.current += 1;
      pausedRef.current = false;
      missionsAutoPausedRef.current = false;
      soundSettingsAutoPausedRef.current = false;
      soundEngine.setPaused(false);
      soundEngine.stopSpeech();
      tileChallengeResolverRef.current?.(null);
      tileChallengeResolverRef.current = null;
      tileMiniGameResolverRef.current?.(null);
      tileMiniGameResolverRef.current = null;
      tileMiniGameResultRef.current = null;
      setActiveTileChallenge(null);
      setMissionsOpen(false);
      setChestsOpen(false);
      setSpinOpen(false);
      setLoginRewardsOpen(false);
      setMiniGamesOpen(false);
      setSoundSettingsOpen(false);
      setActiveMiniGame(null);
      setLastOpenedChest(null);
      setIsPaused(false);
      setShowCoinRain(false);
      clearFireworksOverlay();
      engineRef.current?.setPaused(false);
      // Invalidate old 3D movement before the next level's board is created.
      engineRef.current?.resetTokenPositions();
      engineRef.current?.resetBoardViewForMatch();
      flushPauseWaiters();
      const matchSeed = Math.floor(Math.random() * 100000) + 1;
      const newTiles = generateBoardTiles(targetLevel, matchSeed);
      hiddenSurpriseTilesRef.current = generateDynamicSurpriseNumbers(
        newTiles,
        targetLevel,
        matchSeed
      );
      const newTheme = getThemeForLevel(targetLevel);
      const targetGroup = getLevelGroupTwist(targetLevel);
      const targetSpecial = getSpecialTwistForLevel(targetLevel);
      const basePowerUps = getInitialPowerUpsForLevel(targetLevel);
      const carried = bonusPowerUpsRef.current;
      const freshPowerUps: PowerUpsState = {
        ...basePowerUps,
        shieldCount: basePowerUps.shieldCount + carried.shield,
        turboCount: basePowerUps.turboCount + carried.turbo,
        luckyCount: basePowerUps.luckyCount + carried.lucky,
        freezeCount: basePowerUps.freezeCount + carried.freeze,
      };
      if (
        carried.shield > 0 ||
        carried.turbo > 0 ||
        carried.lucky > 0 ||
        carried.freeze > 0
      ) {
        const emptyPool = { shield: 0, turbo: 0, lucky: 0, freeze: 0 };
        bonusPowerUpsRef.current = emptyPool;
        setBonusPowerUps(emptyPool);
      }
      const turnLimit = getTurnLimitForLevel(targetLevel);

      soundEngine.setLevelAudio(targetLevel, newTheme.sceneryStyle);
      soundEngine.setBgmMood(targetSpecial?.isBoss ? 'boss' : 'adventure');

      setTiles(newTiles);
      tilesRef.current = newTiles;
      setLevel(targetLevel);
      levelRef.current = targetLevel;
      setMode(targetMode);
      modeRef.current = targetMode;
      setRivalProfile(rival);
      rivalNameRef.current = rival.name;

      playerTileRef.current = 1;
      rivalTileRef.current = 1;
      turnsRemainingRef.current = turnLimit;
      matchPointsRef.current = 0;
      turnsRef.current = 0;
      starsRef.current = 0;
      trapsBlockedRef.current = 0;
      tileStreakRef.current = 0;
      engineRef.current?.setComboStreak(0);
      finalStretchAnnouncedRef.current = false;
      bossTwistTriggeredRef.current = false;
      bossHealthRef.current = 100;
      playerHealthRef.current = 100;
      bossLivesRef.current = 3;
      playerLivesRef.current = 3;
      bossStrikeUsedRef.current = false;
      playerLastRollRef.current = null;
      setBossHealth(100);
      setPlayerHealth(100);
      setBossLives(3);
      setPlayerLives(3);
      setBossStrikeUsed(false);
      curiosityCooldownRef.current = 0;
      rivalFrozenRef.current = false;
      playerMudRef.current = false;
      rivalMudRef.current = false;
      pendingSixesRef.current = [];
      powerUpsRef.current = freshPowerUps;
      isBusyRef.current = false;
      turnRef.current = 'player';

      setPlayerTile(1);
      setRivalTile(1);
      setTurnsRemaining(turnLimit);
      setTurn('player');
      setIsBusy(false);
      setLastRoll(null);
      setPendingSixes([]);
      setRivalFrozen(false);
      setPlayerMudSlowed(false);
      setRivalMudSlowed(false);
      setCrashActor(null);
      setDramaticEvent(null);
      setPowerUps(freshPowerUps);
      setMatchResult(null);
      setStatusBanner(
        targetSpecial?.isBoss
          ? `BOSS LV ${targetLevel} · ${targetSpecial.title} · ${turnLimit} Turns!`
          : targetSpecial
          ? `LV ${targetLevel} · ${targetSpecial.title} · ${turnLimit} Turns!`
          : `Lv ${targetLevel} · ${targetGroup.title} (${newTheme.difficulty}) · ${turnLimit} Turns!`
      );

      engineRef.current?.loadLevel(newTiles, newTheme);
      // loadLevel rebuilds the 100 tiles; force both GLB tokens onto that new board.
      engineRef.current?.resetTokenPositions();
      playerTileRef.current = 1;
      rivalTileRef.current = 1;
      setPlayerTile(1);
      setRivalTile(1);
      if (targetSpecial?.isBoss) {
        soundEngine.playBossIntro();
        soundEngine.speakCallout(
          'Boss Showdown! Let us win this together!',
          'महाबली मुकाबला! चलो मिलकर जीतते हैं!'
        );
        void engineRef.current?.playBossIntroZoom();
      } else if (targetSpecial) {
        soundEngine.playJumanjiDrum();
        soundEngine.speakCallout(
          `Yay! ${targetSpecial.title}!`,
          'अरे वाह! विशेष रोमांचक राउंड शुरू!'
        );
      }

      const shouldShowGroupBanner =
        targetSpecial !== null ||
        (targetLevel - 1) % 20 === 0 ||
        lastAnnouncedGroupRef.current !== targetGroup.groupIndex;
      lastAnnouncedGroupRef.current = targetGroup.groupIndex;
      setShowLevelTwist(shouldShowGroupBanner);
    },
    [flushPauseWaiters]
  );

  const launchLevelWithMode = useCallback(
    (targetLevel: number, targetMode: GameMode) => {
      soundEngine.unlock();
      // Immediately clear visible and ref-backed turn state before any menu,
      // matchmaking delay, or previous animation can paint the next level.
      playerTileRef.current = 1;
      rivalTileRef.current = 1;
      setPlayerTile(1);
      setRivalTile(1);
      turnRef.current = 'player';
      setTurn('player');
      isBusyRef.current = false;
      setIsBusy(false);
      setLastRoll(null);
      pendingSixesRef.current = [];
      setPendingSixes([]);
      setBossHealth(100);
      setPlayerHealth(100);
      setBossLives(3);
      setPlayerLives(3);
      setBossStrikeUsed(false);
      bossHealthRef.current = 100;
      playerHealthRef.current = 100;
      bossLivesRef.current = 3;
      playerLivesRef.current = 3;
      bossStrikeUsedRef.current = false;
      const targetSpecial = getSpecialTwistForLevel(targetLevel);
      if (targetMode === 'ai') {
        setFoundRival(null);
        setPhase('playing');
        startFreshMatch(
          targetLevel,
          'ai',
          targetSpecial?.isBoss
            ? {
                name: targetSpecial.bossRivalName ?? 'Boss Rival',
                title: 'Arena Boss',
                region: 'Boss Sanctum',
                rating: 2050,
              }
            : {
                name: 'Rival AI',
                title: 'Smart Bot',
                region: 'Local Arena',
                rating: 1650,
              }
        );
      } else {
        matchIdRef.current += 1;
        setMode('online');
        modeRef.current = 'online';
        setLevel(targetLevel);
        levelRef.current = targetLevel;
        setFoundRival(null);
        setMatchResult(null);
        setShowLevelTwist(false);
        setPhase('matchmaking');

        const activeMatchToken = matchIdRef.current;
        const basePicked =
          ONLINE_RIVALS[Math.floor(Math.random() * ONLINE_RIVALS.length)];
        const picked = targetSpecial?.isBoss
          ? {
              ...basePicked,
              name: `${basePicked.name} (Boss)`,
              title: targetSpecial.title,
            }
          : basePicked;

        window.setTimeout(() => {
          if (matchIdRef.current !== activeMatchToken) return;
          setFoundRival(picked);
          soundEngine.playPowerUp();
          window.setTimeout(() => {
            if (matchIdRef.current !== activeMatchToken) return;
            setFoundRival(null);
            setPhase('playing');
            startFreshMatch(targetLevel, 'online', picked);
          }, 800);
        }, 1250);
      }
    },
    [startFreshMatch]
  );

  const handleInstantRematch = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setFoundRival(null);
    setPhase('playing');
    startFreshMatch(levelRef.current, modeRef.current, rivalProfileRef.current);
  }, [startFreshMatch]);

  const finishMatch = useCallback(
    (winner: TurnOwner, lossReason?: 'rival_finished' | 'out_of_turns') => {
      const isWin = winner === 'player';
      const currentTheme = getThemeForLevel(levelRef.current);
      const special = getSpecialTwistForLevel(levelRef.current);
      const isBossLevel = Boolean(special?.isBoss);
      const bossCoinBonus = isWin && isBossLevel ? (special?.bossCoinBonus ?? 180) : 0;

      const nextStreak = isWin ? winStreakRef.current + 1 : 0;
      const nextBestStreak = Math.max(bestStreakRef.current, nextStreak);
      winStreakRef.current = nextStreak;
      bestStreakRef.current = nextBestStreak;
      setWinStreak(nextStreak);
      setBestStreak(nextBestStreak);

      const streakBonusCoins =
        isWin && nextStreak >= 2 ? Math.min(120, 20 * (nextStreak - 1)) : 0;

      const clearBonus = isWin ? 200 + levelRef.current * 45 + (isBossLevel ? 250 : 0) : 35;
      const earnedScore = matchPointsRef.current + clearBonus;
      const newTotalScore = scoreRef.current + earnedScore;

      const earnedCoins =
        (isWin
          ? 70 + Math.min(80, levelRef.current * 5) + starsRef.current * 15
          : 20 + starsRef.current * 5) +
        bossCoinBonus +
        streakBonusCoins;
      const newCoins = coinsRef.current + earnedCoins;

      scoreRef.current = newTotalScore;
      coinsRef.current = newCoins;
      setScore(newTotalScore);
      setCoins(newCoins);

      if (isWin && levelRef.current >= maxUnlockedRef.current) {
        const nextUnlock = Math.min(100, levelRef.current + 1);
        maxUnlockedRef.current = nextUnlock;
        setMaxUnlockedLevel(nextUnlock);
      }

      // Unlock a Mystery Chest & Milestone Mini-Game every 5th level
      if (isWin) {
        if (isMiniGameMilestoneLevel(levelRef.current)) {
          const milestoneGame = getMiniGameForMilestoneLevel(levelRef.current);
          const currProg = miniGamesProgressRef.current;
          if (!currProg.unlockedIds.includes(milestoneGame.id)) {
            const nextProg: MysteryMiniGamesProgress = {
              ...currProg,
              unlockedIds: [...currProg.unlockedIds, milestoneGame.id],
            };
            miniGamesProgressRef.current = nextProg;
            setMiniGamesProgress(nextProg);
            saveMiniGamesProgress(nextProg);
          }
        }

        let chestReason: string | null = null;
        if (isBossLevel) {
          chestReason = `Boss Level ${levelRef.current} Victory!`;
        } else if (nextStreak >= 2 && nextStreak % 2 === 0) {
          chestReason = `${nextStreak}-Win Streak Milestone!`;
        } else if (levelRef.current >= 5 && levelRef.current % 5 === 0) {
          chestReason = `Level ${levelRef.current} Milestone!`;
        }

        if (chestReason) {
          const newChest: MysteryChestEntry = {
            id: `chest_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            reason: chestReason,
            unlockedAt: getLocalDateKey(),
            opened: false,
          };
          const unopened = mysteryChestsRef.current.filter((c) => !c.opened);
          const openedHistory = mysteryChestsRef.current
            .filter((c) => c.opened)
            .slice(0, 6);
          const nextChests = [newChest, ...unopened, ...openedHistory];
          mysteryChestsRef.current = nextChests;
          setMysteryChests(nextChests);
        }
      }

      soundEngine.setBgmMood('adventure');
      setShowCoinRain(false);
      clearFireworksOverlay();
      setDramaticEvent(null);
      setStatusBanner(isWin ? 'Victory! Tile 100 Champion!' : 'Match Complete!');

      if (isWin) {
        soundEngine.playVictory();
        recordMissionProgress('complete_level', 1);
        if (nextStreak >= 2) {
          soundEngine.playBonusSix();
        }
      } else {
        soundEngine.playDefeat();
        // A separate loss camera language: isolate the rival's finish, then
        // pull back to the full arena before the result panel takes over.
        void engineRef.current?.playDefeatZoom('rival');
      }
      if (isWin || isBossLevel) {
        recordMissionProgress('boss_or_challenge', 1);
      }

      isBusyRef.current = false;
      setIsBusy(false);
      setPhase('finished');
      setMatchResult({
        winner,
        lossReason,
        level: levelRef.current,
        difficulty: currentTheme.difficulty,
        mode: modeRef.current,
        rivalName: rivalNameRef.current,
        playerTile: playerTileRef.current,
        rivalTile: rivalTileRef.current,
        pointsEarned: earnedScore,
        coinsEarned: earnedCoins,
        totalScore: newTotalScore,
        turnsTaken: turnsRef.current,
        starsCollected: starsRef.current,
        trapsBlocked: trapsBlockedRef.current,
        isBossLevel,
        bossCoinBonus,
        streakBonusCoins,
        bestStreak: nextBestStreak,
      });
    },
    [recordMissionProgress]
  );

  const handleBossStrike = useCallback(async () => {
    if (levelRef.current % 20 !== 0 || phaseRef.current !== 'playing' ||
      turnRef.current !== 'player' || isBusyRef.current || pausedRef.current ||
      bossStrikeUsedRef.current || bossLivesRef.current <= 0) return;
    const engine = engineRef.current;
    if (!engine) return;
    bossStrikeUsedRef.current = true;
    setBossStrikeUsed(true);
    isBusyRef.current = true;
    setIsBusy(true);
    const currentMatchId = matchIdRef.current;
    const heroRoll = playerLastRollRef.current ?? 2;
    const damage = heroRoll === 6 ? 34 : 20 + heroRoll * 2;
    const nextBossHealth = Math.max(0, bossHealthRef.current - damage);
    bossHealthRef.current = nextBossHealth;
    setBossHealth(nextBossHealth);
    soundEngine.playBossTwist();
    engine.playBossCombatImpact(levelRef.current, 0xfbbf24, damage >= 30 ? 2 : 1);
    await engine.playBossPhaseAttack(levelRef.current, 4 - bossLivesRef.current);
    const phaseBroken = nextBossHealth <= 0;
    const nextBossLives = phaseBroken ? Math.max(0, bossLivesRef.current - 1) : bossLivesRef.current;
    if (phaseBroken) {
      bossLivesRef.current = nextBossLives;
      setBossLives(nextBossLives);
      if (nextBossLives > 0) { bossHealthRef.current = 100; setBossHealth(100); }
    }
    const finalBossDefeat = phaseBroken && nextBossLives === 0;
    const strikeText = finalBossDefeat
      ? `All 3 Boss phases defeated! Now finish the 1–100 race to claim victory!`
      : phaseBroken
        ? `Boss phase broken! ${nextBossLives} Boss chances remain. Keep racing to Tile 100!`
        : `Direct hit! ${damage} damage dealt to ${rivalNameRef.current}.`;
    setStatusBanner(strikeText);
    setDramaticEvent({kind:finalBossDefeat?'victory':'boss_twist',
      title:finalBossDefeat?'BOSS ALL PHASES DEFEATED!':phaseBroken?'BOSS PHASE BROKEN!':'HERO STRIKE!',
      reason:`${rivalNameRef.current} · ${damage} damage`,detail:strikeText});
    await delay(1050);
    if (matchIdRef.current !== currentMatchId || phaseRef.current !== 'playing') return;
    setDramaticEvent(null);
    setStatusBanner(finalBossDefeat
      ? 'Boss defeated! Complete the full board journey to Tile 100 for victory.'
      : phaseBroken
        ? `Boss phase ${4-nextBossLives}/3 cleared · ${nextBossLives} chances remain · Race to Tile 100!`
        : `Boss HP ${nextBossHealth}/100 · Roll to advance or strike on your next turn.`);
    isBusyRef.current = false; setIsBusy(false);
  }, [finishMatch]);
  const resolveMovementAndTile = useCallback(
    async (owner: TurnOwner, rawSteps: number, rollSummary: string) => {
      const currentMatchId = matchIdRef.current;
      const engine = engineRef.current;
      if (!engine) {
        turnRef.current = 'player';
        setTurn('player');
        isBusyRef.current = false;
        setIsBusy(false);
        setStatusBanner('Arena is reinitializing — roll again in a moment.');
        return;
      }

      const actorName = owner === 'player' ? 'You' : rivalNameRef.current;
      let steps = rawSteps;

      if (owner === 'player' && playerMudRef.current) {
        steps = Math.max(1, steps - 2);
        playerMudRef.current = false;
        setPlayerMudSlowed(false);
        engine.setMudActive('player', false);
        setStatusBanner(`Mud Slow reduced move to ${steps} steps!`);
      } else if (owner === 'rival' && rivalMudRef.current) {
        steps = Math.max(1, steps - 2);
        rivalMudRef.current = false;
        setRivalMudSlowed(false);
        engine.setMudActive('rival', false);
        setStatusBanner(`${actorName} slowed by Mud (-2) → ${steps} steps!`);
      } else {
        setStatusBanner(rollSummary);
      }

      if (owner === 'player') {
        if (powerUpsRef.current.turboArmed) {
          steps += 2;
          const nextPU = {
            ...powerUpsRef.current,
            turboArmed: false,
            turboCount: Math.max(0, powerUpsRef.current.turboCount - 1),
          };
          powerUpsRef.current = nextPU;
          setPowerUps(nextPU);
          setStatusBanner(`Turbo +2! Moving ${steps} steps!`);
        }
        if (powerUpsRef.current.luckyArmed) {
          steps += 1;
          const nextPU = {
            ...powerUpsRef.current,
            luckyArmed: false,
            luckyCount: Math.max(0, powerUpsRef.current.luckyCount - 1),
          };
          powerUpsRef.current = nextPU;
          setPowerUps(nextPU);
        }
      }

      const startTile =
        owner === 'player' ? playerTileRef.current : rivalTileRef.current;

      // Exact Roll to 100 Rule (no overshoot allowed)
      if (startTile + steps > TOTAL_TILES) {
        const needed = TOTAL_TILES - startTile;
        soundEngine.playMudSlow();
        soundEngine.playComedyLaugh();
        soundEngine.speakBanter(NEAR_MISS_BANTER);
        setStatusBanner(
          `Need exact ${needed} to hit 100! ${actorName} rolled ${steps} — stayed on ${startTile}.`
        );

        if (owner === 'player') {
          turnsRef.current += 1;
          turnsRemainingRef.current = Math.max(0, turnsRemainingRef.current - 1);
          setTurnsRemaining(turnsRemainingRef.current);
        }

        await delay(750);
        if (!(await waitForTurnSync(currentMatchId, 3800))) return;

        if (owner === 'player' && turnsRemainingRef.current <= 0) {
          finishMatch('rival', 'out_of_turns');
          return;
        }

        if (owner === 'player') {
          if (rivalFrozenRef.current) {
            rivalFrozenRef.current = false;
            setRivalFrozen(false);
            engine.setFreezeActive(false);
            soundEngine.playFreeze();
            setStatusBanner(`${rivalNameRef.current} is Frozen! Roll again!`);
            turnRef.current = 'player';
            setTurn('player');
            isBusyRef.current = false;
            setIsBusy(false);
            return;
          }
          await runRivalTurn();
        } else {
          turnRef.current = 'player';
          setTurn('player');
          isBusyRef.current = false;
          setIsBusy(false);
          setStatusBanner('Your turn! Roll the dice or arm a power-up.');
        }
        return;
      }

      const targetTile = startTile + steps;
      const ringColor = owner === 'player' ? 0x22d3ee : 0xf97316;

      let curr = startTile;
      for (let step = 0; curr < targetTile; step++) {
        if (!(await waitWhilePaused(currentMatchId))) return;
        curr++;
        if (owner === 'player') {
          playerTileRef.current = curr;
          setPlayerTile(curr);
        } else {
          rivalTileRef.current = curr;
          setRivalTile(curr);
        }
        soundEngine.playHop(step);
        await engine.animateTokenStep(owner, curr, ringColor, 370);
        if (!(await waitWhilePaused(currentMatchId))) return;
      }

      if (owner === 'player') {
        turnsRef.current += 1;
        turnsRemainingRef.current = Math.max(0, turnsRemainingRef.current - 1);
        setTurnsRemaining(turnsRemainingRef.current);

        matchPointsRef.current += steps * 5;
        scoreRef.current += steps * 5;
        setScore(scoreRef.current);
      }

      if (curr >= TOTAL_TILES) {
        if (owner === 'player') {
          const isBossVictory = levelRef.current % 20 === 0;
          soundEngine.setBgmMood('adventure');
          soundEngine.playVictoryCheer();
          soundEngine.playFireworkBurst();
          soundEngine.playApplauseCheer();
          soundEngine.playConfettiPop();
          soundEngine.speakBanter(isBossVictory ? BOSS_VICTORY_BANTER : VICTORY_BANTER);
          setShowCoinRain(true);
          triggerFireworksOverlay(3600);
          setStatusBanner(
            isBossVictory
              ? 'BOSS VICTORY! Coin Rain Celebration!'
              : 'TILE 100! Victory Coin Rain Celebration!'
          );
          setDramaticEvent({
            kind: 'victory',
            title: isBossVictory ? 'BOSS VICTORY COIN RAIN!' : 'VICTORY COIN RAIN!',
            reason: 'Tile 100 Champion',
            detail: 'Woohoo! Gold coins are raining across the arena!',
          });
          await engine.playVictoryZoom('player');
          if (!(await waitWhilePaused(currentMatchId))) return;
          setShowCoinRain(false);
          clearFireworksOverlay();
          setDramaticEvent(null);
        } else {
          soundEngine.playDefeat();
          soundEngine.speakBanter(DEFEAT_BANTER);
          setStatusBanner(`${actorName} reached Tile 100!`);
          await engine.focusOnTileForEvent('rival', TOTAL_TILES, 0xf43f5e, 1400, false);
          if (!(await waitForTurnSync(currentMatchId, 3800))) return;
        }
        finishMatch(owner, owner === 'rival' ? 'rival_finished' : undefined);
        return;
      }

      const special = getSpecialTwistForLevel(levelRef.current);
      const isHazardRush = levelRef.current >= 21 && levelRef.current <= 40;
      const isRivalStreaks = levelRef.current >= 61 && levelRef.current <= 80;
      const isStampedeEvent = special?.kind === 'stampede';
      const isCoinRushEvent = special?.kind === 'coin_rush';

      // Single-hop safety guard so Mud Emerge / Wind Gust / Portal Exit destination chaining never loops or stalls
      const MAX_CHAIN_DEPTH = 1;
      const visitedChainTiles = new Set<number>();
      let chainDepth = 0;
      let chainSourceLabel: string | null = null;

      const formatChainTileLabel = (tType: TileType): string => {
        switch (tType) {
          case 'riddle':
            return 'Brain Teaser';
          case 'puzzle':
            return 'Timed Puzzle';
          case 'minigame':
            return 'Arcade Mini-Game';
          case 'risk':
            return 'Risk Dare';
          case 'clash':
            return 'Rival Clash';
          case 'lion':
            return 'Lion Ambush';
          case 'cobra':
            return 'King Cobra Ambush';
          case 'mud':
            return 'Mud Sink';
          case 'portal':
            return 'Warp Portal';
          case 'gotostart':
            return 'Go To Start';
          case 'chest':
            return 'Mystery Chest';
          case 'wind':
            return 'Wind Gust';
          case 'boost':
            return 'Kangaroo Boost';
          case 'trap':
            return 'Red Trap';
          case 'star':
            return 'Gold Star';
          default:
            return 'Hidden Surprise';
        }
      };

      const shouldChainDestination = (destNum: number): boolean => {
        if (destNum >= TOTAL_TILES || chainDepth >= MAX_CHAIN_DEPTH || visitedChainTiles.has(destNum)) {
          return false;
        }
        const destTile = tilesRef.current[destNum - 1];
        if (!destTile) return false;
        if (destTile.type !== 'normal' && destTile.type !== 'start' && destTile.type !== 'finish') {
          return true;
        }
        return destTile.type === 'normal' && hiddenSurpriseTilesRef.current.has(destNum);
      };

      while (curr < TOTAL_TILES) {
        const landed = tilesRef.current[curr - 1];
        if (!landed) break;
        visitedChainTiles.add(curr);

        if (
          landed.type === 'riddle' ||
          landed.type === 'puzzle' ||
          landed.type === 'risk' ||
          landed.type === 'clash'
        ) {
          const eventKind: TileChallengeKind = landed.type;
          if (owner === 'player') {
            const challenge = createChallengeForTile(
              eventKind,
              curr,
              levelRef.current,
              rivalNameRef.current
            );
            soundEngine.speakBanter(
              eventKind === 'clash'
                ? CLASH_START_BANTER
                : eventKind === 'riddle'
                ? RIDDLE_START_BANTER
                : eventKind === 'puzzle'
                ? PUZZLE_START_BANTER
                : RISK_START_BANTER
            );
            setStatusBanner(
              `${chainSourceLabel ? `${chainSourceLabel} → ` : ''}${
                eventKind === 'clash'
                  ? `Tile ${curr}: Rival Clash & Twist vs ${rivalNameRef.current}!`
                  : eventKind === 'riddle'
                  ? `Tile ${curr}: Quick Brain & Visual Challenge!`
                  : eventKind === 'puzzle'
                  ? `Tile ${curr}: Quick Timed Puzzle!`
                  : `Tile ${curr}: Risk or Reward!`
              }`
            );
            await engine.focusOnTileForEvent('player', curr, 0x38bdf8, 420, true);
            if (!(await waitWhilePaused(currentMatchId))) return;

            const resolution = await new Promise<TileChallengeResolution | null>(
              (resolve) => {
                tileChallengeResolverRef.current = resolve;
                setActiveTileChallenge(challenge);
              }
            );
            setActiveTileChallenge(null);
            tileChallengeResolverRef.current = null;
            if (!resolution || matchIdRef.current !== currentMatchId) return;
            if (!(await waitWhilePaused(currentMatchId))) return;
            soundEngine.stopSpeech();

            let stepsDelta = resolution.stepsDelta;
            let coinsDelta = resolution.coinsDelta;
            let rivalDelta = resolution.rivalDelta ?? 0;
            let won = resolution.won;

            if (
              !won &&
              (eventKind === 'risk' || eventKind === 'clash') &&
              powerUpsRef.current.shieldArmed
            ) {
              soundEngine.playShieldBlock();
              soundEngine.playApplauseCheer();
              soundEngine.speakBanter(SHIELD_BANTER);
              const nextPU = {
                ...powerUpsRef.current,
                shieldArmed: false,
                shieldCount: Math.max(0, powerUpsRef.current.shieldCount - 1),
              };
              powerUpsRef.current = nextPU;
              setPowerUps(nextPU);
              engine.setShieldActive(false);
              trapsBlockedRef.current += 1;
              stepsDelta = 0;
              coinsDelta = 15;
              rivalDelta = 0;
              won = true;
            }

            const dest = Math.max(1, Math.min(TOTAL_TILES, curr + stepsDelta));
            const rivalFrom = rivalTileRef.current;
            const rivalTo =
              rivalDelta !== 0
                ? Math.max(1, Math.min(99, rivalFrom + rivalDelta))
                : rivalFrom;

            if (coinsDelta !== 0) awardBonusCoins(coinsDelta);
            if (won && (stepsDelta > 0 || rivalDelta < 0)) {
              recordMissionProgress('climb_or_boost', 1);
              matchPointsRef.current += eventKind === 'clash' ? 45 : 35;
              scoreRef.current += eventKind === 'clash' ? 45 : 35;
              setScore(scoreRef.current);
              if (eventKind === 'clash') {
                soundEngine.playFireworkBurst();
                soundEngine.playApplauseCheer();
                triggerFireworksOverlay(3500);
              } else {
                soundEngine.playApplauseCheer();
              }
              soundEngine.speakBanter(
                eventKind === 'clash' ? PLAYER_CLASH_STEAL_BANTER : PLAYER_WIN_BANTER
              );
            } else if (!won) {
              tileStreakRef.current = 0;
              engine.setComboStreak(0);
              soundEngine.playComedyLaugh();
              soundEngine.speakBanter(PLAYER_HIT_BANTER);
            }

            const titleMap: Record<TileChallengeKind, string> = {
              riddle: won ? 'CHALLENGE SOLVED!' : 'CHALLENGE MISSED!',
              puzzle: won ? 'PUZZLE CLEARED!' : 'PUZZLE MISSED!',
              risk: won ? 'RISK REWARDED!' : 'RISK BACKFIRED!',
              clash: won ? 'RIVAL CLASH WON!' : 'RIVAL COUNTERED!',
            };

            setStatusBanner(resolution.summary);
            setDramaticEvent({
              kind: eventKind,
              title: titleMap[eventKind],
              reason: chainSourceLabel
                ? `${chainSourceLabel} → Tile ${curr}`
                : eventKind === 'clash'
                ? `Tile ${curr} vs ${rivalNameRef.current}`
                : `Tile ${curr} Trial`,
              detail: `${actorName}: Tile ${curr} → Tile ${dest}${
                rivalTo !== rivalFrom
                  ? ` · ${rivalNameRef.current}: ${rivalFrom} → ${rivalTo}`
                  : ''
              }${coinsDelta > 0 ? ` (+${coinsDelta} Coins)` : coinsDelta < 0 ? ` (${coinsDelta} Coins)` : ''}`,
            });

            if (rivalTo !== rivalFrom) {
              rivalTileRef.current = rivalTo;
              setRivalTile(rivalTo);
            }

            if (eventKind === 'clash') {
              await engine.playRivalClashEffect(
                'player',
                curr,
                dest,
                'rival',
                rivalFrom,
                rivalTo,
                won
              );
              if (!(await waitWhilePaused(currentMatchId))) return;
              curr = dest;
              playerTileRef.current = curr;
              setPlayerTile(curr);
            } else if (dest !== curr) {
              await engine.playTileChallengeOutcomeEffect(
                'player',
                curr,
                dest,
                won
              );
              if (!(await waitWhilePaused(currentMatchId))) return;
              curr = dest;
              playerTileRef.current = curr;
              setPlayerTile(curr);
            } else {
              await delay(650);
              engine.clearCameraFocus();
              if (!(await waitWhilePaused(currentMatchId))) return;
            }
            setDramaticEvent(null);
          } else {
            // Rival AI smooth deterministic resolution without blocking player UI
            const winProb =
              levelRef.current >= 80 ? 0.68 : levelRef.current >= 40 ? 0.6 : 0.52;
            const rivalWon = Math.random() < winProb;

            if (eventKind === 'clash') {
              const playerShielded = rivalWon && powerUpsRef.current.shieldArmed;
              if (playerShielded) {
                soundEngine.playShieldBlock();
                soundEngine.playApplauseCheer();
                soundEngine.speakBanter(SHIELD_BANTER);
                const nextPU = {
                  ...powerUpsRef.current,
                  shieldArmed: false,
                  shieldCount: Math.max(0, powerUpsRef.current.shieldCount - 1),
                };
                powerUpsRef.current = nextPU;
                setPowerUps(nextPU);
                engine.setShieldActive(false);
                trapsBlockedRef.current += 1;
              } else {
                soundEngine.playRivalClashSfx(!rivalWon);
                if (!rivalWon) {
                  soundEngine.playComedyLaugh();
                }
              }

              const rivalDest = rivalWon
                ? Math.min(99, curr + 3)
                : Math.max(1, curr - 3);
              const pFrom = playerTileRef.current;
              const pDest =
                rivalWon && !playerShielded
                  ? Math.max(1, pFrom - 2)
                  : !rivalWon
                  ? Math.min(99, pFrom + 2)
                  : pFrom;

              if (rivalWon && !playerShielded) {
                soundEngine.speakBanter(RIVAL_SURGE_BANTER);
              } else if (!rivalWon) {
                soundEngine.speakBanter(RIVAL_TRAPPED_BANTER);
              }

              setStatusBanner(
                playerShielded
                  ? `Shield blocked ${actorName}'s Clash Ambush!`
                  : rivalWon
                  ? `${actorName} won a Rival Clash! ${curr} → ${rivalDest} (You ${pFrom} → ${pDest})`
                  : `${actorName} fumbled the Clash! Back to ${rivalDest} & You hopped +2!`
              );
              setDramaticEvent({
                kind: 'clash',
                title: playerShielded
                  ? 'SHIELD BLOCKED CLASH!'
                  : rivalWon
                  ? 'RIVAL CLASH SURGE!'
                  : 'RIVAL CLASH BACKFIRED!',
                reason: chainSourceLabel ? `${chainSourceLabel} → Tile ${curr}` : `Tile ${curr} Duel`,
                detail: `${actorName}: ${curr} → ${rivalDest}${
                  pDest !== pFrom ? ` · You: ${pFrom} → ${pDest}` : ''
                }`,
              });
              if (pDest !== pFrom) {
                playerTileRef.current = pDest;
                setPlayerTile(pDest);
              }
              await engine.playRivalClashEffect(
                'rival',
                curr,
                rivalDest,
                'player',
                pFrom,
                pDest,
                rivalWon && !playerShielded
              );
              if (!(await waitWhilePaused(currentMatchId))) return;
              curr = rivalDest;
              rivalTileRef.current = curr;
              setRivalTile(curr);
              setDramaticEvent(null);
            } else {
              const delta = rivalWon ? 4 : -3;
              const dest = Math.max(1, Math.min(TOTAL_TILES, curr + delta));
              if (rivalWon) {
                soundEngine.playEventAdvance();
                soundEngine.speakBanter(RIVAL_SURGE_BANTER);
              } else {
                soundEngine.playEventSetback();
                soundEngine.playComedyLaugh();
                soundEngine.speakBanter(RIVAL_TRAPPED_BANTER);
              }
              const label =
                eventKind === 'riddle'
                  ? 'Challenge'
                  : eventKind === 'puzzle'
                  ? 'Puzzle'
                  : 'Risk Dare';
              setStatusBanner(
                rivalWon
                  ? `${actorName} cleared the ${label}! +4 → Tile ${dest}`
                  : `${actorName} fumbled the ${label}! -3 → Tile ${dest}`
              );
              setDramaticEvent({
                kind: eventKind,
                title: rivalWon
                  ? `RIVAL CLEARED ${label.toUpperCase()}!`
                  : `RIVAL FUMBLED ${label.toUpperCase()}!`,
                reason: chainSourceLabel ? `${chainSourceLabel} → Tile ${curr}` : `Tile ${curr} Trial`,
                detail: `${actorName}: Tile ${curr} → Tile ${dest}`,
              });
              await engine.playTileChallengeOutcomeEffect(
                'rival',
                curr,
                dest,
                rivalWon
              );
              if (!(await waitWhilePaused(currentMatchId))) return;
              curr = dest;
              rivalTileRef.current = curr;
              setRivalTile(curr);
              setDramaticEvent(null);
            }
          }
          break;
        } else if (landed.type === 'minigame') {
          const pickedMiniGame = pickRotatingMiniGame(curr + levelRef.current);
          const winSteps = levelRef.current >= 61 ? 5 : 4;
          const winCoins = levelRef.current >= 61 ? 25 : 20;
          const loseSteps = levelRef.current >= 61 ? 4 : 3;

          if (owner === 'player') {
            soundEngine.speakBanter(MINIGAME_START_BANTER);
            setStatusBanner(
              `${chainSourceLabel ? `${chainSourceLabel} → ` : ''}Tile ${curr}: ${pickedMiniGame.title} Challenge!`
            );
            await engine.focusOnTileForEvent('player', curr, pickedMiniGame.accentHex, 420, true);
            if (!(await waitWhilePaused(currentMatchId))) return;
            tileMiniGameResultRef.current = null;
            const outcome = await new Promise<{
              won: boolean;
              extraCoins: number;
            } | null>((resolve) => {
              tileMiniGameResolverRef.current = resolve;
              setActiveMiniGame({
                game: pickedMiniGame,
                milestoneLevel: null,
                nextLevelAfter: null,
                isPractice: false,
                tileEventConfig: {
                  tileNumber: curr,
                  winSteps,
                  winCoins,
                  loseSteps,
                },
              });
            });
            setActiveMiniGame(null);
            tileMiniGameResolverRef.current = null;
            if (!outcome || matchIdRef.current !== currentMatchId) return;
            if (!(await waitWhilePaused(currentMatchId))) return;
            soundEngine.stopSpeech();

            const dest = Math.max(
              1,
              Math.min(TOTAL_TILES, curr + (outcome.won ? winSteps : -loseSteps))
            );
            const totalCoins = outcome.won ? winCoins + outcome.extraCoins : 0;
            if (outcome.won) {
              recordMissionProgress('climb_or_boost', 1);
              awardBonusCoins(totalCoins);
              matchPointsRef.current += 45;
              scoreRef.current += 45;
              setScore(scoreRef.current);
              soundEngine.playEventAdvance();
              soundEngine.playApplauseCheer();
              soundEngine.playFireworkBurst();
              triggerFireworksOverlay(3500);
              soundEngine.speakBanter(MINIGAME_WIN_BANTER);
            } else {
              tileStreakRef.current = 0;
              engine.setComboStreak(0);
              soundEngine.playEventSetback();
              soundEngine.playComedyLaugh();
              soundEngine.speakBanter(MINIGAME_FAIL_BANTER);
            }
            setStatusBanner(
              outcome.won
                ? `${pickedMiniGame.title} Won! +${winSteps} → Tile ${dest} (+${totalCoins} Coins)`
                : `${pickedMiniGame.title} Missed! -${loseSteps} → Tile ${dest}`
            );
            setDramaticEvent({
              kind: 'minigame',
              title: outcome.won ? 'ARCADE TILE VICTORY!' : 'ARCADE TILE SETBACK!',
              reason: chainSourceLabel ? `${chainSourceLabel} → ${pickedMiniGame.title}` : pickedMiniGame.title,
              detail: `You: Tile ${curr} → Tile ${dest}${
                totalCoins > 0 ? ` (+${totalCoins} Coins)` : ''
              }`,
            });
            await engine.playTileChallengeOutcomeEffect(
              'player',
              curr,
              dest,
              outcome.won
            );
            if (!(await waitWhilePaused(currentMatchId))) return;
            curr = dest;
            playerTileRef.current = curr;
            setPlayerTile(curr);
            setDramaticEvent(null);
          } else {
            const rivalWon =
              Math.random() < (levelRef.current >= 61 ? 0.66 : 0.54);
            const dest = Math.max(
              1,
              Math.min(TOTAL_TILES, curr + (rivalWon ? 4 : -3))
            );
            if (rivalWon) {
              soundEngine.playEventAdvance();
              soundEngine.speakBanter(RIVAL_SURGE_BANTER);
            } else {
              soundEngine.playEventSetback();
              soundEngine.playComedyLaugh();
              soundEngine.speakBanter(RIVAL_TRAPPED_BANTER);
            }
            setStatusBanner(
              rivalWon
                ? `${actorName} aced ${pickedMiniGame.title}! +4 → Tile ${dest}`
                : `${actorName} lost ${pickedMiniGame.title}! -3 → Tile ${dest}`
            );
            setDramaticEvent({
              kind: 'minigame',
              title: rivalWon ? 'RIVAL ARCADE WIN!' : 'RIVAL ARCADE SLIP!',
              reason: chainSourceLabel ? `${chainSourceLabel} → ${pickedMiniGame.title}` : pickedMiniGame.title,
              detail: `${actorName}: Tile ${curr} → Tile ${dest}`,
            });
            await engine.playTileChallengeOutcomeEffect(
              'rival',
              curr,
              dest,
              rivalWon
            );
            if (!(await waitWhilePaused(currentMatchId))) return;
            curr = dest;
            rivalTileRef.current = curr;
            setRivalTile(curr);
            setDramaticEvent(null);
          }
          break;
        } else if (landed.type === 'portal' && landed.linkTo) {
          let warpHops = 0;
          let warpFrom = curr;
          while (warpHops < 3) {
            const tileAtCurr = tilesRef.current[curr - 1];
            if (!tileAtCurr || tileAtCurr.type !== 'portal' || !tileAtCurr.linkTo) {
              break;
            }
            visitedChainTiles.add(curr);
            const dest = tileAtCurr.linkTo;
            warpHops += 1;
            soundEngine.playPortalJump();
            if (warpHops === 1) {
              soundEngine.speakBanter(
                owner === 'player' ? PLAYER_PORTAL_BANTER : RIVAL_PORTAL_BANTER
              );
            }
            setStatusBanner(
              warpHops > 1
                ? `Warp Chain ×${warpHops}! ${actorName} leaps ${warpFrom} → ${dest}!`
                : `${actorName} hit Warp Portal! ${warpFrom} → ${dest}!`
            );
            setDramaticEvent({
              kind: 'portal',
              title: warpHops > 1 ? `WARP CHAIN ×${warpHops}!` : 'WARP PORTAL JUMP!',
              reason: chainSourceLabel ? `${chainSourceLabel} → Dimensional Leap` : 'Dimensional Slow-Mo Leap',
              detail: `${actorName}: Tile ${warpFrom} → Tile ${dest}${owner === 'player' ? ' (+35 pts)' : ''}`,
            });
            if (owner === 'player') {
              if (warpHops === 1) {
                recordMissionProgress('climb_or_boost', 1);
              }
              matchPointsRef.current += 35;
              scoreRef.current += 35;
              setScore(scoreRef.current);
            }
            await engine.playPortalWarpEffect(owner, warpFrom, 'launch');
            if (!(await waitWhilePaused(currentMatchId))) return;
            curr = dest;
            warpFrom = dest;
            if (owner === 'player') {
              playerTileRef.current = curr;
              setPlayerTile(curr);
            } else {
              rivalTileRef.current = curr;
              setRivalTile(curr);
            }
            await engine.teleportTokenSilently(owner, curr, 1200);
            if (!(await waitWhilePaused(currentMatchId))) return;
            const nextTile = tilesRef.current[curr - 1];
            if (!nextTile || nextTile.type !== 'portal' || !nextTile.linkTo || warpHops >= 3) {
              await engine.playPortalWarpEffect(owner, curr, 'land', () => {
                if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                  soundEngine.playPortalEmerge();
                }
              });
              if (!(await waitWhilePaused(currentMatchId))) return;
            }
            if (curr >= TOTAL_TILES) break;
          }
          setDramaticEvent(null);

          if (shouldChainDestination(curr)) {
            const destTile = tilesRef.current[curr - 1];
            chainDepth += 1;
            chainSourceLabel = 'Portal Exit';
            const destLabel = formatChainTileLabel(destTile.type);
            setStatusBanner(
              `CHAIN TWIST! Portal dropped ${actorName} onto Tile ${curr} (${destLabel})!`
            );
            setDramaticEvent({
              kind: 'portal',
              title: `CHAIN TWIST: TILE ${curr}!`,
              reason: 'Portal Exit Landing',
              detail: `Dropped right onto ${destLabel}!`,
            });
            soundEngine.speakBanter(CHAIN_REACTION_BANTER);
            await engine.focusOnTileForEvent(owner, curr, 0x38bdf8, 950, true);
            setDramaticEvent(null);
            if (!(await waitWhilePaused(currentMatchId))) return;
            continue;
          }
          break;
        } else if (landed.type === 'gotostart') {
          const shielded = owner === 'player' && powerUpsRef.current.shieldArmed;
          if (shielded) {
            soundEngine.playShieldBlock();
            soundEngine.playApplauseCheer();
            soundEngine.speakBanter(SHIELD_BANTER);
            const nextPU = {
              ...powerUpsRef.current,
              shieldArmed: false,
              shieldCount: Math.max(0, powerUpsRef.current.shieldCount - 1),
            };
            powerUpsRef.current = nextPU;
            setPowerUps(nextPU);
            engine.setShieldActive(false);
            trapsBlockedRef.current += 1;
            matchPointsRef.current += 40;
            scoreRef.current += 40;
            setScore(scoreRef.current);
            const bonusCoins = isHazardRush || isCoinRushEvent ? 25 : 0;
            if (bonusCoins > 0) awardBonusCoins(bonusCoins);
            const shieldMsg =
              bonusCoins > 0
                ? `Shield Blocked Go To Start on Tile ${curr}! (+40 pts & +${bonusCoins} Coins!)`
                : `Shield Blocked Go To Start on Tile ${curr}! (+40 pts)`;
            setStatusBanner(shieldMsg);
            setDramaticEvent({
              kind: 'shield',
              title: 'SHIELD BLOCKED!',
              reason: chainSourceLabel ? `${chainSourceLabel} → Shield Save` : 'Blocked Go To Start Trap',
              detail: shieldMsg,
            });
            await engine.playGoToStartEffect(owner, curr, true);
            if (!(await waitWhilePaused(currentMatchId))) return;
            setDramaticEvent(null);
          } else {
            soundEngine.playLionRoar();
            soundEngine.playComedyLaugh();
            if (owner === 'rival') {
              window.setTimeout(() => {
                if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                  soundEngine.playRivalTrapped();
                }
              }, 450);
              soundEngine.speakBanter(RIVAL_TRAPPED_BANTER);
            } else {
              soundEngine.speakBanter(PLAYER_HIT_BANTER);
            }
            if (owner === 'player') {
              tileStreakRef.current = 0;
              engine.setComboStreak(0);
              if (isHazardRush) awardBonusCoins(20);
            }
            const trapMsg =
              owner === 'rival'
                ? `JACKPOT! ${actorName} stepped on GO TO START and crashed to Tile 1!`
                : isHazardRush
                ? `GO TO START TRAP! ${actorName} sent to Tile 1 (+20 Risk Coins!)`
                : `GO TO START TRAP! ${actorName} sent back to Tile 1!`;
            setStatusBanner(trapMsg);
            setDramaticEvent({
              kind: 'gotostart',
              title: owner === 'rival' ? 'RIVAL SENT TO START!' : 'GO TO START!',
              reason: chainSourceLabel
                ? `${chainSourceLabel} → Tile ${curr}`
                : owner === 'rival'
                ? 'Rival Trapped!'
                : 'Trap Triggered',
              detail: trapMsg,
            });
            await engine.playGoToStartEffect(owner, curr, false);
            if (!(await waitWhilePaused(currentMatchId))) return;
            curr = 1;
            if (owner === 'player') {
              playerTileRef.current = 1;
              setPlayerTile(1);
            } else {
              rivalTileRef.current = 1;
              setRivalTile(1);
            }
            engine.focusOnTile(1, 8.8, 9.4);
            await engine.animateTokenAlongArch(owner, 1, 0xef4444, 2.5, 1850);
            await delay(450);
            engine.clearCameraFocus();
            if (!(await waitWhilePaused(currentMatchId))) return;
            setDramaticEvent(null);
          }
          break;
        } else if (landed.type === 'lion') {
          const shielded = owner === 'player' && powerUpsRef.current.shieldArmed;
          if (shielded) {
            soundEngine.playShieldBlock();
            soundEngine.playApplauseCheer();
            soundEngine.speakBanter(SHIELD_BANTER);
            const nextPU = {
              ...powerUpsRef.current,
              shieldArmed: false,
              shieldCount: Math.max(0, powerUpsRef.current.shieldCount - 1),
            };
            powerUpsRef.current = nextPU;
            setPowerUps(nextPU);
            engine.setShieldActive(false);
            trapsBlockedRef.current += 1;
            matchPointsRef.current += 35;
            scoreRef.current += 35;
            setScore(scoreRef.current);
            const bonusCoins = isHazardRush || isCoinRushEvent ? 25 : 0;
            if (bonusCoins > 0) awardBonusCoins(bonusCoins);
            const shieldMsg =
              bonusCoins > 0
                ? `Shield Blocked Lion Bite on Tile ${curr}! (+35 pts & +${bonusCoins} Coins!)`
                : `Shield Blocked Lion Bite on Tile ${curr}! (+35 pts)`;
            setStatusBanner(shieldMsg);
            setDramaticEvent({
              kind: 'shield',
              title: 'SHIELD BLOCKED!',
              reason: chainSourceLabel ? `${chainSourceLabel} → Shield Save` : 'Blocked Lion Bite Trap',
              detail: shieldMsg,
            });
            await engine.playLionBiteEffect(owner, curr, true, () => {
              if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                soundEngine.playLionBiteImpact();
              }
            });
            if (!(await waitWhilePaused(currentMatchId))) return;
            setDramaticEvent(null);
          } else {
            soundEngine.playLionRoar();
            const biteTarget = Math.max(1, curr - 4);
            if (owner === 'rival') {
              window.setTimeout(() => {
                if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                  soundEngine.playRivalTrapped();
                  soundEngine.playComedyLaugh();
                }
              }, 500);
              soundEngine.speakBanter(RIVAL_LION_BANTER);
            } else {
              window.setTimeout(() => {
                if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                  soundEngine.playComedyLaugh();
                }
              }, 480);
              soundEngine.speakBanter(PLAYER_LION_BANTER);
            }
            if (owner === 'player') {
              tileStreakRef.current = 0;
              engine.setComboStreak(0);
              if (isHazardRush) awardBonusCoins(15);
            }
            const lionMsg =
              owner === 'rival'
                ? `CHOMP! ${actorName} got Lion-Bitten! Knocked back to Tile ${biteTarget}!`
                : isHazardRush
                ? `Lion Bite Trap! Back to ${biteTarget} (+15 Risk Coins!)`
                : `Lion Bite Trap! ${actorName} knocked back to ${biteTarget}!`;
            setStatusBanner(lionMsg);
            await engine.playLionBiteEffect(owner, curr, false, () => {
              if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                soundEngine.playLionBiteImpact();
              }
            });
            if (!(await waitWhilePaused(currentMatchId))) return;
            while (curr > biteTarget) {
              if (!(await waitWhilePaused(currentMatchId))) return;
              curr--;
              if (owner === 'player') {
                playerTileRef.current = curr;
                setPlayerTile(curr);
              } else {
                rivalTileRef.current = curr;
                setRivalTile(curr);
              }
              await engine.animateTokenStep(owner, curr, 0xfb923c, 235);
              if (!(await waitWhilePaused(currentMatchId))) return;
            }
            setDramaticEvent({
              kind: 'lion',
              title: owner === 'rival' ? 'RIVAL LION BITE!' : 'LION BITE!',
              reason: chainSourceLabel
                ? chainSourceLabel + ' → Tile ' + curr
                : owner === 'rival'
                ? 'Rival Ambushed!'
                : 'Wild Predator Ambush',
              detail: actorName + ' retreated to Tile ' + biteTarget + '!',
            });
            window.setTimeout(() => setDramaticEvent(null), 1500);
          }
          break;
        } else if (landed.type === 'cobra') {
          const shielded = owner === 'player' && powerUpsRef.current.shieldArmed;
          if (shielded) {
            const nextPU = {...powerUpsRef.current,shieldArmed:false,shieldCount:Math.max(0,powerUpsRef.current.shieldCount-1)};
            powerUpsRef.current=nextPU;setPowerUps(nextPU);engine.setShieldActive(false);trapsBlockedRef.current+=1;
            soundEngine.playShieldBlock();
            setStatusBanner(`Cobra strike blocked at Tile ${curr}! Your shield absorbed the venom.`);
          } else {
            const biteTarget=Math.max(1,curr-3);
            if(owner==='player'){playerTileRef.current=biteTarget;setPlayerTile(biteTarget);tileStreakRef.current=0;}
            else {rivalTileRef.current=biteTarget;setRivalTile(biteTarget);}
            soundEngine.playCobraHiss();
            setStatusBanner(`COBRA STRIKE! ${actorName} was bitten at Tile ${curr} and driven back to ${biteTarget}!`);
          }
          setDramaticEvent({kind:'cobra',title:shielded?'COBRA STRIKE BLOCKED!':'KING COBRA AMBUSH!',
            reason:shielded?'Shield absorbed the venom':`Venom strike · ${curr} → ${Math.max(1,curr-3)}`,
            detail:shielded?'The cobra hits the shield and recoils.':`${actorName} is knocked back three tiles by the cobra bite.`});
          await engine.playCobraBiteEffect(owner,curr,shielded,()=>{
            if(matchIdRef.current===currentMatchId&&!pausedRef.current)soundEngine.playCobraHiss();
          });
          if(!(await waitWhilePaused(currentMatchId)))return;
          if(!shielded){const biteTarget=Math.max(1,curr-3);engine.focusOnTile(biteTarget,8.0,8.5);await engine.animateTokenAlongArch(owner,biteTarget,0x84cc16,1.35,650);engine.clearCameraFocus();}
          setDramaticEvent(null);
          break;
        } else if (landed.type === 'mud') {
          const shielded = owner === 'player' && powerUpsRef.current.shieldArmed;
          if (shielded) {
            soundEngine.playShieldBlock();
            soundEngine.playApplauseCheer();
            soundEngine.speakBanter(SHIELD_BANTER);
            const nextPU = {
              ...powerUpsRef.current,
              shieldArmed: false,
              shieldCount: Math.max(0, powerUpsRef.current.shieldCount - 1),
            };
            powerUpsRef.current = nextPU;
            setPowerUps(nextPU);
            engine.setShieldActive(false);
            trapsBlockedRef.current += 1;
            matchPointsRef.current += 25;
            scoreRef.current += 25;
            setScore(scoreRef.current);
            const bonusCoins = isHazardRush || isCoinRushEvent ? 25 : 0;
            if (bonusCoins > 0) awardBonusCoins(bonusCoins);
            const shieldMsg =
              bonusCoins > 0
                ? `Shield Blocked Mud Trap on Tile ${curr}! (+25 pts & +${bonusCoins} Coins!)`
                : `Shield Blocked Mud Trap on Tile ${curr}! (+25 pts)`;
            setStatusBanner(shieldMsg);
            setDramaticEvent({
              kind: 'shield',
              title: 'SHIELD BLOCKED!',
              reason: chainSourceLabel ? `${chainSourceLabel} → Shield Save` : 'Blocked Mud Trap',
              detail: shieldMsg,
            });
            await engine.playMudTrapEffect(owner, curr, true);
            if (!(await waitWhilePaused(currentMatchId))) return;
            setDramaticEvent(null);
            break;
          } else {
            soundEngine.playMudSlow();
            if (owner === 'rival') {
              window.setTimeout(() => {
                if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                  soundEngine.playRivalTrapped();
                  soundEngine.playComedyLaugh();
                }
              }, 420);
              soundEngine.speakBanter(RIVAL_MUD_BANTER);
            } else {
              window.setTimeout(() => {
                if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                  soundEngine.playComedyLaugh();
                }
              }, 420);
              soundEngine.speakBanter(PLAYER_MUD_BANTER);
            }
            const mudEmergeTile = Math.max(1, curr - 1);
            if (owner === 'player') {
              tileStreakRef.current = 0;
              engine.setComboStreak(0);
              if (isHazardRush) awardBonusCoins(15);
              playerMudRef.current = true;
              setPlayerMudSlowed(true);
            } else {
              rivalMudRef.current = true;
              setRivalMudSlowed(true);
            }
            engine.setMudActive(owner, true);
            const mudMsg =
              owner === 'rival'
                ? `SPLAT! ${actorName} sank at Tile ${curr} and emerged at Tile ${mudEmergeTile}! Next roll -2!`
                : isHazardRush
                ? `Mud Sink Trap! Sank at ${curr} → Emerged at ${mudEmergeTile} (Next roll -2, +15 Risk Coins!)`
                : `Mud Sink Trap! ${actorName} sank at ${curr} → emerged at ${mudEmergeTile} (Next roll -2)!`;
            setStatusBanner(mudMsg);
            setDramaticEvent({
              kind: 'mud',
              title: owner === 'rival' ? 'RIVAL MUD SINK!' : 'MUD SINK & EMERGE!',
              reason: chainSourceLabel
                ? `${chainSourceLabel} → Mud at ${curr}`
                : owner === 'rival'
                ? `Submerged at ${curr} → Emerged at ${mudEmergeTile}`
                : `Sank at ${curr} → Emerged at ${mudEmergeTile} (-2 Next Roll)`,
              detail: mudMsg,
            });
            await engine.playMudTrapEffect(
              owner,
              curr,
              false,
              () => {
                if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                  soundEngine.playMudEmerge();
                }
              },
              mudEmergeTile
            );
            if (!(await waitWhilePaused(currentMatchId))) return;
            curr = mudEmergeTile;
            if (owner === 'player') {
              playerTileRef.current = curr;
              setPlayerTile(curr);
            } else {
              rivalTileRef.current = curr;
              setRivalTile(curr);
            }
            setDramaticEvent(null);

            if (shouldChainDestination(curr)) {
              const destTile = tilesRef.current[curr - 1];
              chainDepth += 1;
              chainSourceLabel = 'After Mud Emerge';
              const destLabel = formatChainTileLabel(destTile.type);
              setStatusBanner(
                `CHAIN TWIST! Emerged from Mud onto Tile ${curr} (${destLabel})!`
              );
              setDramaticEvent({
                kind: 'mud',
                title: `CHAIN TWIST: TILE ${curr}!`,
                reason: 'After Mud Emerge',
                detail: `Emerged straight into ${destLabel}!`,
              });
              soundEngine.speakBanter(CHAIN_REACTION_BANTER);
              await engine.focusOnTileForEvent(owner, curr, 0xf59e0b, 950, true);
              setDramaticEvent(null);
              if (!(await waitWhilePaused(currentMatchId))) return;
              continue;
            }
            break;
          }
        } else if (landed.type === 'boost') {
          soundEngine.playKangarooBoing();
          const boostDelta = isStampedeEvent ? 3 : 2;
          const boostTarget = Math.min(TOTAL_TILES, curr + boostDelta);
          const startFrom = curr;
          let boostDetail = `${actorName}: Tile ${startFrom} → Tile ${boostTarget}`;
          if (owner === 'player') {
            recordMissionProgress('climb_or_boost', 1);
            soundEngine.playApplauseCheer();
            soundEngine.speakBanter(PLAYER_BOOST_BANTER);
            let bonusPts = 25;
            let bannerMsg = isStampedeEvent
              ? `Stampede Flip Boost! +3 → Tile ${boostTarget}!`
              : `${actorName} did a Kangaroo Flip Boost! +2 → Tile ${boostTarget}!`;
            if (isRivalStreaks) {
              tileStreakRef.current += 1;
              engine.setComboStreak(tileStreakRef.current);
              const streak = tileStreakRef.current;
              const streakPts = 25 * streak;
              const streakCoins = 10 * streak;
              bonusPts += streakPts;
              awardBonusCoins(streakCoins);
              bannerMsg = `Streak ×${streak}! Flip Boost +${boostDelta} → Tile ${boostTarget} (+${bonusPts} pts, +${streakCoins} Coins)!`;
            }
            matchPointsRef.current += bonusPts;
            scoreRef.current += bonusPts;
            setScore(scoreRef.current);
            boostDetail = bannerMsg;
            setStatusBanner(`${chainSourceLabel ? `${chainSourceLabel} → ` : ''}${bannerMsg}`);
          } else {
            soundEngine.speakBanter(RIVAL_SURGE_BANTER);
            boostDetail = `${actorName} bounced +${boostDelta} → Tile ${boostTarget}!`;
            setStatusBanner(
              `${chainSourceLabel ? `${chainSourceLabel} → ` : ''}${actorName} bounced on ${
                isStampedeEvent ? 'Stampede' : 'Green'
              } Boost! +${boostDelta} → Tile ${boostTarget}!`
            );
          }
          setDramaticEvent({
            kind: 'curiosity',
            title: owner === 'player' ? 'KANGAROO FLIP BOOST!' : 'RIVAL BOOST LEAP!',
            reason: chainSourceLabel ? `${chainSourceLabel} → Tile ${startFrom}` : `Tile ${startFrom} Spring`,
            detail: boostDetail,
          });
          curr = boostTarget;
          if (owner === 'player') {
            playerTileRef.current = curr;
            setPlayerTile(curr);
          } else {
            rivalTileRef.current = curr;
            setRivalTile(curr);
          }
          await engine.playFunnyBounceEffect(owner, startFrom, boostTarget);
          setDramaticEvent(null);
          if (!(await waitWhilePaused(currentMatchId))) return;
          break;
        } else if (landed.type === 'trap') {
          if (owner === 'player' && powerUpsRef.current.shieldArmed) {
            soundEngine.playShieldBlock();
            soundEngine.playApplauseCheer();
            soundEngine.speakBanter(SHIELD_BANTER);
            const nextPU = {
              ...powerUpsRef.current,
              shieldArmed: false,
              shieldCount: Math.max(0, powerUpsRef.current.shieldCount - 1),
            };
            powerUpsRef.current = nextPU;
            setPowerUps(nextPU);
            engine.setShieldActive(false);
            trapsBlockedRef.current += 1;
            matchPointsRef.current += 30;
            scoreRef.current += 30;
            setScore(scoreRef.current);
            const bonusCoins = isHazardRush || isCoinRushEvent ? 25 : 0;
            if (bonusCoins > 0) awardBonusCoins(bonusCoins);
            const shieldMsg =
              bonusCoins > 0
                ? `Shield Blocked Red Trap on Tile ${curr}! (+30 pts & +${bonusCoins} Coins!)`
                : `Shield Blocked Red Trap on Tile ${curr}! (+30 pts)`;
            setStatusBanner(shieldMsg);
            setDramaticEvent({
              kind: 'shield',
              title: 'SHIELD BLOCKED!',
              reason: chainSourceLabel ? `${chainSourceLabel} → Shield Save` : `Tile ${curr} Red Trap`,
              detail: shieldMsg,
            });
            await engine.playShieldBlockHighlightEffect('player', curr);
            setDramaticEvent(null);
            if (!(await waitWhilePaused(currentMatchId))) return;
          } else {
            const trapTarget = Math.max(1, curr - 2);
            if (owner === 'rival') {
              soundEngine.playCartoonSlip();
              soundEngine.playComedyLaugh();
              soundEngine.speakBanter(RIVAL_TRAPPED_BANTER);
            } else {
              soundEngine.playTrap();
              soundEngine.playComedyLaugh();
              soundEngine.speakBanter(PLAYER_HIT_BANTER);
              tileStreakRef.current = 0;
              engine.setComboStreak(0);
              if (isHazardRush) awardBonusCoins(15);
            }
            const trapDetail =
              owner === 'rival'
                ? `WHOOPS! ${actorName} stepped on a Red Trap! Back to Tile ${trapTarget}!`
                : isHazardRush
                ? `Red Trap! Back 2 → Tile ${trapTarget} (+15 Risk Coins!)`
                : `${actorName} hit Red Trap on Tile ${curr}! Back 2 → Tile ${trapTarget}.`;
            setStatusBanner(trapDetail);
            setDramaticEvent({
              kind: owner === 'rival' ? 'curiosity' : 'gotostart',
              title: owner === 'rival' ? 'RIVAL TRAPPED!' : 'RED TRAP HIT!',
              reason: chainSourceLabel ? `${chainSourceLabel} → Tile ${curr}` : `Tile ${curr} Hazard`,
              detail: trapDetail,
            });
            engine.focusOnTile(curr, 8.2, 8.8);
            await delay(320);
            if (!(await waitWhilePaused(currentMatchId))) return;
            while (curr > trapTarget) {
              if (!(await waitWhilePaused(currentMatchId))) return;
              curr--;
              if (owner === 'player') {
                playerTileRef.current = curr;
                setPlayerTile(curr);
              } else {
                rivalTileRef.current = curr;
                setRivalTile(curr);
              }
              await engine.animateTokenStep(owner, curr, 0xf87171, 200);
              if (!(await waitWhilePaused(currentMatchId))) return;
            }
            await delay(450);
            if (!(await waitWhilePaused(currentMatchId))) return;
            setDramaticEvent(null);
            engine.clearCameraFocus();
          }
          break;
        } else if (landed.type === 'star') {
          soundEngine.playStar();
          if (owner === 'player') {
            recordMissionProgress('treasure_or_star', 1);
            soundEngine.playCuteGiggleChime();
            soundEngine.playApplauseCheer();
            starsRef.current += 1;
            let earnedPts = 50;
            let starMsg = `Gold Star on Tile ${curr}! +50 Bonus Points!`;
            if (levelRef.current % 20 === 0 && playerHealthRef.current < 100) {
              const restored = Math.min(12, 100 - playerHealthRef.current);
              playerHealthRef.current += restored;
              setPlayerHealth(playerHealthRef.current);
              starMsg += ` · +${restored} Hero HP`;
            }
            if (isCoinRushEvent) {
              awardBonusCoins(25);
              starMsg = `Coin Rush Star on Tile ${curr}! +50 pts & +25 Coins!`;
            } else if (isRivalStreaks) {
              tileStreakRef.current += 1;
              engine.setComboStreak(tileStreakRef.current);
              const streak = tileStreakRef.current;
              const streakPts = 25 * streak;
              const streakCoins = 10 * streak;
              earnedPts += streakPts;
              awardBonusCoins(streakCoins);
              starMsg = `Streak ×${streak}! Gold Star on Tile ${curr} (+${earnedPts} pts & +${streakCoins} Coins)!`;
            }
            matchPointsRef.current += earnedPts;
            scoreRef.current += earnedPts;
            setScore(scoreRef.current);
            setStatusBanner(`${chainSourceLabel ? `${chainSourceLabel} → ` : ''}${starMsg}`);
            setDramaticEvent({
              kind: 'chest',
              title: 'GOLD STAR BONUS!',
              reason: chainSourceLabel ? `${chainSourceLabel} → Tile ${curr}` : `Tile ${curr} Star`,
              detail: starMsg,
            });
            await engine.playHappyDanceEffect('player', curr);
            setDramaticEvent(null);
          } else {
            const rivalStarMsg = `${actorName} grabbed a Gold Star on Tile ${curr}!`;
            setStatusBanner(rivalStarMsg);
            setDramaticEvent({
              kind: 'chest',
              title: 'RIVAL GOLD STAR!',
              reason: `Tile ${curr} Bonus`,
              detail: rivalStarMsg,
            });
            engine.playSparkleMoment('rival', curr, 0xfacc15);
            await engine.focusOnTileForEvent('rival', curr, 0xfacc15, 760, false);
            setDramaticEvent(null);
          }
          if (!(await waitWhilePaused(currentMatchId))) return;
          break;
        } else if (landed.type === 'chest') {
          if (owner === 'player') {
            recordMissionProgress('treasure_or_star', 1);
            const rewardRoll = (curr + turnsRef.current) % 6;
            let chestDetail = '';
            let isMimic = false;
            let mimicShielded = false;
            let isRelic = false;
            let relicDestination: number | null = null;

            if (rewardRoll === 0) {
              soundEngine.playCoinShower();
              soundEngine.playFireworkBurst();
              triggerFireworksOverlay(4200);
              awardBonusCoins(100);
              matchPointsRef.current += 60;
              scoreRef.current += 60;
              setScore(scoreRef.current);
              chestDetail = `Coin Shower Chest! +100 Virtual Coins & +60 pts!`;
            } else if (rewardRoll === 1) {
              soundEngine.playCoinFanfare();
              soundEngine.playFireworkBurst();
              triggerFireworksOverlay(4200);
              awardBonusCoins(40);
              const nextPU = {
                ...powerUpsRef.current,
                shieldCount: powerUpsRef.current.shieldCount + 1,
                shieldArmed: true,
              };
              powerUpsRef.current = nextPU;
              setPowerUps(nextPU);
              engine.setShieldActive(true);
              chestDetail = `Mega Shield Chest! Shield Armed + 40 Coins!`;
            } else if (rewardRoll === 2) {
              soundEngine.playCoinFanfare();
              soundEngine.playFireworkBurst();
              triggerFireworksOverlay(4200);
              awardBonusCoins(45);
              rivalFrozenRef.current = true;
              setRivalFrozen(true);
              engine.setFreezeActive(true);
              chestDetail = `Cryo Chest! Rival Frozen + 45 Coins!`;
            } else if (rewardRoll === 3) {
              soundEngine.playCoinFanfare();
              soundEngine.playFireworkBurst();
              triggerFireworksOverlay(4200);
              awardBonusCoins(50);
              const nextPU = {
                ...powerUpsRef.current,
                luckyCount: powerUpsRef.current.luckyCount + 1,
              };
              powerUpsRef.current = nextPU;
              setPowerUps(nextPU);
              chestDetail = `Lucky Chest! +1 Lucky Surge & +50 Coins!`;
            } else if (rewardRoll === 4) {
              isRelic = true;
              soundEngine.playCoinFanfare();
              soundEngine.playFireworkBurst();
              triggerFireworksOverlay(4200);
              awardBonusCoins(60);
              const nextPU = {
                ...powerUpsRef.current,
                turboCount: powerUpsRef.current.turboCount + 1,
              };
              powerUpsRef.current = nextPU;
              setPowerUps(nextPU);
              if (levelRef.current % 20 === 0 && playerHealthRef.current < 100) {
                playerHealthRef.current = Math.min(100, playerHealthRef.current + 18);
                setPlayerHealth(playerHealthRef.current);
              }
              relicDestination = Math.min(99, curr + 3);
              chestDetail = `Ancient Relic Lantern! +60 Coins, +1 Turbo, +3 tiles & restored vitality!`;
            } else {
              isMimic = true;
              if (powerUpsRef.current.shieldArmed) {
                mimicShielded = true;
                soundEngine.playShieldBlock();
                soundEngine.playApplauseCheer();
                const nextPU = {
                  ...powerUpsRef.current,
                  shieldArmed: false,
                  shieldCount: Math.max(0, powerUpsRef.current.shieldCount - 1),
                };
                powerUpsRef.current = nextPU;
                setPowerUps(nextPU);
                engine.setShieldActive(false);
                trapsBlockedRef.current += 1;
                awardBonusCoins(85);
                chestDetail = `Chest Mimic Trap Blocked by Shield! +85 Risk Coins!`;
              } else {
                soundEngine.playTrap();
                soundEngine.playComedyLaugh();
                chestDetail = `Chest Mimic Surprise! Knocked back 2 tiles!`;
              }
            }

            if (isMimic && !mimicShielded) {
              soundEngine.speakBanter(PLAYER_HIT_BANTER);
            } else if (mimicShielded) {
              soundEngine.speakBanter(SHIELD_BANTER);
            } else {
              soundEngine.speakBanter(PLAYER_BOOST_BANTER);
            }
            setStatusBanner(`${chainSourceLabel ? `${chainSourceLabel} → ` : ''}${chestDetail}`);
            setDramaticEvent({
              kind: isMimic && !mimicShielded ? 'lion' : mimicShielded ? 'shield' : 'chest',
              title: isRelic ? 'ANCIENT RELIC DISCOVERED!' : isMimic && !mimicShielded ? 'CHEST MIMIC SURPRISE!' : 'MYSTERY CHEST!',
              reason: chainSourceLabel
                ? `${chainSourceLabel} → Tile ${curr}`
                : isMimic
                ? 'Treasure Twist'
                : 'Treasure Discovered',
              detail: chestDetail,
            });
            const keepChestFocus = isMimic && !mimicShielded;
            await engine.playMysteryChestEffect(owner, curr, keepChestFocus);
            if (!(await waitWhilePaused(currentMatchId))) return;
            if (isRelic && relicDestination !== null) {
              await engine.playRelicLanternEffect(owner, curr);
              if (!(await waitWhilePaused(currentMatchId))) return;
              if (relicDestination > curr) {
                await engine.animateTokenAlongArch(owner, relicDestination, 0xfbbf24, 1.55, 820);
                curr = relicDestination;
                playerTileRef.current = curr;
                setPlayerTile(curr);
              }
            }
            if (isMimic && !mimicShielded) {
              const mimicBack = Math.max(1, curr - 2);
              while (curr > mimicBack) {
                if (!(await waitWhilePaused(currentMatchId))) return;
                curr--;
                playerTileRef.current = curr;
                setPlayerTile(curr);
                await engine.animateTokenStep('player', curr, 0xf59e0b, 220);
                if (!(await waitWhilePaused(currentMatchId))) return;
              }
              engine.clearCameraFocus();
            }
            setDramaticEvent(null);
          } else {
            soundEngine.playCoinFanfare();
            soundEngine.speakBanter(RIVAL_SURGE_BANTER);
            const sprintTo = Math.min(98, curr + 2);
            const rivalChestMsg = `${actorName} popped a Mystery Chest! Sprinting to Tile ${sprintTo}!`;
            setStatusBanner(rivalChestMsg);
            setDramaticEvent({
              kind: 'chest',
              title: 'MYSTERY CHEST!',
              reason: chainSourceLabel ? `${chainSourceLabel} → Rival Surge` : 'Rival Bonus Surge',
              detail: rivalChestMsg,
            });
            await engine.playMysteryChestEffect(owner, curr, sprintTo > curr);
            if (!(await waitWhilePaused(currentMatchId))) return;
            if (sprintTo > curr) {
              curr = sprintTo;
              rivalTileRef.current = curr;
              setRivalTile(curr);
              engine.focusOnTile(curr, 8.0, 8.6);
              await engine.animateTokenAlongArch('rival', curr, 0xfacc15, 1.4, 700);
              if (!(await waitWhilePaused(currentMatchId))) return;
              engine.clearCameraFocus();
            }
            setDramaticEvent(null);
          }
          break;
        } else if (landed.type === 'wind') {
          const dest = landed.linkTo ?? Math.min(98, curr + 3);
          const isForward = dest >= curr;
          soundEngine.playWindStampede(isForward);
          if (owner === 'player') {
            soundEngine.speakBanter(PLAYER_WIND_BANTER);
          } else {
            soundEngine.speakBanter(
              isForward ? RIVAL_WIND_TAILWIND_BANTER : RIVAL_WIND_HEADWIND_BANTER
            );
          }
          if (owner === 'player') {
            awardBonusCoins(20);
            matchPointsRef.current += 25;
            scoreRef.current += 25;
            setScore(scoreRef.current);
            setStatusBanner(
              isForward
                ? `Wild Stampede Tailwind! Swept ${curr} → ${dest} (+20 Coins!)`
                : `Wild Stampede Gust! Pushed ${curr} → ${dest} (+20 Coins!)`
            );
          } else {
            setStatusBanner(
              `${actorName} caught a Wind Gust! ${curr} → ${dest}!`
            );
          }
          setDramaticEvent({
            kind: 'wind',
            title: isForward ? 'STAMPEDE TAILWIND!' : 'STAMPEDE GUST!',
            reason: chainSourceLabel ? `${chainSourceLabel} → Wind Gust` : 'Wild Wind Slow-Mo Event',
            detail: `${actorName} swept from Tile ${curr} → Tile ${dest}!`,
          });
          await engine.playWhirlwindEffect(owner, curr, isForward);
          await engine.playWindStampedeEffect(owner, curr, isForward, true);
          if (!(await waitWhilePaused(currentMatchId))) return;
          curr = dest;
          if (owner === 'player') {
            playerTileRef.current = curr;
            setPlayerTile(curr);
          } else {
            rivalTileRef.current = curr;
            setRivalTile(curr);
          }
          engine.focusOnTile(curr, 8.2, 8.6);
          await engine.animateTokenAlongArch(
            owner,
            curr,
            isForward ? 0x22d3ee : 0xfbbf24,
            2.1,
            1650
          );
          await delay(550);
          engine.clearCameraFocus();
          if (!(await waitWhilePaused(currentMatchId))) return;
          setDramaticEvent(null);

          if (shouldChainDestination(curr)) {
            const destTile = tilesRef.current[curr - 1];
            chainDepth += 1;
            chainSourceLabel = 'After Wind Gust';
            const destLabel = formatChainTileLabel(destTile.type);
            setStatusBanner(
              `CHAIN TWIST! Wind dropped ${actorName} onto Tile ${curr} (${destLabel})!`
            );
            setDramaticEvent({
              kind: 'wind',
              title: `CHAIN TWIST: TILE ${curr}!`,
              reason: 'After Wind Gust',
              detail: `Swept directly onto ${destLabel}!`,
            });
            soundEngine.speakBanter(CHAIN_REACTION_BANTER);
            await engine.focusOnTileForEvent(owner, curr, 0x22d3ee, 950, true);
            setDramaticEvent(null);
            if (!(await waitWhilePaused(currentMatchId))) return;
            continue;
          }
          break;
        } else if (landed.type === 'normal' && curr < 96) {
          // Dramatic, genuinely unpredictable dynamic surprise numbers scaled across Levels 1-100
          curiosityCooldownRef.current = Math.max(0, curiosityCooldownRef.current - 1);
          const hitDynamicSurprise = hiddenSurpriseTilesRef.current.has(curr);
          if (hitDynamicSurprise) {
            hiddenSurpriseTilesRef.current.delete(curr);
            curiosityCooldownRef.current = 2;

            // Dramatic zoom & reveal sequence showing WHICH tile triggered before the surprise outcome
            soundEngine.playSurpriseReveal();
            soundEngine.speakBanter(SURPRISE_REVEAL_BANTER);
            setStatusBanner(
              `${chainSourceLabel ? `${chainSourceLabel} → ` : ''}SURPRISE TILE #${curr} UNLOCKED!`
            );
            setDramaticEvent({
              kind: 'surprise',
              title: `SURPRISE TILE #${curr} TRIGGERED!`,
              reason: chainSourceLabel
                ? `${chainSourceLabel} · Mystery Tile #${curr}`
                : `Mystery Tile #${curr} Unlocked`,
              detail: `${actorName} stepped on hidden Surprise Tile #${curr} — zooming in!`,
            });
            await engine.playSurpriseRevealEffect(owner, curr, true);
            await delay(520);
            if (!(await waitWhilePaused(currentMatchId))) return;
            setDramaticEvent(null);

            const sparkRoll = Math.random();

            if (owner === 'player' && sparkRoll < 0.21) {
              // Surprise Rival Clash & Twist!
              const challenge = createChallengeForTile(
                'clash',
                curr,
                levelRef.current,
                rivalNameRef.current
              );
              soundEngine.speakBanter(CLASH_START_BANTER);
              setStatusBanner(
                `SURPRISE TILE #${curr} · RIVAL CLASH vs ${rivalNameRef.current}!`
              );
              const resolution = await new Promise<TileChallengeResolution | null>(
                (resolve) => {
                  tileChallengeResolverRef.current = resolve;
                  setActiveTileChallenge(challenge);
                }
              );
              setActiveTileChallenge(null);
              tileChallengeResolverRef.current = null;
              if (!resolution || matchIdRef.current !== currentMatchId) return;
              if (!(await waitWhilePaused(currentMatchId))) return;
              soundEngine.stopSpeech();

              let stepsDelta = resolution.stepsDelta;
              let coinsDelta = resolution.coinsDelta;
              let rivalDelta = resolution.rivalDelta ?? 0;
              let won = resolution.won;

              if (!won && powerUpsRef.current.shieldArmed) {
                soundEngine.playShieldBlock();
                soundEngine.playApplauseCheer();
                soundEngine.speakBanter(SHIELD_BANTER);
                const nextPU = {
                  ...powerUpsRef.current,
                  shieldArmed: false,
                  shieldCount: Math.max(0, powerUpsRef.current.shieldCount - 1),
                };
                powerUpsRef.current = nextPU;
                setPowerUps(nextPU);
                engine.setShieldActive(false);
                trapsBlockedRef.current += 1;
                stepsDelta = 0;
                coinsDelta = 15;
                rivalDelta = 0;
                won = true;
              }

              const dest = Math.max(1, Math.min(TOTAL_TILES, curr + stepsDelta));
              const rivalFrom = rivalTileRef.current;
              const rivalTo =
                rivalDelta !== 0
                  ? Math.max(1, Math.min(99, rivalFrom + rivalDelta))
                  : rivalFrom;

              if (coinsDelta !== 0) awardBonusCoins(coinsDelta);
              if (won) {
                recordMissionProgress('climb_or_boost', 1);
                soundEngine.playFireworkBurst();
                soundEngine.playApplauseCheer();
                triggerFireworksOverlay(4200);
                soundEngine.speakBanter(PLAYER_CLASH_STEAL_BANTER);
              } else {
                tileStreakRef.current = 0;
              engine.setComboStreak(0);
                soundEngine.playComedyLaugh();
                soundEngine.speakBanter(PLAYER_HIT_BANTER);
              }
              if (rivalTo !== rivalFrom) {
                rivalTileRef.current = rivalTo;
                setRivalTile(rivalTo);
              }
              setStatusBanner(resolution.summary);
              setDramaticEvent({
                kind: 'clash',
                title: won ? `TILE #${curr} CLASH WON!` : `TILE #${curr} CLASH COUNTER!`,
                reason: `Surprise Tile #${curr} vs ${rivalNameRef.current}`,
                detail: `You: Tile ${curr} → Tile ${dest}${
                  rivalTo !== rivalFrom ? ` · ${rivalNameRef.current}: ${rivalFrom} → ${rivalTo}` : ''
                }${coinsDelta > 0 ? ` (+${coinsDelta} Coins)` : ''}`,
              });
              await engine.playRivalClashEffect(
                'player',
                curr,
                dest,
                'rival',
                rivalFrom,
                rivalTo,
                won
              );
              if (!(await waitWhilePaused(currentMatchId))) return;
              curr = dest;
              playerTileRef.current = curr;
              setPlayerTile(curr);
              setDramaticEvent(null);
            } else if (owner === 'player' && sparkRoll < 0.44) {
              // Surprise Riddle / GK / Filmy / Visual ID / Timed Puzzle!
              const surpriseKind: TileChallengeKind =
                Math.random() < 0.55 ? 'riddle' : 'puzzle';
              const challenge = createChallengeForTile(
                surpriseKind,
                curr,
                levelRef.current,
                rivalNameRef.current
              );
              soundEngine.speakBanter(
                surpriseKind === 'riddle' ? RIDDLE_START_BANTER : PUZZLE_START_BANTER
              );
              setStatusBanner(`SURPRISE TILE #${curr}: Bonus Brain Challenge!`);
              const resolution = await new Promise<TileChallengeResolution | null>(
                (resolve) => {
                  tileChallengeResolverRef.current = resolve;
                  setActiveTileChallenge(challenge);
                }
              );
              setActiveTileChallenge(null);
              tileChallengeResolverRef.current = null;
              if (!resolution || matchIdRef.current !== currentMatchId) return;
              if (!(await waitWhilePaused(currentMatchId))) return;
              soundEngine.stopSpeech();

              const dest = Math.max(
                1,
                Math.min(TOTAL_TILES, curr + resolution.stepsDelta)
              );
              if (resolution.coinsDelta !== 0) awardBonusCoins(resolution.coinsDelta);
              if (resolution.won) {
                recordMissionProgress('climb_or_boost', 1);
                soundEngine.playApplauseCheer();
                soundEngine.speakBanter(PLAYER_WIN_BANTER);
              } else {
                tileStreakRef.current = 0;
              engine.setComboStreak(0);
                soundEngine.playComedyLaugh();
                soundEngine.speakBanter(PLAYER_HIT_BANTER);
              }
              setStatusBanner(resolution.summary);
              setDramaticEvent({
                kind: surpriseKind,
                title: resolution.won ? `TILE #${curr} SURPRISE WON!` : `TILE #${curr} SURPRISE MISS!`,
                reason: `Surprise Tile #${curr}`,
                detail: `${actorName}: Tile ${curr} → Tile ${dest}${
                  resolution.coinsDelta > 0 ? ` (+${resolution.coinsDelta} Coins)` : ''
                }`,
              });
              if (dest !== curr) {
                await engine.playTileChallengeOutcomeEffect(
                  'player',
                  curr,
                  dest,
                  resolution.won
                );
                if (!(await waitWhilePaused(currentMatchId))) return;
                curr = dest;
                playerTileRef.current = curr;
                setPlayerTile(curr);
              } else {
                await delay(600);
                engine.clearCameraFocus();
                if (!(await waitWhilePaused(currentMatchId))) return;
              }
              setDramaticEvent(null);
            } else if (owner === 'player' && sparkRoll < 0.6) {
              // Surprise 15s Arcade Mini-Game!
              const pickedMiniGame = pickRotatingMiniGame(curr + levelRef.current);
              soundEngine.speakBanter(MINIGAME_START_BANTER);
              setStatusBanner(`SURPRISE TILE #${curr}: ${pickedMiniGame.title}!`);
              tileMiniGameResultRef.current = null;
              const outcome = await new Promise<{
                won: boolean;
                extraCoins: number;
              } | null>((resolve) => {
                tileMiniGameResolverRef.current = resolve;
                setActiveMiniGame({
                  game: pickedMiniGame,
                  milestoneLevel: null,
                  nextLevelAfter: null,
                  isPractice: false,
                  tileEventConfig: {
                    tileNumber: curr,
                    winSteps: 4,
                    winCoins: 25,
                    loseSteps: 3,
                  },
                });
              });
              setActiveMiniGame(null);
              tileMiniGameResolverRef.current = null;
              if (!outcome || matchIdRef.current !== currentMatchId) return;
              if (!(await waitWhilePaused(currentMatchId))) return;
              soundEngine.stopSpeech();

              const dest = Math.max(
                1,
                Math.min(TOTAL_TILES, curr + (outcome.won ? 4 : -3))
              );
              const totalMiniCoins = outcome.won ? 25 + outcome.extraCoins : 0;
              if (outcome.won) {
                recordMissionProgress('climb_or_boost', 1);
                awardBonusCoins(totalMiniCoins);
                soundEngine.playEventAdvance();
                soundEngine.playApplauseCheer();
                soundEngine.playFireworkBurst();
                triggerFireworksOverlay(4200);
                soundEngine.speakBanter(MINIGAME_WIN_BANTER);
              } else {
                tileStreakRef.current = 0;
              engine.setComboStreak(0);
                soundEngine.playEventSetback();
                soundEngine.playComedyLaugh();
                soundEngine.speakBanter(MINIGAME_FAIL_BANTER);
              }
              setStatusBanner(
                outcome.won
                  ? `Tile #${curr} Surprise: ${pickedMiniGame.title} Won! +4 → Tile ${dest} (+${totalMiniCoins} Coins)`
                  : `Tile #${curr} Surprise: ${pickedMiniGame.title} Missed! -3 → Tile ${dest}`
              );
              setDramaticEvent({
                kind: 'minigame',
                title: outcome.won
                  ? `TILE #${curr} ARCADE WIN!`
                  : `TILE #${curr} ARCADE SETBACK!`,
                reason: `Surprise Tile #${curr} · ${pickedMiniGame.title}`,
                detail: `You: Tile ${curr} → Tile ${dest}${
                  totalMiniCoins > 0 ? ` (+${totalMiniCoins} Coins)` : ''
                }`,
              });
              await engine.playTileChallengeOutcomeEffect(
                'player',
                curr,
                dest,
                outcome.won
              );
              if (!(await waitWhilePaused(currentMatchId))) return;
              curr = dest;
              playerTileRef.current = curr;
              setPlayerTile(curr);
              setDramaticEvent(null);
            } else if (owner === 'player' && sparkRoll < 0.74) {
              // Celebratory Firework Coin Jackpot Twist!
              const bonusCoins = 45 + (levelRef.current >= 40 ? 15 : 0);
              recordMissionProgress('treasure_or_star', 1);
              awardBonusCoins(bonusCoins);
              matchPointsRef.current += 50;
              scoreRef.current += 50;
              setScore(scoreRef.current);
              soundEngine.playFireworkBurst();
              soundEngine.playApplauseCheer();
              triggerFireworksOverlay(4200);
              soundEngine.speakBanter(PLAYER_BOOST_BANTER);
              const fwMsg = `SURPRISE TILE #${curr}: FIREWORKS JACKPOT! +${bonusCoins} Coins & +50 pts!`;
              setStatusBanner(fwMsg);
              setDramaticEvent({
                kind: 'surprise',
                title: `TILE #${curr} COIN JACKPOT!`,
                reason: `Hidden Surprise #${curr} Fireworks`,
                detail: `+${bonusCoins} Virtual Coins & +50 Arena Points!`,
              });
              await engine.playFireworkBurstEffect('player', curr);
              await delay(420);
              if (!(await waitWhilePaused(currentMatchId))) return;
              setDramaticEvent(null);
            } else if (
              owner === 'player' &&
              rivalTileRef.current > 8 &&
              !rivalFrozenRef.current &&
              sparkRoll < 0.88
            ) {
              const fromRivalTile = rivalTileRef.current;
              const slippedTo = Math.max(1, fromRivalTile - 2);
              rivalTileRef.current = slippedTo;
              setRivalTile(slippedTo);
              soundEngine.playCartoonSlip();
              soundEngine.playComedyLaugh();
              soundEngine.speakBanter(RIVAL_TRAPPED_BANTER);
              setStatusBanner(
                `SURPRISE TILE #${curr}: BANANA PRANK! ${rivalNameRef.current} spun from ${fromRivalTile} → Tile ${slippedTo}!`
              );
              setDramaticEvent({
                kind: 'curiosity',
                title: `TILE #${curr} BANANA PRANK!`,
                reason: `Surprise Tile #${curr} Trap`,
                detail: `${rivalNameRef.current} slipped from Tile ${fromRivalTile} → Tile ${slippedTo}!`,
              });
              await engine.playFunnySlipEffect('rival', fromRivalTile, slippedTo);
              if (!(await waitWhilePaused(currentMatchId))) return;
              setDramaticEvent(null);
            } else if (
              owner === 'player' &&
              curr <= 88 &&
              tilesRef.current[curr + 1]?.type === 'normal'
            ) {
              const jumpTo = curr + 2;
              const jumpFrom = curr;
              curr = jumpTo;
              playerTileRef.current = jumpTo;
              setPlayerTile(jumpTo);
              recordMissionProgress('climb_or_boost', 1);
              soundEngine.playKangarooBoing();
              soundEngine.playApplauseCheer();
              soundEngine.speakBanter(PLAYER_BOOST_BANTER);
              awardBonusCoins(15);
              matchPointsRef.current += 30;
              scoreRef.current += 30;
              setScore(scoreRef.current);
              const springMsg = `SURPRISE TILE #${jumpFrom}: Kangaroo Spring Jump → Tile ${jumpTo} (+15 Coins)!`;
              setStatusBanner(springMsg);
              setDramaticEvent({
                kind: 'curiosity',
                title: `TILE #${jumpFrom} SPRING JUMP!`,
                reason: `Surprise Tile #${jumpFrom} Boost`,
                detail: `Flipped Tile ${jumpFrom} → Tile ${jumpTo} (+15 Coins & +30 pts)!`,
              });
              await engine.playFunnyBounceEffect('player', jumpFrom, jumpTo);
              await delay(420);
              if (!(await waitWhilePaused(currentMatchId))) return;
              setDramaticEvent(null);
            } else {
              // Surprise for rival or fallback lucky coin party!
              if (owner === 'rival' && sparkRoll < 0.58) {
                const slipDest = Math.max(1, curr - 3);
                soundEngine.playCartoonSlip();
                soundEngine.playComedyLaugh();
                soundEngine.speakBanter(RIVAL_TRAPPED_BANTER);
                setStatusBanner(
                  `SURPRISE TILE #${curr}: ${actorName} slipped backwards to Tile ${slipDest}!`
                );
                setDramaticEvent({
                  kind: 'curiosity',
                  title: `TILE #${curr} RIVAL SLIP!`,
                  reason: `Hidden Ambush on Tile #${curr}`,
                  detail: `${actorName} tumbled back from Tile ${curr} → Tile ${slipDest}!`,
                });
                await engine.playFunnySlipEffect('rival', curr, slipDest);
                if (!(await waitWhilePaused(currentMatchId))) return;
                curr = slipDest;
                rivalTileRef.current = curr;
                setRivalTile(curr);
                setDramaticEvent(null);
              } else {
                soundEngine.playCuteGiggleChime();
                soundEngine.playFireworkBurst();
                soundEngine.playApplauseCheer();
                triggerFireworksOverlay(4200);
                if (owner === 'player') {
                  recordMissionProgress('treasure_or_star', 1);
                  awardBonusCoins(25);
                  matchPointsRef.current += 25;
                  scoreRef.current += 25;
                  setScore(scoreRef.current);
                  soundEngine.speakBanter(PLAYER_BOOST_BANTER);
                } else {
                  soundEngine.speakBanter(RIVAL_SURGE_BANTER);
                }
                const giftDetail =
                  owner === 'player'
                    ? `Surprise Tile #${curr}: Parrot Coin Party! +25 Coins & +25 pts!`
                    : `Surprise Tile #${curr}: ${actorName} hit a Lucky Coin Dance!`;
                setStatusBanner(giftDetail);
                setDramaticEvent({
                  kind: 'curiosity',
                  title: `TILE #${curr} COIN PARTY!`,
                  reason: `Hidden Surprise #${curr}`,
                  detail: giftDetail,
                });
                await engine.playHappyDanceEffect(owner, curr);
                if (!(await waitWhilePaused(currentMatchId))) return;
                setDramaticEvent(null);
              }
            }
          }
          break;
        } else {
          break;
        }
      }

      if (!(await waitWhilePaused(currentMatchId))) return;

      const inDangerZone =
        (playerTileRef.current >= 85 && playerTileRef.current < TOTAL_TILES) ||
        (rivalTileRef.current >= 85 && rivalTileRef.current < TOTAL_TILES);
      if (inDangerZone) {
        soundEngine.setBgmMood('suspense');
      } else {
        soundEngine.setBgmMood(levelRef.current % 20 === 0 ? 'boss' : 'adventure');
      }

      if (curr >= 85 && curr < TOTAL_TILES) {
        if (!finalStretchAnnouncedRef.current) {
          finalStretchAnnouncedRef.current = true;
          soundEngine.playFinalStretch();
          soundEngine.speakBanter(FINAL_STRETCH_BANTER);
          const stretchDetail = `${actorName} entered Tile ${curr}! Exact roll needed for Tile 100!`;
          setStatusBanner(`85+ DANGER ZONE! ${stretchDetail}`);
          setDramaticEvent({
            kind: 'final_stretch',
            title: '85+ DANGER ZONE!',
            reason: 'High-Suspense Final Stretch',
            detail: stretchDetail,
          });
          await delay(2600);
          if (!(await waitWhilePaused(currentMatchId))) return;
          setDramaticEvent(null);
        }
      }

      if (curr >= TOTAL_TILES) {
        if (owner === 'player') {
          const isBossVictory = levelRef.current % 20 === 0;
          soundEngine.setBgmMood('adventure');
          soundEngine.playVictoryCheer();
          soundEngine.playFireworkBurst();
          soundEngine.playApplauseCheer();
          soundEngine.playConfettiPop();
          soundEngine.speakBanter(isBossVictory ? BOSS_VICTORY_BANTER : VICTORY_BANTER);
          setShowCoinRain(true);
          triggerFireworksOverlay(4200);
          setStatusBanner(
            isBossVictory
              ? 'BOSS VICTORY! Coin Rain Celebration!'
              : 'TILE 100! Victory Coin Rain Celebration!'
          );
          setDramaticEvent({
            kind: 'victory',
            title: isBossVictory ? 'BOSS VICTORY COIN RAIN!' : 'VICTORY COIN RAIN!',
            reason: 'Tile 100 Champion',
            detail: 'Woohoo! Gold coins are raining across the arena!',
          });
          await engine.playVictoryZoom('player');
          if (!(await waitWhilePaused(currentMatchId))) return;
          setShowCoinRain(false);
          clearFireworksOverlay();
          setDramaticEvent(null);
        } else {
          soundEngine.playDefeat();
          soundEngine.speakBanter(DEFEAT_BANTER);
          setStatusBanner(`${actorName} reached Tile 100!`);
          await engine.focusOnTileForEvent('rival', TOTAL_TILES, 0xf43f5e, 1400, false);
          if (!(await waitForTurnSync(currentMatchId, 3800))) return;
        }
        finishMatch(owner, owner === 'rival' ? 'rival_finished' : undefined);
        return;
      }

      // Check Turn Limit Loss Condition after Player's turn resolves
      if (owner === 'player' && turnsRemainingRef.current <= 0) {
        finishMatch('rival', 'out_of_turns');
        return;
      }

      // Signature Mid-Match Boss Twist (Every 20th Boss Level: shifts a hazard ahead + surges Boss)
      if (
        levelRef.current % 20 === 0 &&
        !bossTwistTriggeredRef.current &&
        turnsRef.current >= 4 &&
        playerTileRef.current < 88 &&
        rivalTileRef.current < 92
      ) {
        const candidateOffsets = [4, 5, 3, 6, 7];
        const twistTileNum = candidateOffsets
          .map((off) => playerTileRef.current + off)
          .find((n) => n >= 8 && n <= 93 && tilesRef.current[n - 1]?.type === 'normal');

        if (twistTileNum) {
          bossTwistTriggeredRef.current = true;
          const bossLv = levelRef.current;
          const twistType: TileType =
            bossLv === 60 ? 'mud' : bossLv === 40 ? 'trap' : 'lion';
          const twistLabel =
            twistType === 'lion' ? 'Lion Bite Trap' : twistType === 'mud' ? 'Mud Sink Trap' : 'Red Hazard Trap';
          const updatedTiles = tilesRef.current.map((t) =>
            t.number === twistTileNum ? { ...t, type: twistType } : t
          );
          tilesRef.current = updatedTiles;
          setTiles(updatedTiles);

          const bossSurgeTo = Math.min(94, rivalTileRef.current + 2);
          soundEngine.playBossTwist();
          soundEngine.speakBanter(BOSS_TWIST_BANTER);
          const twistDetail = `${rivalNameRef.current} turned Tile ${twistTileNum} into a ${twistLabel} and surged +2 to Tile ${bossSurgeTo}!`;
          setStatusBanner(`BOSS TWIST! ${twistDetail}`);
          setDramaticEvent({
            kind: 'boss_twist',
            title: 'BOSS SIGNATURE TWIST!',
            reason: `${rivalNameRef.current} Altered the Arena`,
            detail: twistDetail,
          });

          await engine.playBossTwistEffect(twistTileNum, twistType);
          if (!(await waitWhilePaused(currentMatchId))) return;

          if (bossSurgeTo > rivalTileRef.current) {
            rivalTileRef.current = bossSurgeTo;
            setRivalTile(bossSurgeTo);
            await engine.animateTokenStep('rival', bossSurgeTo, 0xf43f5e, 240);
            if (!(await waitWhilePaused(currentMatchId))) return;
          }
          setDramaticEvent(null);
        }
      }

      // Wait until active actor's movement, zoom/reveal, AND voice callout finish cleanly before unlocking next turn
      if (!(await waitForTurnSync(currentMatchId, 4500))) return;

      if (owner === 'player') {
        if (rivalFrozenRef.current) {
          rivalFrozenRef.current = false;
          setRivalFrozen(false);
          engine.setFreezeActive(false);
          soundEngine.playFreeze();
          setStatusBanner(`${rivalNameRef.current} is Frozen! Roll again!`);
          turnRef.current = 'player';
          setTurn('player');
          isBusyRef.current = false;
          setIsBusy(false);
          return;
        }
        await runRivalTurn();
      } else {
        if (levelRef.current % 20 === 0 && bossLivesRef.current > 0) {
          const baseDamage = 11 + Math.floor(Math.random() * 6);
          const shielded = powerUpsRef.current.shieldArmed;
          const damage = shielded ? Math.ceil(baseDamage * 0.35) : baseDamage;
          const nextPlayerHealth = Math.max(0, playerHealthRef.current - damage);
          playerHealthRef.current = nextPlayerHealth;
          setPlayerHealth(nextPlayerHealth);
          engine.playBossCombatImpact(playerTileRef.current, 0xef4444, 1);
          const lifeLost = nextPlayerHealth <= 0;
          const nextPlayerLives = lifeLost ? Math.max(0, playerLivesRef.current - 1) : playerLivesRef.current;
          if (lifeLost) {
            playerLivesRef.current = nextPlayerLives;
            setPlayerLives(nextPlayerLives);
            if (nextPlayerLives > 0) { playerHealthRef.current = 100; setPlayerHealth(100); }
          }
          const counterText = lifeLost
            ? nextPlayerLives > 0
              ? `Hero chance lost! ${nextPlayerLives} chances remain. Vitality restored for the next phase.`
              : 'All three hero chances are gone. The Boss wins this trial.'
            : shielded
              ? `Shield absorbed most of the Boss counterstrike · ${damage} vitality lost.`
              : `${rivalNameRef.current} counterstrikes! ${damage} vitality lost.`;
          setStatusBanner(counterText);
          setDramaticEvent({kind:'boss_twist',
            title:lifeLost?(nextPlayerLives>0?'HERO PHASE LOST!':'LAST CHANCE LOST!'):'BOSS COUNTERSTRIKE!',
            reason:`${rivalNameRef.current} attacks back`,detail:counterText});
          await delay(850);
          if (!(await waitWhilePaused(currentMatchId))) return;
          setDramaticEvent(null);
          if (lifeLost && nextPlayerLives === 0) {
            // Combat chances do not end the board race before Tile 100.
            playerHealthRef.current = 1;
            setPlayerHealth(1);
            setStatusBanner('LAST STAND! All 3 Hero chances used — keep racing to Tile 100.');
          }
          bossStrikeUsedRef.current = false;
          setBossStrikeUsed(false);
        }
        turnRef.current = 'player';
        setTurn('player');
        isBusyRef.current = false;
        setIsBusy(false);
        setStatusBanner('Your turn! Roll the dice or arm a power-up.');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [finishMatch]
  );

  const runRivalTurn = useCallback(async () => {
    const currentMatchId = matchIdRef.current;
    const engine = engineRef.current;
    if (!engine) {
      // Never leave the HUD permanently displaying RIVAL TURN if WebGL is unavailable.
      turnRef.current = 'player';
      setTurn('player');
      isBusyRef.current = false;
      setIsBusy(false);
      setStatusBanner('Arena is reinitializing — your turn is ready.');
      return;
    }

    turnRef.current = 'rival';
    setTurn('rival');
    isBusyRef.current = true;
    setIsBusy(true);
    setStatusBanner(`${rivalNameRef.current} is rolling...`);
    await delay(580);
    if (!(await waitWhilePaused(currentMatchId))) return;

    const sixes: number[] = [];
    let finalRoll = 0;

    while (true) {
      if (!(await waitWhilePaused(currentMatchId))) return;
      let rolled = 1 + Math.floor(Math.random() * 6);
      const isBossMatch = levelRef.current % 20 === 0;
      if (isBossMatch) {
        if (rolled <= 2 && Math.random() < 0.4) {
          rolled = 3 + Math.floor(Math.random() * 3);
        }
        // Boss Rival tactically dodges some lethal hazards without feeling unfair
        const projected = rivalTileRef.current + rolled - (rivalMudRef.current ? 2 : 0);
        const targetTileData = tilesRef.current[projected - 1];
        if (
          targetTileData &&
          (targetTileData.type === 'risk' ||
            targetTileData.type === 'gotostart' ||
            targetTileData.type === 'lion') &&
          Math.random() < 0.38
        ) {
          rolled = rolled === 5 ? 4 : 5;
        }
      } else if (levelRef.current >= 61) {
        if (
          rivalTileRef.current < playerTileRef.current + 6 &&
          rolled <= 2 &&
          Math.random() < 0.55
        ) {
          rolled = 4 + Math.floor(Math.random() * 3);
        } else if (rolled === 1 && Math.random() < 0.3) {
          rolled = 4;
        }
      } else if (
        levelRef.current >= 2 &&
        rivalTileRef.current + 8 < playerTileRef.current &&
        rolled <= 2 &&
        Math.random() < 0.35
      ) {
        rolled = 4 + Math.floor(Math.random() * 2);
      }

      if (isBossMatch && bossLivesRef.current > 0 && bossHealthRef.current < 100 && rolled >= 4) {
        const recovery = rolled === 6 ? 10 : rolled === 5 ? 8 : 6;
        bossHealthRef.current = Math.min(100, bossHealthRef.current + recovery);
        setBossHealth(bossHealthRef.current);
        setStatusBanner(`Boss rallies! Dice ${rolled} restored +${recovery} Boss HP.`);
      }
      setLastRoll(rolled);
      if (playerTileRef.current >= 85 || rivalTileRef.current >= 85) {
        soundEngine.playDangerPulse();
      }
      for (let i = 0; i < 5; i++) {
        window.setTimeout(() => {
          if (matchIdRef.current === currentMatchId && !pausedRef.current) {
            soundEngine.playDiceTick(i);
          }
        }, i * 85);
      }

      await engine.animateDiceRoll(rolled, 'rival');
      if (!(await waitWhilePaused(currentMatchId))) return;

      if (rolled === 6) {
        if (sixes.length === 2) {
          soundEngine.playTripleSixCrash();
          soundEngine.playComedyLaugh();
          soundEngine.speakBanter(TRIPLE_SIX_RIVAL_BANTER);
          setCrashActor(rivalNameRef.current);
          setStatusBanner(
            `TRIPLE SIX CRASH! ${rivalNameRef.current}'s 3 rolls cancelled!`
          );
          await engine.playTripleSixCrashEffect('rival', rivalTileRef.current);
          if (!(await waitForTurnSync(currentMatchId, 4200))) return;
          setCrashActor(null);
          turnRef.current = 'player';
          setTurn('player');
          isBusyRef.current = false;
          setIsBusy(false);
          setStatusBanner('Rival crashed! Your turn — Roll Dice!');
          return;
        }

        const sumIfDone = sixes.reduce((a, b) => a + b, 0) + 6;
        const mudRelief = rivalMudRef.current ? 2 : 0;
        if (rivalTileRef.current + sumIfDone >= TOTAL_TILES + mudRelief) {
          finalRoll = sumIfDone;
          break;
        }

        sixes.push(6);
        soundEngine.playBonusSix();
        setStatusBanner(
          `${rivalNameRef.current} rolled a 6! Bonus roll (${sixes.length}/2)...`
        );
        await delay(640);
        if (!(await waitWhilePaused(currentMatchId))) return;
      } else {
        finalRoll = sixes.reduce((a, b) => a + b, 0) + rolled;
        break;
      }
    }

    const summary =
      sixes.length > 0
        ? `${rivalNameRef.current} rolled ${sixes.join(' + ')} + ${finalRoll - sixes.length * 6} = ${finalRoll}!`
        : `${rivalNameRef.current} rolled a ${finalRoll}!`;

    await resolveMovementAndTile('rival', finalRoll, summary);
  }, [resolveMovementAndTile]);

  const handleRollDice = useCallback(async () => {
    if (
      phaseRef.current !== 'playing' ||
      turnRef.current !== 'player' ||
      isBusyRef.current ||
      pausedRef.current
    ) {
      return;
    }

    const currentMatchId = matchIdRef.current;
    const engine = engineRef.current;
    if (!engine) return;

    soundEngine.unlock();
    setShowLevelTwist(false);
    isBusyRef.current = true;
    setIsBusy(true);

    const isLucky = powerUpsRef.current.luckyArmed;
    const rolled = isLucky
      ? 4 + Math.floor(Math.random() * 2)
      : 1 + Math.floor(Math.random() * 6);
    playerLastRollRef.current = rolled;

    if (levelRef.current % 20 === 0 && playerHealthRef.current < 100) {
      const recovery = rolled >= 6 ? 10 : rolled >= 5 ? 8 : rolled >= 4 ? 6 : 0;
      if (recovery > 0) {
        playerHealthRef.current = Math.min(100, playerHealthRef.current + recovery);
        setPlayerHealth(playerHealthRef.current);
        setStatusBanner(`Hero rally! Dice ${rolled} restored +${recovery} vitality.`);
      }
    }

    setLastRoll(rolled);
    setStatusBanner(
      pendingSixesRef.current.length > 0
        ? 'Rolling bonus die...'
        : 'Rolling your die...'
    );

    if (playerTileRef.current >= 85 || rivalTileRef.current >= 85) {
      soundEngine.playDangerPulse();
    }

    for (let i = 0; i < 5; i++) {
      window.setTimeout(() => {
        if (matchIdRef.current === currentMatchId && !pausedRef.current) {
          soundEngine.playDiceTick(i);
        }
      }, i * 85);
    }

    await engine.animateDiceRoll(rolled, 'player');
    if (!(await waitWhilePaused(currentMatchId))) return;

    recordMissionProgress('roll_dice', 1);

    if (rolled === 6) {
      recordMissionProgress('roll_sixes', 1);
      if (pendingSixesRef.current.length === 2) {
        pendingSixesRef.current = [];
        setPendingSixes([]);
        turnsRef.current += 1;
        turnsRemainingRef.current = Math.max(0, turnsRemainingRef.current - 1);
        setTurnsRemaining(turnsRemainingRef.current);

        soundEngine.playTripleSixCrash();
        soundEngine.playComedyLaugh();
        soundEngine.speakBanter(TRIPLE_SIX_PLAYER_BANTER);
        setCrashActor('You');
        setStatusBanner('TRIPLE SIX CRASH! All 3 rolls cancelled!');
        await engine.playTripleSixCrashEffect('player', playerTileRef.current);
        if (!(await waitForTurnSync(currentMatchId, 4200))) return;
        setCrashActor(null);

        if (turnsRemainingRef.current <= 0) {
          finishMatch('rival', 'out_of_turns');
          return;
        }
        await runRivalTurn();
        return;
      }

      const nextPending = [...pendingSixesRef.current, 6];
      const pendingSum = nextPending.reduce((a, b) => a + b, 0);
      const mudRelief = playerMudRef.current ? 2 : 0;
      const isCoinRush = getSpecialTwistForLevel(levelRef.current)?.kind === 'coin_rush';
      if (isCoinRush) {
        awardBonusCoins(15);
        soundEngine.playCoinFanfare();
      }

      if (playerTileRef.current + pendingSum >= TOTAL_TILES + mudRelief) {
        pendingSixesRef.current = [];
        setPendingSixes([]);
        await resolveMovementAndTile(
          'player',
          pendingSum,
          `Rolled ${nextPending.join(' + ')} → Checking Tile 100!`
        );
        return;
      }

      pendingSixesRef.current = nextPending;
      setPendingSixes(nextPending);
      if (!isCoinRush) {
        soundEngine.playBonusSix();
      }
      if (!(await waitForTurnSync(currentMatchId, 2000))) return;
      isBusyRef.current = false;
      setIsBusy(false);
      setStatusBanner(
        nextPending.length === 1
          ? isCoinRush
            ? 'Cursed 6! +15 Coins! Click BONUS ROLL!'
            : 'Rolled a 6! Click BONUS ROLL for another throw!'
          : isCoinRush
          ? 'Double 6 (+15 Coins)! 3rd 6 crashes!'
          : 'Double 6! Click BONUS ROLL (3rd 6 crashes!)'
      );
      return;
    }

    const sixes = pendingSixesRef.current;
    const totalSteps = sixes.reduce((a, b) => a + b, 0) + rolled;
    pendingSixesRef.current = [];
    setPendingSixes([]);

    const summary =
      sixes.length > 0
        ? `Combo ${sixes.join(' + ')} + ${rolled} = ${totalSteps} steps!`
        : isLucky
        ? `Lucky Surge rolled ${rolled} (+1 bonus)!`
        : `You rolled a ${rolled}!`;

    await resolveMovementAndTile('player', totalSteps, summary);
  }, [finishMatch, recordMissionProgress, resolveMovementAndTile, runRivalTurn, waitForTurnSync, waitWhilePaused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (activeMiniGame) {
          return;
        }
        if (miniGamesOpen) {
          e.preventDefault();
          handleCloseMiniGames();
          return;
        }
        if (spinOpen) {
          e.preventDefault();
          handleCloseSpin();
          return;
        }
        if (loginRewardsOpen) {
          e.preventDefault();
          handleCloseLoginRewards();
          return;
        }
        if (chestsOpen) {
          e.preventDefault();
          handleCloseChests();
          return;
        }
        if (missionsOpen) {
          e.preventDefault();
          handleCloseMissions();
          return;
        }
        if (phaseRef.current === 'playing') {
          e.preventDefault();
          if (pausedRef.current) handleResume();
          else handlePause();
        }
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (
          !missionsOpen &&
          !chestsOpen &&
          !spinOpen &&
          !loginRewardsOpen &&
          !miniGamesOpen &&
          !activeMiniGame &&
          phaseRef.current === 'playing' &&
          !pausedRef.current &&
          turnRef.current === 'player' &&
          !isBusyRef.current
        ) {
          e.preventDefault();
          handleRollDice();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeMiniGame,
    chestsOpen,
    handleCloseChests,
    handleCloseLoginRewards,
    handleCloseMiniGames,
    handleCloseMissions,
    handleCloseSpin,
    handlePause,
    handleResume,
    handleRollDice,
    loginRewardsOpen,
    miniGamesOpen,
    missionsOpen,
    spinOpen,
  ]);

  const handleToggleTurbo = () => {
    if (turn !== 'player' || isBusy || isPaused) return;
    if (powerUps.turboCount <= 0 && !powerUps.turboArmed) return;
    soundEngine.unlock();
    soundEngine.playPowerUp();
    const armed = !powerUps.turboArmed;
    const next = { ...powerUps, turboArmed: armed };
    powerUpsRef.current = next;
    setPowerUps(next);
    setStatusBanner(armed ? 'Turbo Armed (+2 steps)!' : 'Turbo disarmed.');
  };

  const handleToggleShield = () => {
    if (turn !== 'player' || isBusy || isPaused) return;
    if (powerUps.shieldCount <= 0 && !powerUps.shieldArmed) return;
    soundEngine.unlock();
    soundEngine.playPowerUp();
    const armed = !powerUps.shieldArmed;
    const next = { ...powerUps, shieldArmed: armed };
    powerUpsRef.current = next;
    setPowerUps(next);
    engineRef.current?.setShieldActive(armed);
    setStatusBanner(
      armed ? 'Shield Active! Blocks next Trap/Lion/Mud.' : 'Shield stowed.'
    );
  };

  const handleToggleFreeze = () => {
    if (turn !== 'player' || isBusy || isPaused || powerUps.freezeCount <= 0 || rivalFrozen) return;
    soundEngine.unlock();
    soundEngine.playFreeze();
    const next = {
      ...powerUps,
      freezeCount: Math.max(0, powerUps.freezeCount - 1),
    };
    powerUpsRef.current = next;
    setPowerUps(next);
    rivalFrozenRef.current = true;
    setRivalFrozen(true);
    engineRef.current?.setFreezeActive(true);
    setStatusBanner(`${rivalProfile.name} is Frozen!`);
  };

  const handleToggleLucky = () => {
    if (turn !== 'player' || isBusy || isPaused) return;
    if (powerUps.luckyCount <= 0 && !powerUps.luckyArmed) return;
    soundEngine.unlock();
    soundEngine.playLuckySurge();
    const armed = !powerUps.luckyArmed;
    const next = { ...powerUps, luckyArmed: armed };
    powerUpsRef.current = next;
    setPowerUps(next);
    setStatusBanner(
      armed ? 'Lucky Surge Armed (Crash-safe 4-5 +1)!' : 'Lucky Surge disarmed.'
    );
  };

  const handleUnlockToken = (tokenId: TokenStyleId, cost: number) => {
    if (coins < cost || unlockedTokens.includes(tokenId)) return;
    soundEngine.unlock();
    soundEngine.playStar();
    const nextCoins = coins - cost;
    coinsRef.current = nextCoins;
    setCoins(nextCoins);
    setUnlockedTokens((prev) => [...prev, tokenId]);
    setSelectedToken(tokenId);
    const skin = TOKEN_SKINS.find((s) => s.id === tokenId);
    if (skin) {
      engineRef.current?.setPlayerTokenStyle(skin.id, skin.primaryHex, skin.accentHex);
    }
  };

  const handleSelectToken = (tokenId: TokenStyleId) => {
    if (!unlockedTokens.includes(tokenId)) return;
    soundEngine.unlock();
    soundEngine.playPowerUp();
    setSelectedToken(tokenId);
    const skin = TOKEN_SKINS.find((s) => s.id === tokenId);
    if (skin) {
      engineRef.current?.setPlayerTokenStyle(skin.id, skin.primaryHex, skin.accentHex);
    }
  };

  const handleResetCamera = () => {
    engineRef.current?.resetCameraView();
  };

  const handleToggleMute = () => {
    const next = !muted;
    mutedRef.current = next;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleToggleVoiceLang = () => {
    soundEngine.unlock();
    const next: VoiceLanguage = voiceLang === 'en' ? 'hi' : 'en';
    setVoiceLang(next);
    soundEngine.setVoiceLanguage(next);
    soundEngine.speak(
      next === 'hi' ? 'हिंदी आवाज़ चालू है!' : 'English voice active!',
      next
    );
  };

  const handleOpenMenu = () => {
    matchIdRef.current += 1;
    pausedRef.current = false;
    soundSettingsAutoPausedRef.current = false;
    missionsAutoPausedRef.current = false;
    soundEngine.setPaused(false);
    soundEngine.stopSpeech();
    tileChallengeResolverRef.current?.(null);
    tileChallengeResolverRef.current = null;
    tileMiniGameResolverRef.current?.(null);
    tileMiniGameResolverRef.current = null;
    tileMiniGameResultRef.current = null;
    setActiveTileChallenge(null);
    setActiveMiniGame(null);
    setSoundSettingsOpen(false);
    setIsPaused(false);
    setShowCoinRain(false);
    clearFireworksOverlay();
    soundEngine.setBgmMood('adventure');
    engineRef.current?.clearCameraFocus();
    engineRef.current?.setPaused(false);
    if (!mutedRef.current) {
      soundEngine.startBgm();
    }
    flushPauseWaiters();
    isBusyRef.current = false;
    setIsBusy(false);
    setMatchResult(null);
    setShowLevelTwist(false);
    setCrashActor(null);
    setDramaticEvent(null);
    finalStretchAnnouncedRef.current = false;
    bossTwistTriggeredRef.current = false;
    curiosityCooldownRef.current = 0;
    setPhase('menu');
  };

  const isFinalStretch =
    phase === 'playing' &&
    !matchResult &&
    ((playerTile >= 85 && playerTile < TOTAL_TILES) ||
      (rivalTile >= 85 && rivalTile < TOTAL_TILES));

  const claimableMissionsCount = dailyMissions.missions.filter(
    (m) => m.progress >= m.target && !m.claimed
  ).length;

  const unclaimedChestsCount = mysteryChests.filter((c) => !c.opened).length;

  const availableSpinsCount =
    (luckySpinState.dailyFreeUsed ? 0 : 1) + Math.max(0, luckySpinState.bonusSpins);

  const loginRewardReady = isLoginRewardClaimableToday(loginRewardsState);

  const milestoneMiniGame =
    matchResult?.winner === 'player' && isMiniGameMilestoneLevel(matchResult.level)
      ? getMiniGameForMilestoneLevel(matchResult.level)
      : null;

  const handleAdvanceFromResult = () => {
    if (milestoneMiniGame && matchResult) {
      soundEngine.unlock();
      soundEngine.playClick();
      setActiveMiniGame({
        game: milestoneMiniGame,
        milestoneLevel: matchResult.level,
        nextLevelAfter:
          matchResult.level >= 100 ? null : Math.min(100, matchResult.level + 1),
        isPractice: false,
      });
      engineRef.current?.playMiniGameBackdropPulse(milestoneMiniGame.accentHex);
      return;
    }
    launchLevelWithMode(Math.min(100, level + 1), mode);
  };

  const handleExitActiveMiniGame = () => {
    if (activeMiniGame?.tileEventConfig) {
      const outcome = tileMiniGameResultRef.current;
      tileMiniGameResultRef.current = null;
      setActiveMiniGame(null);
      const resolveTile = tileMiniGameResolverRef.current;
      tileMiniGameResolverRef.current = null;
      resolveTile?.(outcome ?? { won: false, extraCoins: 0 });
      return;
    }

    const pendingNext = activeMiniGame?.nextLevelAfter ?? null;
    const wasPractice = activeMiniGame?.isPractice ?? false;
    setActiveMiniGame(null);
    engineRef.current?.resetBoardViewForMatch();
    engineRef.current?.resetTokenPositions();

    if (pendingNext) {
      launchLevelWithMode(pendingNext, mode);
    } else if (wasPractice) {
      setMiniGamesOpen(true);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#070b1a]">
      <div
        className={`astra-arena-cosmos ${phase === 'playing' ? 'astra-arena-cosmos-gameplay' : ''}`}
        aria-hidden="true"
        style={
          phase === 'playing'
            ? {
                background: `radial-gradient(ellipse at 50% 22%, ${theme.skyBottom}66 0%, transparent 58%), radial-gradient(ellipse at 12% 82%, ${theme.accentCss}38 0%, transparent 36%), linear-gradient(180deg, ${theme.skyTop} 0%, ${theme.skyBottom} 100%)`,
              }
            : undefined
        }
      >
        <span className="astra-arena-twinkle-layer astra-arena-twinkle-a" />
        <span className="astra-arena-twinkle-layer astra-arena-twinkle-b" />
        <span className="astra-arena-twinkle-layer astra-arena-twinkle-c" />
      </div>
      <div ref={canvasMountRef} className="fixed inset-0 z-[1] h-full w-full" />

      {webglLost && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090d1a] p-6 text-center">
          <h2 className="font-display text-2xl font-bold text-white">
            3D Arena Paused
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-300">
            Graphics context was interrupted by the browser. Reload to resume your match.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-amber-400 px-5 py-2.5 font-display text-sm font-bold text-slate-950 cursor-pointer"
          >
            Reload Arena
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="astra-rotate-guide" role="status" aria-live="polite">
          <div className="astra-rotate-guide-card">
            <div className="astra-rotate-phone" aria-hidden="true">▯</div>
            <div className="text-[10px] font-black uppercase tracking-[.24em] text-cyan-200">ASTRA ROLL · ARENA MODE</div>
            <h2 className="mt-2 text-2xl font-black text-white">Rotate to Landscape</h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-300">Turn your phone sideways to see the complete 3D board and both action panels.</p>
            <div className="mt-4 text-[10px] font-bold uppercase tracking-[.16em] text-amber-200">Designed for a wide-screen adventure</div>
          </div>
        </div>
      )}

      {phase === 'playing' && (
        <GameHUD
          level={level}
          theme={theme}
          mode={mode}
          rivalName={rivalProfile.name}
          turn={turn}
          isBusy={isBusy}
          isPaused={isPaused}
          playerTile={playerTile}
          rivalTile={rivalTile}
          turnsRemaining={turnsRemaining}
          coins={coins}
          score={score}
          winStreak={winStreak}
          lastRoll={lastRoll}
          pendingSixes={pendingSixes}
          statusBanner={statusBanner}
          powerUps={powerUps}
          rivalFrozen={rivalFrozen}
          playerMudSlowed={playerMudSlowed}
          rivalMudSlowed={rivalMudSlowed}
          muted={muted}
          voiceLang={voiceLang}
          isFinalStretch={isFinalStretch}
          claimableMissionsCount={claimableMissionsCount}
          isBossLevel={Boolean(specialTwist?.isBoss)}
          bossName={rivalProfile.name}
          bossHealth={bossHealth}
          playerHealth={playerHealth}
          bossLives={bossLives}
          playerLives={playerLives}
          bossStrikeUsed={bossStrikeUsed}
          onBossStrike={handleBossStrike}
          onRollDice={handleRollDice}
          onToggleTurbo={handleToggleTurbo}
          onToggleShield={handleToggleShield}
          onToggleFreeze={handleToggleFreeze}
          onToggleLucky={handleToggleLucky}
          onSwitchMode={(nextMode) => launchLevelWithMode(level, nextMode)}
          onResetCamera={handleResetCamera}
          onToggleMute={handleToggleMute}
          onToggleVoiceLang={handleToggleVoiceLang}
          onOpenSoundSettings={handleOpenSoundSettings}
          onOpenMissions={handleOpenMissions}
          onPause={handlePause}
        />
      )}

      <CoinRainOverlay visible={phase === 'playing' && showCoinRain && !isPaused} />
      <FireworkSparkleOverlay
        visible={phase === 'playing' && showFireworks && !isPaused}
      />

      <PauseModal
        visible={
          phase === 'playing' &&
          isPaused &&
          !missionsOpen &&
          !chestsOpen &&
          !soundSettingsOpen
        }
        level={level}
        claimableMissionsCount={claimableMissionsCount}
        onResume={handleResume}
        onSelectLevel={(lvl) => launchLevelWithMode(lvl, mode)}
        onOpenMissions={handleOpenMissions}
        onOpenSoundSettings={handleOpenSoundSettings}
        onMainMenu={handleOpenMenu}
      />

      <LevelTwistBanner
        theme={theme}
        groupTwist={groupTwist}
        specialTwist={specialTwist}
        visible={
          phase === 'playing' &&
          showLevelTwist &&
          !crashActor &&
          !isPaused &&
          !missionsOpen &&
          !chestsOpen &&
          !activeTileChallenge &&
          !activeMiniGame
        }
        onDismiss={() => setShowLevelTwist(false)}
      />

      <CrashAlertBanner
        visible={Boolean(crashActor) && !isPaused}
        actorName={crashActor ?? ''}
      />

      <DramaticEventBanner
        event={dramaticEvent}
        visible={
          phase === 'playing' &&
          !isPaused &&
          !missionsOpen &&
          !chestsOpen &&
          !crashActor &&
          !showLevelTwist &&
          !activeTileChallenge &&
          !activeMiniGame
        }
      />

      <SplashScreen
        visible={phase === 'splash'}
        onSkip={() => {
          soundEngine.unlock();
          setPhase('menu');
        }}
      />

      <MainMenuModal
        visible={phase === 'menu'}
        maxUnlockedLevel={maxUnlockedLevel}
        coins={coins}
        totalScore={score}
        winStreak={winStreak}
        bestStreak={bestStreak}
        mode={mode}
        unlockedTokens={unlockedTokens}
        selectedToken={selectedToken}
        muted={muted}
        voiceLang={voiceLang}
        claimableMissionsCount={claimableMissionsCount}
        unclaimedChestsCount={unclaimedChestsCount}
        availableSpinsCount={availableSpinsCount}
        loginRewardReady={loginRewardReady}
        unlockedMiniGamesCount={miniGamesProgress.unlockedIds.length}
        onSelectMode={(nextMode) => {
          soundEngine.unlock();
          setMode(nextMode);
          modeRef.current = nextMode;
        }}
        onPlayLevel={(lvl) => launchLevelWithMode(lvl, mode)}
        onUnlockToken={handleUnlockToken}
        onSelectToken={handleSelectToken}
        onToggleMute={handleToggleMute}
        onToggleVoiceLang={handleToggleVoiceLang}
        onOpenSoundSettings={handleOpenSoundSettings}
        onOpenMissions={handleOpenMissions}
        onOpenChests={handleOpenChests}
        onOpenSpin={handleOpenSpin}
        onOpenLoginRewards={handleOpenLoginRewards}
        onOpenMiniGames={handleOpenMiniGames}
      />

      <MatchmakingModal
        visible={phase === 'matchmaking'}
        foundRival={foundRival}
        onCancel={() => launchLevelWithMode(level, 'ai')}
      />

      <GameResultModal
        result={phase === 'finished' ? matchResult : null}
        winStreak={winStreak}
        bestStreak={bestStreak}
        nextThemeName={nextTheme.name}
        claimableMissionsCount={claimableMissionsCount}
        unclaimedChestsCount={unclaimedChestsCount}
        availableSpinsCount={availableSpinsCount}
        milestoneMiniGameTitle={milestoneMiniGame?.title ?? null}
        onNextLevel={handleAdvanceFromResult}
        onInstantRematch={handleInstantRematch}
        onSwitchMode={() =>
          launchLevelWithMode(level, mode === 'ai' ? 'online' : 'ai')
        }
        onOpenMissions={handleOpenMissions}
        onOpenChests={handleOpenChests}
        onOpenSpin={handleOpenSpin}
        onMainMenu={handleOpenMenu}
      />

      <DailyMissionsModal
        visible={missionsOpen}
        missionsState={dailyMissions}
        onClaimMission={handleClaimMission}
        onClose={handleCloseMissions}
      />

      <MysteryChestModal
        visible={chestsOpen}
        chests={mysteryChests}
        lastOpenedChest={lastOpenedChest}
        onOpenChest={handleOpenMysteryChest}
        onClose={handleCloseChests}
      />

      <LuckySpinModal
        visible={spinOpen}
        spinState={luckySpinState}
        onCompleteSpin={handleCompleteSpin}
        onClose={handleCloseSpin}
      />

      <LoginRewardsModal
        visible={loginRewardsOpen}
        loginState={loginRewardsState}
        onClaimToday={handleClaimLoginReward}
        onClose={handleCloseLoginRewards}
      />

      <MiniGamesCollectionModal
        visible={miniGamesOpen}
        progress={miniGamesProgress}
        testUnlockAll={testMiniGamesUnlockAll}
        onToggleTestUnlockAll={() => {
          soundEngine.playClick();
          setTestMiniGamesUnlockAll((prev) => !prev);
        }}
        onPlayMiniGame={handlePlayPracticeMiniGame}
        onClose={handleCloseMiniGames}
      />

      <MysteryMiniGameModal
        visible={Boolean(activeMiniGame)}
        game={activeMiniGame?.game ?? null}
        milestoneLevel={activeMiniGame?.milestoneLevel ?? null}
        nextLevelAfter={activeMiniGame?.nextLevelAfter ?? null}
        isPracticeMode={activeMiniGame?.isPractice ?? false}
        tileEventConfig={activeMiniGame?.tileEventConfig ?? null}
        selectedToken={selectedToken}
        onActionBurst={(kind, accentHex) => {
          engineRef.current?.playMiniGameActionBurst(kind, accentHex);
        }}
        onComplete={handleCompleteMiniGame}
        onSkipOrExit={handleExitActiveMiniGame}
      />

      <TileChallengeModal
        visible={Boolean(activeTileChallenge)}
        challenge={activeTileChallenge}
        voiceLang={voiceLang}
        shieldArmed={powerUps.shieldArmed}
        onResolve={(res) => {
          const resolveFn = tileChallengeResolverRef.current;
          tileChallengeResolverRef.current = null;
          resolveFn?.(res);
        }}
      />

      <SoundSettingsModal
        visible={soundSettingsOpen}
        audioSettings={audioSettings}
        muted={muted}
        voiceLang={voiceLang}
        voiceStyle={voiceStyle}
        onChangeAudioSettings={handleChangeAudioSettings}
        onToggleMute={handleToggleMute}
        onToggleVoiceLang={handleToggleVoiceLang}
        onSelectVoiceStyle={handleSelectVoiceStyle}
        onTestVoice={() => {
          soundEngine.unlock();
          soundEngine.setVoiceStyle(voiceStyle);
          const persona =
            voiceStyle === 'masti_host'
              ? 'host'
              : voiceStyle === 'natkhat_commentator'
                ? 'tease'
                : 'cartoon';
          const sampleLine =
            voiceLang === 'hi'
              ? voiceStyle === 'masti_host'
                ? 'स्वागत है बॉस! आज बोर्ड क्लैश एरीना में मचेगा असली धमाल!'
                : voiceStyle === 'natkhat_commentator'
                  ? 'ओहो! पासा संभाल के फेंकना, आगे शेर और कीचड़ दोनों ताक में हैं!'
                  : 'हाहा! चुलबुल अंदाज़ में पासा उछालो, अब आएगा डबल मज़ा!'
              : voiceStyle === 'masti_host'
                ? 'Welcome to Board Clash Arena! Lock in, roll big, and steal the crown!'
                : voiceStyle === 'natkhat_commentator'
                  ? 'Hehe, watch your step! One slippery banana or lion bite and the crowd goes wild!'
                  : 'Woohoo! Bouncy kid mode activated—let us bounce straight to Tile 100!';
          soundEngine.speak(sampleLine, voiceLang, persona);
        }}
        onTestSfx={() => {
          soundEngine.unlock();
          soundEngine.playCuteGiggleChime();
          soundEngine.playFireworkBurst();
        }}
        onResetDefaults={handleResetAudioDefaults}
        onClose={handleCloseSoundSettings}
      />
    </div>
  );
}
