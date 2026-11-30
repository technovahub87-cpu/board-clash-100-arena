import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Coins,
  Crown,
  Dices,
  Flame,
  Gift,
  Play,
  Shield,
  SkipForward,
  Snowflake,
  Sparkles,
  Timer,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { MysteryMiniGameDef } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { MINI_GAME_VISUALS } from './MiniGameCardArt';

interface MysteryMiniGameModalProps {
  visible: boolean;
  game: MysteryMiniGameDef | null;
  milestoneLevel: number | null; // null when replayed from collection
  nextLevelAfter: number | null;
  isPracticeMode?: boolean;
  onComplete: (won: boolean, score: number) => void;
  onSkipOrExit: () => void;
}

type StagePhase = 'intro' | 'playing' | 'result';

interface FallingItem {
  id: number;
  lane: number; // 0..2 or 0..3 or x%
  xPct: number;
  yPct: number; // 0..100
  speed: number;
  kind: 'coin' | 'gem' | 'trap' | 'peel' | 'bomb';
}

interface GridNode {
  slot: number;
  kind: 'good' | 'bad' | 'empty';
  ttlMs: number;
}

interface RunnerEntity {
  id: number;
  xPct: number; // 105 down to -10
  kind: 'hazard' | 'star';
  cleared: boolean;
}

export const MysteryMiniGameModal: React.FC<MysteryMiniGameModalProps> = ({
  visible,
  game,
  milestoneLevel,
  nextLevelAfter,
  isPracticeMode = false,
  onComplete,
  onSkipOrExit,
}) => {
  const [stage, setStage] = useState<StagePhase>('intro');
  const [timeLeft, setTimeLeft] = useState(16);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string>('');
  const [wonResult, setWonResult] = useState(false);

  // Specific interactive states
  const [playerLane, setPlayerLane] = useState(1);
  const [fallingItems, setFallingItems] = useState<FallingItem[]>([]);
  const [lastDie, setLastDie] = useState<number>(6);
  const [rollRolling, setRollRolling] = useState(false);
  const [gridNodes, setGridNodes] = useState<GridNode[]>([]);
  const [nextFoot, setNextFoot] = useState<'left' | 'right'>('left');
  const [jumpY, setJumpY] = useState(0); // 0..100
  const [runnerEntities, setRunnerEntities] = useState<RunnerEntity[]>([]);

  // Refs for stable loop logic
  const stageRef = useRef<StagePhase>('intro');
  const scoreRef = useRef(0);
  const timeRef = useRef(16);
  const laneRef = useRef(1);
  const itemsRef = useRef<FallingItem[]>([]);
  const gridRef = useRef<GridNode[]>([]);
  const runnerRef = useRef<RunnerEntity[]>([]);
  const jumpVelRef = useRef(0);
  const jumpPosRef = useRef(0);
  const nextIdRef = useRef(1);
  const swipeStartXRef = useRef<number | null>(null);
  const finalizedRef = useRef(false);
  const rollCooldownRef = useRef(false);

  const resetAllLoops = useCallback((durationSec: number) => {
    scoreRef.current = 0;
    timeRef.current = durationSec;
    laneRef.current = 1;
    itemsRef.current = [];
    gridRef.current = [];
    runnerRef.current = [];
    jumpVelRef.current = 0;
    jumpPosRef.current = 0;
    finalizedRef.current = false;
    rollCooldownRef.current = false;

    setScore(0);
    setTimeLeft(durationSec);
    setPlayerLane(1);
    setFallingItems([]);
    setLastDie(6);
    setRollRolling(false);
    setGridNodes([]);
    setNextFoot('left');
    setJumpY(0);
    setRunnerEntities([]);
    setFeedback('');
    setWonResult(false);
  }, []);

  useEffect(() => {
    if (!visible || !game) return;
    stageRef.current = 'intro';
    setStage('intro');
    resetAllLoops(game.durationSec);
    soundEngine.playMiniGameIntro();
  }, [game, resetAllLoops, visible]);

  const finishChallenge = useCallback(
    (forcedWin?: boolean) => {
      if (!game || finalizedRef.current) return;
      finalizedRef.current = true;
      stageRef.current = 'result';
      setStage('result');

      const finalScore = scoreRef.current;
      const didWin = forcedWin !== undefined ? forcedWin : finalScore >= game.targetScore;
      setWonResult(didWin);
      onComplete(didWin, finalScore);
    },
    [game, onComplete]
  );

  const startPlay = useCallback(() => {
    if (!game) return;
    soundEngine.unlock();
    soundEngine.playMiniGameStart();
    resetAllLoops(game.durationSec);

    if (game.id === 'boss_chase') {
      const initGrid: GridNode[] = Array.from({ length: 6 }, (_, i) => ({
        slot: i,
        kind: i === 1 ? 'good' : i === 4 ? 'bad' : 'empty',
        ttlMs: 1200,
      }));
      gridRef.current = initGrid;
      setGridNodes(initGrid);
    } else if (game.id === 'warp_portal') {
      const initGrid: GridNode[] = Array.from({ length: 9 }, (_, i) => ({
        slot: i,
        kind: i === 4 ? 'good' : i === 0 ? 'bad' : 'empty',
        ttlMs: 1300,
      }));
      gridRef.current = initGrid;
      setGridNodes(initGrid);
    }

    stageRef.current = 'playing';
    setStage('playing');
  }, [game, resetAllLoops]);

  // Countdown + Real-time Game Loop during 'playing'
  useEffect(() => {
    if (!visible || !game || stage !== 'playing') return;

    const tickMs = 50;
    let spawnAccMs = 0;

    const interval = window.setInterval(() => {
      if (stageRef.current !== 'playing') return;

      timeRef.current = Math.max(0, timeRef.current - tickMs / 1000);
      setTimeLeft(Math.ceil(timeRef.current));

      if (timeRef.current <= 0) {
        finishChallenge();
        return;
      }

      spawnAccMs += tickMs;

      // 1) Trap Dash & Banana Dodge (Lane falling catch/dodge)
      if (game.id === 'trap_dash' || game.id === 'banana_dodge') {
        const laneCount = game.id === 'trap_dash' ? 3 : 4;
        const spawnEvery = game.id === 'trap_dash' ? 430 : 400;
        if (spawnAccMs >= spawnEvery) {
          spawnAccMs = 0;
          const lane = Math.floor(Math.random() * laneCount);
          const roll = Math.random();
          const kind: FallingItem['kind'] =
            game.id === 'trap_dash'
              ? roll < 0.36
                ? 'trap'
                : roll < 0.52
                ? 'gem'
                : 'coin'
              : roll < 0.38
              ? 'peel'
              : roll < 0.54
              ? 'gem'
              : 'coin';
          itemsRef.current.push({
            id: nextIdRef.current++,
            lane,
            xPct: ((lane + 0.5) / laneCount) * 100,
            yPct: -6,
            speed: 2.8 + Math.random() * 1.1,
            kind,
          });
        }

        const kept: FallingItem[] = [];
        for (const item of itemsRef.current) {
          const nextY = item.yPct + item.speed;
          if (nextY >= 78 && nextY <= 92 && item.lane === laneRef.current) {
            if (item.kind === 'trap' || item.kind === 'peel') {
              scoreRef.current = Math.max(0, scoreRef.current - 1);
              setScore(scoreRef.current);
              setFeedback(item.kind === 'peel' ? 'Slippery Peel! -1' : 'Spike Hit! -1');
              if (item.kind === 'peel') soundEngine.playCartoonSlip();
              else soundEngine.playTrap();
            } else {
              const pts = item.kind === 'gem' ? 2 : 1;
              scoreRef.current += pts;
              setScore(scoreRef.current);
              setFeedback(pts === 2 ? 'Super Bonus! +2' : '+1 Collected!');
              soundEngine.playStar();
            }
            continue;
          }
          if (nextY <= 104) {
            kept.push({ ...item, yPct: nextY });
          }
        }
        itemsRef.current = kept;
        setFallingItems(kept);
      }

      // 2) Coin Rush (Tap falling objects directly)
      else if (game.id === 'coin_rush') {
        if (spawnAccMs >= 360) {
          spawnAccMs = 0;
          const roll = Math.random();
          const kind: FallingItem['kind'] =
            roll < 0.22 ? 'bomb' : roll < 0.42 ? 'gem' : 'coin';
          itemsRef.current.push({
            id: nextIdRef.current++,
            lane: 0,
            xPct: 12 + Math.random() * 76,
            yPct: -8,
            speed: 2.1 + Math.random() * 1.1,
            kind,
          });
        }
        const kept = itemsRef.current
          .map((item) => ({ ...item, yPct: item.yPct + item.speed }))
          .filter((item) => item.yPct <= 102);
        itemsRef.current = kept;
        setFallingItems(kept);
      }

      // 3) Boss Chase & Warp Portal (Whack-a-node grids)
      else if (game.id === 'boss_chase' || game.id === 'warp_portal') {
        const updated = gridRef.current.map((node) => ({
          ...node,
          ttlMs: node.ttlMs - tickMs,
        }));

        for (let i = 0; i < updated.length; i++) {
          if (updated[i].kind !== 'empty' && updated[i].ttlMs <= 0) {
            updated[i] = { ...updated[i], kind: 'empty', ttlMs: 0 };
          }
        }

        if (spawnAccMs >= 320) {
          spawnAccMs = 0;
          const activeGood = updated.filter((n) => n.kind === 'good').length;
          const empties = updated.filter((n) => n.kind === 'empty');
          if (empties.length > 0 && activeGood < 2) {
            const pick = empties[Math.floor(Math.random() * empties.length)];
            const isBad = Math.random() < 0.32;
            updated[pick.slot] = {
              slot: pick.slot,
              kind: isBad ? 'bad' : 'good',
              ttlMs: game.id === 'boss_chase' ? 1150 : 1250,
            };
          }
        }
        gridRef.current = updated;
        setGridNodes(updated);
      }

      // 4) Danger Run (Side-scrolling runner jump)
      else if (game.id === 'danger_run') {
        // Gravity / Jump physics
        if (jumpPosRef.current > 0 || jumpVelRef.current > 0) {
          jumpPosRef.current += jumpVelRef.current;
          jumpVelRef.current -= 1.65;
          if (jumpPosRef.current <= 0) {
            jumpPosRef.current = 0;
            jumpVelRef.current = 0;
          }
          setJumpY(jumpPosRef.current);
        }

        if (spawnAccMs >= 950) {
          spawnAccMs = 0;
          const isStar = Math.random() < 0.42;
          runnerRef.current.push({
            id: nextIdRef.current++,
            xPct: 104,
            kind: isStar ? 'star' : 'hazard',
            cleared: false,
          });
        }

        const nextEntities: RunnerEntity[] = [];
        for (const ent of runnerRef.current) {
          const nx = ent.xPct - 2.95;
          let cleared = ent.cleared;

          // Player sits around xPct 18..26
          if (!cleared && nx <= 25 && nx >= 14) {
            if (ent.kind === 'star') {
              if (jumpPosRef.current >= 24) {
                cleared = true;
                scoreRef.current += 2;
                setScore(scoreRef.current);
                setFeedback('Star Grabbed! +2');
                soundEngine.playStar();
                continue;
              }
            } else {
              if (jumpPosRef.current < 22) {
                cleared = true;
                scoreRef.current = Math.max(0, scoreRef.current - 1);
                setScore(scoreRef.current);
                setFeedback('Ouch! Mud Hazard -1');
                soundEngine.playLionBite();
              } else {
                cleared = true;
                scoreRef.current += 1;
                setScore(scoreRef.current);
                setFeedback('Clean Leap! +1');
                soundEngine.playHop(scoreRef.current);
              }
            }
          }

          if (nx >= -12) {
            nextEntities.push({ ...ent, xPct: nx, cleared });
          }
        }
        runnerRef.current = nextEntities;
        setRunnerEntities(nextEntities);
      }

      if (game.id === 'ladder_sprint' && scoreRef.current >= game.targetScore) {
        finishChallenge(true);
      }
    }, tickMs);

    return () => window.clearInterval(interval);
  }, [finishChallenge, game, stage]);

  // Controls helpers
  const moveLane = useCallback(
    (delta: number) => {
      if (!game || stageRef.current !== 'playing') return;
      const maxLane = game.id === 'banana_dodge' ? 3 : 2;
      const next = Math.max(0, Math.min(maxLane, laneRef.current + delta));
      if (next !== laneRef.current) {
        laneRef.current = next;
        setPlayerLane(next);
        soundEngine.playClick();
      }
    },
    [game]
  );

  const handleTriggerJump = useCallback(() => {
    if (!game || game.id !== 'danger_run' || stageRef.current !== 'playing') return;
    if (jumpPosRef.current <= 2) {
      jumpVelRef.current = 14.5;
      soundEngine.playKangarooBoing();
    }
  }, [game]);

  const handleLuckyRoll = useCallback(() => {
    if (
      !game ||
      game.id !== 'lucky_sixes' ||
      stageRef.current !== 'playing' ||
      rollCooldownRef.current
    ) {
      return;
    }
    rollCooldownRef.current = true;
    setRollRolling(true);
    soundEngine.playDiceRoll();

    window.setTimeout(() => {
      rollCooldownRef.current = false;
      setRollRolling(false);
      if (stageRef.current !== 'playing') return;
      // Slightly generous arcade odds so 15s challenge feels punchy and winnable
      const pool = [1, 2, 3, 4, 5, 5, 6, 6];
      const rolled = pool[Math.floor(Math.random() * pool.length)];
      setLastDie(rolled);

      if (rolled === 6) {
        scoreRef.current += 2;
        setScore(scoreRef.current);
        setFeedback('LUCKY 6! +2 Points!');
        soundEngine.playStar();
      } else if (rolled === 5) {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        setFeedback('Nice 5! +1 Point!');
        soundEngine.playHop(2);
      } else {
        setFeedback(`Rolled ${rolled} — Tap again!`);
        soundEngine.playDiceTick(rolled);
      }
    }, 190);
  }, [game]);

  const handleLadderStep = useCallback(
    (foot: 'left' | 'right') => {
      if (!game || game.id !== 'ladder_sprint' || stageRef.current !== 'playing') return;
      if (foot === nextFoot) {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        setNextFoot(foot === 'left' ? 'right' : 'left');
        setFeedback(`Rung ${scoreRef.current}/${game.targetScore}!`);
        soundEngine.playLadderRung(scoreRef.current);
        if (scoreRef.current >= game.targetScore) {
          finishChallenge(true);
        }
      } else {
        setFeedback('Tap the glowing foot!');
        soundEngine.playClick();
      }
    },
    [finishChallenge, game, nextFoot]
  );

  const handleTapGridNode = (slot: number) => {
    if (!game || stageRef.current !== 'playing') return;
    const node = gridRef.current[slot];
    if (!node || node.kind === 'empty') return;

    const updated = gridRef.current.map((n) =>
      n.slot === slot ? { ...n, kind: 'empty' as const, ttlMs: 0 } : n
    );
    gridRef.current = updated;
    setGridNodes(updated);

    if (node.kind === 'good') {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      setFeedback(game.id === 'boss_chase' ? 'Vault Grabbed! +1' : 'Portal Warped! +1');
      if (game.id === 'boss_chase') soundEngine.playCoinFanfare();
      else soundEngine.playPortalWarp();
    } else {
      scoreRef.current = Math.max(0, scoreRef.current - 1);
      setScore(scoreRef.current);
      setFeedback(game.id === 'boss_chase' ? 'Lion Trap! -1' : 'Glitch Shock! -1');
      if (game.id === 'boss_chase') soundEngine.playLionBite();
      else soundEngine.playTrap();
    }
  };

  const handleTapFallingCoin = (id: number) => {
    if (!game || game.id !== 'coin_rush' || stageRef.current !== 'playing') return;
    const target = itemsRef.current.find((it) => it.id === id);
    if (!target) return;
    itemsRef.current = itemsRef.current.filter((it) => it.id !== id);
    setFallingItems(itemsRef.current);

    if (target.kind === 'bomb') {
      scoreRef.current = Math.max(0, scoreRef.current - 2);
      setScore(scoreRef.current);
      setFeedback('Boom! Bomb -2');
      soundEngine.playTrap();
    } else {
      const pts = target.kind === 'gem' ? 2 : 1;
      scoreRef.current += pts;
      setScore(scoreRef.current);
      setFeedback(pts === 2 ? 'Diamond! +2' : '+1 Coin!');
      soundEngine.playCoinFanfare();
    }
  };

  // Keyboard support for desktop players
  useEffect(() => {
    if (!visible || !game || stage !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        if (game.id === 'trap_dash' || game.id === 'banana_dodge') moveLane(-1);
        else if (game.id === 'ladder_sprint') handleLadderStep('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        if (game.id === 'trap_dash' || game.id === 'banana_dodge') moveLane(1);
        else if (game.id === 'ladder_sprint') handleLadderStep('right');
      } else if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (game.id === 'lucky_sixes') handleLuckyRoll();
        else if (game.id === 'danger_run') handleTriggerJump();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, handleLadderStep, handleLuckyRoll, handleTriggerJump, moveLane, stage, visible]);

  if (!visible || !game) return null;

  const progressPct = Math.min(100, Math.round((score / Math.max(1, game.targetScore)) * 100));

  const powerUpLabel =
    game.rewardPowerUp === 'turbo'
      ? '+1 Turbo'
      : game.rewardPowerUp === 'shield'
      ? '+1 Shield'
      : game.rewardPowerUp === 'freeze'
      ? '+1 Freeze'
      : '+1 Lucky';

  const powerUpIcon =
    game.rewardPowerUp === 'turbo' ? (
      <Zap className="h-3.5 w-3.5 text-emerald-300" />
    ) : game.rewardPowerUp === 'shield' ? (
      <Shield className="h-3.5 w-3.5 text-cyan-300" />
    ) : game.rewardPowerUp === 'freeze' ? (
      <Snowflake className="h-3.5 w-3.5 text-sky-300" />
    ) : (
      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
    );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060918]/88 p-3 sm:p-5">
      <div className="w-full max-w-lg rounded-2xl border border-amber-400/40 bg-[#0b1228]/98 p-5 sm:p-6 shadow-2xl flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              {isPracticeMode
                ? 'Arcade Mini-Game Practice'
                : milestoneLevel
                ? `Level ${milestoneLevel} Milestone Bonus!`
                : 'Mystery Mini-Game'}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
              {game.title}
            </h2>
            <p className="text-xs text-slate-400 truncate">{game.tagline}</p>
          </div>

          {stage !== 'playing' && (
            <button
              type="button"
              onClick={onSkipOrExit}
              aria-label="Close Mini-Game"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* STAGE 1: TRANSITION INTRO */}
        {stage === 'intro' && (() => {
          const visual = MINI_GAME_VISUALS[game.id];
          return (
          <div className="mt-4 flex flex-col gap-4">
            <div
              className={`overflow-hidden rounded-xl border text-center ${visual.borderClass} bg-slate-900/90`}
            >
              <div
                className={`flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 ${visual.gradientClass}`}
              >
                <div className="flex items-center gap-2.5 text-left min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${visual.iconBgClass}`}
                  >
                    {visual.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                      {game.durationSec}-Second Arcade Challenge
                    </div>
                    <div className={`text-[11px] font-semibold truncate ${visual.badgeTextClass}`}>
                      {game.tagline}
                    </div>
                  </div>
                </div>
                <div className="shrink-0">{visual.previewArt}</div>
              </div>

              <div className="p-4">
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {game.howToPlay}
                </p>
                <div className="mt-3 flex items-center justify-center gap-2 flex-wrap text-xs font-bold">
                  <span className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 text-cyan-200">
                    Goal: {game.targetScore} pts
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-amber-300 font-mono-num">
                    <Coins className="h-3.5 w-3.5" />
                    <span>+{isPracticeMode ? 25 : game.rewardCoins} Coins</span>
                  </span>
                  {!isPracticeMode && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-100">
                      {powerUpIcon}
                      <span>{powerUpLabel}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={startPlay}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 font-display text-base font-bold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] cursor-pointer"
              >
                <Play className="h-5 w-5 fill-slate-950" />
                <span>Start Mystery Mini-Game!</span>
              </button>
              <button
                type="button"
                onClick={onSkipOrExit}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>
                  {nextLevelAfter
                    ? `Skip to Level ${nextLevelAfter}`
                    : 'Back'}
                </span>
              </button>
            </div>
          </div>
          );
        })()}

        {/* STAGE 2: ACTIVE 15-20s MINI-GAME */}
        {stage === 'playing' && (
          <div className="mt-3.5 flex flex-col gap-3">
            {/* Top Status Row */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2">
              <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-amber-300">
                <Timer className="h-4 w-4 text-rose-400" />
                <span>{timeLeft}s</span>
              </div>
              <div className="text-xs font-semibold text-cyan-200 truncate px-2">
                {feedback || 'Go!'}
              </div>
              <div className="font-mono-num text-sm font-bold text-emerald-300">
                {score} / {game.targetScore}
              </div>
            </div>

            {/* Goal Progress Bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* INTERACTIVE PLAYABLE SURFACE */}
            {(game.id === 'trap_dash' || game.id === 'banana_dodge') && (
              <div className="flex flex-col gap-2.5">
                <div
                  onTouchStart={(e) => {
                    swipeStartXRef.current = e.touches[0]?.clientX ?? null;
                  }}
                  onTouchEnd={(e) => {
                    if (swipeStartXRef.current === null) return;
                    const endX = e.changedTouches[0]?.clientX ?? swipeStartXRef.current;
                    const diff = endX - swipeStartXRef.current;
                    swipeStartXRef.current = null;
                    if (diff > 24) moveLane(1);
                    else if (diff < -24) moveLane(-1);
                  }}
                  className="relative h-64 w-full overflow-hidden rounded-xl border border-slate-700 bg-[#081024] select-none"
                >
                  {/* Lane dividers */}
                  {(() => {
                    const laneCount = game.id === 'trap_dash' ? 3 : 4;
                    return Array.from({ length: laneCount }, (_, i) => (
                      <div
                        key={i}
                        className="absolute top-0 bottom-0 border-r border-slate-800/80 last:border-r-0"
                        style={{
                          left: `${(i / laneCount) * 100}%`,
                          width: `${100 / laneCount}%`,
                        }}
                      />
                    ));
                  })()}

                  {/* Falling items */}
                  {fallingItems.map((it) => (
                    <div
                      key={it.id}
                      style={{ left: `${it.xPct}%`, top: `${it.yPct}%` }}
                      className="-translate-x-1/2 -translate-y-1/2 absolute flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-extrabold shadow-md"
                    >
                      {it.kind === 'trap' ? (
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-400 bg-rose-600/90 text-white">
                          ▲
                        </div>
                      ) : it.kind === 'peel' ? (
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-yellow-300 bg-yellow-600/90 text-slate-950">
                          🍌
                        </div>
                      ) : it.kind === 'gem' ? (
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300 bg-cyan-500 text-slate-950">
                          +2
                        </div>
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-200 bg-amber-400 text-slate-950">
                          ★
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Player Token */}
                  <div
                    className="absolute bottom-3 -translate-x-1/2 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-cyan-300 bg-cyan-500 text-slate-950 font-display text-xs font-bold shadow-lg transition-all duration-100"
                    style={{
                      left: `${((playerLane + 0.5) / (game.id === 'trap_dash' ? 3 : 4)) * 100}%`,
                    }}
                  >
                    YOU
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => moveLane(-1)}
                    className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 py-3 font-display text-sm font-bold text-cyan-200 active:scale-95 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Move Left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLane(1)}
                    className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 py-3 font-display text-sm font-bold text-cyan-200 active:scale-95 cursor-pointer"
                  >
                    <span>Move Right</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {game.id === 'lucky_sixes' && (
              <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-slate-700 bg-[#081024] p-6">
                <div
                  className={`flex h-24 w-24 items-center justify-center rounded-2xl border-2 font-mono-num text-5xl font-extrabold shadow-xl transition-transform ${
                    rollRolling
                      ? 'scale-110 rotate-12 border-cyan-300 bg-cyan-500/20 text-cyan-200'
                      : lastDie === 6
                      ? 'border-amber-300 bg-amber-400/25 text-amber-300'
                      : lastDie === 5
                      ? 'border-emerald-300 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-600 bg-slate-800 text-white'
                  }`}
                >
                  {lastDie}
                </div>
                <p className="text-xs text-slate-300">
                  Roll <span className="font-bold text-amber-300">6 (+2 pts)</span> or{' '}
                  <span className="font-bold text-emerald-300">5 (+1 pt)</span>!
                </p>
                <button
                  type="button"
                  onClick={handleLuckyRoll}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-4 font-display text-lg font-bold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-95 cursor-pointer"
                >
                  <Dices className="h-5 w-5" />
                  <span>TAP FAST TO ROLL!</span>
                </button>
              </div>
            )}

            {(game.id === 'boss_chase' || game.id === 'warp_portal') && (
              <div
                className={`grid gap-2.5 rounded-xl border border-slate-700 bg-[#081024] p-3.5 ${
                  game.id === 'boss_chase' ? 'grid-cols-3' : 'grid-cols-3'
                }`}
              >
                {gridNodes.map((node) => (
                  <button
                    key={node.slot}
                    type="button"
                    onClick={() => handleTapGridNode(node.slot)}
                    className={`flex h-20 items-center justify-center rounded-xl border font-display text-xs font-bold transition-transform active:scale-95 cursor-pointer ${
                      node.kind === 'good'
                        ? game.id === 'boss_chase'
                          ? 'border-amber-300 bg-amber-500/25 text-amber-200 shadow-lg'
                          : 'border-cyan-300 bg-cyan-500/25 text-cyan-100 shadow-lg'
                        : node.kind === 'bad'
                        ? 'border-rose-400 bg-rose-600/25 text-rose-200'
                        : 'border-slate-800 bg-slate-900/75 text-slate-600'
                    }`}
                  >
                    {node.kind === 'good' ? (
                      game.id === 'boss_chase' ? (
                        <span className="flex flex-col items-center gap-1">
                          <Gift className="h-5 w-5 text-amber-300" />
                          <span>VAULT +1</span>
                        </span>
                      ) : (
                        <span className="flex flex-col items-center gap-1">
                          <Sparkles className="h-5 w-5 text-cyan-300" />
                          <span>WARP +1</span>
                        </span>
                      )
                    ) : node.kind === 'bad' ? (
                      <span className="flex flex-col items-center gap-1">
                        <Flame className="h-5 w-5 text-rose-400" />
                        <span>{game.id === 'boss_chase' ? 'LION!' : 'TRAP!'}</span>
                      </span>
                    ) : (
                      <span>·</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {game.id === 'ladder_sprint' && (
              <div className="flex flex-col gap-3">
                <div className="relative h-56 w-full rounded-xl border border-slate-700 bg-[#081024] p-4 flex flex-col justify-between items-center overflow-hidden">
                  <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
                    <Crown className="h-4 w-4" />
                    <span>SKY CHEST ({score}/{game.targetScore})</span>
                  </div>
                  {/* Ladder rails */}
                  <div className="relative flex-1 w-28 border-x-4 border-amber-600/80 my-2 flex flex-col justify-evenly">
                    {[0, 1, 2, 3, 4].map((r) => (
                      <div key={r} className="h-1.5 w-full bg-amber-500/70" />
                    ))}
                    <div
                      className="absolute left-1/2 -translate-x-1/2 flex h-9 w-9 items-center justify-center rounded-xl border-2 border-cyan-300 bg-cyan-500 text-[10px] font-bold text-slate-950 shadow-lg transition-all duration-100"
                      style={{ bottom: `${Math.min(82, progressPct * 0.82)}%` }}
                    >
                      YOU
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleLadderStep('left')}
                    className={`rounded-xl border py-3.5 font-display text-sm font-bold active:scale-95 cursor-pointer ${
                      nextFoot === 'left'
                        ? 'border-emerald-300 bg-emerald-400 text-slate-950 shadow-lg'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    LEFT STEP
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLadderStep('right')}
                    className={`rounded-xl border py-3.5 font-display text-sm font-bold active:scale-95 cursor-pointer ${
                      nextFoot === 'right'
                        ? 'border-emerald-300 bg-emerald-400 text-slate-950 shadow-lg'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    RIGHT STEP
                  </button>
                </div>
              </div>
            )}

            {game.id === 'coin_rush' && (
              <div className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-700 bg-[#081024] select-none">
                <div className="absolute inset-x-0 top-2 text-center text-[11px] font-semibold text-slate-400 pointer-events-none">
                  Tap Coins (+1) &amp; Diamonds (+2) · Avoid Bombs (-2)
                </div>
                {fallingItems.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => handleTapFallingCoin(it.id)}
                    style={{ left: `${it.xPct}%`, top: `${it.yPct}%` }}
                    className={`-translate-x-1/2 -translate-y-1/2 absolute flex h-12 w-12 items-center justify-center rounded-full border-2 text-xs font-extrabold shadow-lg active:scale-90 cursor-pointer ${
                      it.kind === 'bomb'
                        ? 'border-rose-300 bg-rose-600 text-white'
                        : it.kind === 'gem'
                        ? 'border-cyan-200 bg-cyan-400 text-slate-950'
                        : 'border-amber-200 bg-amber-400 text-slate-950'
                    }`}
                  >
                    {it.kind === 'bomb' ? '💣' : it.kind === 'gem' ? '+2💎' : '+1🪙'}
                  </button>
                ))}
              </div>
            )}

            {game.id === 'danger_run' && (
              <div className="flex flex-col gap-2.5">
                <div
                  onClick={handleTriggerJump}
                  className="relative h-60 w-full overflow-hidden rounded-xl border border-rose-500/40 bg-[#0a0f24] select-none cursor-pointer"
                >
                  <div className="absolute inset-x-0 bottom-0 h-12 border-t border-rose-500/40 bg-slate-900" />
                  {/* Runner */}
                  <div
                    className="absolute left-[18%] flex h-11 w-11 items-center justify-center rounded-xl border-2 border-cyan-300 bg-cyan-500 font-display text-[10px] font-bold text-slate-950 shadow-lg"
                    style={{ bottom: `${48 + jumpY * 1.35}px` }}
                  >
                    RUN
                  </div>
                  {/* Hazards & Stars */}
                  {runnerEntities.map((ent) => (
                    <div
                      key={ent.id}
                      style={{
                        left: `${ent.xPct}%`,
                        bottom: ent.kind === 'star' ? '115px' : '48px',
                      }}
                      className={`-translate-x-1/2 absolute flex h-10 w-10 items-center justify-center rounded-xl border text-xs font-bold shadow ${
                        ent.kind === 'star'
                          ? 'border-amber-200 bg-amber-400 text-slate-950'
                          : 'border-rose-300 bg-rose-600 text-white'
                      }`}
                    >
                      {ent.kind === 'star' ? '★+2' : '🦁'}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleTriggerJump}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 py-3.5 font-display text-base font-bold text-white shadow-lg hover:bg-rose-400 active:scale-95 cursor-pointer"
                >
                  <span>JUMP OVER HAZARDS!</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* STAGE 3: RESULT & REWARD */}
        {stage === 'result' && (
          <div className="mt-4 flex flex-col items-center text-center gap-4">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${
                wonResult
                  ? 'border-amber-300 bg-amber-400/20 text-amber-300'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              {wonResult ? (
                <Trophy className="h-7 w-7" />
              ) : (
                <Sparkles className="h-7 w-7" />
              )}
            </div>

            <div>
              <h3 className="font-display text-xl font-bold text-white">
                {wonResult ? 'Mini-Game Victory!' : 'Good Effort!'}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-300">
                Score:{' '}
                <span className="font-mono-num font-bold text-amber-300">
                  {score}
                </span>{' '}
                / {game.targetScore} goal
              </p>
            </div>

            {wonResult ? (
              <div className="w-full rounded-xl border border-amber-400/45 bg-amber-500/12 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Bonus Reward Added Immediately!
                </div>
                <div className="mt-2 flex items-center justify-center gap-2 flex-wrap text-xs font-bold">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-amber-300 font-mono-num">
                    <Coins className="h-3.5 w-3.5" />
                    <span>+{isPracticeMode ? 25 : game.rewardCoins} Coins</span>
                  </span>
                  {!isPracticeMode && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-slate-100">
                      {powerUpIcon}
                      <span>{powerUpLabel}</span>
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="w-full rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs text-slate-300">
                You unlocked {game.title} in your Mini-Games Collection for replay anytime!
              </div>
            )}

            <div className="flex w-full flex-col gap-2">
              <button
                type="button"
                onClick={onSkipOrExit}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-display text-base font-bold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] cursor-pointer"
              >
                <span>
                  {nextLevelAfter
                    ? `Continue to Level ${nextLevelAfter}`
                    : 'Back to Collection'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {isPracticeMode && (
                <button
                  type="button"
                  onClick={startPlay}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Play Again
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
