import React from 'react';

interface SplashScreenProps { visible: boolean; onSkip: () => void; }

export const SplashScreen: React.FC<SplashScreenProps> = ({ visible, onSkip }) => {
  if (!visible) return null;
  return (
    <main className="astra-splash-screen" aria-label="Astra Roll splash screen">
      <div className="astra-splash-art-frame">
        <img className="astra-splash-art" src="/assets/aistudio/294551.png" alt="Astra Roll — Roll, Move, Win" draggable={false} />
      </div>
      <button type="button" className="astra-splash-start" onClick={onSkip}>BEGIN YOUR QUEST <span aria-hidden="true">→</span></button>
    </main>
  );
};
