import React from 'react';
import { Sparkles } from 'lucide-react';

interface SplashScreenProps {
  visible: boolean;
  onSkip: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ visible, onSkip }) => {
  if (!visible) return null;
  return (
    <div className="mythic-splash fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center">
      <div className="splash-orbit splash-orbit-one" aria-hidden="true" />
      <div className="splash-orbit splash-orbit-two" aria-hidden="true" />
      <div className="splash-emblem" aria-hidden="true">
        <div className="splash-emblem-inner">
          <Sparkles className="splash-emblem-spark" />
          <svg viewBox="0 0 120 120" role="presentation">
            <defs>
              <linearGradient id="mythicGold" x1="18" y1="12" x2="100" y2="108" gradientUnits="userSpaceOnUse">
                <stop stopColor="#fff2b2" /><stop offset=".48" stopColor="#f7bd45" /><stop offset="1" stopColor="#9b4b12" />
              </linearGradient>
              <linearGradient id="mythicCrystal" x1="35" y1="20" x2="85" y2="100" gradientUnits="userSpaceOnUse">
                <stop stopColor="#e8fdff" /><stop offset=".42" stopColor="#63e5ff" /><stop offset="1" stopColor="#3154c8" />
              </linearGradient>
            </defs>
            <path d="M60 7 103 25v31c0 27-17 47-43 58C34 103 17 83 17 56V25L60 7Z" fill="#101b45" stroke="url(#mythicGold)" strokeWidth="4"/>
            <path d="m60 23 22 13v27L60 83 38 63V36l22-13Z" fill="url(#mythicCrystal)" stroke="#e6fbff" strokeWidth="2"/>
            <path d="m60 23 0 60M38 36l44 27M82 36 38 63" stroke="#fff" strokeOpacity=".72" strokeWidth="2"/>
            <path d="m60 12 5 9-5 9-5-9 5-9Z" fill="#fff4bd"/><circle cx="60" cy="54" r="5" fill="#fff"/>
          </svg>
        </div>
      </div>
      <p className="splash-kicker">ENTER THE REALMS</p>
      <h1 className="splash-title">BOARD CLASH</h1>
      <div className="splash-title-rule"><span>100 ARENA</span></div>
      <p className="splash-tagline">ROLL THE DICE. RULE THE REALM.</p>
      <div className="splash-loading" role="status" aria-label="Loading arena"><div className="splash-loading-fill" /></div>
      <p className="splash-loading-label">THE ARENA IS AWAKENING</p>
      <button type="button" onClick={onSkip} className="splash-enter">ENTER ARENA <span aria-hidden="true">→</span></button>
    </div>
  );
};
