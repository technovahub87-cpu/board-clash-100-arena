import React from 'react';

interface SplashScreenProps {
  visible: boolean;
  onSkip: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ visible, onSkip }) => {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center transition-opacity duration-500"
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #1e1b5e 0%, #0d1233 55%, #060919 100%)',
      }}
    >
      {/* Custom 3D-style Dice + Shield SVG Emblem */}
      <div className="mb-6 flex items-center justify-center">
        <svg
          width="116"
          height="116"
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="shieldGold" x1="16" y1="10" x2="104" y2="112" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="shieldCore" x1="60" y1="14" x2="60" y2="104" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2e2b85" />
              <stop offset="100%" stopColor="#0f1538" />
            </linearGradient>
            <linearGradient id="dieTop" x1="40" y1="30" x2="80" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#dbeafe" />
            </linearGradient>
            <linearGradient id="dieLeft" x1="34" y1="45" x2="60" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
            <linearGradient id="dieRight" x1="60" y1="45" x2="86" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>

          {/* Outer Shield Silhouette */}
          <path
            d="M60 8L102 22V56C102 82.5 84.2 103.8 60 112C35.8 103.8 18 82.5 18 56V22L60 8Z"
            fill="url(#shieldCore)"
            stroke="url(#shieldGold)"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <path
            d="M60 15L95 27V55C95 77.6 80 95.8 60 103.5C40 95.8 25 77.6 25 55V27L60 15Z"
            stroke="#facc15"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Isometric 3D Die */}
          <polygon points="60,30 85,43 60,56 35,43" fill="url(#dieTop)" />
          <polygon points="35,43 60,56 60,84 35,71" fill="url(#dieLeft)" />
          <polygon points="85,43 60,56 60,84 85,71" fill="url(#dieRight)" />
          <polygon
            points="60,30 85,43 85,71 60,84 35,71 35,43"
            stroke="#fde047"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="none"
          />

          {/* Die Pips */}
          <circle cx="60" cy="43" r="3.4" fill="#dc2626" />
          <circle cx="43" cy="54" r="2.6" fill="#0f172a" />
          <circle cx="52" cy="69" r="2.6" fill="#0f172a" />
          <circle cx="68" cy="59" r="2.5" fill="#f8fafc" />
          <circle cx="77" cy="54" r="2.5" fill="#f8fafc" />
          <circle cx="72.5" cy="64" r="2.5" fill="#f8fafc" />
          <circle cx="68" cy="70" r="2.5" fill="#f8fafc" />
          <circle cx="77" cy="65" r="2.5" fill="#f8fafc" />
        </svg>
      </div>

      <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
        Board Clash: <span className="text-amber-400">100 Arena</span>
      </h1>
      <p className="mt-2.5 text-sm sm:text-base font-medium text-indigo-200/85">
        Rolling into the Arena...
      </p>

      {/* Animated Gold Loading Bar */}
      <div className="mt-7 w-64 sm:w-80 h-2 rounded-full bg-indigo-950/90 border border-amber-400/25 overflow-hidden">
        <div
          className="h-full w-full rounded-full animate-splash-bar"
          style={{
            background: 'linear-gradient(90deg, #f59e0b 0%, #fde047 60%, #fbbf24 100%)',
          }}
        />
      </div>

      <p className="mt-5 text-xs text-slate-400">
        100% Free-to-Play Arcade Race · Reach Tile 100 First
      </p>

      <button
        type="button"
        onClick={onSkip}
        className="mt-6 px-4 py-1.5 text-xs font-medium text-amber-300/80 hover:text-amber-200 border border-amber-400/25 rounded-lg transition-colors cursor-pointer"
      >
        Enter Arena Now
      </button>
    </div>
  );
};
