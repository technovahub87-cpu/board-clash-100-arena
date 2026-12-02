import React from 'react';
import { Sparkles } from 'lucide-react';

interface SplashScreenProps {
  visible: boolean;
  onSkip: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ visible, onSkip }) => {
  if (!visible) return null;
  return (
    <div className="mythic-splash astra-cosmic-splash astra-art-splash fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center">
      <div className="splash-orbit splash-orbit-one" aria-hidden="true" />
      <div className="splash-orbit splash-orbit-two" aria-hidden="true" />
      <svg className="splash-crown-mark" viewBox="0 0 300 176" role="presentation" aria-hidden="true">
        <defs>
          <linearGradient id="crownGold" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fffbd4"/><stop offset=".3" stopColor="#ffdc70"/><stop offset=".7" stopColor="#bd741f"/><stop offset="1" stopColor="#fff0a9"/></linearGradient>
          <linearGradient id="crownBlue" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f3ffff"/><stop offset=".35" stopColor="#73eaff"/><stop offset=".72" stopColor="#3474e8"/><stop offset="1" stopColor="#272a80"/></linearGradient>
          <filter id="crownGlow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <path d="M42 122 24 42 91 82 150 15 209 82 276 42 258 122 42 122Z" fill="url(#crownGold)" stroke="#fff3b7" strokeWidth="7" strokeLinejoin="round" filter="url(#crownGlow)"/>
        <path d="M42 122h216l-13 32H55z" fill="url(#crownGold)" stroke="#8a4b19" strokeWidth="5"/>
        <path d="m150 15 23 42-23 23-23-23z" fill="url(#crownBlue)" stroke="#fff" strokeWidth="4"/>
        <path d="m24 42 36 31-18 49zM276 42l-36 31 18 49z" fill="url(#crownBlue)" stroke="#fff0b2" strokeWidth="3"/>
        <path d="m150 80 19 26-19 25-19-25z" fill="url(#crownBlue)" stroke="#fff" strokeWidth="3"/>
        <g fill="#fff6c9"><circle cx="24" cy="39" r="8"/><circle cx="150" cy="13" r="9"/><circle cx="276" cy="39" r="8"/></g>
      </svg>
      <p className="splash-kicker">A NEW COSMIC ADVENTURE</p>
      <h1 className="splash-title astra-splash-wordmark"><span>ASTRA</span><strong>R<span className="splash-die-o">●</span>LL</strong></h1>
      <div className="splash-ribbon">ROLL · MOVE · WIN</div>
      <p className="splash-tagline">A UNIVERSE OF DESTINY AWAITS</p>
      <div className="splash-loading" role="status" aria-label="Loading arena"><div className="splash-loading-fill" /></div>
      <p className="splash-loading-label">THE STARS ARE ALIGNING</p>
      <button type="button" onClick={onSkip} className="splash-enter">BEGIN YOUR QUEST <span aria-hidden="true">→</span></button>
    </div>
  );
};
