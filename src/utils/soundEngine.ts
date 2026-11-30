import { BgmMood, LevelTheme, VoiceLanguage } from '../types/game';

type ThemeStyle = LevelTheme['sceneryStyle'];

const THEME_GROOVES: Record<
  ThemeStyle,
  {
    melType: OscillatorType;
    melody: Array<number | null>;
    bass: Array<number | null>;
  }
> = {
  savanna: {
    melType: 'sine',
    melody: [
      523.25, null, 659.25, 783.99,
      880.0, null, 783.99, 659.25,
      587.33, null, 659.25, 783.99,
      659.25, 587.33, 523.25, null,
      523.25, null, 659.25, 880.0,
      1046.5, null, 880.0, 783.99,
      659.25, null, 587.33, 659.25,
      523.25, null, 392.0, null,
    ],
    bass: [
      130.81, null, null, null,
      174.61, null, null, null,
      196.0, null, null, null,
      220.0, null, 196.0, null,
    ],
  },
  comic: {
    melType: 'triangle',
    melody: [
      587.33, 739.99, 880.0, null,
      987.77, null, 880.0, 739.99,
      659.25, 783.99, 880.0, null,
      739.99, 659.25, 587.33, null,
      587.33, 880.0, 1174.66, null,
      1108.73, null, 987.77, 880.0,
      739.99, null, 659.25, 739.99,
      587.33, null, 440.0, null,
    ],
    bass: [
      146.83, null, 220.0, null,
      196.0, null, 220.0, null,
      164.81, null, 196.0, null,
      146.83, null, 220.0, null,
    ],
  },
  canyon: {
    melType: 'triangle',
    melody: [
      440.0, null, 523.25, 587.33,
      659.25, null, 587.33, 523.25,
      440.0, 523.25, 659.25, null,
      587.33, 523.25, 440.0, null,
      440.0, null, 659.25, 783.99,
      880.0, null, 783.99, 659.25,
      587.33, null, 523.25, 587.33,
      440.0, null, 392.0, null,
    ],
    bass: [
      110.0, null, null, 164.81,
      146.83, null, null, 196.0,
      130.81, null, null, 164.81,
      110.0, null, 146.83, null,
    ],
  },
  crystal: {
    melType: 'sine',
    melody: [
      659.25, 783.99, 987.77, 1318.51,
      1174.66, null, 987.77, 783.99,
      659.25, 987.77, 1174.66, null,
      987.77, 783.99, 659.25, null,
      783.99, 987.77, 1318.51, 1567.98,
      1318.51, null, 1174.66, 987.77,
      783.99, null, 659.25, 783.99,
      659.25, null, 493.88, null,
    ],
    bass: [
      164.81, null, null, null,
      196.0, null, null, null,
      146.83, null, null, null,
      164.81, null, 196.0, null,
    ],
  },
  arcade: {
    melType: 'triangle',
    melody: [
      523.25, 659.25, 783.99, 1046.5,
      987.77, 783.99, 659.25, null,
      587.33, 698.46, 880.0, 1174.66,
      1046.5, 880.0, 783.99, null,
      523.25, 783.99, 1046.5, 1318.51,
      1174.66, 1046.5, 880.0, 783.99,
      698.46, 659.25, 587.33, 659.25,
      523.25, null, 392.0, null,
    ],
    bass: [
      130.81, null, 196.0, null,
      146.83, null, 220.0, null,
      174.61, null, 130.81, null,
      196.0, null, 130.81, null,
    ],
  },
  volcanic: {
    melType: 'triangle',
    melody: [
      440.0, null, 523.25, 659.25,
      622.25, null, 523.25, 440.0,
      392.0, null, 493.88, 587.33,
      523.25, 493.88, 440.0, null,
      440.0, null, 659.25, 783.99,
      698.46, null, 659.25, 587.33,
      523.25, null, 493.88, 523.25,
      440.0, null, 329.63, null,
    ],
    bass: [
      110.0, null, 110.0, null,
      98.0, null, 98.0, null,
      116.54, null, 116.54, null,
      110.0, null, 130.81, null,
    ],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private voiceLanguage: VoiceLanguage = 'en';
  private bgmMood: BgmMood = 'adventure';
  private bgmThemeStyle: ThemeStyle = 'savanna';
  private bgmGain: GainNode | null = null;
  private bgmInterval: number | null = null;
  private bgmUnlocked = false;
  private bgmStep = 0;
  private bgmNextTime = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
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

  public setVoiceLanguage(lang: VoiceLanguage) {
    this.voiceLanguage = lang;
  }

  public getVoiceLanguage(): VoiceLanguage {
    return this.voiceLanguage;
  }

  public setBgmTheme(style: ThemeStyle) {
    this.bgmThemeStyle = style;
  }

  public setBgmMood(mood: BgmMood) {
    if (this.bgmMood === mood) return;
    this.bgmMood = mood;
    if (this.bgmInterval !== null && !this.muted && this.bgmUnlocked) {
      this.stopBgm();
      this.startBgm();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speech cancellation errors
        }
      }
    } else if (this.bgmUnlocked) {
      this.startBgm();
    }
  }

  public speakCallout(enText: string, hiText?: string) {
    if (this.muted || typeof window === 'undefined') return;
    const text = this.voiceLanguage === 'hi' && hiText ? hiText : enText;
    try {
      const synth = window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = this.voiceLanguage === 'hi' ? 'hi-IN' : 'en-US';
      const voices = synth.getVoices?.() ?? [];
      if (voices.length > 0) {
        const targetPrefix = this.voiceLanguage === 'hi' ? 'hi' : 'en';
        const matched = voices.find((v) =>
          v.lang.toLowerCase().startsWith(targetPrefix)
        );
        if (matched) utter.voice = matched;
      }
      utter.rate = this.voiceLanguage === 'hi' ? 1.0 : 1.04;
      utter.pitch = 1.05;
      utter.volume = 0.9;
      synth.speak(utter);
    } catch {
      // Safe fallback to Web Audio SFX if speech synthesis is unsupported
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock() {
    this.bgmUnlocked = true;
    const ctx = this.ensureContext();
    if (ctx && !this.muted) {
      this.startBgm();
    }
  }

  private scheduleBgmStep(ctx: AudioContext, dest: GainNode, time: number, step: number) {
    if (this.bgmMood === 'suspense') {
      // High-stakes 85+ Final Stretch suspense heartbeat + urgent minor stabs
      const suspenseMel: Array<number | null> = [
        440.0, 523.25, 622.25, 523.25,
        440.0, 622.25, 659.25, 622.25,
        392.0, 493.88, 587.33, 493.88,
        415.3, 523.25, 659.25, 698.46,
      ];
      const heartbeat: Array<number | null> = [
        104.0, 88.0, null, null,
        110.0, 92.0, null, null,
        98.0, 82.0, null, null,
        116.54, 98.0, null, null,
      ];

      const melFreq = suspenseMel[step % suspenseMel.length];
      if (melFreq) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(melFreq, time);
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.34, time + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.125);
        osc.connect(g);
        g.connect(dest);
        osc.start(time);
        osc.stop(time + 0.14);
      }

      const bassFreq = heartbeat[step % heartbeat.length];
      if (bassFreq) {
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bassFreq, time);
        bOsc.frequency.exponentialRampToValueAtTime(bassFreq * 0.55, time + 0.11);
        bGain.gain.setValueAtTime(0.001, time);
        bGain.gain.linearRampToValueAtTime(0.46, time + 0.01);
        bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
        bOsc.connect(bGain);
        bGain.connect(dest);
        bOsc.start(time);
        bOsc.stop(time + 0.15);
      }
      return;
    }

    if (this.bgmMood === 'boss') {
      // Dramatic Boss Battle Rhythm: driving Phrygian brass/saw lead + timpani battle pulse
      const bossMel: Array<number | null> = [
        329.63, null, 349.23, 392.0,
        440.0, null, 392.0, 349.23,
        329.63, 329.63, 493.88, null,
        440.0, 392.0, 349.23, null,
        329.63, null, 392.0, 493.88,
        523.25, null, 493.88, 440.0,
        392.0, null, 349.23, 329.63,
        293.66, null, 329.63, null,
      ];
      const bossBass: Array<number | null> = [
        82.41, null, 82.41, 98.0,
        110.0, null, 82.41, null,
        87.31, null, 87.31, 98.0,
        110.0, null, 98.0, null,
      ];

      const melFreq = bossMel[step % bossMel.length];
      if (melFreq) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1450, time);
        osc.frequency.setValueAtTime(melFreq, time);
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.24, time + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.17);
        osc.connect(filter);
        filter.connect(g);
        g.connect(dest);
        osc.start(time);
        osc.stop(time + 0.19);
      }

      const bassFreq = bossBass[step % bossBass.length];
      if (bassFreq) {
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(bassFreq * 1.15, time);
        bOsc.frequency.exponentialRampToValueAtTime(bassFreq * 0.85, time + 0.15);
        bGain.gain.setValueAtTime(0.001, time);
        bGain.gain.linearRampToValueAtTime(0.42, time + 0.01);
        bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
        bOsc.connect(bGain);
        bGain.connect(dest);
        bOsc.start(time);
        bOsc.stop(time + 0.21);
      }
      return;
    }

    // Normal Play: Light, catchy adventure groove tailored to the level theme
    const groove = THEME_GROOVES[this.bgmThemeStyle] ?? THEME_GROOVES.savanna;
    const melFreq = groove.melody[step % groove.melody.length];
    if (melFreq) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = groove.melType;
      osc.frequency.setValueAtTime(melFreq, time);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.32, time + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.23);
      osc.connect(g);
      g.connect(dest);
      osc.start(time);
      osc.stop(time + 0.25);
    }

    const bassFreq = groove.bass[step % groove.bass.length];
    if (bassFreq) {
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'triangle';
      bOsc.frequency.setValueAtTime(bassFreq, time);
      bGain.gain.setValueAtTime(0.001, time);
      bGain.gain.linearRampToValueAtTime(0.36, time + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.38);
      bOsc.connect(bGain);
      bGain.connect(dest);
      bOsc.start(time);
      bOsc.stop(time + 0.42);
    }
  }

  public startBgm() {
    if (this.muted || typeof window === 'undefined') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const targetGain =
      this.bgmMood === 'suspense' ? 0.05 : this.bgmMood === 'boss' ? 0.044 : 0.036;
    if (!this.bgmGain) {
      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.setValueAtTime(targetGain, ctx.currentTime);
      this.bgmGain.connect(ctx.destination);
    } else {
      this.bgmGain.gain.cancelScheduledValues(ctx.currentTime);
      this.bgmGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.08);
    }

    if (this.bgmInterval !== null) return;
    this.bgmNextTime = ctx.currentTime + 0.06;

    const stepDuration =
      this.bgmMood === 'suspense' ? 0.135 : this.bgmMood === 'boss' ? 0.165 : 0.21;
    this.bgmInterval = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.bgmGain) return;
      if (this.ctx.state === 'suspended') return;
      while (this.bgmNextTime < this.ctx.currentTime + 0.28) {
        this.scheduleBgmStep(this.ctx, this.bgmGain, this.bgmNextTime, this.bgmStep);
        this.bgmNextTime += stepDuration;
        this.bgmStep = (this.bgmStep + 1) % 32;
      }
    }, 85);
  }

  public stopBgm() {
    if (this.bgmInterval !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    if (this.ctx && this.bgmGain) {
      try {
        this.bgmGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.bgmGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
      } catch {
        // Ignore gain ramp errors
      }
    }
  }

  public playDiceTick(step = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 290 + ((step * 67) % 240);
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.04);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playBonusSix() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playTripleSixCrash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [320, 220, 140].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.48, t + 0.18);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playHop(hopIndex = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = 390 + Math.min(hopIndex, 10) * 32;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.065);

    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playBoost() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playLadderRung(rungIndex = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scale = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77, 1174.66];
    const freq = scale[Math.max(0, Math.min(scale.length - 1, rungIndex))];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.06, now + 0.12);
    gain.gain.setValueAtTime(0.115, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playLadderClimb() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playSnakeBite() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp filtered noise hiss
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.42);
    const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.22));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.Q.setValueAtTime(2.6, now);
    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.18, now);
    hissGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    noise.connect(filter);
    filter.connect(hissGain);
    hissGain.connect(ctx.destination);
    noise.start(now);

    // Double fang bite snap + descending slide
    [0.14, 0.24].forEach((offset) => {
      const biteOsc = ctx.createOscillator();
      const biteGain = ctx.createGain();
      biteOsc.type = 'sawtooth';
      const t = now + offset;
      biteOsc.frequency.setValueAtTime(280, t);
      biteOsc.frequency.exponentialRampToValueAtTime(92, t + 0.11);
      biteGain.gain.setValueAtTime(0.12, t);
      biteGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      biteOsc.connect(biteGain);
      biteGain.connect(ctx.destination);
      biteOsc.start(t);
      biteOsc.stop(t + 0.14);
    });

    const slideOsc = ctx.createOscillator();
    const slideGain = ctx.createGain();
    slideOsc.type = 'triangle';
    slideOsc.frequency.setValueAtTime(620, now + 0.35);
    slideOsc.frequency.exponentialRampToValueAtTime(140, now + 1.15);
    slideGain.gain.setValueAtTime(0.11, now + 0.35);
    slideGain.gain.exponentialRampToValueAtTime(0.001, now + 1.18);
    slideOsc.connect(slideGain);
    slideGain.connect(ctx.destination);
    slideOsc.start(now + 0.35);
    slideOsc.stop(now + 1.2);
  }

  public playSnakeSlide() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.55);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playLionRoar() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep multi-layered lion roar + breathy formant noise
    [
      { startFreq: 148, endFreq: 48, delay: 0, dur: 1.05, gainVal: 0.15, type: 'sawtooth' as OscillatorType },
      { startFreq: 96, endFreq: 36, delay: 0.08, dur: 1.15, gainVal: 0.16, type: 'sawtooth' as OscillatorType },
      { startFreq: 64, endFreq: 28, delay: 0.04, dur: 1.25, gainVal: 0.17, type: 'triangle' as OscillatorType },
    ].forEach((layer) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = layer.type;
      const t = now + layer.delay;
      osc.frequency.setValueAtTime(layer.startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(layer.endFreq, t + layer.dur);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(layer.gainVal, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + layer.dur + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + layer.dur + 0.08);
    });

    // Breathy roar texture (bandpass noise sweep)
    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * 1.1);
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(175, now + 1.05);
    filter.Q.setValueAtTime(2.1, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.08);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playLionBiteImpact() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Heavy jaw-snap crunch + low sub impact
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.38);

    const crunch = ctx.createOscillator();
    const cGain = ctx.createGain();
    crunch.type = 'sawtooth';
    crunch.frequency.setValueAtTime(360, now);
    crunch.frequency.exponentialRampToValueAtTime(62, now + 0.16);
    cGain.gain.setValueAtTime(0.16, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    crunch.connect(cGain);
    cGain.connect(ctx.destination);
    crunch.start(now);
    crunch.stop(now + 0.2);

    // Secondary low growl after bite
    const tail = ctx.createOscillator();
    const tGain = ctx.createGain();
    tail.type = 'sawtooth';
    tail.frequency.setValueAtTime(92, now + 0.16);
    tail.frequency.exponentialRampToValueAtTime(42, now + 0.72);
    tGain.gain.setValueAtTime(0.1, now + 0.16);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.74);
    tail.connect(tGain);
    tGain.connect(ctx.destination);
    tail.start(now + 0.16);
    tail.stop(now + 0.76);
  }

  public playMudSlow() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep viscous mud plunge & suction squelch (low-pass filtered, no dry dirt scatter)
    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin(Math.min(1, i / (len * 0.3)) * Math.PI * 0.5) * Math.exp(-i / (sampleRate * 0.18));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const plunge = ctx.createBufferSource();
    plunge.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(95, now + 0.5);
    filter.Q.setValueAtTime(4.2, now);
    const plungeGain = ctx.createGain();
    plungeGain.gain.setValueAtTime(0.26, now);
    plungeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    plunge.connect(filter);
    filter.connect(plungeGain);
    plungeGain.connect(ctx.destination);
    plunge.start(now);

    // Deep submerging suction glugs
    [
      { start: 195, end: 58, delay: 0.02, dur: 0.34 },
      { start: 150, end: 48, delay: 0.28, dur: 0.32 },
      { start: 120, end: 42, delay: 0.56, dur: 0.36 },
    ].forEach((b) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + b.delay;
      osc.frequency.setValueAtTime(b.start, t);
      osc.frequency.exponentialRampToValueAtTime(b.end, t + b.dur);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + b.dur + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + b.dur + 0.05);
    });
  }

  public playMudEmerge() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Bubble pop + bright emerge chime
    [
      { start: 85, end: 245, delay: 0, dur: 0.24 },
      { start: 135, end: 340, delay: 0.14, dur: 0.22 },
    ].forEach((g) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + g.delay;
      osc.frequency.setValueAtTime(g.start, t);
      osc.frequency.exponentialRampToValueAtTime(g.end, t + g.dur);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + g.dur + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + g.dur + 0.05);
    });
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.2 + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.095, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playPortalJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warp whoosh sweep (bandpass noise)
    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(1900, now + 0.35);
    filter.Q.setValueAtTime(2.6, now);
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.16, now);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    whoosh.connect(filter);
    filter.connect(wGain);
    wGain.connect(ctx.destination);
    whoosh.start(now);

    [523.25, 783.99, 1046.5, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.24, t + 0.16);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playPortalEmerge() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1318.51, 1046.5, 1567.98, 2093.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playTrap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.28);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public playShieldBlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      gain.gain.setValueAtTime(0.12, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.24);
    });
  }

  public playStar() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [783.99, 987.77, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playPowerUp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.12);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playLuckySurge() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 830.61, 987.77, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playFreeze() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1174.66, 987.77, 1479.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  public playDefeat() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playJumanjiDrum() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.14, 0.26].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(i === 2 ? 150 : 125, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.12);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playBossIntro() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [110, 110, 164.81, 220].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i < 2 ? 'triangle' : 'sawtooth';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      if (i < 2) {
        osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
      }
      gain.gain.setValueAtTime(i < 2 ? 0.18 : 0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  public playCoinFanfare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51, 1567.98, 1975.53].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playCoinShower() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [1318.51, 1567.98, 1760.0, 2093.0, 2349.32, 2637.02];
    for (let i = 0; i < 12; i++) {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      overtone.type = 'sine';
      const t = now + i * 0.11;
      const f = notes[i % notes.length];
      osc.frequency.setValueAtTime(f, t);
      overtone.frequency.setValueAtTime(f * 1.5, t);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      overtone.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.2);
      overtone.stop(t + 0.2);
    }
  }

  public playBossTwist() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep boss gong + menacing brass sting
    [82.41, 123.47, 164.81, 233.08].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sawtooth';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      if (i === 0) osc.frequency.exponentialRampToValueAtTime(48, t + 0.75);
      gain.gain.setValueAtTime(i === 0 ? 0.2 : 0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.76);
    });
  }

  public playWindStampede() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [130, 165, 420].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i < 2 ? 'triangle' : 'sine';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(i < 2 ? 68 : 780, t + 0.22);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playFinalStretch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 987.77].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.125, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playCuriositySpark() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [783.99, 1046.5, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.105, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playRivalTrapped() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Playful comical downward slide + victory bounce
    const slide = ctx.createOscillator();
    const sGain = ctx.createGain();
    slide.type = 'triangle';
    slide.frequency.setValueAtTime(740, now);
    slide.frequency.exponentialRampToValueAtTime(210, now + 0.28);
    sGain.gain.setValueAtTime(0.12, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    slide.connect(sGain);
    sGain.connect(ctx.destination);
    slide.start(now);
    slide.stop(now + 0.32);

    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + 0.24 + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playDangerPulse() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Double heartbeat thump for 85-99 high-tension rolls
    [0, 0.16].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + offset;
      osc.frequency.setValueAtTime(idx === 0 ? 105 : 88, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playVictoryCheer() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm crowd cheer swell (bandpass filtered noise)
    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * 2.1);
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const cheerNoise = ctx.createBufferSource();
    cheerNoise.buffer = buffer;
    const cheerFilter = ctx.createBiquadFilter();
    cheerFilter.type = 'bandpass';
    cheerFilter.frequency.setValueAtTime(520, now);
    cheerFilter.frequency.linearRampToValueAtTime(980, now + 0.9);
    cheerFilter.frequency.linearRampToValueAtTime(640, now + 2.0);
    cheerFilter.Q.setValueAtTime(1.5, now);
    const cheerGain = ctx.createGain();
    cheerGain.gain.setValueAtTime(0.09, now);
    cheerGain.gain.exponentialRampToValueAtTime(0.001, now + 2.05);
    cheerNoise.connect(cheerFilter);
    cheerFilter.connect(cheerGain);
    cheerGain.connect(ctx.destination);
    cheerNoise.start(now);

    // Rising celebratory "woohoo" synth glide
    [0, 0.28].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(idx === 0 ? 440 : 523.25, t);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 783.99 : 1046.5, t + 0.22);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });

    // Triumphant brass fanfare
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    fanfare.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.45 + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });

    // Crisp metallic falling coin clinks over ~4.2 seconds
    const coinNotes = [1760.0, 2093.0, 2349.32, 2637.02, 2793.83, 3135.96];
    for (let c = 0; c < 18; c++) {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      overtone.type = 'sine';
      const t = now + 0.85 + c * 0.2;
      const base = coinNotes[c % coinNotes.length];
      osc.frequency.setValueAtTime(base, t);
      overtone.frequency.setValueAtTime(base * 1.5, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      overtone.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.18);
      overtone.stop(t + 0.18);
    }
  }
}

export const soundEngine = new SoundEngine();
