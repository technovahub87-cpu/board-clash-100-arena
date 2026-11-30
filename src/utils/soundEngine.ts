export type MusicMood = 'jungle' | 'sea' | 'boss';
export type VoiceLanguage = 'hi' | 'en';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentMood: MusicMood = 'jungle';
  private voiceLanguage: VoiceLanguage = 'hi';
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices();
      } catch {}
    }
  }

  public setVoiceLanguage(lang: VoiceLanguage | string) {
    this.voiceLanguage = String(lang).toLowerCase().startsWith('en') ? 'en' : 'hi';
  }

  public getVoiceLanguage(): VoiceLanguage {
    return this.voiceLanguage;
  }

  public speak(text: string, lang?: VoiceLanguage | string) {
    if (!text || this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      const resolved = lang
        ? String(lang).toLowerCase().startsWith('en')
          ? 'en'
          : 'hi'
        : this.voiceLanguage;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = resolved === 'en' ? 'en-IN' : 'hi-IN';
      utter.rate = 1.0;
      utter.pitch = 1.05;

      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const matched = voices.find((v) =>
          resolved === 'en'
            ? v.lang.toLowerCase().startsWith('en')
            : v.lang.toLowerCase().startsWith('hi')
        );
        if (matched) utter.voice = matched;
      }

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speechSynthesis errors on unsupported browsers/devices
    }
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (mute) {
      this.stopBgm();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    } else {
      this.startBgm(this.currentMood);
    }
  }

  private normalizeMood(input?: string): MusicMood {
    const key = String(input || '').toLowerCase();
    if (
      key.includes('sea') ||
      key.includes('ocean') ||
      key.includes('crystal') ||
      key.includes('water')
    ) {
      return 'sea';
    }
    if (
      key.includes('boss') ||
      key.includes('volcano') ||
      key.includes('dark') ||
      key.includes('shadow')
    ) {
      return 'boss';
    }
    return 'jungle';
  }

  public setMusicMood(mood: MusicMood | string) {
    const normalized = this.normalizeMood(mood);
    if (this.currentMood === normalized && this.bgmTimer !== null) return;
    this.currentMood = normalized;
    if (!this.muted) {
      this.startBgm(normalized);
    }
  }

  public setBgmMood(mood: MusicMood | string) {
    this.setMusicMood(mood);
  }

  public setBgmTheme(themeName?: string) {
    this.setMusicMood(themeName || 'jungle');
  }

  public playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    slideToFreq?: number,
    delaySec = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playNoiseBurst(
    duration: number,
    filterFreq = 900,
    q = 1.2,
    volume = 0.16,
    delaySec = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  public playLionRoar(delaySec = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const dur = 1.15;

    const growlOsc = ctx.createOscillator();
    growlOsc.type = 'sawtooth';
    growlOsc.frequency.setValueAtTime(155, now);
    growlOsc.frequency.exponentialRampToValueAtTime(88, now + 0.28);
    growlOsc.frequency.exponentialRampToValueAtTime(52, now + dur);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(26, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(22, now);
    lfo.connect(lfoGain);
    lfoGain.connect(growlOsc.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.setValueAtTime(2.6, now);
    formant.frequency.setValueAtTime(280, now);
    formant.frequency.exponentialRampToValueAtTime(620, now + 0.22);
    formant.frequency.exponentialRampToValueAtTime(190, now + dur);

    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.001, now);
    roarGain.gain.linearRampToValueAtTime(0.28, now + 0.08);
    roarGain.gain.setValueAtTime(0.24, now + 0.45);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    growlOsc.connect(formant);
    formant.connect(roarGain);
    roarGain.connect(ctx.destination);

    lfo.start(now);
    growlOsc.start(now);
    lfo.stop(now + dur + 0.03);
    growlOsc.stop(now + dur + 0.03);

    this.playNoiseBurst(0.75, 420, 1.4, 0.2, delaySec + 0.03);
  }

  public playBossIntro() {
    this.setMusicMood('boss');
    this.playTone(110, 0.35, 'sawtooth', 0.16, 73.42, 0);
    this.playTone(146.83, 0.35, 'sawtooth', 0.14, 98, 0.16);
    this.playNoiseBurst(0.5, 360, 1.2, 0.16, 0.08);
  }

  public playBonusSix() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.15, 'triangle', 0.14, n * 1.06, idx * 0.07);
    });
  }

  public playClick() {
    this.playTone(540, 0.06, 'triangle', 0.11, 760);
  }

  public playDiceTick(tickIndex = 0) {
    const pitch = 240 + (tickIndex % 5) * 42;
    this.playTone(pitch, 0.045, 'square', 0.07, pitch * 1.15);
  }

  public playDiceRoll() {
    for (let i = 0; i < 6; i++) {
      this.playTone(210 + i * 55 + (i % 2) * 35, 0.055, 'square', 0.08, undefined, i * 0.065);
    }
    this.playNoiseBurst(0.18, 1200, 1.5, 0.09, 0.36);
  }

  public playHop(stepIndex = 0) {
    const base = 270 + Math.min(10, stepIndex) * 26;
    this.playTone(base, 0.085, 'sine', 0.12, base * 1.38);
  }

  public playStep(stepIndex = 0) {
    this.playHop(stepIndex);
  }

  public playLadderClimb() {
    const notes = [330, 392, 440, 523.25, 659.25, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.14, 'triangle', 0.13, n * 1.08, idx * 0.095);
    });
  }

  public playSnakeBite() {
    this.playNoiseBurst(0.22, 2400, 3.0, 0.15, 0);
    this.playTone(620, 0.48, 'sawtooth', 0.15, 110, 0.06);
  }

  public playLionBite() {
    this.playLionRoar(0);
    this.playTone(170, 0.24, 'sawtooth', 0.18, 56, 0.12);
    this.playNoiseBurst(0.24, 950, 1.3, 0.16, 0.14);
  }

  public playMudSink() {
    this.playTone(190, 0.36, 'sine', 0.16, 62, 0);
    this.playNoiseBurst(0.28, 480, 2.2, 0.12, 0.05);
  }

  public playMudEmerge() {
    this.playTone(85, 0.28, 'sine', 0.15, 290, 0);
    this.playNoiseBurst(0.2, 720, 1.8, 0.1, 0.04);
  }

  public playPortalWarp() {
    this.playTone(240, 0.42, 'sine', 0.14, 960, 0);
    this.playTone(360, 0.42, 'triangle', 0.1, 1280, 0.04);
  }

  public playWindStampede(isForward: boolean) {
    this.playNoiseBurst(0.45, isForward ? 1100 : 520, 1.1, 0.16, 0);
    if (isForward) {
      this.playTone(310, 0.32, 'triangle', 0.12, 680, 0.04);
    } else {
      this.playTone(520, 0.32, 'triangle', 0.12, 210, 0.04);
    }
  }

  public playChestReward() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.22, 'triangle', 0.13, freq * 1.02, i * 0.075);
    });
  }

  public playGoToStart() {
    this.playTone(440, 0.22, 'sawtooth', 0.14, 190, 0);
    this.playTone(260, 0.32, 'sawtooth', 0.14, 95, 0.16);
  }

  public playTripleSixCrash() {
    this.playNoiseBurst(0.35, 650, 0.9, 0.18, 0);
    this.playTone(220, 0.45, 'sawtooth', 0.16, 65, 0.05);
  }

  public playShieldBlock() {
    this.playTone(620, 0.18, 'triangle', 0.14, 980, 0);
    this.playTone(880, 0.16, 'sine', 0.11, 1320, 0.07);
  }

  public playVictory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      this.playTone(f, 0.26, 'triangle', 0.15, undefined, idx * 0.13);
    });
  }

  public playDefeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.28, 'sawtooth', 0.11, f * 0.94, idx * 0.16);
    });
  }

  public startBgm(mood: MusicMood = this.currentMood) {
    this.currentMood = mood;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.muted) return;

    this.bgmStep = 0;

    const scales: Record<
      MusicMood,
      { notes: number[]; tempoMs: number; wave: OscillatorType; vol: number }
    > = {
      jungle: {
        notes: [
          220, 261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 220, 196.0, 220, 261.63,
          329.63,
        ],
        tempoMs: 440,
        wave: 'triangle',
        vol: 0.042,
      },
      sea: {
        notes: [
          261.63, 329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63, 293.66, 349.23,
          440.0, 392.0,
        ],
        tempoMs: 490,
        wave: 'sine',
        vol: 0.044,
      },
      boss: {
        notes: [
          146.83, 174.61, 196.0, 207.65, 196.0, 174.61, 146.83, 130.81, 146.83, 220.0,
          207.65, 174.61,
        ],
        tempoMs: 360,
        wave: 'sawtooth',
        vol: 0.032,
      },
    };

    const cfg = scales[mood];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const idx = this.bgmStep % cfg.notes.length;
      const freq = cfg.notes[idx];
      this.playTone(freq, (cfg.tempoMs / 1000) * 0.72, cfg.wave, cfg.vol);

      if (this.bgmStep % 2 === 0) {
        this.playTone(mood === 'boss' ? 73.42 : 110, 0.09, 'sine', cfg.vol * 1.15);
      }
      this.bgmStep++;
    }, cfg.tempoMs);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
