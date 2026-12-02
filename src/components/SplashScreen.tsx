import React from 'react';
import { Sparkles } from 'lucide-react';

interface SplashScreenProps {
  visible: boolean;
  onSkip: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ visible, onSkip }) => {
  if (!visible) return null;
  return (
    <div className="mythic-splash astra-cosmic-splash fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center">
      <div className="splash-orbit splash-orbit-one" aria-hidden="true" />
      <div className="splash-orbit splash-orbit-two" aria-hidden="true" />
      <div className="splash-emblem" aria-hidden="true">
        <div className="splash-emblem-inner">
          <Sparkles className="splash-emblem-spark" />
          <svg viewBox="0 0 160 160" role="presentation" aria-hidden="true">
            <defs>
              <linearGradient id="astraGold" x1="20" y1="10" x2="140" y2="150" gradientUnits="userSpaceOnUse"><stop stopColor="#fff8c9"/><stop offset=".32" stopColor="#ffd15d"/><stop offset=".68" stopColor="#c87519"/><stop offset="1" stopColor="#fff0a5"/></linearGradient>
              <linearGradient id="astraBlue" x1="35" y1="20" x2="120" y2="140" gradientUnits="userSpaceOnUse"><stop stopColor="#efffff"/><stop offset=".38" stopColor="#65eaff"/><stop offset=".72" stopColor="#5279ff"/><stop offset="1" stopColor="#a77aff"/></linearGradient>
              <filter id="astraGlow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            </defs>
            <ellipse cx="80" cy="80" rx="69" ry="27" fill="none" stroke="url(#astraGold)" strokeWidth="5" transform="rotate(-28 80 80)" opacity=".95"/>
            <ellipse cx="80" cy="80" rx="61" ry="23" fill="none" stroke="url(#astraBlue)" strokeWidth="2.5" transform="rotate(35 80 80)" opacity=".9"/>
            <path d="M80 12 91 43 123 29 108 60 143 72 110 88 125 122 91 108 80 146 67 109 34 124 49 89 17 73 51 60 36 29 68 43Z" fill="#111a43" stroke="url(#astraGold)" strokeWidth="3" filter="url(#astraGlow)"/>
            <path d="m80 34 29 17v36l-29 20-29-20V51l29-17Z" fill="url(#astraBlue)" stroke="#f5ffff" strokeWidth="3"/>
            <path d="m80 34 0 73M51 51l58 36M109 51 51 87" stroke="#fff" strokeWidth="2" opacity=".7"/>
            <circle cx="68" cy="62" r="4.5" fill="#10204b"/><circle cx="92" cy="62" r="4.5" fill="#10204b"/><circle cx="80" cy="74" r="4.5" fill="#10204b"/><circle cx="68" cy="86" r="4.5" fill="#10204b"/><circle cx="92" cy="86" r="4.5" fill="#10204b"/>
            <path d="m80 5 5 9-5 9-5-9 5-9Z" fill="#fff4bd"/><circle cx="139" cy="39" r="4" fill="#fff1a4"/><circle cx="22" cy="111" r="3" fill="#75eaff"/>
          </svg>
        </div>
      </div>
      <p className="splash-kicker">A NEW COSMIC ADVENTURE</p>
      <h1 className="splash-title astra-splash-wordmark"><span>ASTRA</span><strong>ROLL</strong></h1>
      <div className="splash-title-rule"><span>ROLL · MOVE · CONQUER</span></div>
      <p className="splash-tagline">A UNIVERSE OF DESTINY AWAITS</p>
      <div className="splash-loading" role="status" aria-label="Loading arena"><div className="splash-loading-fill" /></div>
      <p className="splash-loading-label">THE STARS ARE ALIGNING</p>
      <button type="button" onClick={onSkip} className="splash-enter">BEGIN YOUR QUEST <span aria-hidden="true">→</span></button>
    </div>
  );
};
