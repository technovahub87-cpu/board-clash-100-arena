import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Dices,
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
import { TOKEN_SKINS } from '../constants/themes';
import { MysteryMiniGameDef, TokenStyleId } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import {
  BossCannonCanvas,
  DicePlinkoCanvas,
  FruitSlasherCanvas,
  MiniGameBonusEarned,
  TempleRunnerCanvas,
} from './ArcadeMiniGameCanvases';
import { MINI_GAME_VISUALS } from './MiniGameCardArt';
import { LadderSprintCanvas, WarpPortalCanvas, CoinRushCanvas, DangerRunCanvas } from './AdvancedMiniGameCanvases';

interface MysteryMiniGameModalProps {
  visible: boolean;
  game: MysteryMiniGameDef | null;
  milestoneLevel: number | null;
  nextLevelAfter: number | null;
  isPracticeMode?: boolean;
  tileEventConfig?: {
    tileNumber: number;
    winSteps: number;
    winCoins: number;
    loseSteps: number;
  } | null;
  selectedToken?: TokenStyleId;
  onActionBurst?: (
    kind: 'coin' | 'fever' | 'vault' | 'hit',
    accentHex?: number
  ) => void;
  onComplete: (
    won: boolean,
    score: number,
    extraBonus?: MiniGameBonusEarned
  ) => void;
  onSkipOrExit: () => void;
}

type StagePhase = 'intro' | 'playing' | 'result';

export const MysteryMiniGameModal: React.FC<MysteryMiniGameModalProps> = ({
  visible,
  game,
  milestoneLevel,
  nextLevelAfter,
  isPracticeMode = false,
  tileEventConfig = null,
  selectedToken = 'knight',
  onActionBurst,
  onComplete,
  onSkipOrExit,
}) => {
  const [stage, setStage] = useState<StagePhase>('intro');
  const [timeLeft, setTimeLeft] = useState(16);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState<string>('');
  const [wonResult, setWonResult] = useState(false);
  const [bonusSummary, setBonusSummary] = useState<MiniGameBonusEarned>({
    extraCoins: 0,
  });

  const stageRef = useRef<StagePhase>('intro');
  const scoreRef = useRef(0);
  const timeRef = useRef(16);
  const finalizedRef = useRef(false);
  const bonusRef = useRef<MiniGameBonusEarned>({ extraCoins: 0 });

  // Interactive control signals for canvases
  const laneSignalRef = useRef<{ lane: number; jumpTrigger: number }>({
    lane: 1,
    jumpTrigger: 0,
  });
  const dropTriggerRef = useRef(0);

  const playerSkin =
    TOKEN_SKINS.find((t) => t.id === selectedToken) ?? TOKEN_SKINS[0];

  const resetChallengeState = useCallback((durationSec: number) => {
    scoreRef.current = 0;
    timeRef.current = durationSec;
    finalizedRef.current = false;
    bonusRef.current = { extraCoins: 0 };
    laneSignalRef.current = { lane: 1, jumpTrigger: 0 };
    dropTriggerRef.current = 0;

    setScore(0);
    setCombo(0);
    setTimeLeft(durationSec);
    setFeedback('');
    setWonResult(false);
    setBonusSummary({ extraCoins: 0 });
  }, []);

  useEffect(() => {
    if (!visible || !game) return;
    stageRef.current = 'intro';
    setStage('intro');
    resetChallengeState(game.durationSec);
    soundEngine.playMiniGameIntro();
  }, [game, resetChallengeState, visible]);

  const finishChallenge = useCallback(
    (forcedWin?: boolean) => {
      if (!game || finalizedRef.current) return;
      finalizedRef.current = true;
      stageRef.current = 'result';
      setStage('result');

      const finalScore = scoreRef.current;
      const didWin =
        forcedWin !== undefined ? forcedWin : finalScore >= game.targetScore;
      setWonResult(didWin);
      setBonusSummary(bonusRef.current);
      onComplete(didWin, finalScore, bonusRef.current);
    },
    [game, onComplete]
  );

  const startPlay = useCallback(() => {
    if (!game) return;
    soundEngine.unlock();
    soundEngine.playMiniGameStart();
    resetChallengeState(game.durationSec);
    stageRef.current = 'playing';
    setStage('playing');
  }, [game, resetChallengeState]);

  // Countdown timer loop
  useEffect(() => {
    if (!visible || !game || stage !== 'playing') return;
    const interval = window.setInterval(() => {
      if (stageRef.current !== 'playing') return;
      timeRef.current = Math.max(0, timeRef.current - 0.1);
      setTimeLeft(Math.ceil(timeRef.current));
      if (timeRef.current <= 0) {
        finishChallenge();
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [finishChallenge, game, stage, visible]);

  // Unified score / combo callback shared by all eight arcade canvas engines
  const handleCanvasScoreDelta = useCallback(
    (
      delta: number,
      comboCount: number,
      msg: string,
      burstKind: 'coin' | 'fever' | 'vault' | 'hit',
      bonus?: MiniGameBonusEarned,
      extraTimeSec?: number
    ) => {
      if (!game || stageRef.current !== 'playing') return;
      scoreRef.current = Math.max(0, scoreRef.current + delta);
      setScore(scoreRef.current);
      setCombo(comboCount);
      setFeedback(msg);

      if (extraTimeSec && extraTimeSec > 0) {
        timeRef.current = Math.min(24, timeRef.current + extraTimeSec);
        setTimeLeft(Math.ceil(timeRef.current));
      }

      if (bonus) {
        bonusRef.current = {
          extraCoins: bonusRef.current.extraCoins + bonus.extraCoins,
          extraPowerUp: bonus.extraPowerUp ?? bonusRef.current.extraPowerUp,
          label: bonus.label ?? bonusRef.current.label,
        };
      }

      onActionBurst?.(burstKind, game.accentHex);
    },
    [game, onActionBurst]
  );

  // Keyboard support for Temple Runner & Dice Plinko
  useEffect(() => {
    if (!visible || !game || stage !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (game.id === 'trap_dash') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          laneSignalRef.current.lane = Math.max(0, laneSignalRef.current.lane - 1);
          soundEngine.playClick();
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          laneSignalRef.current.lane = Math.min(2, laneSignalRef.current.lane + 1);
          soundEngine.playClick();
        } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          laneSignalRef.current.jumpTrigger += 1;
        }
      } else if (game.id === 'lucky_sixes') {
        if (e.code === 'Space' || e.code === 'ArrowDown') {
          e.preventDefault();
          dropTriggerRef.current += 1;
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, stage, visible]);

  if (!visible || !game) return null;

  const progressPct = Math.min(
    100,
    Math.round((score / Math.max(1, game.targetScore)) * 100)
  );
  const visual = MINI_GAME_VISUALS[game.id];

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

  const totalWonCoins =
    (tileEventConfig
      ? tileEventConfig.winCoins
      : isPracticeMode
      ? 35
      : game.rewardCoins) + bonusSummary.extraCoins;

  return (
    <div className="astra-arcade-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#060918]/72 backdrop-blur-[3px] p-2.5 sm:p-4">
      <div className="astra-arcade-panel w-full max-w-2xl max-h-[92dvh] rounded-[24px] border-2 p-3.5 sm:p-5 shadow-[0_26px_90px_rgba(0,0,0,.62)] flex flex-col overflow-y-auto overscroll-contain" style={{ borderColor: game.accentColor, background: `radial-gradient(ellipse at 50% 0%, ${game.accentColor}28, transparent 55%), linear-gradient(145deg, #111b38, #080e20 68%, #17102b)`, boxShadow: `0 26px 90px rgba(0,0,0,.62), 0 0 34px ${game.accentColor}22, inset 0 1px rgba(255,255,255,.12)` }}>
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-2 shrink-0">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-amber-300">
              {tileEventConfig
                ? `Tile #${tileEventConfig.tileNumber} · Interactive Arcade Event!`
                : isPracticeMode
                ? 'Arcade Practice & Test'
                : milestoneLevel
                ? `Level ${milestoneLevel} Milestone Event!`
                : 'Mystery Mini-Game'}
            </div>
            <h2 className="font-display text-base sm:text-xl font-black tracking-wide text-white truncate">
              {game.title}
            </h2>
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

        {/* STAGE 1: INTRO — Fits inside 85vh with ZERO scrollbars */}
        {stage === 'intro' && (
          <div className="mt-3 flex flex-col gap-3">
            <div
              className={`overflow-hidden rounded-xl border-2 ${visual.borderClass} bg-[#101a38]`}
            >
              <div
                className={`flex items-center gap-3 border-b border-white/10 p-3 ${visual.gradientClass}`}
              >
                <div className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl border-2 border-amber-300/75 shadow-lg">
                  {visual.thumbnailArt}
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-[10px] font-black uppercase tracking-wider ${visual.badgeTextClass}`}
                  >
                    {visual.themeLabel} · {game.durationSec}s EVENT
                  </div>
                  <div className="font-display text-base sm:text-lg font-black text-white truncate">
                    {game.tagline}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-200 leading-snug">
                    {game.howToPlay}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 flex-wrap p-2.5 text-xs font-black">
                <span className="rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-1 text-cyan-200">
                  Goal: {game.targetScore} pts
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 text-amber-300 font-mono-num">
                  <Coins className="h-3.5 w-3.5" />
                  <span>
                    +
                    {tileEventConfig
                      ? tileEventConfig.winCoins
                      : isPracticeMode
                      ? 35
                      : game.rewardCoins}{' '}
                    Coins
                  </span>
                </span>
                {tileEventConfig ? (
                  <span className="rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
                    Win: +{tileEventConfig.winSteps} Steps · Fail: -{tileEventConfig.loseSteps}
                  </span>
                ) : (
                  !isPracticeMode && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-100">
                      {powerUpIcon}
                      <span>{powerUpLabel}</span>
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={startPlay}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-display text-base font-black text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] cursor-pointer"
              >
                <Play className="h-5 w-5 fill-slate-950" />
                <span>Start {game.title}!</span>
              </button>
              <button
                type="button"
                onClick={onSkipOrExit}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>
                  {tileEventConfig
                    ? `Forfeit (-${tileEventConfig.loseSteps} Steps)`
                    : nextLevelAfter
                    ? `Skip to Level ${nextLevelAfter}`
                    : 'Back'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: ACTIVE GAMEPLAY — Zero inner scrollbars */}
        {stage === 'playing' && (
          <div className="mt-2.5 flex flex-col gap-2">
            {/* Compact Status & Combo Strip */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/95 px-3 py-1.5">
              <div className="flex items-center gap-1.5 font-mono-num text-sm font-black text-amber-300 shrink-0">
                <Timer className="h-4 w-4 text-rose-400" />
                <span>{timeLeft}s</span>
              </div>

              <div className="flex items-center gap-1.5 min-w-0">
                {combo >= 2 && (
                  <span className="rounded-md bg-amber-400 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-slate-950 shrink-0">
                    {combo}x COMBO
                  </span>
                )}
                <span className="text-xs font-bold text-cyan-200 truncate">
                  {feedback || 'Go!'}
                </span>
              </div>

              <div className="font-mono-num text-sm font-black text-emerald-300 shrink-0">
                {score} / {game.targetScore}
              </div>
            </div>

            {/* Goal Bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Game 1: TEMPLE RUNNER */}
            {game.id === 'trap_dash' && (
              <div className="flex flex-col gap-2">
                <TempleRunnerCanvas
                  active={stage === 'playing'}
                  timeLeft={timeLeft}
                  skin={playerSkin}
                  laneSignalRef={laneSignalRef}
                  onScoreDelta={handleCanvasScoreDelta}
                />
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      laneSignalRef.current.lane = Math.max(
                        0,
                        laneSignalRef.current.lane - 1
                      );
                      soundEngine.playClick();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-cyan-400/60 bg-cyan-500/20 py-2 font-display text-xs sm:text-sm font-black text-cyan-100 hover:bg-cyan-500/30 active:scale-95 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      laneSignalRef.current.jumpTrigger += 1;
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 font-display text-xs sm:text-sm font-black text-slate-950 shadow hover:bg-amber-300 active:scale-95 cursor-pointer"
                  >
                    <ArrowUp className="h-4 w-4" />
                    <span>JUMP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      laneSignalRef.current.lane = Math.min(
                        2,
                        laneSignalRef.current.lane + 1
                      );
                      soundEngine.playClick();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-cyan-400/60 bg-cyan-500/20 py-2 font-display text-xs sm:text-sm font-black text-cyan-100 hover:bg-cyan-500/30 active:scale-95 cursor-pointer"
                  >
                    <span>Right</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Game 2: DICE PLINKO JACKPOT */}
            {game.id === 'lucky_sixes' && (
              <div className="flex flex-col gap-2">
                <DicePlinkoCanvas
                  active={stage === 'playing'}
                  timeLeft={timeLeft}
                  skin={playerSkin}
                  dropTriggerRef={dropTriggerRef}
                  onScoreDelta={handleCanvasScoreDelta}
                />
                <button
                  type="button"
                  onClick={() => {
                    dropTriggerRef.current += 1;
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 font-display text-sm sm:text-base font-black text-slate-950 shadow-lg hover:bg-amber-300 active:scale-95 cursor-pointer"
                >
                  <Dices className="h-5 w-5" />
                  <span>DROP DICE! (Tap Anywhere or Space)</span>
                </button>
              </div>
            )}

            {/* Game 3: FRUIT SLASHER: BANANA RUSH */}
            {game.id === 'banana_dodge' && (
              <FruitSlasherCanvas
                active={stage === 'playing'}
                timeLeft={timeLeft}
                skin={playerSkin}
                onScoreDelta={handleCanvasScoreDelta}
              />
            )}

            {/* Game 4: BOSS VAULT CANNON */}
            {game.id === 'boss_chase' && (
              <div className="flex flex-col gap-1.5">
                <BossCannonCanvas
                  active={stage === 'playing'}
                  timeLeft={timeLeft}
                  skin={playerSkin}
                  onScoreDelta={handleCanvasScoreDelta}
                />
                <div className="text-center text-[11px] font-bold text-orange-200">
                  Aim &amp; Tap/Click to Blast Rolling Vaults &amp; Chests — Spare Lion Rex!
                </div>
              </div>
            )}

            {game.id === 'ladder_sprint' && (
              <div className="flex flex-col gap-1.5">
                <LadderSprintCanvas active={stage === 'playing'} timeLeft={timeLeft} skin={playerSkin} onScoreDelta={handleCanvasScoreDelta} />
                <div className="text-center text-[11px] font-bold text-emerald-200">Tap the left and right halves alternately to climb</div>
              </div>
            )}
            {game.id === 'warp_portal' && (
              <div className="flex flex-col gap-1.5">
                <WarpPortalCanvas active={stage === 'playing'} timeLeft={timeLeft} skin={playerSkin} onScoreDelta={handleCanvasScoreDelta} />
                <div className="text-center text-[11px] font-bold text-cyan-200">Find the active cyan gate and synchronize the portal</div>
              </div>
            )}
            {game.id === 'coin_rush' && (
              <div className="flex flex-col gap-1.5">
                <CoinRushCanvas active={stage === 'playing'} timeLeft={timeLeft} skin={playerSkin} onScoreDelta={handleCanvasScoreDelta} />
                <div className="text-center text-[11px] font-bold text-amber-200">Tap the falling coins and diamonds before they disappear</div>
              </div>
            )}
            {game.id === 'danger_run' && (
              <div className="flex flex-col gap-1.5">
                <DangerRunCanvas active={stage === 'playing'} timeLeft={timeLeft} skin={playerSkin} onScoreDelta={handleCanvasScoreDelta} />
                <div className="text-center text-[11px] font-bold text-rose-200">Tap one of the three lanes to dodge volcanic hazards</div>
              </div>
            )}
          </div>
        )}

        {/* STAGE 3: RESULT & REWARD */}
        {stage === 'result' && (
          <div className="mt-3 flex flex-col items-center text-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 ${
                wonResult
                  ? 'border-amber-300 bg-amber-400/20 text-amber-300'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              {wonResult ? (
                <Trophy className="h-6 w-6" />
              ) : (
                <Sparkles className="h-6 w-6" />
              )}
            </div>

            <div>
              <h3 className="font-display text-xl font-black text-white">
                {wonResult ? 'Arcade Victory!' : 'Good Effort!'}
              </h3>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                Score:{' '}
                <span className="font-mono-num font-black text-amber-300">
                  {score}
                </span>{' '}
                / {game.targetScore} goal
              </p>
            </div>

            {wonResult ? (
              <div className="w-full rounded-xl border border-amber-400/45 bg-amber-500/12 p-3">
                <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                  {tileEventConfig
                    ? `Bonus Jump: +${tileEventConfig.winSteps} Steps & Coins!`
                    : 'Rewards Added Instantly!'}
                </div>
                <div className="mt-2 flex items-center justify-center gap-2 flex-wrap text-xs font-black">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-amber-300 font-mono-num">
                    <Coins className="h-3.5 w-3.5" />
                    <span>+{totalWonCoins} Coins</span>
                  </span>
                  {tileEventConfig ? (
                    <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-emerald-200">
                      +{tileEventConfig.winSteps} Board Steps
                    </span>
                  ) : (
                    !isPracticeMode && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-slate-100">
                        {powerUpIcon}
                        <span>{powerUpLabel}</span>
                      </span>
                    )
                  )}
                  {bonusSummary.extraPowerUp && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-cyan-200">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>+1 Plinko {bonusSummary.extraPowerUp}</span>
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="w-full rounded-xl border border-slate-800 bg-slate-900/80 p-2.5 text-xs text-slate-300">
                {tileEventConfig
                  ? `Goal missed — stepping back ${tileEventConfig.loseSteps} tiles on the board!`
                  : 'Replay anytime from the Mystery Mini-Games Arcade!'}
              </div>
            )}

            <div className="flex w-full flex-col gap-2">
              <button
                type="button"
                onClick={onSkipOrExit}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 font-display text-sm sm:text-base font-black text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] cursor-pointer"
              >
                <span>
                  {tileEventConfig
                    ? wonResult
                      ? `Advance +${tileEventConfig.winSteps} Steps!`
                      : `Step Back -${tileEventConfig.loseSteps} Steps`
                    : nextLevelAfter
                    ? `Continue to Level ${nextLevelAfter}`
                    : 'Back to Mini-Games'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {isPracticeMode && !tileEventConfig && (
                <button
                  type="button"
                  onClick={startPlay}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800 cursor-pointer"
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
