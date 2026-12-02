import React from 'react';

interface SplashScreenProps { visible: boolean; onSkip: () => void; }

export const SplashScreen: React.FC<SplashScreenProps> = ({ visible, onSkip }) => {
  if (!visible) return null;
  return (
    <main className="astra-splash-screen astra-portrait-splash" aria-label="Astra Roll splash screen">
      <div className="astra-splash-art-frame">
        <img className="astra-splash-art" src="/assets/aistudio/294551.png" alt="Astra Roll — Roll, Move, Win" draggable={false} />
      </div>
      <div className="astra-splash-bottom">
        <div className="astra-splash-brand">A NEW WORLD OF <strong>ADVENTURE</strong></div>
        <div className="astra-splash-progress"><span/></div>
        <div className="astra-splash-loading-copy">PREPARING YOUR ARENA</div>
        <button type="button" className="astra-splash-start" onClick={onSkip}>
          ENTER THE ARENA <span aria-hidden="true">✦</span>
        </button>
        <div className="astra-splash-version">ASTRA ROLL <i>•</i> ROLL · MOVE · CONQUER</div>
      </div>
    </main>
  );
};
