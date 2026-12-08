import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Coins,
  Dices,
  Film,
  Globe,
  HelpCircle,
  Puzzle,
  Shield,
  Sparkles,
  Swords,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { TileChallengeResolution, VoiceLanguage } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import {
  ActiveTileChallenge,
  ClashTacticMove,
  getChallengePromptText,
} from '../utils/tileChallenges';
import { VisualCardArt } from './VisualCardArt';
import { PuzzleCardArt } from './PuzzleCardArt';
import { RiddleCardArt } from './RiddleCardArt';

interface TileChallengeModalProps {
  visible: boolean;
  challenge: ActiveTileChallenge | null;
  voiceLang: VoiceLanguage;
  shieldArmed: boolean;
  onResolve: (resolution: TileChallengeResolution) => void;
}

export const TileChallengeModal: React.FC<TileChallengeModalProps> = ({
  visible,
  challenge,
  voiceLang,
  shieldArmed,
  onResolve,
}) => {
  const [timeLeft, setTimeLeft] = useState(14);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<{
    won: boolean;
    headline: string;
    detail: string;
  } | null>(null);
  const resolvedRef = useRef(false);
  const timerIdRef = useRef<number | null>(null);
  const resolveTimeoutRef = useRef<number | null>(null);

  const cleanupTimers = useCallback(() => {
    if (timerIdRef.current !== null) {
      window.clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (resolveTimeoutRef.current !== null) {
      window.clearTimeout(resolveTimeoutRef.current);
      resolveTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!visible || !challenge) {
      cleanupTimers();
      return;
    }

    resolvedRef.current = false;
    setSelectedIdx(null);
    setOutcome(null);

    const startSec =
      challenge.data.kind === 'risk' ? 12 : challenge.data.durationSec;
    setTimeLeft(startSec);
    if (challenge.data.kind === 'clash') {
      soundEngine.playJumanjiDrum();
    } else {
      soundEngine.playRiddlePrompt();
    }

    let remaining = startSec;
    timerIdRef.current = window.setInterval(() => {
      if (resolvedRef.current) return;
      remaining -= 1;
      setTimeLeft(Math.max(0, remaining));
      if (remaining > 0 && remaining <= 3) {
        soundEngine.playPuzzleTick();
      }
      if (remaining <= 0) {
        cleanupTimers();
        resolvedRef.current = true;
        if (challenge.data.kind === 'risk') {
          const { safeSteps, safeCoins } = challenge.data;
          soundEngine.playBoost();
          setOutcome({
            won: true,
            headline: 'Time Up — Safe Hop!',
            detail: `+${safeSteps} Step & +${safeCoins} Coins`,
          });
          resolveTimeoutRef.current = window.setTimeout(() => {
            onResolve({
              won: true,
              stepsDelta: safeSteps,
              coinsDelta: safeCoins,
              summary: `Risk Safe Path (+${safeSteps} Step, +${safeCoins} Coins)`,
            });
          }, 950);
        } else if (challenge.data.kind === 'clash') {
          const clashRivalName = challenge.data.rivalName;
          const loseSteps =
            challenge.data.blitzQuiz?.loseSteps ??
            challenge.data.tactics?.[0]?.loseSteps ??
            3;
          const loseCoins =
            challenge.data.blitzQuiz?.loseCoins ??
            challenge.data.tactics?.[0]?.loseCoins ??
            10;
          soundEngine.playRivalClashSfx(false);
          setOutcome({
            won: false,
            headline:
              voiceLang === 'hi'
                ? 'समय समाप्त — प्रतिद्वंद्वी का वार!'
                : `Time Up — ${clashRivalName} Struck First!`,
            detail: shieldArmed
              ? 'Your armed Shield is ready to block!'
              : `-${loseSteps} Steps${loseCoins > 0 ? ` & -${loseCoins} Coins` : ''}`,
          });
          resolveTimeoutRef.current = window.setTimeout(() => {
            onResolve({
              won: false,
              stepsDelta: -loseSteps,
              coinsDelta: -loseCoins,
              rivalDelta: 0,
              summary: `Clash timed out! ${clashRivalName} took the edge.`,
            });
          }, 1050);
        } else {
          const loseSteps = challenge.data.loseSteps;
          soundEngine.playEventSetback();
          setOutcome({
            won: false,
            headline: voiceLang === 'hi' ? 'समय समाप्त!' : 'Time Up!',
            detail: `-${loseSteps} Steps Setback`,
          });
          resolveTimeoutRef.current = window.setTimeout(() => {
            onResolve({
              won: false,
              stepsDelta: -loseSteps,
              coinsDelta: 0,
              summary: `Timed out! Back ${loseSteps} steps.`,
            });
          }, 1050);
        }
      }
    }, 1000);

    return cleanupTimers;
  }, [challenge, cleanupTimers, onResolve, shieldArmed, visible, voiceLang]);

  if (!visible || !challenge) return null;

  const { data, tileNumber } = challenge;
  const maxDuration = data.kind === 'risk' ? 12 : data.durationSec;
  const timerPct = Math.max(
    0,
    Math.min(100, Math.round((timeLeft / maxDuration) * 100))
  );

  const handleOptionSelect = (idx: number) => {
    if (resolvedRef.current || data.kind === 'risk') return;

    if (data.kind === 'clash' && data.clashStyle === 'blitz' && data.blitzQuiz) {
      resolvedRef.current = true;
      cleanupTimers();
      setSelectedIdx(idx);
      const q = data.blitzQuiz;
      const won = idx === q.correctIndex;
      soundEngine.playRivalClashSfx(won);
      if (won) {
        setOutcome({
          won: true,
          headline: `CLASH WON! +${q.winSteps} Steps & +${q.winCoins} Coins!`,
          detail: `${data.rivalName} knocked ${q.winRivalDelta} steps back!`,
        });
        resolveTimeoutRef.current = window.setTimeout(() => {
          onResolve({
            won: true,
            stepsDelta: q.winSteps,
            coinsDelta: q.winCoins,
            rivalDelta: q.winRivalDelta,
            summary: `Clash Blitz Won! +${q.winSteps} Steps, +${q.winCoins} Coins & ${data.rivalName} ${q.winRivalDelta}!`,
          });
        }, 1150);
      } else {
        setOutcome({
          won: false,
          headline: shieldArmed
            ? 'Clash Missed — Shield Ready!'
            : `${data.rivalName} Won the Clash!`,
          detail: shieldArmed
            ? 'Armed Shield blocks the Clash setback!'
            : `-${q.loseSteps} Steps & -${q.loseCoins} Coins`,
        });
        resolveTimeoutRef.current = window.setTimeout(() => {
          onResolve({
            won: false,
            stepsDelta: -q.loseSteps,
            coinsDelta: -q.loseCoins,
            rivalDelta: 0,
            summary: `Clash Blitz Lost! -${q.loseSteps} Steps.`,
          });
        }, 1150);
      }
      return;
    }

    if (data.kind === 'clash') return;

    resolvedRef.current = true;
    cleanupTimers();
    setSelectedIdx(idx);

    const won = idx === data.correctIndex;
    if (won) {
      soundEngine.playEventAdvance();
      const fact =
        data.kind === 'riddle'
          ? getChallengePromptText(voiceLang, data.funFactEn, data.funFactHi)
          : voiceLang === 'hi'
          ? 'सही जवाब! बहुत बढ़िया!'
          : 'Spot on! Brilliant solve!';
      setOutcome({
        won: true,
        headline: `+${data.winSteps} Steps & +${data.winCoins} Coins!`,
        detail: fact,
      });
      resolveTimeoutRef.current = window.setTimeout(() => {
        onResolve({
          won: true,
          stepsDelta: data.winSteps,
          coinsDelta: data.winCoins,
          summary: `${
            data.kind === 'riddle'
              ? data.subCategory === 'gk'
                ? 'GK'
                : data.subCategory === 'filmy'
                ? 'Filmy Trivia'
                : data.subCategory === 'visual'
                ? 'Visual ID'
                : 'Riddle'
              : 'Puzzle'
          } Solved! +${data.winSteps} Steps & +${data.winCoins} Coins!`,
        });
      }, 1150);
    } else {
      soundEngine.playEventSetback();
      setOutcome({
        won: false,
        headline: voiceLang === 'hi' ? 'गलत जवाब!' : 'Not Quite!',
        detail: `-${data.loseSteps} Steps Setback`,
      });
      resolveTimeoutRef.current = window.setTimeout(() => {
        onResolve({
          won: false,
          stepsDelta: -data.loseSteps,
          coinsDelta: 0,
          summary: `Challenge Missed! -${data.loseSteps} Steps.`,
        });
      }, 1150);
    }
  };

  const handleClashTactic = (move: ClashTacticMove) => {
    if (resolvedRef.current || data.kind !== 'clash') return;
    resolvedRef.current = true;
    cleanupTimers();

    const won = Math.random() < move.winChance;
    soundEngine.playRivalClashSfx(won);
    if (won) {
      soundEngine.playCoinFanfare();
      setOutcome({
        won: true,
        headline: `${getChallengePromptText(voiceLang, move.labelEn, move.labelHi)} LANDED!`,
        detail: getChallengePromptText(voiceLang, move.rewardEn, move.rewardHi),
      });
      resolveTimeoutRef.current = window.setTimeout(() => {
        onResolve({
          won: true,
          stepsDelta: move.winSteps,
          coinsDelta: move.winCoins,
          rivalDelta: move.winRivalDelta,
          summary: `${move.labelEn} succeeded vs ${data.rivalName}!`,
        });
      }, 1150);
    } else {
      setOutcome({
        won: false,
        headline: shieldArmed
          ? 'Rival Countered — Shield Ready!'
          : `${data.rivalName} Countered!`,
        detail: shieldArmed
          ? 'Your armed Shield blocks the Clash penalty!'
          : `-${move.loseSteps} Steps${move.loseCoins > 0 ? ` & -${move.loseCoins} Coins` : ''}`,
      });
      resolveTimeoutRef.current = window.setTimeout(() => {
        onResolve({
          won: false,
          stepsDelta: -move.loseSteps,
          coinsDelta: -move.loseCoins,
          rivalDelta: 0,
          summary: `${data.rivalName} countered your ${move.labelEn}!`,
        });
      }, 1150);
    }
  };

  const handleRiskChoice = (takeGamble: boolean) => {
    if (resolvedRef.current || data.kind !== 'risk') return;
    resolvedRef.current = true;
    cleanupTimers();

    if (!takeGamble) {
      soundEngine.playBoost();
      setOutcome({
        won: true,
        headline: `Safe Choice! +${data.safeSteps} Step & +${data.safeCoins} Coins`,
        detail: 'Steady climb toward Tile 100!',
      });
      resolveTimeoutRef.current = window.setTimeout(() => {
        onResolve({
          won: true,
          stepsDelta: data.safeSteps,
          coinsDelta: data.safeCoins,
          summary: `Safe Hop! +${data.safeSteps} Step & +${data.safeCoins} Coins.`,
        });
      }, 950);
      return;
    }

    const won = Math.random() < data.winChance;
    if (won) {
      soundEngine.playEventAdvance();
      soundEngine.playCoinFanfare();
      setOutcome({
        won: true,
        headline: `JACKPOT DARE! +${data.gambleWinSteps} Steps & +${data.gambleWinCoins} Coins!`,
        detail: 'Bold move paid off huge!',
      });
      resolveTimeoutRef.current = window.setTimeout(() => {
        onResolve({
          won: true,
          stepsDelta: data.gambleWinSteps,
          coinsDelta: data.gambleWinCoins,
          summary: `Risk Dare Won! +${data.gambleWinSteps} Steps & +${data.gambleWinCoins} Coins!`,
        });
      }, 1150);
    } else {
      soundEngine.playEventSetback();
      setOutcome({
        won: false,
        headline: shieldArmed
          ? 'Dare Missed — Shield Ready!'
          : `Risk Backfired! -${data.gambleLoseSteps} Steps!`,
        detail: shieldArmed
          ? 'Your armed Shield can block this penalty!'
          : 'Better luck next tile!',
      });
      resolveTimeoutRef.current = window.setTimeout(() => {
        onResolve({
          won: false,
          stepsDelta: -data.gambleLoseSteps,
          coinsDelta: 0,
          summary: `Risk Dare Backfired! -${data.gambleLoseSteps} Steps.`,
        });
      }, 1150);
    }
  };

  const accentBorder =
    data.kind === 'clash'
      ? 'border-rose-400/80'
      : data.kind === 'riddle'
      ? data.subCategory === 'gk'
        ? 'border-sky-400/75'
        : data.subCategory === 'filmy'
        ? 'border-fuchsia-400/75'
        : data.subCategory === 'visual'
        ? 'border-cyan-400/75'
        : 'border-teal-400/75'
      : data.kind === 'puzzle'
      ? 'border-indigo-400/75'
      : 'border-amber-400/75';

  const headerKicker =
    data.kind === 'clash'
      ? `TILE #${tileNumber} · RIVAL CLASH & TWIST`
      : data.kind === 'riddle'
      ? data.subCategory === 'gk'
        ? `TILE #${tileNumber} · GENERAL KNOWLEDGE`
        : data.subCategory === 'filmy'
        ? `TILE #${tileNumber} · FILMY & FUN TRIVIA`
        : data.subCategory === 'visual'
        ? `TILE #${tileNumber} · VISUAL ID CARD`
        : `TILE #${tileNumber} · JUNGLE RIDDLE (PAHELI)`
      : data.kind === 'puzzle'
      ? `TILE #${tileNumber} · ${data.categoryLabel.toUpperCase()}`
      : `TILE #${tileNumber} · RISK OR REWARD`;

  const headerTitle =
    data.kind === 'clash'
      ? getChallengePromptText(voiceLang, data.titleEn, data.titleHi)
      : data.kind === 'riddle'
      ? data.subCategory === 'gk'
        ? voiceLang === 'hi'
          ? 'सामान्य ज्ञान चैलेंज!'
          : 'Brainy GK Challenge!'
        : data.subCategory === 'filmy'
        ? voiceLang === 'hi'
          ? 'फ़िल्मी मस्ती क्विज़!'
          : 'Filmy & Fun Quiz!'
        : data.subCategory === 'visual'
        ? voiceLang === 'hi'
          ? 'तस्वीर पहचानो चैलेंज!'
          : 'Spot & Identify!'
        : voiceLang === 'hi'
        ? 'पहेली सुलझाएँ!'
        : 'Solve the Riddle!'
      : data.kind === 'puzzle'
      ? voiceLang === 'hi'
        ? 'तेज़ दिमाग़ पज़ल!'
        : 'Quick Timed Puzzle!'
      : getChallengePromptText(voiceLang, data.titleEn, data.titleHi);

  const activeVisualId =
    data.kind === 'riddle'
      ? data.visualId
      : data.kind === 'clash'
      ? data.blitzQuiz?.visualId
      : undefined;

  const winStepsLabel =
    data.kind === 'risk'
      ? `+${data.gambleWinSteps} Steps & +${data.gambleWinCoins} Coins`
      : data.kind === 'clash'
      ? data.blitzQuiz
        ? `+${data.blitzQuiz.winSteps} Steps, +${data.blitzQuiz.winCoins} Coins & Rival -3`
        : 'Steal Coins & Push Rival -3!'
      : `+${data.winSteps} Steps & +${data.winCoins} Coins`;

  const failLabel =
    data.kind === 'risk'
      ? `-${data.gambleLoseSteps} Steps`
      : data.kind === 'clash'
      ? data.blitzQuiz
        ? `-${data.blitzQuiz.loseSteps} Steps & -${data.blitzQuiz.loseCoins} Coins`
        : '-2/-3 Steps or -15 Coins'
      : `-${data.loseSteps} Steps`;

  return (
    <div className="astra-challenge-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#060918]/88 p-3" style={{ paddingTop: "max(10px, env(safe-area-inset-top))", paddingBottom: "max(10px, env(safe-area-inset-bottom))", paddingLeft: "max(10px, env(safe-area-inset-left))", paddingRight: "max(10px, env(safe-area-inset-right))" }}>
      <div
        className={`astra-challenge-panel astra-challenge-${data.kind} w-full max-w-2xl max-h-[min(94dvh,820px)] rounded-[22px] border-2 ${accentBorder} bg-[#0b132b] p-3.5 sm:p-5 shadow-2xl flex flex-col gap-3 overflow-y-auto overscroll-contain`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-900">
              {data.kind === 'clash' ? (
                <Swords className="h-5 w-5 text-rose-300" />
              ) : data.kind === 'riddle' && data.subCategory === 'gk' ? (
                <Globe className="h-5 w-5 text-sky-300" />
              ) : data.kind === 'riddle' && data.subCategory === 'filmy' ? (
                <Film className="h-5 w-5 text-fuchsia-300" />
              ) : data.kind === 'riddle' && data.subCategory === 'visual' ? (
                <Camera className="h-5 w-5 text-cyan-300" />
              ) : data.kind === 'riddle' ? (
                <HelpCircle className="h-5 w-5 text-teal-300" />
              ) : data.kind === 'puzzle' ? (
                <Puzzle className="h-5 w-5 text-indigo-300" />
              ) : (
                <Zap className="h-5 w-5 text-amber-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 truncate">
                {headerKicker}
              </div>
              <h2 className="font-display text-base sm:text-lg font-black text-white truncate">
                {headerTitle}
              </h2>
            </div>
          </div>

          <div
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-1 font-mono-num text-sm font-black shrink-0 ${
              timeLeft <= 4
                ? 'border-rose-400/70 bg-rose-500/20 text-rose-200'
                : 'border-slate-700 bg-slate-900 text-amber-300'
            }`}
          >
            <Timer className="h-4 w-4" />
            <span>{timeLeft}s</span>
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800 shrink-0">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              timeLeft <= 4
                ? 'bg-rose-400'
                : data.kind === 'clash'
                ? 'bg-rose-400'
                : data.kind === 'riddle'
                ? 'bg-teal-400'
                : data.kind === 'puzzle'
                ? 'bg-indigo-400'
                : 'bg-amber-400'
            }`}
            style={{ width: `${timerPct}%` }}
          />
        </div>

        {/* Stakes Strip */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap text-[11px] font-black shrink-0">
          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-emerald-200">
            <Sparkles className="h-3 w-3" />
            <span>Win: {winStepsLabel}</span>
          </span>
          <span className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-rose-200">
            Fail: {failLabel}
          </span>
          {shieldArmed && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2 py-0.5 text-cyan-200">
              <Shield className="h-3 w-3" />
              <span>Shield Armed</span>
            </span>
          )}
        </div>

        {/* Optional Visual Identification Artwork */}
        {activeVisualId && <VisualCardArt visualId={activeVisualId} />}
        {data.kind === 'puzzle' && <PuzzleCardArt category={data.categoryLabel} />}
        {data.kind === 'riddle' && !data.visualId && <RiddleCardArt category={data.subCategory} />}
        {data.kind === 'clash' && data.blitzQuiz && !data.blitzQuiz.visualId && <RiddleCardArt category={data.blitzQuiz.subCategory} />}

        {/* Prompt Card */}
        <div className="astra-challenge-prompt rounded-xl border border-slate-700/80 bg-[#111c3d] px-4 py-3 text-center shrink-0">
          <p className="font-display text-sm sm:text-base font-bold leading-snug text-white">
            {getChallengePromptText(voiceLang, data.promptEn, data.promptHi)}
          </p>
        </div>

        {/* Interactive Body */}
        {outcome ? (
          <div
            className={`flex items-center gap-3 rounded-xl border-2 p-3 ${
              outcome.won
                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
                : 'border-rose-400 bg-rose-500/15 text-rose-100'
            }`}
          >
            {outcome.won ? (
              <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-300" />
            ) : (
              <XCircle className="h-7 w-7 shrink-0 text-rose-300" />
            )}
            <div className="min-w-0">
              <div className="font-display text-base font-black">{outcome.headline}</div>
              <div className="text-xs font-semibold opacity-90">{outcome.detail}</div>
            </div>
          </div>
        ) : data.kind === 'risk' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleRiskChoice(false)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-emerald-400/60 bg-emerald-500/15 px-4 py-2.5 text-center hover:bg-emerald-500/25 active:scale-95 cursor-pointer"
            >
              <span className="font-display text-sm font-black text-emerald-200">
                Play Safe
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-100">
                <Coins className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  +{data.safeSteps} Step &amp; +{data.safeCoins} Coins
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleRiskChoice(true)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-amber-400 bg-amber-400 px-4 py-2.5 text-center text-slate-950 shadow-lg hover:bg-amber-300 active:scale-95 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-black">
                <Dices className="h-4 w-4" />
                <span>Risk It! ({Math.round(data.winChance * 100)}% Win)</span>
              </span>
              <span className="text-xs font-extrabold text-slate-900">
                +{data.gambleWinSteps} Steps / -{data.gambleLoseSteps} Steps
              </span>
            </button>
          </div>
        ) : data.kind === 'clash' && data.clashStyle === 'duel' && data.tactics ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {data.tactics.map((move) => (
              <button
                key={move.id}
                type="button"
                onClick={() => handleClashTactic(move)}
                className="flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-rose-400/65 bg-rose-500/15 px-2.5 py-2.5 text-center hover:bg-rose-500/25 active:scale-95 cursor-pointer"
              >
                <span className="font-display text-sm font-black text-amber-200">
                  {getChallengePromptText(voiceLang, move.labelEn, move.labelHi)}
                </span>
                <span className="text-[11px] font-bold text-white leading-tight">
                  {getChallengePromptText(voiceLang, move.rewardEn, move.rewardHi)}
                </span>
                <span className="text-[10px] font-black text-rose-200/90">
                  {Math.round(move.winChance * 100)}% Clash Odds
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="astra-challenge-choices grid grid-cols-2 gap-2.5">
            {(data.kind === 'clash' && data.blitzQuiz
              ? voiceLang === 'hi'
                ? data.blitzQuiz.optionsHi
                : data.blitzQuiz.optionsEn
              : data.kind === 'riddle'
              ? voiceLang === 'hi'
                ? data.optionsHi
                : data.optionsEn
              : data.kind === 'puzzle'
              ? data.options
              : []
            ).map((opt, idx) => {
              const isSelected = selectedIdx === idx;
              return (
                <button
                  key={`${opt}-${idx}`}
                  type="button"
                  onClick={() => handleOptionSelect(idx)}
                  className={`rounded-xl border-2 px-3 py-2 text-xs sm:text-sm font-black transition-all active:scale-95 cursor-pointer ${
                    isSelected
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-slate-700 bg-slate-900/90 text-white hover:border-cyan-400 hover:bg-slate-800'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
