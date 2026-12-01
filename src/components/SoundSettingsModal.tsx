import React from 'react';
import {
  Languages,
  MessageSquare,
  Mic2,
  Music,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AudioSettings, VoiceLanguage, VoiceStyleId } from '../types/game';

interface SoundSettingsModalProps {
  visible: boolean;
  audioSettings: AudioSettings;
  muted: boolean;
  voiceLang: VoiceLanguage;
  voiceStyle: VoiceStyleId;
  onChangeAudioSettings: (next: AudioSettings) => void;
  onToggleMute: () => void;
  onToggleVoiceLang: () => void;
  onSelectVoiceStyle: (style: VoiceStyleId) => void;
  onTestVoice: () => void;
  onTestSfx: () => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

const VOICE_STYLE_OPTIONS: Array<{
  id: VoiceStyleId;
  label: string;
  sublabel: string;
}> = [
  { id: 'chulbul_kid', label: 'Chulbul Kid', sublabel: 'Cartoonist' },
  { id: 'masti_host', label: 'Masti Host', sublabel: 'Arena Show' },
  { id: 'natkhat_commentator', label: 'Natkhat', sublabel: 'Commentator' },
];

export const SoundSettingsModal: React.FC<SoundSettingsModalProps> = ({
  visible,
  audioSettings,
  muted,
  voiceLang,
  voiceStyle,
  onChangeAudioSettings,
  onToggleMute,
  onToggleVoiceLang,
  onSelectVoiceStyle,
  onTestVoice,
  onTestSfx,
  onResetDefaults,
  onClose,
}) => {
  if (!visible) return null;

  const updateSlider = (key: keyof AudioSettings, raw: string) => {
    const num = Math.max(0, Math.min(100, Math.round(Number(raw) || 0)));
    onChangeAudioSettings({
      ...audioSettings,
      [key]: num,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060a18]/82 p-3 sm:p-4">
      <div className="w-full max-w-md max-h-[85vh] rounded-2xl border border-amber-400/30 bg-[#0b1228]/96 p-3.5 sm:p-4 shadow-2xl flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-400/15 text-amber-300">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                Sound Settings
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Tune Music, Cartoonist Voice &amp; Arcade SFX
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sound Settings"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Audio & Voice Language Switches */}
        <div className="grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            className={`flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              muted
                ? 'border-rose-400/50 bg-rose-500/12 text-rose-200 hover:bg-rose-500/20'
                : 'border-emerald-400/50 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/20'
            }`}
          >
            <span className="flex items-center gap-1.5">
              {muted ? (
                <VolumeX className="h-4 w-4 text-rose-400 shrink-0" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-400 shrink-0" />
              )}
              <span>Master Sound</span>
            </span>
            <span className="font-mono-num text-[11px]">
              {muted ? 'MUTED' : 'ON'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleVoiceLang}
            className="flex items-center justify-between rounded-xl border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 text-xs font-bold text-cyan-100 hover:bg-cyan-500/20 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Languages className="h-4 w-4 text-cyan-300 shrink-0" />
              <span>Voice Lang</span>
            </span>
            <span className="rounded bg-cyan-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
              {voiceLang === 'hi' ? 'HI · हिंदी' : 'EN · ENG'}
            </span>
          </button>
        </div>

        {/* Selectable Cartoonist / Host Voice Persona */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2 flex flex-col gap-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Mic2 className="h-3.5 w-3.5 text-fuchsia-300 shrink-0" />
              <span>Voice Style / Persona</span>
            </span>
            <span className="text-[10px] font-semibold text-fuchsia-300/90">
              Zero Echo · Expressive
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {VOICE_STYLE_OPTIONS.map((opt) => {
              const active = voiceStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectVoiceStyle(opt.id)}
                  aria-pressed={active}
                  className={`flex flex-col items-center justify-center rounded-lg border px-2 py-1.5 text-center transition-all cursor-pointer ${
                    active
                      ? 'border-fuchsia-400 bg-fuchsia-500/20 text-white shadow-[0_0_12px_rgba(232,121,249,0.22)]'
                      : 'border-slate-700/80 bg-slate-950/65 text-slate-300 hover:border-slate-600 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="text-[11px] font-extrabold leading-tight truncate max-w-full">
                    {opt.label}
                  </span>
                  <span
                    className={`text-[9px] leading-tight mt-0.5 ${
                      active ? 'text-fuchsia-200' : 'text-slate-400'
                    }`}
                  >
                    {opt.sublabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 0-100 Volume Sliders */}
        <div className="flex flex-col gap-2 shrink-0">
          {/* Music Volume */}
          <label className="rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                <Music className="h-4 w-4 text-amber-300 shrink-0" />
                <span>Music Volume</span>
              </span>
              <span className="font-mono-num text-xs font-black text-amber-300">
                {audioSettings.musicVolume}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={audioSettings.musicVolume}
              onChange={(e) => updateSlider('musicVolume', e.target.value)}
              aria-label="Music Volume"
              className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
            />
            <span className="text-[10px] text-slate-400">
              Upbeat groovy level beats &amp; suspense backdrop
            </span>
          </label>

          {/* Voice Volume */}
          <label className="rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                <MessageSquare className="h-4 w-4 text-cyan-300 shrink-0" />
                <span>Voice Volume</span>
              </span>
              <span className="font-mono-num text-xs font-black text-cyan-300">
                {audioSettings.voiceVolume}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={audioSettings.voiceVolume}
              onChange={(e) => updateSlider('voiceVolume', e.target.value)}
              aria-label="Voice Volume"
              className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-cyan-400 cursor-pointer"
            />
            <span className="text-[10px] text-slate-400">
              Clean zero-echo cartoonist commentary &amp; callouts
            </span>
          </label>

          {/* SFX Volume */}
          <label className="rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                <Sparkles className="h-4 w-4 text-emerald-300 shrink-0" />
                <span>SFX Volume</span>
              </span>
              <span className="font-mono-num text-xs font-black text-emerald-300">
                {audioSettings.sfxVolume}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={audioSettings.sfxVolume}
              onChange={(e) => updateSlider('sfxVolume', e.target.value)}
              aria-label="SFX Volume"
              className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
            />
            <span className="text-[10px] text-slate-400">
              Laughter, applause, fireworks, dice, traps &amp; 85+ heartbeat
            </span>
          </label>
        </div>

        {/* Preview & Footer Actions */}
        <div className="grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={onTestVoice}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/12 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/22 transition-colors cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Test Voice</span>
          </button>

          <button
            type="button"
            onClick={onTestSfx}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/22 transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Test SFX</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetDefaults}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-amber-400 px-4 py-2 font-display text-sm font-black text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
