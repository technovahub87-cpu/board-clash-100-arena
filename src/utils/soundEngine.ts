export type MusicMood = 'jungle' | 'sea' | 'boss';
export type VoiceLanguage = 'hi' | 'en';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentMood: MusicMood = 'jungle';
  private voiceLanguage: VoiceLanguage = 'hi';
  private voiceEnabled = true;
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

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = Boolean(enabled);
  }

  public setVoiceLanguage(lang: VoiceLanguage | string) {
    this.voiceLanguage = String(lang).toLowerCase().startsWith('en') ? 'en' : 'hi';
  }

  public setLanguage(lang: VoiceLanguage | string) {
    this.setVoiceLanguage(lang);
  }

  public getVoiceLanguage(): VoiceLanguage {
    return this.voiceLanguage;
  }

  public speak(text: string, lang?: VoiceLanguage | string) {
    if (
      !text ||
      !this.voiceEnabled ||
      this.muted ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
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
      utter.rate = 0.98;
      utter.pitch = 1.08;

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

  public speakCallout(text: string, lang?: VoiceLanguage | string) {
    this.speak(text, lang);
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
    volume = 0.12,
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

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playNoiseBurst(
    duration: number,
    filterFreq = 900,
    q = 1.2,
    volume = 0.14,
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
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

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
    const dur = 1.2;

    const growlOsc = ctx.createOscillator();
    growlOsc.type = 'sawtooth';
    growlOsc.frequency.setValueAtTime(150, now);
    growlOsc.frequency.exponentialRampToValueAtTime(84, now + 0.3);
    growlOsc.frequency.exponentialRampToValueAtTime(48, now + dur);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(24, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(20, now);
    lfo.connect(lfoGain);
    lfoGain.connect(growlOsc.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.setValueAtTime(2.5, now);
    formant.frequency.setValueAtTime(260, now);
    formant.frequency.exponentialRampToValueAtTime(580, now + 0.24);
    formant.frequency.exponentialRampToValueAtTime(175, now + dur);

    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.001, now);
    roarGain.gain.linearRampToValueAtTime(0.28, now + 0.08);
    roarGain.gain.setValueAtTime(0.23, now + 0.45);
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
    this.playTone(110, 0.38, 'sine', 0.14, 73.42, 0);
    this.playTone(146.83, 0.35, 'triangle', 0.11, 98, 0.16);
    this.playNoiseBurst(0.55, 320, 1.3, 0.14, 0.08);
  }

  public playBonusSix() {
    this.playStar();
  }

  public playStar() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'sine', 0.11, n * 1.04, idx * 0.075);
    });
  }

  public playBoost() {
    this.playTone(330, 0.18, 'sine', 0.11, 660, 0);
    this.playTone(440, 0.18, 'triangle', 0.09, 880, 0.06);
  }

  public playClick() {
    this.playTone(480, 0.05, 'sine', 0.08, 620);
  }

  public playDiceTick(tickIndex = 0) {
    const pitch = 220 + (tickIndex % 5) * 28;
    this.playTone(pitch, 0.04, 'sine', 0.055, pitch * 1.08);
  }

  public playDiceRoll() {
    for (let i = 0; i < 6; i++) {
      this.playTone(190 + i * 32, 0.05, 'sine', 0.06, undefined, i * 0.065);
    }
    this.playNoiseBurst(0.18, 950, 1.4, 0.075, 0.35);
  }

  public playHop(stepIndex = 0) {
    const base = 240 + Math.min(8, stepIndex) * 18;
    this.playTone(base, 0.08, 'sine', 0.09, base * 1.25);
  }

  public playStep(stepIndex = 0) {
    this.playHop(stepIndex);
  }

  public playLadderClimb() {
    const notes = [330, 392, 440, 523.25, 659.25, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.15, 'sine', 0.11, n * 1.04, idx * 0.095);
    });
  }

  public playSnakeBite() {
    this.playNoiseBurst(0.22, 2200, 2.8, 0.13, 0);
    this.playTone(540, 0.45, 'triangle', 0.12, 120, 0.06);
  }

  public playLionBite() {
    this.playLionRoar(0);
    this.playTone(150, 0.24, 'sawtooth', 0.15, 55, 0.12);
    this.playNoiseBurst(0.24, 850, 1.3, 0.15, 0.14);
  }

  public playMud() {
    this.playMudSink();
  }

  public playMudSink() {
    this.playTone(165, 0.36, 'sine', 0.14, 62, 0);
    this.playNoiseBurst(0.28, 420, 2.0, 0.11, 0.05);
  }

  public playMudEmerge() {
    this.playTone(85, 0.28, 'sine', 0.13, 260, 0);
    this.playNoiseBurst(0.2, 650, 1.8, 0.09, 0.04);
  }

  public playPortal() {
    this.playPortalWarp();
  }

  public playPortalWarp() {
    this.playTone(240, 0.42, 'sine', 0.11, 840, 0);
    this.playTone(360, 0.42, 'sine', 0.08, 1080, 0.05);
  }

  public playWindStampede(isForward: boolean) {
    this.playNoiseBurst(0.45, isForward ? 950 : 480, 1.1, 0.13, 0);
    this.playTone(isForward ? 280 : 440, 0.3, 'sine', 0.1, isForward ? 560 : 200, 0.04);
  }

  public playChestReward() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.22, 'sine', 0.11, freq * 1.02, i * 0.08);
    });
  }

  public playGoToStart() {
    this.playTone(390, 0.22, 'triangle', 0.11, 180, 0);
    this.playTone(240, 0.3, 'sine', 0.11, 95, 0.16);
  }

  public playTripleSixCrash() {
    this.playNoiseBurst(0.35, 580, 0.9, 0.15, 0);
    this.playTone(190, 0.42, 'triangle', 0.13, 68, 0.05);
  }

  public playShield() {
    this.playShieldBlock();
  }

  public playShieldBlock() {
    this.playTone(580, 0.18, 'sine', 0.11, 880, 0);
    this.playTone(780, 0.16, 'sine', 0.09, 1120, 0.07);
  }

  public playFreeze() {
    this.playTone(720, 0.22, 'sine', 0.1, 460, 0);
  }

  public playWarning() {
    this.playTone(340, 0.16, 'triangle', 0.1, 260, 0);
  }

  public playVictory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      this.playTone(f, 0.26, 'sine', 0.12, undefined, idx * 0.14);
    });
  }

  public playDefeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.28, 'triangle', 0.1, f * 0.96, idx * 0.16);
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

    // Softer, warmer ambient intervals instead of harsh "ton-ton" beeps
    const scales: Record<
      MusicMood,
      { notes: number[]; tempoMs: number; wave: OscillatorType; vol: number }
    > = {
      jungle: {
        notes: [220, 0, 261.63, 293.66, 0, 329.63, 293.66, 0, 220, 196.0, 0, 261.63],
        tempoMs: 520,
        wave: 'sine',
        vol: 0.028,
      },
      sea: {
        notes: [261.63, 0, 329.63, 392.0, 0, 493.88, 392.0, 0, 329.63, 293.66, 0, 392.0],
        tempoMs: 560,
        wave: 'sine',
        vol: 0.028,
      },
      boss: {
        notes: [146.83, 0, 174.61, 196.0, 0, 174.61, 146.83, 0, 130.81, 146.83, 0, 196.0],
        tempoMs: 440,
        wave: 'triangle',
        vol: 0.024,
      },
    };

    const cfg = scales[mood];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const idx = this.bgmStep % cfg.notes.length;
      const freq = cfg.notes[idx];
      if (freq > 0) {
        this.playTone(freq, (cfg.tempoMs / 1000) * 1.15, cfg.wave, cfg.vol);
      }
      if (this.bgmStep % 4 === 0) {
        this.playTone(mood === 'boss' ? 73.42 : 110, 0.24, 'sine', cfg.vol * 0.9);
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
