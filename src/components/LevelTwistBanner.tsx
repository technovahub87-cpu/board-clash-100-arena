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
  Swords,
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
  const [autoVisible, setAutoVisible] = React.useState(visible);
  useEffect(() => {
    setAutoVisible(visible);
    if (!visible) return;
    const dismissTimer = window.setTimeout(onDismiss, 1250);
    return () => window.clearTimeout(dismissTimer);
  }, [visible, specialTwist?.title, groupTwist.title]);

  if (!visible || !autoVisible) return null;

  const isBoss = Boolean(specialTwist?.isBoss);
  const borderClass = specialTwist ? specialTwist.accentColor : groupTwist.accentColor;
  const bgClass = isBoss ? 'bg-[#210912]/96' : 'bg-[#091024]/96';

  return (
    <div className="astra-quick-status-banner pointer-events-none fixed inset-x-0 top-12 sm:top-3.5 z-30 flex justify-center px-3">
      <div
        onClick={onDismiss}
        role="status"
        className={`pointer-events-auto flex max-w-sm sm:max-w-md items-start gap-2.5 rounded-xl border ${bgClass} px-3.5 py-2 shadow-[0_18px_48px_rgba(0,0,0,0.48)] ring-1 ring-white/10 backdrop-blur-xl [transform:perspective(900px)_rotateX(3deg)] transition-transform duration-300 hover:[transform:perspective(900px)_rotateX(0deg)_translateY(-2px)] cursor-pointer ${borderClass}`}
      >
        {isBoss ? (
          <Crown className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-amber-300" />
        ) : specialTwist ? (
          <Flame className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-orange-300" />
        ) : (
          <Sparkles className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-amber-300" />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-300">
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

          <div className="font-display text-xs sm:text-sm font-bold text-white mt-0.5 leading-snug">
            {specialTwist ? `${specialTwist.title} — ${theme.name}` : `${groupTwist.title} — ${theme.name}`}
          </div>

          <p className="mt-0.5 text-[11px] sm:text-xs text-slate-200 leading-snug">
            {specialTwist ? specialTwist.description : groupTwist.description}
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          aria-label="Dismiss level twist"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer shrink-0"
        >
          <X className="h-3.5 w-3.5" />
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
    <div className="astra-dramatic-event pointer-events-none fixed inset-x-0 top-14 sm:top-16 z-30 flex justify-center px-4">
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
  clash: {
    border: 'border-rose-400',
    bg: 'bg-[#290916]/96',
    kicker: 'text-amber-300',
    title: 'text-rose-100',
  },
  lion: {
    border: 'border-orange-400',
    bg: 'bg-[#251107]/96',
    kicker: 'text-orange-300',
    title: 'text-orange-100',
  },
  cobra: {
    border: 'border-lime-400',
    bg: 'bg-[#17220a]/96',
    kicker: 'text-lime-300',
    title: 'text-lime-100',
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
  surprise: {
    border: 'border-fuchsia-400',
    bg: 'bg-[#210935]/96',
    kicker: 'text-amber-300',
    title: 'text-fuchsia-100',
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
    case 'clash':
      return <Swords className="h-5 w-5 shrink-0 text-rose-300" />;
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
    case 'surprise':
      return <Sparkles className="h-5 w-5 shrink-0 text-amber-300" />;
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
        className={`flex max-w-md items-center gap-3 rounded-2xl border-2 ${style.border} ${style.bg} px-4 py-2.5 shadow-[0_22px_54px_rgba(0,0,0,0.5)] ring-1 ring-white/10 backdrop-blur-xl [transform:perspective(1000px)_rotateX(4deg)]`}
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

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface TwinkleStar {
  x: number;
  y: number;
  phase: number;
  speed: number;
  size: number;
  color: string;
}

export const FireworkSparkleOverlay: React.FC<{ visible: boolean }> = ({
  visible,
}) => {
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

    const palette = ['#facc15', '#22d3ee', '#f472b6', '#34d399', '#fb923c', '#ffffff'];
    const sparks: FireworkSpark[] = [];
    const twinkles: TwinkleStar[] = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.72,
      phase: Math.random() * Math.PI * 2,
      speed: 4.5 + Math.random() * 4.5,
      size: 2.2 + (i % 3) * 1.4,
      color: palette[i % palette.length],
    }));

    const spawnBurst = (cx: number, cy: number, count = 34) => {
      const baseColor = palette[Math.floor(Math.random() * palette.length)];
      const accentColor = palette[(palette.indexOf(baseColor) + 2) % palette.length];
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
        const speed = 115 + Math.random() * 265;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          color: i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? baseColor : accentColor,
          size: 2.3 + Math.random() * 2.5,
          life: 0,
          maxLife: 0.78 + Math.random() * 0.52,
        });
      }
    };

    // Staggered 3-wave firework rhythm ("pat-pat-pat-CRACKLE!") synced to ~3.5s audio
    spawnBurst(width * 0.26, height * 0.26, 32);
    spawnBurst(width * 0.74, height * 0.24, 28);
    let burstTimer = 0.24;
    let nextSlot = 2;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      burstTimer -= dt;
      if (burstTimer <= 0) {
        const slots = [
          [0.24, 0.27],
          [0.76, 0.25],
          [0.5, 0.2],
          [0.33, 0.38],
          [0.67, 0.36],
          [0.44, 0.28],
          [0.58, 0.24],
        ];
        const [rx, ry] = slots[nextSlot % slots.length];
        spawnBurst(
          width * (rx + (Math.random() - 0.5) * 0.08),
          height * (ry + (Math.random() - 0.5) * 0.08),
          32
        );
        nextSlot += 1;
        burstTimer = nextSlot % 3 === 0 ? 0.22 : 0.34;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < twinkles.length; i++) {
        const t = twinkles[i];
        t.phase += t.speed * dt;
        const alpha = Math.max(0, Math.sin(t.phase)) * 0.9;
        if (alpha <= 0.05) continue;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = t.color;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(t.x - t.size * 2.2, t.y);
        ctx.lineTo(t.x + t.size * 2.2, t.y);
        ctx.moveTo(t.x, t.y - t.size * 2.2);
        ctx.lineTo(t.x, t.y + t.size * 2.2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const prevX = s.x;
        const prevY = s.y;
        s.vy += 175 * dt;
        s.vx *= 0.985;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(1.2, s.size * 0.65);
        ctx.beginPath();
        ctx.moveTo(prevX - s.vx * 0.018, prevY - s.vy * 0.018);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (0.45 + alpha * 0.65), 0, Math.PI * 2);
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



