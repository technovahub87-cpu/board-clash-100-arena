import React from 'react';
import { Globe, ShieldCheck } from 'lucide-react';
import { RivalProfile } from '../types/game';

interface MatchmakingModalProps {
  visible: boolean;
  foundRival: RivalProfile | null;
  onCancel: () => void;
}

export const MatchmakingModal: React.FC<MatchmakingModalProps> = ({
  visible,
  foundRival,
  onCancel,
}) => {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060918]/80 px-4">
      <div className="w-full max-w-md rounded-2xl border border-cyan-400/25 bg-[#0c132b] p-6 shadow-2xl text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-500/10 relative">
          {!foundRival ? (
            <div className="absolute inset-1 rounded-full border-2 border-transparent border-t-amber-400 border-r-cyan-400 animate-radar-sweep" />
          ) : null}
          <Globe className="h-7 w-7 text-cyan-300" />
        </div>

        {!foundRival ? (
          <>
            <h2 className="font-display text-xl font-bold text-white">
              Finding Online Rival...
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Matching you into a live 100-Tile Arena bracket.
            </p>
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white border border-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                Switch to Vs Smart AI
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1.5">
              <ShieldCheck className="h-4 w-4" />
              <span>Rival Connected</span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white">
              {foundRival.name}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {foundRival.title} · {foundRival.region} · Rating {foundRival.rating}
            </p>
            <p className="mt-4 text-sm font-medium text-amber-300">
              Launching match on Tile 1...
            </p>
          </>
        )}
      </div>
    </div>
  );
};
