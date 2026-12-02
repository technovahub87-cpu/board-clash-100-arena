import React from 'react';
import { AstraCosmosBackground } from './AstraCosmosBackground';
import {
  CheckCircle2,
  Coins,
  Gift,
  Shield,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { DailyMission, DailyMissionsState } from '../types/game';

interface DailyMissionsModalProps {
  visible: boolean;
  missionsState: DailyMissionsState;
  onClaimMission: (missionId: string) => void;
  onClose: () => void;
}

const POWERUP_META: Record<
  NonNullable<DailyMission['rewardPowerUp']>,
  { label: string; icon: React.ReactNode; badgeClass: string }
> = {
  shield: {
    label: '+1 Shield',
    icon: <Shield className="h-3 w-3 text-cyan-300" />,
    badgeClass: 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200',
  },
  turbo: {
    label: '+1 Turbo',
    icon: <Zap className="h-3 w-3 text-emerald-300" />,
    badgeClass: 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200',
  },
  lucky: {
    label: '+1 Lucky',
    icon: <Sparkles className="h-3 w-3 text-amber-300" />,
    badgeClass: 'border-amber-400/35 bg-amber-500/10 text-amber-200',
  },
};

export const DailyMissionsModal: React.FC<DailyMissionsModalProps> = ({
  visible,
  missionsState,
  onClaimMission,
  onClose,
}) => {
  if (!visible) return null;

  const completedCount = missionsState.missions.filter(
    (m) => m.progress >= m.target
  ).length;
  const claimedCount = missionsState.missions.filter((m) => m.claimed).length;

  return (
    <div className="astra-cosmos-modal fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <AstraCosmosBackground variant="starfield" />
      <div className="astra-cosmos-modal-shade" aria-hidden="true" />
      <div className="w-full max-w-lg rounded-2xl border border-amber-400/30 bg-[#0b1228]/98 p-5 sm:p-6 shadow-2xl flex flex-col max-h-[90vh] relative z-10 astra-cosmos-panel">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-400/15 text-amber-300">
              <Target className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                Daily Missions
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {missionsState.dayKey} · {completedCount}/3 Completed · Resets Daily
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Missions"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mission Cards */}
        <div className="mt-4 flex flex-col gap-3 overflow-y-auto pr-0.5">
          {missionsState.missions.map((mission) => {
            const pct = Math.min(
              100,
              Math.round((mission.progress / Math.max(1, mission.target)) * 100)
            );
            const isComplete = mission.progress >= mission.target;
            const canClaim = isComplete && !mission.claimed;
            const powerMeta = mission.rewardPowerUp
              ? POWERUP_META[mission.rewardPowerUp]
              : null;

            return (
              <div
                key={mission.id}
                className={`rounded-xl border p-3.5 transition-colors ${
                  mission.claimed
                    ? 'border-emerald-500/30 bg-emerald-950/20'
                    : canClaim
                    ? 'border-amber-400/70 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-900/75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                        {mission.title}
                      </h3>
                      {mission.claimed && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {mission.description}
                    </p>
                  </div>

                  {/* Action / Status */}
                  <div className="shrink-0">
                    {mission.claimed ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Claimed</span>
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        onClick={() => onClaimMission(mission.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-md hover:bg-amber-300 active:scale-[0.97] transition-all cursor-pointer"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>Claim</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono-num text-xs font-bold text-slate-300">
                        {mission.progress}/{mission.target}
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress Bar + Rewards */}
                <div className="mt-3 flex flex-col gap-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        mission.claimed
                          ? 'bg-emerald-400'
                          : canClaim
                          ? 'bg-amber-400'
                          : 'bg-cyan-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-mono-num font-bold text-amber-300">
                        <Coins className="h-3 w-3" />
                        <span>+{mission.rewardCoins} Coins</span>
                      </span>
                      {powerMeta && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${powerMeta.badgeClass}`}
                        >
                          {powerMeta.icon}
                          <span>{powerMeta.label}</span>
                        </span>
                      )}
                    </div>

                    <span className="font-mono-num text-slate-400">
                      {mission.progress}/{mission.target}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer note */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs text-slate-400">
          <span>
            {claimedCount === 3
              ? 'All 3 Daily Rewards Claimed! Come back tomorrow!'
              : 'Play any level to progress missions automatically.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
