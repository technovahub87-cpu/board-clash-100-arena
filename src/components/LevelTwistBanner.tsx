import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Compass,
  Crown,
  Flame,
  Footprints,
  Gamepad2,
  HelpCircle,
  Puzzle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  DramaticEventKind,
  DramaticEventNotice,
  LevelGroupTwist,
  LevelTheme,
  SpecialLevelTwist,
} from '../types/game';

interface LevelTwistBannerProps {
  theme: LevelTheme;
  groupTwist: LevelGroupTwist;
  specialTwist: SpecialLevelTwist | null;
  visible: boolean;
  onDismiss: () => void;
}

export const LevelTwistBanner: React.FC<LevelTwistBannerProps> = ({
  theme,
  groupTwist,
  specialTwist,
  visible,
  onDismiss,
}) => {
  if (!visible) return null;

  const isBoss = Boolean(specialTwist?.isBoss);
  const borderClass = specialTwist ? specialTwist.accentColor : groupTwist.accentColor;
  const bgClass = isBoss ? 'bg-[#210912]/96' : 'bg-[#091024]/96';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 sm:top-20 z-30 flex justify-center px-3">
      <div
        className={`pointer-events-auto flex max-w-lg items-start gap-3 rounded-2xl border ${bgClass} px-4 py-3 shadow-2xl ${borderClass}`}
      >
        {isBoss ? (
          <Crown className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        ) : specialTwist ? (
          <Flame className="mt-0.5 h-5 w-5 shrink-0 text-orange-300" />
        ) : (
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            {specialTwist ? (
              <>
                <span>{specialTwist.badgeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-300">{groupTwist.title}</span>
              </>
            ) : (
              <>
                <span>{groupTwist.rangeLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{groupTwist.tagline}</span>
              </>
            )}
          </div>

          <div className="font-display text-sm sm:text-base font-bold text-white mt-0.5">
            {specialTwist ? `${specialTwist.title} — ${theme.name}` : `${groupTwist.title} — ${theme.name}`}
          </div>

          <p className="mt-0.5 text-xs text-slate-200 leading-snug">
            {specialTwist ? specialTwist.description : groupTwist.description}
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss level twist"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

interface CrashAlertBannerProps {
  visible: boolean;
  actorName: string;
}

export const CrashAlertBanner: React.FC<CrashAlertBannerProps> = ({
  visible,
  actorName,
}) => {
  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 sm:top-16 z-30 flex justify-center px-4">
      <div className="flex items-center gap-3 rounded-2xl border-2 border-rose-400 bg-[#2b0910]/96 px-5 py-3 shadow-2xl">
        <AlertTriangle className="h-6 w-6 shrink-0 text-amber-300" />
        <div>
          <div className="font-display text-base sm:text-lg font-bold text-rose-200">
            TRIPLE SIX CRASH!
          </div>
          <div className="text-xs sm:text-sm text-rose-100/90">
            {actorName} rolled three 6s in a row — all 3 rolls cancelled! Turn passes.
          </div>
        </div>
      </div>
    </div>
  );
};

const EVENT_STYLES: Record<
  DramaticEventKind,
  { border: string; bg: string; kicker: string; title: string }
> = {
  riddle: {
    border: 'border-teal-400',
    bg: 'bg-[#071f22]/96',
    kicker: 'text-teal-300',
    title: 'text-teal-100',
  },
  puzzle: {
    border: 'border-indigo-400',
    bg: 'bg-[#101330]/96',
    kicker: 'text-indigo-300',
    title: 'text-indigo-100',
  },
  minigame: {
    border: 'border-fuchsia-400',
    bg: 'bg-[#1f0a2b]/96',
    kicker: 'text-fuchsia-300',
    title: 'text-fuchsia-100',
  },
  risk: {
    border: 'border-amber-400',
    bg: 'bg-[#251307]/96',
    kicker: 'text-amber-300',
    title: 'text-amber-100',
  },
  lion: {
    border: 'border-orange-400',
    bg: 'bg-[#251107]/96',
    kicker: 'text-orange-300',
    title: 'text-orange-100',
  },
  mud: {
    border: 'border-amber-500',
    bg: 'bg-[#211408]/96',
    kicker: 'text-amber-300',
    title: 'text-amber-100',
  },
  portal: {
    border: 'border-sky-400',
    bg: 'bg-[#08192e]/96',
    kicker: 'text-sky-300',
    title: 'text-sky-100',
  },
  gotostart: {
    border: 'border-rose-400',
    bg: 'bg-[#270910]/96',
    kicker: 'text-rose-300',
    title: 'text-rose-100',
  },
  chest: {
    border: 'border-yellow-400',
    bg: 'bg-[#1f1707]/96',
    kicker: 'text-yellow-300',
    title: 'text-yellow-100',
  },
  wind: {
    border: 'border-cyan-400',
    bg: 'bg-[#071b26]/96',
    kicker: 'text-cyan-300',
    title: 'text-cyan-100',
  },
  shield: {
    border: 'border-cyan-300',
    bg: 'bg-[#081c2b]/96',
    kicker: 'text-cyan-200',
    title: 'text-white',
  },
  crash: {
    border: 'border-rose-400',
    bg: 'bg-[#2b0910]/96',
    kicker: 'text-rose-300',
    title: 'text-rose-100',
  },
  final_stretch: {
    border: 'border-amber-400',
    bg: 'bg-[#211306]/96',
    kicker: 'text-amber-300',
    title: 'text-amber-100',
  },
  curiosity: {
    border: 'border-emerald-400',
    bg: 'bg-[#081e19]/96',
    kicker: 'text-emerald-300',
    title: 'text-emerald-100',
  },
  boss_twist: {
    border: 'border-rose-400',
    bg: 'bg-[#280814]/96',
    kicker: 'text-amber-300',
    title: 'text-rose-100',
  },
  victory: {
    border: 'border-yellow-300',
    bg: 'bg-[#231906]/96',
    kicker: 'text-yellow-300',
    title: 'text-white',
  },
};

function renderEventIcon(kind: DramaticEventKind) {
  switch (kind) {
    case 'riddle':
      return <HelpCircle className="h-5 w-5 shrink-0 text-teal-300" />;
    case 'puzzle':
      return <Puzzle className="h-5 w-5 shrink-0 text-indigo-300" />;
    case 'minigame':
      return <Gamepad2 className="h-5 w-5 shrink-0 text-fuchsia-300" />;
    case 'risk':
      return <Zap className="h-5 w-5 shrink-0 text-amber-300" />;
    case 'lion':
      return <Flame className="h-5 w-5 shrink-0 text-orange-300" />;
    case 'mud':
      return <Footprints className="h-5 w-5 shrink-0 text-amber-300" />;
    case 'portal':
      return <Compass className="h-5 w-5 shrink-0 text-sky-300" />;
    case 'gotostart':
      return <RotateCcw className="h-5 w-5 shrink-0 text-rose-300" />;
    case 'chest':
      return <Crown className="h-5 w-5 shrink-0 text-yellow-300" />;
    case 'wind':
      return <Wind className="h-5 w-5 shrink-0 text-cyan-300" />;
    case 'shield':
      return <ShieldCheck className="h-5 w-5 shrink-0 text-cyan-300" />;
    case 'crash':
      return <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />;
    case 'final_stretch':
      return <Flame className="h-5 w-5 shrink-0 text-amber-300" />;
    case 'boss_twist':
      return <Crown className="h-5 w-5 shrink-0 text-rose-300" />;
    default:
      return <Sparkles className="h-5 w-5 shrink-0 text-emerald-300" />;
  }
}

interface DramaticEventBannerProps {
  event: DramaticEventNotice | null;
  visible: boolean;
}

export const DramaticEventBanner: React.FC<DramaticEventBannerProps> = ({
  event,
  visible,
}) => {
  if (!visible || !event) return null;

  const style = EVENT_STYLES[event.kind];

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 sm:top-16 z-30 flex justify-center px-4">
      <div
        className={`flex max-w-md items-center gap-3 rounded-2xl border-2 ${style.border} ${style.bg} px-4 py-2.5 shadow-2xl`}
      >
        {renderEventIcon(event.kind)}
        <div className="min-w-0">
          <div className={`text-[10px] font-bold uppercase tracking-wider ${style.kicker}`}>
            {event.reason}
          </div>
          <div className={`font-display text-sm sm:text-base font-bold leading-tight ${style.title}`}>
            {event.title}
          </div>
          <div className="text-xs text-slate-200 leading-snug mt-0.5">
            {event.detail}
          </div>
        </div>
      </div>
    </div>
  );
};

interface CoinRainOverlayProps {
  visible: boolean;
}

interface CoinParticle {
  x: number;
  y: number;
  vy: number;
  vx: number;
  radius: number;
  spin: number;
  spinSpeed: number;
  swayPhase: number;
}

export const CoinRainOverlay: React.FC<CoinRainOverlayProps> = ({ visible }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const coins: CoinParticle[] = Array.from({ length: 48 }, (_, i) => ({
      x: ((i + 0.5) / 48) * width + (Math.random() - 0.5) * 40,
      y: -Math.random() * height,
      vy: 165 + Math.random() * 195,
      vx: (Math.random() - 0.5) * 32,
      radius: 9 + (i % 4) * 2.5,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: 4.5 + Math.random() * 4.5,
      swayPhase: Math.random() * Math.PI * 2,
    }));

    let lastTime = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        c.y += c.vy * dt;
        c.x += (c.vx + Math.sin(now * 0.0028 + c.swayPhase) * 26) * dt;
        c.spin += c.spinSpeed * dt;

        if (c.y > height + 30) {
          c.y = -24;
          c.x = Math.random() * width;
        }

        const scaleX = Math.max(0.18, Math.abs(Math.cos(c.spin)));
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(scaleX, 1);

        ctx.beginPath();
        ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#d97706';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, c.radius * 0.62, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();

        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      aria-hidden="true"
    />
  );
};


