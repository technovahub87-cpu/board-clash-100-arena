import React, { useState } from 'react';
import { Award, Crown, Shield } from 'lucide-react';
import {
  getThemeForLevel,
  LEVEL_TIERS,
  LevelTierId,
} from '../constants/themes';

interface LevelTierGridProps {
  activeLevel: number;
  onSelectLevel: (level: number) => void;
}

const TIER_STYLES: Record<
  LevelTierId,
  {
    headerClass: string;
    badgeClass: string;
    filterActiveClass: string;
    cardClass: string;
    topBarClass: string;
    iconColorClass: string;
  }
> = {
  bronze: {
    headerClass: 'border-orange-500/35 bg-[#2a150b]/85',
    badgeClass: 'border-orange-400/50 bg-orange-500/20 text-orange-200',
    filterActiveClass: 'border-orange-400 bg-orange-500/20 text-orange-200',
    cardClass:
      'border-orange-500/45 bg-[#22120a]/85 text-orange-50 hover:border-orange-300 hover:bg-[#331b0e]',
    topBarClass: 'bg-gradient-to-r from-amber-700 via-orange-400 to-amber-700',
    iconColorClass: 'text-orange-300',
  },
  silver: {
    headerClass: 'border-slate-300/35 bg-[#192338]/85',
    badgeClass: 'border-slate-300/50 bg-slate-400/20 text-slate-100',
    filterActiveClass: 'border-slate-300 bg-slate-400/20 text-white',
    cardClass:
      'border-slate-400/45 bg-[#151e30]/85 text-slate-50 hover:border-slate-200 hover:bg-[#22304d]',
    topBarClass: 'bg-gradient-to-r from-slate-500 via-slate-200 to-slate-500',
    iconColorClass: 'text-slate-200',
  },
  gold: {
    headerClass: 'border-amber-400/45 bg-[#291e06]/85',
    badgeClass: 'border-amber-300/60 bg-amber-400/20 text-amber-200',
    filterActiveClass: 'border-amber-400 bg-amber-400/20 text-amber-200',
    cardClass:
      'border-amber-400/50 bg-[#231906]/85 text-amber-50 hover:border-amber-300 hover:bg-[#382809]',
    topBarClass: 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500',
    iconColorClass: 'text-amber-300',
  },
};

function TierIcon({
  tierId,
  className,
}: {
  tierId: LevelTierId;
  className?: string;
}) {
  if (tierId === 'bronze') return <Award className={className} />;
  if (tierId === 'silver') return <Shield className={className} />;
  return <Crown className={className} />;
}

export const LevelTierGrid: React.FC<LevelTierGridProps> = ({
  activeLevel,
  onSelectLevel,
}) => {
  const [filterTier, setFilterTier] = useState<'all' | LevelTierId>('all');

  const visibleTiers =
    filterTier === 'all'
      ? LEVEL_TIERS
      : LEVEL_TIERS.filter((t) => t.id === filterTier);

  return (
    <div className="mt-4 flex flex-col min-h-0 flex-1">
      {/* Top Progress & Tier Filter Tabs */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-300">
          Unlocked:{' '}
          <strong className="text-cyan-300 font-mono-num">100 / 100</strong>
          <span className="hidden sm:inline text-slate-400">
            {' '}
            · Pick any Bronze, Silver, or Gold stage
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterTier('all')}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              filterTier === 'all'
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
            }`}
          >
            All (1–100)
          </button>

          {LEVEL_TIERS.map((tier) => {
            const styles = TIER_STYLES[tier.id];
            const isSelected = filterTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setFilterTier(tier.id)}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? styles.filterActiveClass
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                <TierIcon
                  tierId={tier.id}
                  className={`h-3 w-3 ${styles.iconColorClass}`}
                />
                <span>{tier.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Categorized Tier Sections */}
      <div className="overflow-y-auto pr-1 py-1 max-h-[52vh] space-y-4">
        {visibleTiers.map((tier) => {
          const styles = TIER_STYLES[tier.id];
          const count = tier.maxLevel - tier.minLevel + 1;

          return (
            <section key={tier.id} className="space-y-2">
              {/* Tier Section Banner */}
              <div
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${styles.headerClass}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${styles.badgeClass}`}
                  >
                    <TierIcon tierId={tier.id} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xs sm:text-sm font-bold text-white truncate">
                      {tier.label} Tier{' '}
                      <span className="font-mono-num text-[11px] font-semibold opacity-80">
                        ({tier.minLevel}–{tier.maxLevel})
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-300/80 truncate">
                      {tier.subtitle}
                    </div>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-wider ${styles.badgeClass}`}
                >
                  {tier.shortTag} · {count}
                </span>
              </div>

              {/* Tier Stage Cards Grid */}
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {Array.from({ length: count }, (_, idx) => {
                  const lvl = tier.minLevel + idx;
                  const isCurrent = lvl === activeLevel;
                  const isBossStage = lvl % 20 === 0;
                  const isEventStage = !isBossStage && lvl % 5 === 0;
                  const lvlTheme = getThemeForLevel(lvl);

                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onSelectLevel(lvl)}
                      title={`${tier.label} Tier · Level ${lvl} · ${
                        isBossStage ? 'Boss Stage' : isEventStage ? 'Jumanji Event' : lvlTheme.difficulty
                      } (${lvlTheme.name})`}
                      className={`group relative overflow-hidden flex flex-col items-center justify-center rounded-xl border pt-2.5 pb-2 text-center transition-all cursor-pointer ${
                        styles.cardClass
                      } ${
                        isBossStage
                          ? 'ring-1 ring-rose-400/70 border-amber-300'
                          : isCurrent
                          ? 'ring-2 ring-cyan-300 border-cyan-300 shadow-lg'
                          : ''
                      } ${
                        isCurrent && isBossStage ? 'ring-2 ring-cyan-300 shadow-lg' : ''
                      }`}
                    >
                      {/* Metallic Tier Accent Bar */}
                      <span
                        className={`absolute inset-x-0 top-0 h-1 ${
                          isBossStage
                            ? 'bg-gradient-to-r from-rose-500 via-amber-300 to-rose-500'
                            : styles.topBarClass
                        }`}
                        aria-hidden="true"
                      />

                      {/* Corner Tier / Boss Badge */}
                      <span
                        className={`absolute top-1.5 right-1 ${
                          isBossStage ? 'text-amber-300' : styles.iconColorClass
                        } opacity-90`}
                        aria-hidden="true"
                      >
                        {isBossStage ? (
                          <Crown className="h-2.5 w-2.5" />
                        ) : (
                          <TierIcon tierId={tier.id} className="h-2.5 w-2.5" />
                        )}
                      </span>

                      <span className="font-mono-num text-sm font-bold leading-tight">
                        {lvl}
                      </span>
                      <span
                        className={`text-[9px] font-semibold leading-tight mt-0.5 ${
                          isBossStage
                            ? 'text-amber-300'
                            : isEventStage
                            ? 'text-cyan-300'
                            : 'opacity-80'
                        }`}
                      >
                        {isBossStage ? 'BOSS' : isEventStage ? 'EVENT' : lvlTheme.difficulty}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
