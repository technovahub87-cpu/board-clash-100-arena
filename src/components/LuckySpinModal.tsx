import React, { useEffect, useRef, useState } from 'react';
import { AstraCosmosBackground } from './AstraCosmosBackground';
import {
  Coins,
  Disc,
  Gift,
  Shield,
  Snowflake,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { LuckySpinSegment, LuckySpinState } from '../types/game';
import { LUCKY_SPIN_SEGMENTS } from '../utils/dailyRewards';
import { soundEngine } from '../utils/soundEngine';

interface LuckySpinModalProps {
  visible: boolean;
  spinState: LuckySpinState;
  onCompleteSpin: (segment: LuckySpinSegment) => void;
  onClose: () => void;
}

export const LuckySpinModal: React.FC<LuckySpinModalProps> = ({
  visible,
  spinState,
  onCompleteSpin,
  onClose,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [wonSegment, setWonSegment] = useState<LuckySpinSegment | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!visible) {
      clearTimers();
      setIsSpinning(false);
      setWonSegment(null);
    }
    return () => clearTimers();
  }, [visible]);

  if (!visible) return null;

  const availableSpins =
    (spinState.dailyFreeUsed ? 0 : 1) + Math.max(0, spinState.bonusSpins);
  const segCount = LUCKY_SPIN_SEGMENTS.length;
  const segAngle = 360 / segCount;

  const handleSpin = () => {
    if (isSpinning || availableSpins <= 0) return;
    soundEngine.unlock();
    clearTimers();
    setWonSegment(null);
    setIsSpinning(true);

    const pickedIdx = Math.floor(Math.random() * segCount);
    const chosen = LUCKY_SPIN_SEGMENTS[pickedIdx];
    // Align center of picked segment under top pointer (0 deg)
    const centerDeg = pickedIdx * segAngle + segAngle / 2;
    const targetMod = (360 - centerMod(centerDeg)) % 360;
    const currentMod = ((wheelDeg % 360) + 360) % 360;
    const deltaToTarget = (targetMod - currentMod + 360) % 360;
    const finalDeg = wheelDeg + 360 * 5 + deltaToTarget;
    setWheelDeg(finalDeg);

    // Rhythmic decelerating tick sounds during the 3.2s spin
    const tickDelays = [
      60, 140, 230, 330, 440, 560, 690, 840, 1010, 1200, 1420, 1670, 1950, 2270,
      2630, 2980,
    ];
    tickDelays.forEach((ms, idx) => {
      const id = window.setTimeout(() => {
        soundEngine.playDiceTick(idx);
      }, ms);
      timersRef.current.push(id);
    });

    const finishTimer = window.setTimeout(() => {
      setIsSpinning(false);
      setWonSegment(chosen);
      onCompleteSpin(chosen);
    }, 3250);
    timersRef.current.push(finishTimer);
  };

  return (
    <div className="astra-cosmos-modal fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <AstraCosmosBackground variant="starfield" />
      <div className="astra-cosmos-modal-shade" aria-hidden="true" />
      <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-[#0b1228]/98 p-5 sm:p-6 shadow-2xl flex flex-col max-h-[92vh] relative z-10 astra-cosmos-panel">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/45 bg-amber-400/15 text-amber-300">
              <Disc className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                Daily Lucky Spin
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {availableSpins > 0
                  ? `${availableSpins} ${availableSpins === 1 ? 'Spin' : 'Spins'} Available Today`
                  : 'Free spin resets tomorrow · Finish 3 Daily Missions for +1!'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSpinning}
            onClick={onClose}
            aria-label="Close Lucky Spin"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Wheel Stage */}
        <div className="mt-4 flex flex-col items-center overflow-y-auto pr-0.5">
          <div className="relative flex flex-col items-center">
            {/* Top Pointer */}
            <div
              className="z-10 -mb-2.5 h-0 w-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow"
              aria-hidden="true"
            />

            {/* Rotating SVG Wheel */}
            <div className="relative h-60 w-60 sm:h-64 sm:w-64 rounded-full border-4 border-amber-400/70 bg-slate-900 shadow-2xl p-1">
              <svg
                viewBox="-100 -100 200 200"
                className="h-full w-full"
                style={{
                  transform: `rotate(${wheelDeg}deg)`,
                  transition: isSpinning
                    ? 'transform 3.2s cubic-bezier(0.16, 1, 0.3, 1)'
                    : 'none',
                }}
              >
                {LUCKY_SPIN_SEGMENTS.map((seg, idx) => {
                  const startDeg = idx * segAngle - 90;
                  const endDeg = startDeg + segAngle;
                  const startRad = (startDeg * Math.PI) / 180;
                  const endRad = (endDeg * Math.PI) / 180;
                  const r = 98;
                  const x1 = Math.cos(startRad) * r;
                  const y1 = Math.sin(startRad) * r;
                  const x2 = Math.cos(endRad) * r;
                  const y2 = Math.sin(endRad) * r;
                  const midDeg = idx * segAngle + segAngle / 2;

                  return (
                    <g key={seg.id}>
                      <path
                        d={`M 0 0 L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`}
                        fill={seg.colorHex}
                        stroke="#0b1228"
                        strokeWidth="2"
                      />
                      <g transform={`rotate(${midDeg})`}>
                        <text
                          x="0"
                          y="-62"
                          textAnchor="middle"
                          fill="#090d1a"
                          fontSize="9.5"
                          fontWeight="800"
                          fontFamily="system-ui, sans-serif"
                        >
                          {seg.shortLabel}
                        </text>
                      </g>
                    </g>
                  );
                })}
                <circle
                  cx="0"
                  cy="0"
                  r="18"
                  fill="#0b1228"
                  stroke="#fbbf24"
                  strokeWidth="3"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="#fde68a"
                  fontSize="9"
                  fontWeight="800"
                >
                  SPIN
                </text>
              </svg>
            </div>
          </div>

          {/* Result Banner */}
          {wonSegment && (
            <div className="mt-4 w-full rounded-xl border border-amber-400/55 bg-amber-500/12 p-3 text-center">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Wheel Reward Won!
              </div>
              <div className="mt-1 font-display text-base font-bold text-white">
                {wonSegment.label}
              </div>
              <div className="mt-2 flex items-center justify-center gap-2 flex-wrap text-xs font-bold">
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-amber-300 font-mono-num">
                  <Coins className="h-3.5 w-3.5" />
                  <span>+{wonSegment.coins} Coins</span>
                </span>
                {wonSegment.powerUp === 'shield' && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 text-cyan-200">
                    <Shield className="h-3.5 w-3.5" />
                    <span>+1 Shield</span>
                  </span>
                )}
                {wonSegment.powerUp === 'turbo' && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
                    <Zap className="h-3.5 w-3.5" />
                    <span>+1 Turbo</span>
                  </span>
                )}
                {wonSegment.powerUp === 'freeze' && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-sky-200">
                    <Snowflake className="h-3.5 w-3.5" />
                    <span>+1 Freeze</span>
                  </span>
                )}
                {wonSegment.powerUp === 'lucky' && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-amber-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>+1 Lucky</span>
                  </span>
                )}
                {wonSegment.grantChest && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-purple-400/45 bg-purple-500/15 px-2.5 py-1 text-purple-200">
                    <Gift className="h-3.5 w-3.5" />
                    <span>+1 Mystery Chest!</span>
                  </span>
                )}
              </div>
            </div>
          )}

          {!wonSegment && spinState.lastRewardLabel && availableSpins === 0 && (
            <div className="mt-4 w-full rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2.5 text-center text-xs text-slate-300">
              Today&apos;s prize claimed:{' '}
              <span className="font-bold text-amber-300">
                {spinState.lastRewardLabel}
              </span>
            </div>
          )}

          {/* Action CTA */}
          <button
            type="button"
            disabled={isSpinning || availableSpins <= 0}
            onClick={handleSpin}
            className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-base font-bold transition-all ${
              isSpinning || availableSpins <= 0
                ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                : 'bg-amber-400 text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] cursor-pointer'
            }`}
          >
            <Disc className={`h-4 w-4 ${isSpinning ? 'animate-spin' : ''}`} />
            <span>
              {isSpinning
                ? 'Spinning Wheel...'
                : availableSpins > 0
                ? spinState.dailyFreeUsed
                  ? `Spin Bonus Wheel (${availableSpins})`
                  : 'Spin Free Daily Wheel'
                : 'Come Back Tomorrow'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

function centerMod(deg: number): number {
  return ((deg % 360) + 360) % 360;
}
