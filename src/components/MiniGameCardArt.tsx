import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Coins,
  Crosshair,
  Dices,
  Flame,
  Orbit,
  Sword,
} from 'lucide-react';
import { MysteryMiniGameId } from '../types/game';

export interface MiniGameVisualStyle {
  gradientClass: string;
  borderClass: string;
  iconBgClass: string;
  badgeTextClass: string;
  pillColorClass: string;
  themeLabel: string;
  shortRule: string;
  icon: React.ReactNode;
  thumbnailArt: React.ReactNode;
}

const TempleRunnerArt: React.FC = () => (
  <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
    <defs>
      <linearGradient id="trSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0284c7" />
        <stop offset="65%" stopColor="#7dd3fc" />
        <stop offset="100%" stopColor="#fde68a" />
      </linearGradient>
    </defs>
    <rect width="80" height="80" rx="14" fill="url(#trSky)" />
    <ellipse cx="40" cy="70" rx="46" ry="22" fill="#d97706" />
    <path d="M0 52 Q18 38 38 49 T80 46 L80 60 L0 60 Z" fill="#15803d" />
    {/* Isometric temple track */}
    <polygon points="31,40 49,40 69,80 11,80" fill="#7c2d12" />
    <polygon points="33,40 47,40 64,80 16,80" fill="#10b981" />
    <polygon points="36,50 44,50 47,60 33,60" fill="#eab308" />
    <polygon points="28,63 52,63 57,78 23,78" fill="#2563eb" />
    {/* Rolling Boulder */}
    <circle cx="29" cy="52" r="10.5" fill="#475569" stroke="#cbd5e1" strokeWidth="1.8" />
    <path d="M24 48 L31 46 L34 54 L26 57 Z" fill="#64748b" />
    {/* Glossy Gold Coin */}
    <circle cx="53" cy="30" r="10" fill="#f59e0b" stroke="#fef08a" strokeWidth="2.2" />
    <circle cx="53" cy="30" r="6" fill="#fde047" />
    {/* Palm */}
    <path d="M16 56 Q19 36 14 20" stroke="#78350f" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <path d="M14 20 Q4 14 2 23 Q10 22 14 20 Z" fill="#22c55e" />
    <path d="M14 20 Q25 12 30 21 Q21 20 14 20 Z" fill="#4ade80" />
  </svg>
);

const DicePlinkoArt: React.FC = () => (
  <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
    <defs>
      <radialGradient id="dpBg" cx="50%" cy="40%" r="65%">
        <stop offset="0%" stopColor="#1e3a8a" />
        <stop offset="100%" stopColor="#090f24" />
      </radialGradient>
    </defs>
    <rect width="80" height="80" rx="14" fill="url(#dpBg)" />
    {/* Glowing Pachinko Pegs */}
    {[
      [20, 18], [40, 18], [60, 18],
      [30, 32], [50, 32],
      [20, 46], [40, 46], [60, 46],
    ].map(([cx, cy], idx) => (
      <circle
        key={idx}
        cx={cx}
        cy={cy}
        r="3"
        fill={idx % 2 === 0 ? '#38bdf8' : '#facc15'}
      />
    ))}
    {/* Falling Glossy Die */}
    <g transform="translate(30,22) rotate(14)">
      <rect x="0" y="0" width="24" height="24" rx="5.5" fill="#ffffff" stroke="#fde047" strokeWidth="2" />
      <circle cx="7" cy="7" r="2.2" fill="#dc2626" />
      <circle cx="17" cy="7" r="2.2" fill="#dc2626" />
      <circle cx="7" cy="17" r="2.2" fill="#dc2626" />
      <circle cx="17" cy="17" r="2.2" fill="#dc2626" />
      <circle cx="12" cy="12" r="2.2" fill="#dc2626" />
    </g>
    {/* Bottom Jackpot Slot */}
    <rect x="8" y="61" width="19" height="13" rx="3" fill="#0284c7" />
    <rect x="30" y="59" width="20" height="15" rx="3.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.8" />
    <rect x="53" y="61" width="19" height="13" rx="3" fill="#10b981" />
    <path d="M40 62 L41.5 65.5 L45 66 L42.3 68.5 L43 72 L40 70.2 L37 72 L37.7 68.5 L35 66 L38.5 65.5 Z" fill="#fef9c3" />
  </svg>
);

const FruitSlasherArt: React.FC = () => (
  <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
    <defs>
      <linearGradient id="fsBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#0f766e" />
        <stop offset="100%" stopColor="#1e1b4b" />
      </linearGradient>
    </defs>
    <rect width="80" height="80" rx="14" fill="url(#fsBg)" />
    {/* Pineapple */}
    <ellipse cx="26" cy="48" rx="11" ry="14" fill="#f59e0b" stroke="#fde047" strokeWidth="1.8" />
    <path d="M21 34 L26 22 L31 34 Z" fill="#22c55e" />
    {/* Flying Banana */}
    <path
      d="M34 52 C47 56 64 42 66 20 C68 18 71 21 70 25 C66 49 48 64 32 56 Z"
      fill="#facc15"
      stroke="#fef08a"
      strokeWidth="1.8"
    />
    {/* Diamond */}
    <polygon points="56,14 66,22 56,31 46,22" fill="#22d3ee" stroke="#ecfeff" strokeWidth="1.6" />
    {/* Katana Slash Arc */}
    <path
      d="M10 62 Q40 36 72 14"
      stroke="#fef9c3"
      strokeWidth="4"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M10 62 Q40 36 72 14"
      stroke="#22d3ee"
      strokeWidth="1.8"
      strokeLinecap="round"
      fill="none"
    />
    {/* Juice Splash Droplets */}
    <circle cx="42" cy="30" r="3" fill="#fde047" />
    <circle cx="48" cy="44" r="2.5" fill="#fbbf24" />
  </svg>
);

const BossCannonArt: React.FC = () => (
  <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
    <defs>
      <linearGradient id="bcBg2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#c2410c" />
        <stop offset="100%" stopColor="#1e1b4b" />
      </linearGradient>
    </defs>
    <rect width="80" height="80" rx="14" fill="url(#bcBg2)" />
    {/* Treasure Chest Target */}
    <rect x="44" y="14" width="26" height="19" rx="4" fill="#f59e0b" stroke="#fef08a" strokeWidth="2" />
    <rect x="44" y="21" width="26" height="4" fill="#fde047" />
    <rect x="54" y="19" width="6" height="7" rx="1" fill="#78350f" />
    {/* Cannonball Blast Streak */}
    <line x1="25" y1="54" x2="46" y2="30" stroke="#fde047" strokeWidth="3.5" strokeDasharray="4 3" />
    <circle cx="46" cy="30" r="5.5" fill="#fb923c" stroke="#fef08a" strokeWidth="2" />
    {/* Arcade Cannon */}
    <g transform="translate(22,60) rotate(-38)">
      <rect x="-10" y="-8" width="26" height="16" rx="6" fill="#334155" stroke="#fbbf24" strokeWidth="2.2" />
      <rect x="12" y="-9" width="6" height="18" rx="2" fill="#f59e0b" />
    </g>
    <circle cx="22" cy="64" r="8" fill="#78350f" stroke="#fbbf24" strokeWidth="2" />
    {/* Roaring Lion Emblem */}
    <circle cx="20" cy="22" r="10" fill="#9a3412" stroke="#fb923c" strokeWidth="1.6" />
    <circle cx="20" cy="22" r="7" fill="#fbbf24" />
    <circle cx="17.5" cy="21" r="1.2" fill="#0f172a" />
    <circle cx="22.5" cy="21" r="1.2" fill="#0f172a" />
  </svg>
);

export const MINI_GAME_VISUALS: Record<MysteryMiniGameId, MiniGameVisualStyle> = {
  trap_dash: {
    gradientClass: 'bg-gradient-to-br from-emerald-600/35 via-amber-500/25 to-slate-900',
    borderClass: 'border-amber-400/70',
    iconBgClass: 'bg-amber-400/25 border-amber-300/80 text-amber-200',
    badgeTextClass: 'text-amber-300',
    pillColorClass: 'border-amber-400/60 bg-amber-500/20 text-amber-200',
    themeLabel: 'TEMPLE TRACK',
    shortRule: 'Dodge boulders, spike pits & trees · Grab coins!',
    icon: <AlertTriangle className="h-5 w-5" />,
    thumbnailArt: <TempleRunnerArt />,
  },
  lucky_sixes: {
    gradientClass: 'bg-gradient-to-br from-cyan-500/35 via-blue-600/25 to-slate-900',
    borderClass: 'border-cyan-400/70',
    iconBgClass: 'bg-cyan-400/25 border-cyan-300/80 text-cyan-200',
    badgeTextClass: 'text-cyan-300',
    pillColorClass: 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200',
    themeLabel: 'PLINKO ARENA',
    shortRule: 'Drop glowing dice through pegs into Jackpot slots!',
    icon: <Dices className="h-5 w-5" />,
    thumbnailArt: <DicePlinkoArt />,
  },
  banana_dodge: {
    gradientClass: 'bg-gradient-to-br from-yellow-500/35 via-emerald-600/25 to-slate-900',
    borderClass: 'border-yellow-400/70',
    iconBgClass: 'bg-yellow-400/25 border-yellow-300/80 text-yellow-200',
    badgeTextClass: 'text-yellow-300',
    pillColorClass: 'border-yellow-400/60 bg-yellow-500/20 text-yellow-200',
    themeLabel: 'BANANA RUSH',
    shortRule: 'Swipe to slice bananas, pineapples & gems · Skip Bombs!',
    icon: <Sword className="h-5 w-5" />,
    thumbnailArt: <FruitSlasherArt />,
  },
  boss_chase: {
    gradientClass: 'bg-gradient-to-br from-orange-500/35 via-rose-700/25 to-slate-900',
    borderClass: 'border-orange-400/70',
    iconBgClass: 'bg-orange-400/25 border-orange-300/80 text-orange-200',
    badgeTextClass: 'text-orange-300',
    pillColorClass: 'border-orange-400/60 bg-orange-500/20 text-orange-200',
    themeLabel: 'CANNON BLITZ',
    shortRule: 'Aim & blast rolling vaults · Spare Lion Rex targets!',
    icon: <Crosshair className="h-5 w-5" />,
    thumbnailArt: <BossCannonArt />,
  },
  ladder_sprint: {
    gradientClass: 'bg-gradient-to-br from-emerald-500/30 via-teal-600/25 to-slate-900',
    borderClass: 'border-emerald-400/55',
    iconBgClass: 'bg-emerald-400/25 border-emerald-300/75 text-emerald-200',
    badgeTextClass: 'text-emerald-300',
    pillColorClass: 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200',
    themeLabel: 'SKY CLIMB',
    shortRule: 'Alternate Left/Right taps!',
    icon: <ArrowUpRight className="h-5 w-5" />,
    thumbnailArt: <TempleRunnerArt />,
  },
  warp_portal: {
    gradientClass: 'bg-gradient-to-br from-blue-500/30 via-indigo-600/25 to-slate-900',
    borderClass: 'border-blue-400/55',
    iconBgClass: 'bg-blue-400/25 border-blue-300/75 text-blue-200',
    badgeTextClass: 'text-blue-300',
    pillColorClass: 'border-blue-400/60 bg-blue-500/20 text-blue-200',
    themeLabel: 'COSMIC WARP',
    shortRule: 'Tap cyan Warp Portals!',
    icon: <Orbit className="h-5 w-5" />,
    thumbnailArt: <DicePlinkoArt />,
  },
  coin_rush: {
    gradientClass: 'bg-gradient-to-br from-amber-400/30 via-purple-600/25 to-slate-900',
    borderClass: 'border-amber-300/60',
    iconBgClass: 'bg-amber-400/25 border-amber-300/75 text-amber-200',
    badgeTextClass: 'text-amber-300',
    pillColorClass: 'border-amber-400/60 bg-amber-500/20 text-amber-200',
    themeLabel: 'TREASURE RAIN',
    shortRule: 'Tap falling Coins & Diamonds!',
    icon: <Coins className="h-5 w-5" />,
    thumbnailArt: <FruitSlasherArt />,
  },
  danger_run: {
    gradientClass: 'bg-gradient-to-br from-rose-500/30 via-red-700/25 to-slate-900',
    borderClass: 'border-rose-400/55',
    iconBgClass: 'bg-rose-400/25 border-rose-300/75 text-rose-200',
    badgeTextClass: 'text-rose-300',
    pillColorClass: 'border-rose-400/60 bg-rose-500/20 text-rose-200',
    themeLabel: '85+ DANGER',
    shortRule: 'Jump over lions & grab sky stars!',
    icon: <Flame className="h-5 w-5" />,
    thumbnailArt: <BossCannonArt />,
  },
};
