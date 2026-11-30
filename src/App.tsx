import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameResultModal } from './components/GameResultModal';
import {
  CoinRainOverlay,
  CrashAlertBanner,
  DramaticEventBanner,
  LevelTwistBanner,
} from './components/LevelTwistBanner';
import { MainMenuModal } from './components/MainMenuModal';
import { MatchmakingModal } from './components/MatchmakingModal';
import { PauseModal } from './components/PauseModal';
import { SplashScreen } from './components/SplashScreen';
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
  DramaticEventNotice,
  GameMode,
  GamePhase,
  MatchResult,
  PowerUpsState,
  RivalProfile,
  TileData,
  TileType,
  TokenStyleId,
  TurnOwner,
  VoiceLanguage,
} from './types/game';
import { generateBoardTiles, TOTAL_TILES } from './utils/boardGenerator';
import { soundEngine } from './utils/soundEngine';

const STORAGE_KEY = 'board_clash_100_save_v1';

interface SavedProgress {
  maxUnlockedLevel: number;
  coins: number;
  totalScore: number;
  winStreak: number;
  unlockedTokens: TokenStyleId[];
  selectedToken: TokenStyleId;
  voiceLanguage: VoiceLanguage;
}

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        maxUnlockedLevel: Math.max(1, Math.min(100, parsed.maxUnlockedLevel ?? 1)),
        coins: Math.max(0, parsed.coins ?? 50),
        totalScore: Math.max(0, parsed.totalScore ?? 0),
        winStreak: Math.max(0, parsed.winStreak ?? 0),
        unlockedTokens:
          Array.isArray(parsed.unlockedTokens) && parsed.unlockedTokens.length > 0
            ? parsed.unlockedTokens
            : ['knight'],
        selectedToken: parsed.selectedToken ?? 'knight',
        voiceLanguage: parsed.voiceLanguage === 'hi' ? 'hi' : 'en',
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
    unlockedTokens: ['knight'],
    selectedToken: 'knight',
    voiceLanguage: 'en',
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
  const [showCoinRain, setShowCoinRain] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [showLevelTwist, setShowLevelTwist] = useState(false);
  const [crashActor, setCrashActor] = useState<string | null>(null);
  const [dramaticEvent, setDramaticEvent] = useState<DramaticEventNotice | null>(null);

  // Refs for async turn safety
  const matchIdRef = useRef(0);
  const pausedRef = useRef(false);
  const mutedRef = useRef(false);
  const pauseResolversRef = useRef<Array<() => void>>([]);
  const playerTileRef = useRef(1);
  const rivalTileRef = useRef(1);
  const turnsRemainingRef = useRef(
    getTurnLimitForLevel(initialSave.maxUnlockedLevel)
  );
  const scoreRef = useRef(initialSave.totalScore);
  const coinsRef = useRef(initialSave.coins);
  const maxUnlockedRef = useRef(initialSave.maxUnlockedLevel);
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
  const rivalNameRef = useRef(rivalProfile.name);
  const winStreakRef = useRef(winStreak);
  const lastAnnouncedGroupRef = useRef<number | null>(null);
  const tileStreakRef = useRef(0);
  const finalStretchAnnouncedRef = useRef(false);
  const bossTwistTriggeredRef = useRef(false);
  const curiosityCooldownRef = useRef(0);
  const isBusyRef = useRef(false);
  const turnRef = useRef<TurnOwner>('player');
  const phaseRef = useRef<GamePhase>('splash');

  tilesRef.current = tiles;
  levelRef.current = level;
  modeRef.current = mode;
  rivalNameRef.current = rivalProfile.name;
  winStreakRef.current = winStreak;
  phaseRef.current = phase;
  coinsRef.current = coins;
  maxUnlockedRef.current = maxUnlockedLevel;
  mutedRef.current = muted;

  // Sync voice language & persist progress whenever core profile metrics change
  useEffect(() => {
    soundEngine.setVoiceLanguage(voiceLang);
    try {
      const payload: SavedProgress = {
        maxUnlockedLevel,
        coins,
        totalScore: score,
        winStreak,
        unlockedTokens,
        selectedToken,
        voiceLanguage: voiceLang,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [maxUnlockedLevel, coins, score, winStreak, unlockedTokens, selectedToken, voiceLang]);

  const theme = getThemeForLevel(level);
  const nextTheme = getThemeForLevel(Math.min(100, level + 1));
  const groupTwist = getLevelGroupTwist(level);
  const specialTwist = getSpecialTwistForLevel(level);

  useEffect(() => {
    if (!showLevelTwist) return;
    const t = window.setTimeout(() => setShowLevelTwist(false), 5500);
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
    }, 2500);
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

  const handlePause = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    pausedRef.current = true;
    setIsPaused(true);
    engineRef.current?.setPaused(true);
    soundEngine.stopBgm();
  }, []);

  const handleResume = useCallback(() => {
    pausedRef.current = false;
    setIsPaused(false);
    engineRef.current?.setPaused(false);
    if (!mutedRef.current) {
      soundEngine.startBgm();
    }
    flushPauseWaiters();
  }, [flushPauseWaiters]);

  const awardBonusCoins = useCallback((amount: number) => {
    if (amount <= 0) return;
    const nextCoins = coinsRef.current + amount;
    coinsRef.current = nextCoins;
    setCoins(nextCoins);
  }, []);

  const startFreshMatch = useCallback(
    (targetLevel: number, targetMode: GameMode, rival: RivalProfile) => {
      matchIdRef.current += 1;
      pausedRef.current = false;
      setIsPaused(false);
      setShowCoinRain(false);
      engineRef.current?.setPaused(false);
      flushPauseWaiters();
      const newTiles = generateBoardTiles(targetLevel);
      const newTheme = getThemeForLevel(targetLevel);
      const targetGroup = getLevelGroupTwist(targetLevel);
      const targetSpecial = getSpecialTwistForLevel(targetLevel);
      const freshPowerUps = getInitialPowerUpsForLevel(targetLevel);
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
      finalStretchAnnouncedRef.current = false;
      bossTwistTriggeredRef.current = false;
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

  const finishMatch = useCallback(
    (winner: TurnOwner, lossReason?: 'rival_finished' | 'out_of_turns') => {
      const isWin = winner === 'player';
      const currentTheme = getThemeForLevel(levelRef.current);
      const special = getSpecialTwistForLevel(levelRef.current);
      const isBossLevel = Boolean(special?.isBoss);
      const bossCoinBonus = isWin && isBossLevel ? (special?.bossCoinBonus ?? 180) : 0;

      const clearBonus = isWin ? 200 + levelRef.current * 45 + (isBossLevel ? 250 : 0) : 35;
      const earnedScore = matchPointsRef.current + clearBonus;
      const newTotalScore = scoreRef.current + earnedScore;

      const earnedCoins =
        (isWin
          ? 70 + Math.min(80, levelRef.current * 5) + starsRef.current * 15
          : 20 + starsRef.current * 5) + bossCoinBonus;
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

      const nextStreak = isWin ? winStreakRef.current + 1 : 0;
      winStreakRef.current = nextStreak;
      setWinStreak(nextStreak);

      soundEngine.setBgmMood('adventure');
      setShowCoinRain(false);
      setDramaticEvent(null);
      setStatusBanner(isWin ? 'Victory! Tile 100 Champion!' : 'Match Complete!');

      if (isWin) {
        soundEngine.playVictory();
      } else {
        soundEngine.playDefeat();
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
      });
    },
    []
  );

  const resolveMovementAndTile = useCallback(
    async (owner: TurnOwner, rawSteps: number, rollSummary: string) => {
      const currentMatchId = matchIdRef.current;
      const engine = engineRef.current;
      if (!engine) return;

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
        setStatusBanner(
          `Need exact ${needed} to hit 100! ${actorName} rolled ${steps} — stayed on ${startTile}.`
        );

        if (owner === 'player') {
          turnsRef.current += 1;
          turnsRemainingRef.current = Math.max(0, turnsRemainingRef.current - 1);
          setTurnsRemaining(turnsRemainingRef.current);
        }

        await delay(750);
        if (!(await waitWhilePaused(currentMatchId))) return;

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
        await engine.animateTokenStep(owner, curr, ringColor, 195);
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
          soundEngine.playConfettiPop();
          soundEngine.speakCallout(
            isBossVictory
              ? 'Yay! We beat the Boss! Coin rain party!'
              : 'Yay! We are the number one champion! Coin rain!',
            isBossVictory
              ? 'हुर्रे! हमने महाबली को हरा दिया! सिक्कों की बारिश!'
              : 'हुर्रे! हम जीत गए! सिक्कों की बारिश!'
          );
          setShowCoinRain(true);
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
          setDramaticEvent(null);
        }
        finishMatch(owner, owner === 'rival' ? 'rival_finished' : undefined);
        return;
      }

      const landed = tilesRef.current[curr - 1];
      const special = getSpecialTwistForLevel(levelRef.current);
      const isHazardRush = levelRef.current >= 21 && levelRef.current <= 40;
      const isRivalStreaks = levelRef.current >= 61 && levelRef.current <= 80;
      const isStampedeEvent = special?.kind === 'stampede';
      const isCoinRushEvent = special?.kind === 'coin_rush';

      if (landed) {
        if (landed.type === 'ladder' && landed.linkTo) {
          const dest = landed.linkTo;
          soundEngine.playLadderClimb();
          soundEngine.speakCallout(
            'Yay! Climbing up the tall ladder!',
            'हुर्रे! सीढ़ी से ऊपर जा रहे हैं!'
          );
          setStatusBanner(`${actorName} climbs a 3D Ladder! ${curr} → ${dest}!`);
          setDramaticEvent({
            kind: 'ladder',
            title: 'CLIMBING THE LADDER!',
            reason: 'Step-by-Step Slow-Mo Climb',
            detail: `${actorName}: Tile ${curr} → Tile ${dest}${owner === 'player' ? ' (+35 pts)' : ''}`,
          });
          if (owner === 'player') {
            matchPointsRef.current += 35;
            scoreRef.current += 35;
            setScore(scoreRef.current);
          }
          await engine.playLadderClimbEffect(owner, curr, dest, (rungIdx) => {
            if (matchIdRef.current === currentMatchId && !pausedRef.current) {
              soundEngine.playLadderRung(rungIdx);
            }
          });
          if (!(await waitWhilePaused(currentMatchId))) return;
          curr = dest;
          if (owner === 'player') {
            playerTileRef.current = curr;
            setPlayerTile(curr);
          } else {
            rivalTileRef.current = curr;
            setRivalTile(curr);
          }
          setDramaticEvent(null);
        } else if (landed.type === 'snake' && landed.linkTo) {
          const dest = landed.linkTo;
          soundEngine.playSnakeBite();
          if (owner === 'rival') {
            window.setTimeout(() => {
              if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                soundEngine.playRivalTrapped();
              }
            }, 420);
            soundEngine.speakCallout(
              'Yay! Snake got the rival! Bye bye rival!',
              'अरे वाह! विरोधी को साँप ने पकड़ लिया! नीचे फिसल गया!'
            );
          } else {
            soundEngine.speakCallout(
              'Oh no! Silly snake bite! Sliding down!',
              'अरे रे! साँप ने पकड़ लिया! नीचे फिसल गए!'
            );
          }
          if (owner === 'player') tileStreakRef.current = 0;
          setStatusBanner(
            owner === 'rival'
              ? `GOTCHA! ${actorName} hit a 3D Snake! Slid ${curr} → ${dest}!`
              : `${actorName} got a Snake Bite! ${curr} → ${dest}!`
          );
          setDramaticEvent({
            kind: 'snake',
            title: owner === 'rival' ? 'RIVAL SNAKE BITE!' : 'SNAKE BITE!',
            reason: owner === 'rival' ? 'Rival Trapped on 3D Snake!' : 'Slid Down 3D Snake',
            detail: `${actorName}: Tile ${curr} → Tile ${dest}`,
          });
          await engine.playSnakeBiteEffect(owner, curr, dest);
          if (!(await waitWhilePaused(currentMatchId))) return;
          curr = dest;
          if (owner === 'player') {
            playerTileRef.current = curr;
            setPlayerTile(curr);
          } else {
            rivalTileRef.current = curr;
            setRivalTile(curr);
          }
          setDramaticEvent(null);
        } else if (landed.type === 'portal' && landed.linkTo) {
          let warpHops = 0;
          let warpFrom = curr;
          while (warpHops < 3) {
            const tileAtCurr = tilesRef.current[curr - 1];
            if (!tileAtCurr || tileAtCurr.type !== 'portal' || !tileAtCurr.linkTo) {
              break;
            }
            const dest = tileAtCurr.linkTo;
            warpHops += 1;
            soundEngine.playPortalJump();
            if (warpHops === 1) {
              soundEngine.speakCallout(
                'Zoom! Magic portal jump!',
                'जादुई द्वार से छलांग! अरे वाह!'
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
              reason: 'Dimensional Slow-Mo Leap',
              detail: `${actorName}: Tile ${warpFrom} → Tile ${dest}${owner === 'player' ? ' (+35 pts)' : ''}`,
            });
            if (owner === 'player') {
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
        } else if (landed.type === 'gotostart') {
          const shielded = owner === 'player' && powerUpsRef.current.shieldArmed;
          if (shielded) {
            soundEngine.playShieldBlock();
            soundEngine.speakCallout(
              'Yay! Super shield saved us!',
              'हुर्रे! हमारे सुरक्षा कवच ने बचा लिया!'
            );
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
              reason: 'Blocked Go To Start Trap',
              detail: shieldMsg,
            });
            await engine.playGoToStartEffect(owner, curr, true);
            if (!(await waitWhilePaused(currentMatchId))) return;
            setDramaticEvent(null);
          } else {
            soundEngine.playLionRoar();
            if (owner === 'rival') {
              window.setTimeout(() => {
                if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                  soundEngine.playRivalTrapped();
                }
              }, 450);
              soundEngine.speakCallout(
                'Rival flew all the way back to start! Yay!',
                'अरे वाह! विरोधी सीधा एक नंबर पर चला गया!'
              );
            } else {
              soundEngine.speakCallout(
                'Uh oh! Back to tile one! No worries, we can climb again!',
                'अरे बाप रे! एक नंबर पर वापस आ गए! कोई बात नहीं, फिर से चलेंगे!'
              );
            }
            if (owner === 'player') {
              tileStreakRef.current = 0;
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
              reason: owner === 'rival' ? 'Rival Trapped!' : 'Trap Triggered',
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
        } else if (landed.type === 'lion') {
          const shielded = owner === 'player' && powerUpsRef.current.shieldArmed;
          if (shielded) {
            soundEngine.playShieldBlock();
            soundEngine.speakCallout(
              'Yay! Shield stopped the big lion!',
              'हुर्रे! सुरक्षा कवच ने बड़े शेर को रोक दिया!'
            );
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
              reason: 'Blocked Lion Bite Trap',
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
                }
              }, 500);
              soundEngine.speakCallout(
                'Lion uncle scared the rival!',
                'अरे वाह! शेर दादा ने विरोधी को डरा दिया!'
              );
            } else {
              soundEngine.speakCallout(
                'Watch out! Lion uncle is coming! Hop back four steps!',
                'बचाओ! शेर दादा आ गए! चार कदम पीछे!'
              );
            }
            if (owner === 'player') {
              tileStreakRef.current = 0;
              if (isHazardRush) awardBonusCoins(15);
            }
            const lionMsg =
              owner === 'rival'
                ? `CHOMP! ${actorName} got Lion-Bitten! Knocked back to Tile ${biteTarget}!`
                : isHazardRush
                ? `Lion Bite Trap! Back to ${biteTarget} (+15 Risk Coins!)`
                : `Lion Bite Trap! ${actorName} knocked back to ${biteTarget}!`;
            setStatusBanner(lionMsg);
            setDramaticEvent({
              kind: 'lion',
              title: owner === 'rival' ? 'RIVAL LION BITE!' : 'LION BITE!',
              reason: owner === 'rival' ? 'Rival Ambushed!' : 'Wild Predator Ambush',
              detail: `${actorName} knocked back ${curr} → Tile ${biteTarget}!`,
            });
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
            setDramaticEvent(null);
          }
        } else if (landed.type === 'mud') {
          const shielded = owner === 'player' && powerUpsRef.current.shieldArmed;
          if (shielded) {
            soundEngine.playShieldBlock();
            soundEngine.speakCallout(
              'Clean shoes! Shield blocked the mud!',
              'जूते साफ़ रहे! सुरक्षा कवच ने कीचड़ से बचा लिया!'
            );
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
              reason: 'Blocked Mud Trap',
              detail: shieldMsg,
            });
            await engine.playMudTrapEffect(owner, curr, true);
            if (!(await waitWhilePaused(currentMatchId))) return;
            setDramaticEvent(null);
          } else {
            soundEngine.playMudSlow();
            if (owner === 'rival') {
              window.setTimeout(() => {
                if (matchIdRef.current === currentMatchId && !pausedRef.current) {
                  soundEngine.playRivalTrapped();
                }
              }, 420);
              soundEngine.speakCallout(
                'Silly rival fell in sticky mud!',
                'अरे वाह! विरोधी कीचड़ में फँस गया!'
              );
            } else {
              soundEngine.speakCallout(
                'Splash! Into the squishy mud!',
                'अरे रे! हम तो कीचड़ में फँस गए!'
              );
            }
            const mudEmergeTile = Math.max(1, curr - 1);
            if (owner === 'player') {
              tileStreakRef.current = 0;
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
              reason:
                owner === 'rival'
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
          }
        } else if (landed.type === 'boost') {
          soundEngine.playKangarooBoing();
          const boostDelta = isStampedeEvent ? 3 : 2;
          const boostTarget = Math.min(TOTAL_TILES, curr + boostDelta);
          const startFrom = curr;
          if (owner === 'player') {
            soundEngine.speakCallout(
              'Kangaroo flip jump! Super boost!',
              'कंगारू जैसी ऊँची छलांग! बहुत बढ़िया!'
            );
            let bonusPts = 25;
            let bannerMsg = isStampedeEvent
              ? `Stampede Flip Boost! +3 → Tile ${boostTarget}!`
              : `${actorName} did a Kangaroo Flip Boost! +2 → Tile ${boostTarget}!`;
            if (isRivalStreaks) {
              tileStreakRef.current += 1;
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
            setStatusBanner(bannerMsg);
          } else {
            setStatusBanner(
              `${actorName} bounced on ${isStampedeEvent ? 'Stampede' : 'Green'} Boost! +${boostDelta} → Tile ${boostTarget}!`
            );
          }
          curr = boostTarget;
          if (owner === 'player') {
            playerTileRef.current = curr;
            setPlayerTile(curr);
          } else {
            rivalTileRef.current = curr;
            setRivalTile(curr);
          }
          await engine.playFunnyBounceEffect(owner, startFrom, boostTarget);
          if (!(await waitWhilePaused(currentMatchId))) return;
        } else if (landed.type === 'trap') {
          if (owner === 'player' && powerUpsRef.current.shieldArmed) {
            soundEngine.playShieldBlock();
            soundEngine.speakCallout(
              'Yay! Shield saved us again!',
              'हुर्रे! सुरक्षा कवच ने फिर बचा लिया!'
            );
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
            setStatusBanner(
              bonusCoins > 0
                ? `Shield Blocked Red Trap on Tile ${curr}! (+30 pts & +${bonusCoins} Coins!)`
                : `Shield Blocked Red Trap on Tile ${curr}! (+30 pts)`
            );
            await delay(400);
            if (!(await waitWhilePaused(currentMatchId))) return;
          } else {
            const trapTarget = Math.max(1, curr - 2);
            if (owner === 'rival') {
              soundEngine.playCartoonSlip();
              soundEngine.speakCallout(
                'Silly rival fell in a trap!',
                'अरे वाह! विरोधी जाल में फँस गया!'
              );
              setDramaticEvent({
                kind: 'curiosity',
                title: 'RIVAL TRAPPED!',
                reason: 'Busted by Red Trap',
                detail: `WHOOPS! ${actorName} stepped on a Red Trap! Back to Tile ${trapTarget}!`,
              });
            } else {
              soundEngine.playTrap();
              tileStreakRef.current = 0;
              if (isHazardRush) awardBonusCoins(15);
            }
            setStatusBanner(
              owner === 'rival'
                ? `WHOOPS! ${actorName} stepped on a Red Trap! Back to Tile ${trapTarget}!`
                : isHazardRush
                ? `Red Trap! Back 2 → Tile ${trapTarget} (+15 Risk Coins!)`
                : `${actorName} hit Red Trap! Back 2 → Tile ${trapTarget}.`
            );
            await delay(260);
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
            if (owner === 'rival') {
              await delay(900);
              if (!(await waitWhilePaused(currentMatchId))) return;
              setDramaticEvent(null);
            }
          }
        } else if (landed.type === 'star') {
          soundEngine.playStar();
          if (owner === 'player') {
            soundEngine.playCuteGiggleChime();
            starsRef.current += 1;
            let earnedPts = 50;
            let starMsg = `Gold Star on Tile ${curr}! +50 Bonus Points!`;
            if (isCoinRushEvent) {
              awardBonusCoins(25);
              starMsg = `Coin Rush Star on Tile ${curr}! +50 pts & +25 Coins!`;
            } else if (isRivalStreaks) {
              tileStreakRef.current += 1;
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
            setStatusBanner(starMsg);
            await engine.playHappyDanceEffect('player', curr);
          } else {
            setStatusBanner(`${actorName} grabbed a Gold Star on Tile ${curr}!`);
            await delay(340);
          }
          if (!(await waitWhilePaused(currentMatchId))) return;
        } else if (landed.type === 'chest') {
          if (owner === 'player') {
            const rewardRoll = (curr + turnsRef.current) % 5;
            let chestDetail = '';
            let isMimic = false;
            let mimicShielded = false;

            if (rewardRoll === 0) {
              soundEngine.playCoinShower();
              awardBonusCoins(100);
              matchPointsRef.current += 60;
              scoreRef.current += 60;
              setScore(scoreRef.current);
              chestDetail = `Coin Shower Chest! +100 Virtual Coins & +60 pts!`;
            } else if (rewardRoll === 1) {
              soundEngine.playCoinFanfare();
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
              awardBonusCoins(45);
              rivalFrozenRef.current = true;
              setRivalFrozen(true);
              engine.setFreezeActive(true);
              chestDetail = `Cryo Chest! Rival Frozen + 45 Coins!`;
            } else if (rewardRoll === 3) {
              soundEngine.playCoinFanfare();
              awardBonusCoins(50);
              const nextPU = {
                ...powerUpsRef.current,
                luckyCount: powerUpsRef.current.luckyCount + 1,
              };
              powerUpsRef.current = nextPU;
              setPowerUps(nextPU);
              chestDetail = `Lucky Chest! +1 Lucky Surge & +50 Coins!`;
            } else {
              isMimic = true;
              if (powerUpsRef.current.shieldArmed) {
                mimicShielded = true;
                soundEngine.playShieldBlock();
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
                chestDetail = `Chest Mimic Surprise! Knocked back 2 tiles!`;
              }
            }

            soundEngine.speakCallout(
              isMimic && !mimicShielded
                ? 'Oh no! Cheeky treasure box!'
                : 'Yay! Treasure box surprise! Happy dance!',
              isMimic && !mimicShielded
                ? 'अरे रे! खज़ाना पेटी ने चौंका दिया! दो कदम पीछे!'
                : 'हुर्रे! जादुई खज़ाना मिल गया! मज़ा आ गया!'
            );
            setStatusBanner(chestDetail);
            setDramaticEvent({
              kind: isMimic && !mimicShielded ? 'lion' : mimicShielded ? 'shield' : 'chest',
              title: isMimic && !mimicShielded ? 'CHEST MIMIC SURPRISE!' : 'MYSTERY CHEST!',
              reason: isMimic ? 'Treasure Twist' : 'Treasure Discovered',
              detail: chestDetail,
            });
            await engine.playMysteryChestEffect(owner, curr);
            if (!(await waitWhilePaused(currentMatchId))) return;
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
            }
            setDramaticEvent(null);
          } else {
            soundEngine.playCoinFanfare();
            soundEngine.speakCallout(
              'Uh oh! Rival found a treasure box!',
              'अरे! विरोधी को भी खज़ाना मिल गया!'
            );
            const sprintTo = Math.min(98, curr + 2);
            const rivalChestMsg = `${actorName} popped a Mystery Chest! Sprinting to Tile ${sprintTo}!`;
            setStatusBanner(rivalChestMsg);
            setDramaticEvent({
              kind: 'chest',
              title: 'MYSTERY CHEST!',
              reason: 'Rival Bonus Surge',
              detail: rivalChestMsg,
            });
            await engine.playMysteryChestEffect(owner, curr);
            if (!(await waitWhilePaused(currentMatchId))) return;
            if (sprintTo > curr) {
              curr = sprintTo;
              rivalTileRef.current = curr;
              setRivalTile(curr);
              await engine.animateTokenAlongArch('rival', curr, 0xfacc15, 1.4, 700);
              if (!(await waitWhilePaused(currentMatchId))) return;
            }
            setDramaticEvent(null);
          }
        } else if (landed.type === 'wind') {
          const dest = landed.linkTo ?? Math.min(98, curr + 3);
          const isForward = dest >= curr;
          soundEngine.playWindStampede();
          soundEngine.speakCallout(
            isForward ? 'Whee! Flying with the wind!' : 'Whoa! Strong jungle wind!',
            isForward ? 'हुर्रे! तेज़ हवा के साथ उड़ गए!' : 'अरे रे! तूफ़ानी हवा आ गई!'
          );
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
            reason: 'Wild Wind Slow-Mo Event',
            detail: `${actorName} swept from Tile ${curr} → Tile ${dest}!`,
          });
          await engine.playWindStampedeEffect(owner, curr, isForward);
          if (!(await waitWhilePaused(currentMatchId))) return;
          curr = dest;
          if (owner === 'player') {
            playerTileRef.current = curr;
            setPlayerTile(curr);
          } else {
            rivalTileRef.current = curr;
            setRivalTile(curr);
          }
          await engine.animateTokenAlongArch(
            owner,
            curr,
            isForward ? 0x22d3ee : 0xfbbf24,
            2.1,
            1650
          );
          await delay(650);
          if (!(await waitWhilePaused(currentMatchId))) return;
          setDramaticEvent(null);
        } else if (landed.type === 'normal' && curr < 96) {
          // Fun Jumanji-style comedy surprises on ordinary tiles
          curiosityCooldownRef.current = Math.max(0, curiosityCooldownRef.current - 1);
          if (curiosityCooldownRef.current === 0 && Math.random() < 0.28) {
            curiosityCooldownRef.current = 3;
            const sparkRoll = Math.random();
            if (
              owner === 'player' &&
              rivalTileRef.current > 8 &&
              !rivalFrozenRef.current &&
              sparkRoll < 0.36
            ) {
              const fromRivalTile = rivalTileRef.current;
              const slippedTo = Math.max(1, fromRivalTile - 2);
              rivalTileRef.current = slippedTo;
              setRivalTile(slippedTo);
              soundEngine.playCartoonSlip();
              soundEngine.speakCallout(
                'Oopsie! Banana peel slip! Bye bye rival!',
                'अरे वाह! विरोधी केले के छिलके पर फिसल गया!'
              );
              setStatusBanner(
                `BANANA PEEL SLIP! ${rivalNameRef.current} spun dizzy back to Tile ${slippedTo}!`
              );
              setDramaticEvent({
                kind: 'curiosity',
                title: 'BANANA PEEL SLIP!',
                reason: 'Cheeky Monkey Prank',
                detail: `WHOOPSIE! ${rivalNameRef.current} stepped on a banana peel & spun back to Tile ${slippedTo}!`,
              });
              await engine.playFunnySlipEffect('rival', fromRivalTile, slippedTo);
              if (!(await waitWhilePaused(currentMatchId))) return;
              setDramaticEvent(null);
            } else if (
              owner === 'player' &&
              curr <= 88 &&
              tilesRef.current[curr + 1]?.type === 'normal' &&
              sparkRoll < 0.68
            ) {
              const jumpTo = curr + 2;
              const jumpFrom = curr;
              curr = jumpTo;
              playerTileRef.current = jumpTo;
              setPlayerTile(jumpTo);
              soundEngine.playKangarooBoing();
              soundEngine.speakCallout(
                'Kangaroo spring jump! Forward two steps!',
                'उछल के आगे! मज़ेदार कंगारू छलांग!'
              );
              awardBonusCoins(15);
              matchPointsRef.current += 30;
              scoreRef.current += 30;
              setScore(scoreRef.current);
              const springMsg = `Kangaroo Spring Jump! Flipped ${jumpFrom} → Tile ${jumpTo} (+15 Coins)!`;
              setStatusBanner(springMsg);
              setDramaticEvent({
                kind: 'curiosity',
                title: 'KANGAROO SPRING JUMP!',
                reason: 'Funny Front-Flip Surprise',
                detail: springMsg,
              });
              await engine.playFunnyBounceEffect('player', jumpFrom, jumpTo);
              await delay(750);
              if (!(await waitWhilePaused(currentMatchId))) return;
              setDramaticEvent(null);
            } else {
              soundEngine.playCuteGiggleChime();
              soundEngine.playConfettiPop();
              if (owner === 'player') {
                awardBonusCoins(25);
                matchPointsRef.current += 25;
                scoreRef.current += 25;
                setScore(scoreRef.current);
                soundEngine.speakCallout(
                  'Yay! Happy dance and free bonus coins!',
                  'वाह! खुशी का नाच और मुफ़्त सोने के सिक्के!'
                );
              }
              const giftDetail =
                owner === 'player'
                  ? `Parrot Coin Party on Tile ${curr}! +25 Virtual Coins & Happy Dance!`
                  : `${actorName} did a silly victory wiggle on Tile ${curr}!`;
              setStatusBanner(giftDetail);
              setDramaticEvent({
                kind: 'curiosity',
                title: 'HAPPY COIN PARTY!',
                reason: 'Jungle Surprise Gift',
                detail: giftDetail,
              });
              await engine.playHappyDanceEffect(owner, curr);
              if (!(await waitWhilePaused(currentMatchId))) return;
              setDramaticEvent(null);
            }
          }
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
          soundEngine.speakCallout(
            'Almost at one hundred! Be super careful now!',
            'हम सौ के बहुत पास हैं! अब संभलकर खेलना!'
          );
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
          soundEngine.playConfettiPop();
          soundEngine.speakCallout(
            isBossVictory
              ? 'Yay! We beat the Boss! Coin rain party!'
              : 'Yay! We are the number one champion! Coin rain!',
            isBossVictory
              ? 'हुर्रे! हमने महाबली को हरा दिया! सिक्कों की बारिश!'
              : 'हुर्रे! हम जीत गए! सिक्कों की बारिश!'
          );
          setShowCoinRain(true);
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
          setDramaticEvent(null);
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
          soundEngine.speakCallout(
            `Uh oh! ${rivalNameRef.current} played a naughty trick!`,
            'अरे देखो! महाबली ने शरारती जाल बिछा दिया!'
          );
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
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [finishMatch]
  );

  const runRivalTurn = useCallback(async () => {
    const currentMatchId = matchIdRef.current;
    const engine = engineRef.current;
    if (!engine) return;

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
          (targetTileData.type === 'snake' ||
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
          soundEngine.speakCallout(
            'Three sixes! Silly crash! Rival lost a turn!',
            'तीन छक्के! विरोधी की बारी गोल हो गई!'
          );
          setCrashActor(rivalNameRef.current);
          setStatusBanner(
            `TRIPLE SIX CRASH! ${rivalNameRef.current}'s 3 rolls cancelled!`
          );
          await engine.playTripleSixCrashEffect('rival', rivalTileRef.current);
          if (!(await waitWhilePaused(currentMatchId))) return;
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

    if (rolled === 6) {
      if (pendingSixesRef.current.length === 2) {
        pendingSixesRef.current = [];
        setPendingSixes([]);
        turnsRef.current += 1;
        turnsRemainingRef.current = Math.max(0, turnsRemainingRef.current - 1);
        setTurnsRemaining(turnsRemainingRef.current);

        soundEngine.playTripleSixCrash();
        soundEngine.speakCallout(
          'Oopsie! Three sixes crash! Next time lucky!',
          'अरे रे! तीन छक्के आ गए! बारी चली गई!'
        );
        setCrashActor('You');
        setStatusBanner('TRIPLE SIX CRASH! All 3 rolls cancelled!');
        await engine.playTripleSixCrashEffect('player', playerTileRef.current);
        if (!(await waitWhilePaused(currentMatchId))) return;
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
  }, [finishMatch, resolveMovementAndTile, runRivalTurn, waitWhilePaused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (phaseRef.current === 'playing') {
          e.preventDefault();
          if (pausedRef.current) handleResume();
          else handlePause();
        }
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (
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
  }, [handlePause, handleResume, handleRollDice]);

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
    setIsPaused(false);
    setShowCoinRain(false);
    soundEngine.setBgmMood('adventure');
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

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#070b1a]">
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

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
          onRollDice={handleRollDice}
          onToggleTurbo={handleToggleTurbo}
          onToggleShield={handleToggleShield}
          onToggleFreeze={handleToggleFreeze}
          onToggleLucky={handleToggleLucky}
          onSwitchMode={(nextMode) => launchLevelWithMode(level, nextMode)}
          onResetCamera={handleResetCamera}
          onToggleMute={handleToggleMute}
          onToggleVoiceLang={handleToggleVoiceLang}
          onPause={handlePause}
        />
      )}

      <CoinRainOverlay visible={phase === 'playing' && showCoinRain && !isPaused} />

      <PauseModal
        visible={phase === 'playing' && isPaused}
        level={level}
        onResume={handleResume}
        onSelectLevel={(lvl) => launchLevelWithMode(lvl, mode)}
        onMainMenu={handleOpenMenu}
      />

      <LevelTwistBanner
        theme={theme}
        groupTwist={groupTwist}
        specialTwist={specialTwist}
        visible={phase === 'playing' && showLevelTwist && !crashActor && !isPaused}
        onDismiss={() => setShowLevelTwist(false)}
      />

      <CrashAlertBanner
        visible={Boolean(crashActor) && !isPaused}
        actorName={crashActor ?? ''}
      />

      <DramaticEventBanner
        event={dramaticEvent}
        visible={phase === 'playing' && !isPaused && !crashActor && !showLevelTwist}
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
        mode={mode}
        unlockedTokens={unlockedTokens}
        selectedToken={selectedToken}
        muted={muted}
        voiceLang={voiceLang}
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
      />

      <MatchmakingModal
        visible={phase === 'matchmaking'}
        foundRival={foundRival}
        onCancel={() => launchLevelWithMode(level, 'ai')}
      />

      <GameResultModal
        result={phase === 'finished' ? matchResult : null}
        winStreak={winStreak}
        nextThemeName={nextTheme.name}
        onNextLevel={() => launchLevelWithMode(Math.min(100, level + 1), mode)}
        onReplayLevel={() => launchLevelWithMode(level, mode)}
        onSwitchMode={() =>
          launchLevelWithMode(level, mode === 'ai' ? 'online' : 'ai')
        }
        onMainMenu={handleOpenMenu}
      />
    </div>
  );
}
