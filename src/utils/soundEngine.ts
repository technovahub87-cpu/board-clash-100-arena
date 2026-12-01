export type MusicMood = 'jungle' | 'sea' | 'boss' | 'suspense';
export type VoiceLanguage = 'hi' | 'en';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentMood: MusicMood = 'jungle';
  private themeBaseMood: 'jungle' | 'sea' = 'jungle';
  private currentLevel = 1;
  private currentSceneryStyle = 'savanna';
  private voiceLanguage: VoiceLanguage = 'hi';
  private voiceEnabled = true;
  private voiceQueue: Array<{ text: string; lang: 'hi' | 'en' }> = [];
  private isSpeaking = false;
  private voiceSafetyTimer: number | null = null;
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
    if (this.ctx && !this.bgmGain) {
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.64;
      this.bgmGain.connect(this.ctx.destination);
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

  public isMuted(): boolean {
    return this.muted;
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = Boolean(enabled);
    if (!this.voiceEnabled) {
      this.clearVoiceQueue();
    }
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

  private clearVoiceQueue() {
    this.voiceQueue = [];
    this.isSpeaking = false;
    if (this.voiceSafetyTimer !== null) {
      window.clearTimeout(this.voiceSafetyTimer);
      this.voiceSafetyTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }

  private pickNaturalVoice(
    voices: SpeechSynthesisVoice[],
    resolved: 'hi' | 'en'
  ): SpeechSynthesisVoice | undefined {
    const langMatches = voices.filter((v) =>
      resolved === 'en'
        ? v.lang.toLowerCase().startsWith('en')
        : v.lang.toLowerCase().startsWith('hi')
    );
    const pool = langMatches.length > 0 ? langMatches : voices;
    let best: SpeechSynthesisVoice | undefined;
    let bestScore = -999;

    for (const v of pool) {
      const name = v.name.toLowerCase();
      const lang = v.lang.toLowerCase();
      let score = 0;

      if (resolved === 'hi') {
        if (lang === 'hi-in') score += 90;
        else if (lang.startsWith('hi')) score += 60;
        if (/swara|lekha|kalpana|heera|neerja|aditi|kavya|google.*हिन्दी|hindi|natural|female/i.test(name)) {
          score += 55;
        }
      } else {
        if (lang === 'en-in') score += 60;
        else if (lang === 'en-us' || lang === 'en-gb') score += 50;
        if (
          /raveena|neerja|aria|jenny|sonia|samantha|karen|tessa|hazel|zira|ava|allison|google us english|google uk english female|natural|female/i.test(
            name
          )
        ) {
          score += 55;
        }
      }

      if (v.localService) score += 10;

      if (score > bestScore) {
        bestScore = score;
        best = v;
      }
    }
    return best;
  }

  private drainVoiceQueue() {
    if (
      this.isSpeaking ||
      !this.voiceEnabled ||
      this.muted ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }

    const next = this.voiceQueue.shift();
    if (!next) return;

    this.isSpeaking = true;
    try {
      const utter = new SpeechSynthesisUtterance(next.text);
      utter.lang = next.lang === 'en' ? 'en-IN' : 'hi-IN';
      // Gentle, natural, friendly voice timbre without distortion
      utter.rate = next.lang === 'en' ? 0.98 : 0.97;
      utter.pitch = next.lang === 'en' ? 1.1 : 1.08;
      utter.volume = 0.96;

      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const matched = this.pickNaturalVoice(voices, next.lang);
        if (matched) utter.voice = matched;
      }

      const advance = () => {
        if (this.voiceSafetyTimer !== null) {
          window.clearTimeout(this.voiceSafetyTimer);
          this.voiceSafetyTimer = null;
        }
        this.isSpeaking = false;
        this.drainVoiceQueue();
      };

      utter.onend = advance;
      utter.onerror = advance;
      this.voiceSafetyTimer = window.setTimeout(advance, 5200);

      window.speechSynthesis.speak(utter);
    } catch {
      this.isSpeaking = false;
      this.drainVoiceQueue();
    }
  }

  public speak(text: string, lang?: VoiceLanguage | string) {
    const clean = String(text || '').trim();
    if (
      !clean ||
      !this.voiceEnabled ||
      this.muted ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }

    const resolved: 'hi' | 'en' = lang
      ? String(lang).toLowerCase().startsWith('en')
        ? 'en'
        : 'hi'
      : this.voiceLanguage;

    // Avoid duplicating exact same back-to-back callout
    const tail = this.voiceQueue[this.voiceQueue.length - 1];
    if (tail && tail.text === clean && tail.lang === resolved) {
      return;
    }

    // Keep queue compact so audio stays timely and never drops mid-word
    if (this.voiceQueue.length >= 2) {
      this.voiceQueue.shift();
    }
    this.voiceQueue.push({ text: clean, lang: resolved });
    this.drainVoiceQueue();
  }

  public speakCallout(enText: string, hiTextOrLang?: string) {
    if (!enText) return;
    if (hiTextOrLang === 'en' || hiTextOrLang === 'hi') {
      this.speak(enText, hiTextOrLang);
      return;
    }
    if (this.voiceLanguage === 'hi') {
      if (hiTextOrLang && hiTextOrLang.trim()) {
        this.speak(hiTextOrLang, 'hi');
      }
      return;
    }
    this.speak(enText, 'en');
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (mute) {
      this.stopBgm();
      this.clearVoiceQueue();
    } else {
      this.startBgm(this.currentMood);
    }
  }

  private normalizeMood(input?: string): MusicMood {
    const key = String(input || '').toLowerCase();
    if (key.includes('suspense') || key.includes('danger') || key.includes('tension')) {
      return 'suspense';
    }
    if (
      key.includes('boss') ||
      key.includes('volcan') ||
      key.includes('dark') ||
      key.includes('shadow')
    ) {
      return 'boss';
    }
    if (
      key.includes('sea') ||
      key.includes('ocean') ||
      key.includes('crystal') ||
      key.includes('water')
    ) {
      return 'sea';
    }
    if (key.includes('adventure') || key.includes('normal')) {
      return this.themeBaseMood;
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
    const key = String(themeName || '').toLowerCase();
    this.currentSceneryStyle = key || 'savanna';
    this.themeBaseMood =
      key.includes('sea') ||
      key.includes('ocean') ||
      key.includes('crystal') ||
      key.includes('water')
        ? 'sea'
        : 'jungle';
    this.setMusicMood(themeName || this.themeBaseMood);
  }

  public setLevelAudio(level: number, sceneryStyle?: string) {
    this.currentLevel = Math.max(1, level);
    if (sceneryStyle) {
      this.currentSceneryStyle = sceneryStyle.toLowerCase();
      this.themeBaseMood =
        this.currentSceneryStyle.includes('crystal') ||
        this.currentSceneryStyle.includes('sea')
          ? 'sea'
          : 'jungle';
    }
    const targetMood: MusicMood =
      this.currentLevel % 20 === 0 ? 'boss' : this.themeBaseMood;
    this.currentMood = targetMood;
    if (!this.muted) {
      this.startBgm(targetMood);
    }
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

  public playLionBiteImpact() {
    this.playTone(155, 0.2, 'sawtooth', 0.16, 48, 0);
    this.playTone(95, 0.26, 'sine', 0.18, 38, 0.02);
    this.playNoiseBurst(0.22, 920, 1.5, 0.16, 0.03);
  }

  public playBossIntro() {
    this.setMusicMood('boss');
    this.playTone(110, 0.38, 'sine', 0.14, 73.42, 0);
    this.playTone(146.83, 0.35, 'triangle', 0.11, 98, 0.16);
    this.playNoiseBurst(0.55, 320, 1.3, 0.14, 0.08);
  }

  public playBossTwist() {
    this.playTone(98, 0.45, 'sawtooth', 0.11, 65.41, 0);
    this.playTone(196, 0.35, 'triangle', 0.11, 146.83, 0.1);
    this.playNoiseBurst(0.38, 460, 1.2, 0.13, 0.06);
  }

  public playJumanjiDrum() {
    this.playTone(128, 0.16, 'sine', 0.14, 78, 0);
    this.playTone(112, 0.14, 'sine', 0.12, 72, 0.18);
    this.playTone(146, 0.22, 'sine', 0.15, 82, 0.34);
    this.playNoiseBurst(0.1, 620, 1.6, 0.08, 0.34);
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

  public playPowerUp() {
    this.playTone(440, 0.14, 'sine', 0.1, 660, 0);
    this.playTone(659.25, 0.2, 'triangle', 0.09, 880, 0.08);
  }

  public playLuckySurge() {
    const notes = [392, 523.25, 659.25, 987.77];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.16, 'sine', 0.1, n * 1.05, idx * 0.065);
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

  public playLadderRung(rungIndex = 0) {
    const pentatonic = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
    const freq = pentatonic[rungIndex % pentatonic.length];
    this.playTone(freq, 0.09, 'triangle', 0.09, freq * 1.06);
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

  public playTrap() {
    this.playTone(320, 0.18, 'triangle', 0.11, 140, 0);
    this.playTone(210, 0.24, 'sawtooth', 0.08, 95, 0.08);
  }

  public playMud() {
    this.playMudSink();
  }

  public playMudSlow() {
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

  public playPortalJump() {
    this.playPortalWarp();
    this.playNoiseBurst(0.32, 1100, 1.6, 0.09, 0.02);
  }

  public playPortalEmerge() {
    this.playTone(760, 0.24, 'sine', 0.1, 420, 0);
    this.playTone(523.25, 0.22, 'triangle', 0.09, 783.99, 0.12);
  }

  public playPortalWarp() {
    this.playTone(240, 0.42, 'sine', 0.11, 840, 0);
    this.playTone(360, 0.42, 'sine', 0.08, 1080, 0.05);
  }

  public playWindStampede(isForward = true) {
    this.playNoiseBurst(0.45, isForward ? 950 : 480, 1.1, 0.13, 0);
    this.playTone(isForward ? 280 : 440, 0.3, 'sine', 0.1, isForward ? 560 : 200, 0.04);
  }

  public playRivalTrapped() {
    this.playTone(520, 0.14, 'triangle', 0.09, 260, 0);
    this.playTone(660, 0.16, 'sine', 0.09, 880, 0.12);
  }

  public playCuriositySpark() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'sine', 0.09, n * 1.03, idx * 0.07);
    });
  }

  public playCoinFanfare() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.16, 'sine', 0.1, freq * 1.02, i * 0.065);
    });
  }

  public playCoinShower() {
    const shimmer = [783.99, 987.77, 1174.66, 1318.51, 1567.98, 1174.66, 1318.51, 1567.98];
    shimmer.forEach((freq, i) => {
      this.playTone(freq, 0.14, 'sine', 0.085, freq * 1.03, i * 0.07);
    });
  }

  public playChestReward() {
    this.playTone(290, 0.1, 'triangle', 0.11, 520, 0);
    this.playCoinFanfare();
    this.playTone(1318.51, 0.22, 'sine', 0.09, 1567.98, 0.28);
  }

  public playMissionComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.16, 'triangle', 0.095, freq * 1.03, i * 0.075);
    });
  }

  public playMissionClaim() {
    this.playCoinFanfare();
    const sparkle = [1046.5, 1318.51, 1567.98];
    sparkle.forEach((freq, i) => {
      this.playTone(freq, 0.2, 'sine', 0.1, freq * 1.02, 0.18 + i * 0.075);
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

  public playDangerPulse() {
    this.playTone(96, 0.11, 'sine', 0.12, 72, 0);
    this.playTone(112, 0.12, 'sine', 0.1, 80, 0.14);
  }

  public playFinalStretch() {
    this.playDangerPulse();
    this.playTone(440, 0.2, 'triangle', 0.1, 587.33, 0.18);
  }

  public playVictory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      this.playTone(f, 0.26, 'sine', 0.12, undefined, idx * 0.14);
    });
  }

  public playVictoryCheer() {
    this.playVictory();
    this.playNoiseBurst(0.85, 1300, 0.9, 0.08, 0.15);
    window.setTimeout(() => {
      if (!this.muted) this.playCoinShower();
    }, 350);
  }

  public playDefeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.28, 'triangle', 0.1, f * 0.96, idx * 0.16);
    });
  }

  public playCartoonSlip() {
    // Classic comedy slide-whistle down + rubbery spring boing!
    this.playTone(980, 0.28, 'sine', 0.13, 220, 0);
    this.playTone(170, 0.22, 'triangle', 0.14, 410, 0.26);
    this.playTone(410, 0.18, 'sine', 0.11, 250, 0.42);
  }

  public playKangarooBoing() {
    // Double joyful cartoon spring jump!
    this.playTone(185, 0.24, 'triangle', 0.14, 620, 0);
    this.playTone(260, 0.26, 'sine', 0.13, 840, 0.18);
    this.playTone(784, 0.16, 'sine', 0.1, 1046.5, 0.36);
  }

  public playCuteGiggleChime() {
    // Cheerful bouncy kid-like toy xylophone sparkle
    const notes = [587.33, 739.99, 880, 1174.66, 987.77, 1318.51];
    notes.forEach((f, i) => {
      this.playTone(f, 0.13, 'sine', 0.11, f * 1.04, i * 0.065);
    });
  }

  public playConfettiPop() {
    this.playNoiseBurst(0.14, 2200, 1.4, 0.14, 0);
    const sparkle = [659.25, 783.99, 1046.5, 1318.51];
    sparkle.forEach((f, idx) => {
      this.playTone(f, 0.18, 'sine', 0.11, undefined, 0.05 + idx * 0.06);
    });
  }

  public playMiniGameIntro() {
    this.playJumanjiDrum();
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.18, 'triangle', 0.1, f * 1.03, 0.08 + idx * 0.085);
    });
  }

  public playMiniGameStart() {
    this.playTone(523.25, 0.12, 'sine', 0.11, 523.25, 0);
    this.playTone(659.25, 0.12, 'sine', 0.11, 659.25, 0.12);
    this.playTone(1046.5, 0.24, 'triangle', 0.13, 1174.66, 0.24);
  }

  public playMiniGameFail() {
    this.playTone(392.0, 0.18, 'triangle', 0.1, 311.13, 0);
    this.playTone(293.66, 0.26, 'sine', 0.1, 220.0, 0.14);
  }

  public playComboChime(comboLevel: number) {
    const base = 523.25 * Math.pow(1.06, Math.min(8, Math.max(0, comboLevel - 1)));
    this.playTone(base, 0.11, 'sine', 0.12, base * 1.12, 0);
    this.playTone(base * 1.25, 0.14, 'triangle', 0.11, base * 1.5, 0.055);
  }

  public playFeverRoll() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.14, 'triangle', 0.11, freq * 1.05, idx * 0.045);
    });
  }

  public playVaultCrack() {
    this.playNoiseBurst(0.08, 1600, 1.8, 0.12, 0);
    this.playTone(440, 0.09, 'square', 0.06, 660, 0);
    this.playTone(880, 0.16, 'sine', 0.12, 1174.66, 0.05);
    this.playTone(1318.51, 0.2, 'triangle', 0.11, 1567.98, 0.11);
  }

  public playTempleJump() {
    this.playTone(240, 0.14, 'triangle', 0.12, 560, 0);
    this.playTone(460, 0.12, 'sine', 0.09, 760, 0.05);
  }

  public playBoulderSmash() {
    this.playNoiseBurst(0.2, 420, 1.1, 0.16, 0);
    this.playTone(130, 0.22, 'sawtooth', 0.11, 48, 0);
  }

  public playPlinkoPeg(rowIndex = 0) {
    const scale = [587.33, 659.25, 783.99, 880, 987.77, 1174.66, 1318.51];
    const freq = scale[Math.abs(rowIndex) % scale.length];
    this.playTone(freq, 0.075, 'sine', 0.08, freq * 1.08, 0);
  }

  public playJackpotFireworks() {
    this.playNoiseBurst(0.16, 2600, 1.4, 0.14, 0);
    this.playNoiseBurst(0.18, 3200, 1.3, 0.13, 0.14);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.18, 'triangle', 0.11, f * 1.06, idx * 0.055);
    });
  }

  public playFruitSlice(combo = 1) {
    this.playNoiseBurst(0.065, 3400, 2.2, 0.1, 0);
    const pitch = 680 * Math.pow(1.08, Math.min(7, Math.max(0, combo - 1)));
    this.playTone(pitch, 0.09, 'sine', 0.11, pitch * 1.45, 0.02);
  }

  public playBombExplosion() {
    this.playNoiseBurst(0.28, 520, 0.9, 0.2, 0);
    this.playTone(150, 0.28, 'sawtooth', 0.12, 42, 0);
  }

  public playCannonFire() {
    this.playNoiseBurst(0.09, 900, 1.3, 0.13, 0);
    this.playTone(210, 0.11, 'triangle', 0.12, 75, 0);
  }

  public playVaultBlast() {
    this.playNoiseBurst(0.12, 1800, 1.6, 0.13, 0);
    this.playTone(659.25, 0.11, 'sine', 0.12, 987.77, 0.03);
    this.playTone(1046.5, 0.15, 'triangle', 0.11, 1396.91, 0.08);
  }

  public playRiddlePrompt() {
    const notes = [440, 554.37, 659.25, 783.99];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.14, 'sine', 0.09, f * 1.02, idx * 0.06);
    });
  }

  public playPuzzleTick() {
    this.playTone(720, 0.045, 'triangle', 0.06, 860, 0);
  }

  public playEventAdvance() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.15, 'triangle', 0.11, f * 1.04, idx * 0.055);
    });
  }

  public playEventSetback() {
    this.playTone(460, 0.22, 'triangle', 0.11, 195, 0);
    this.playTone(250, 0.24, 'sine', 0.1, 135, 0.12);
  }

  private playBgmDrum(kind: 'taiko' | 'bongo' | 'wood' | 'shaker', pitchMul = 1, vol = 0.06) {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;
    const now = ctx.currentTime;

    if (kind === 'shaker') {
      const dur = 0.045;
      const samples = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < samples; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.setValueAtTime(3400, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.45, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0003, now + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.bgmGain);
      src.start(now);
      src.stop(now + dur + 0.01);
      return;
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (kind === 'taiko') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(52 * pitchMul, now + 0.16);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol * 1.35, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.2);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (kind === 'bongo') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(135 * pitchMul, now + 0.09);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol * 0.85, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.13);
    } else {
      // Warm hollow bamboo marimba tap (never harsh high beep)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(380 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(300 * pitchMul, now + 0.055);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol * 0.34, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.075);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  }

  private playBgmVoice(
    freq: number,
    duration: number,
    timbre: 'flute' | 'marimba' | 'brass' | 'celeste' | 'bass',
    vol: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain || freq <= 0) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';

    if (timbre === 'flute') {
      osc.type = 'sine';
      filt.frequency.setValueAtTime(1400, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.92, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0005, now + duration * 1.08);
    } else if (timbre === 'marimba') {
      osc.type = 'sine';
      filt.frequency.setValueAtTime(1600, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.9, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0005, now + Math.min(duration, 0.28));
    } else if (timbre === 'brass') {
      // Warm mellow horn using filtered triangle instead of harsh sawtooth
      osc.type = 'triangle';
      filt.frequency.setValueAtTime(640, now);
      filt.frequency.exponentialRampToValueAtTime(980, now + 0.12);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.72, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0005, now + duration * 1.05);
    } else if (timbre === 'celeste') {
      osc.type = 'sine';
      filt.frequency.setValueAtTime(1850, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.78, now + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0005, now + duration * 1.2);
    } else {
      // Warm ambient bass pad
      osc.type = 'sine';
      filt.frequency.setValueAtTime(310, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 1.1, now + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0005, now + duration * 1.25);
    }

    osc.frequency.setValueAtTime(freq, now);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + duration + 0.08);
  }

  public startBgm(mood: MusicMood = this.currentMood) {
    this.currentMood = mood;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.muted) return;

    this.bgmStep = 0;

    // Select distinct Jumanji & Jungle Book style arrangement based on level, biome & mood
    const lv = Math.max(1, this.currentLevel);
    const cycle = Math.floor((lv - 1) / 6);
    const semiOffsets = [0, 2, -2, 4, -3, 1, 3, -1];
    const keyMul = Math.pow(2, semiOffsets[lv % semiOffsets.length] / 12);

    type TrackStyle = {
      tempoMs: number;
      leadTimbre: 'flute' | 'marimba' | 'brass' | 'celeste';
      subTimbre: 'flute' | 'marimba' | 'brass' | 'celeste';
      lead: number[];
      bass: number[];
      taikoSteps: number[];
      bongoSteps: number[];
      woodSteps: number[];
      vol: number;
    };

    const tracks: Record<string, TrackStyle> = {
      // 1. Jungle Book Sunny Canopy March (catchy flute + bongo/taiko groove)
      jungle_falls: {
        tempoMs: 210,
        leadTimbre: 'flute',
        subTimbre: 'marimba',
        lead: [329.63, 0, 392.0, 440.0, 0, 523.25, 440.0, 392.0, 329.63, 293.66, 329.63, 0, 392.0, 440.0, 523.25, 0],
        bass: [110, 0, 0, 0, 164.81, 0, 146.83, 0, 110, 0, 0, 0, 130.81, 0, 146.83, 0],
        taikoSteps: [0, 6, 8, 12],
        bongoSteps: [2, 4, 10, 14, 15],
        woodSteps: [3, 7, 11],
        vol: 0.036,
      },
      // 2. Savanna Pride Drums (deep tribal march + brass call)
      golden_savanna: {
        tempoMs: 220,
        leadTimbre: 'brass',
        subTimbre: 'marimba',
        lead: [261.63, 0, 329.63, 0, 392.0, 349.23, 329.63, 0, 293.66, 0, 329.63, 392.0, 440.0, 0, 392.0, 0],
        bass: [98.0, 0, 0, 98.0, 130.81, 0, 0, 0, 110.0, 0, 0, 110.0, 146.83, 0, 130.81, 0],
        taikoSteps: [0, 3, 8, 11, 14],
        bongoSteps: [2, 5, 6, 10, 13],
        woodSteps: [4, 12],
        vol: 0.035,
      },
      // 3. Jumanji Mystic Drum Riddle (hypnotic twin-tom + marimba mystery)
      twilight_temple: {
        tempoMs: 195,
        leadTimbre: 'marimba',
        subTimbre: 'flute',
        lead: [293.66, 349.23, 0, 440.0, 415.3, 0, 349.23, 329.63, 293.66, 0, 349.23, 440.0, 523.25, 440.0, 349.23, 0],
        bass: [73.42, 0, 0, 110.0, 0, 0, 87.31, 0, 73.42, 0, 110.0, 0, 98.0, 0, 82.41, 0],
        taikoSteps: [0, 4, 6, 8, 12],
        bongoSteps: [1, 3, 7, 10, 11, 14, 15],
        woodSteps: [2, 5, 9, 13],
        vol: 0.036,
      },
      // 4. Aztec Canyon Expedition
      aztec_canyon: {
        tempoMs: 205,
        leadTimbre: 'flute',
        subTimbre: 'brass',
        lead: [293.66, 0, 329.63, 349.23, 0, 440.0, 392.0, 0, 349.23, 329.63, 293.66, 0, 261.63, 293.66, 329.63, 0],
        bass: [110, 0, 0, 0, 146.83, 0, 0, 130.81, 98.0, 0, 0, 0, 130.81, 0, 146.83, 0],
        taikoSteps: [0, 8, 12],
        bongoSteps: [2, 4, 6, 10, 14],
        woodSteps: [1, 5, 9, 13],
        vol: 0.035,
      },
      // 5. Emerald Pirate Lagoon (breezy shanty marimba bounce)
      pirate_lagoon: {
        tempoMs: 195,
        leadTimbre: 'marimba',
        subTimbre: 'flute',
        lead: [329.63, 392.0, 493.88, 0, 440.0, 392.0, 329.63, 0, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 0],
        bass: [130.81, 0, 0, 196.0, 146.83, 0, 130.81, 0, 110.0, 0, 164.81, 0, 146.83, 0, 196.0, 0],
        taikoSteps: [0, 6, 8],
        bongoSteps: [2, 4, 10, 12, 14],
        woodSteps: [3, 7, 11, 15],
        vol: 0.036,
      },
      // 6. Crystal Glacier Aurora (sparkling celeste & deep arctic pulse)
      glacier_aurora: {
        tempoMs: 225,
        leadTimbre: 'celeste',
        subTimbre: 'flute',
        lead: [523.25, 0, 659.25, 587.33, 0, 493.88, 440.0, 0, 392.0, 440.0, 493.88, 0, 587.33, 523.25, 440.0, 0],
        bass: [110, 0, 0, 0, 130.81, 0, 0, 0, 98.0, 0, 0, 0, 146.83, 0, 130.81, 0],
        taikoSteps: [0, 8],
        bongoSteps: [4, 12],
        woodSteps: [2, 6, 10, 14],
        vol: 0.034,
      },
      // 7. Sky Sanctuary Temple (uplifting pentatonic koto/flute groove)
      sky_sanctuary: {
        tempoMs: 200,
        leadTimbre: 'celeste',
        subTimbre: 'marimba',
        lead: [392.0, 440.0, 523.25, 0, 587.33, 523.25, 440.0, 0, 392.0, 329.63, 392.0, 440.0, 523.25, 0, 587.33, 0],
        bass: [130.81, 0, 0, 164.81, 196.0, 0, 0, 0, 110.0, 0, 130.81, 0, 146.83, 0, 196.0, 0],
        taikoSteps: [0, 4, 8, 12],
        bongoSteps: [2, 6, 10, 14],
        woodSteps: [3, 7, 11, 15],
        vol: 0.035,
      },
      // 8. Volcanic Dragon Caldera
      volcanic_caldera: {
        tempoMs: 188,
        leadTimbre: 'brass',
        subTimbre: 'marimba',
        lead: [220.0, 0, 261.63, 246.94, 220.0, 0, 293.66, 261.63, 220.0, 196.0, 220.0, 0, 329.63, 293.66, 261.63, 0],
        bass: [73.42, 0, 73.42, 0, 82.41, 0, 87.31, 0, 73.42, 0, 98.0, 0, 82.41, 0, 65.41, 0],
        taikoSteps: [0, 2, 4, 8, 10, 12, 14],
        bongoSteps: [1, 3, 6, 9, 11, 15],
        woodSteps: [5, 13],
        vol: 0.034,
      },
      // Boss Battle Anthem (Every 20th level)
      boss: {
        tempoMs: 176,
        leadTimbre: 'brass',
        subTimbre: 'marimba',
        lead: [220, 0, 261.63, 293.66, 0, 329.63, 293.66, 261.63, 220, 0, 293.66, 349.23, 329.63, 293.66, 261.63, 246.94],
        bass: [73.42, 73.42, 0, 87.31, 82.41, 0, 98.0, 0, 73.42, 73.42, 0, 110.0, 98.0, 0, 82.41, 0],
        taikoSteps: [0, 2, 4, 6, 8, 10, 12, 14],
        bongoSteps: [1, 3, 5, 7, 9, 11, 13, 15],
        woodSteps: [3, 7, 11, 15],
        vol: 0.036,
      },
      // 85+ Danger / Suspense Chase
      suspense: {
        tempoMs: 162,
        leadTimbre: 'marimba',
        subTimbre: 'brass',
        lead: [293.66, 0, 311.13, 0, 349.23, 0, 311.13, 293.66, 261.63, 0, 293.66, 311.13, 349.23, 0, 392.0, 0],
        bass: [82.41, 0, 82.41, 0, 87.31, 0, 82.41, 0, 73.42, 0, 73.42, 0, 98.0, 0, 82.41, 0],
        taikoSteps: [0, 2, 8, 10],
        bongoSteps: [1, 3, 4, 6, 9, 11, 12, 14],
        woodSteps: [5, 7, 13, 15],
        vol: 0.034,
      },
    };

    let trackKey: string = mood;
    if (mood !== 'boss' && mood !== 'suspense') {
      const s = this.currentSceneryStyle;
      if (s === 'savanna') trackKey = cycle % 2 === 0 ? 'jungle_falls' : 'golden_savanna';
      else if (s === 'comic') trackKey = 'twilight_temple';
      else if (s === 'canyon') trackKey = 'aztec_canyon';
      else if (s === 'crystal') trackKey = cycle % 2 === 0 ? 'pirate_lagoon' : 'glacier_aurora';
      else if (s === 'arcade') trackKey = 'sky_sanctuary';
      else if (s === 'volcanic') trackKey = 'volcanic_caldera';
      else trackKey = mood === 'sea' ? 'pirate_lagoon' : 'jungle_falls';
    }

    const cfg = tracks[trackKey] ?? tracks.jungle_falls;
    const phraseShift = lv % 16; // Gives each level a unique starting phrase & drum accent
    const drumShift = lv % 4;
    const tempoAdjust = (lv % 5) * 4;

    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const step = this.bgmStep % 16;
      const leadIdx = (step + phraseShift) % cfg.lead.length;
      const bassIdx = step % cfg.bass.length;

      const leadFreq = cfg.lead[leadIdx] * keyMul;
      const bassFreq = cfg.bass[bassIdx] * keyMul;

      if (leadFreq > 0) {
        const useAlt = this.bgmStep >= 16 && (this.bgmStep % 32 >= 16);
        this.playBgmVoice(
          leadFreq * (useAlt && step % 4 === 0 ? 1.5 : 1),
          (cfg.tempoMs / 1000) * 1.45,
          useAlt ? cfg.subTimbre : cfg.leadTimbre,
          cfg.vol
        );
      }

      if (bassFreq > 0) {
        this.playBgmVoice(bassFreq, (cfg.tempoMs / 1000) * 1.6, 'bass', cfg.vol * 0.9);
      }

      if (cfg.taikoSteps.includes(step)) {
        this.playBgmDrum('taiko', keyMul, cfg.vol * 0.92);
      }
      if (cfg.bongoSteps.includes((step + drumShift) % 16)) {
        this.playBgmDrum('bongo', keyMul * (step % 2 === 0 ? 1 : 1.12), cfg.vol * 0.68);
      }
      if (cfg.woodSteps.includes(step) && step % 2 === 1) {
        this.playBgmDrum('wood', keyMul, cfg.vol * 0.55);
      }
      if (step % 4 === 2) {
        this.playBgmDrum('shaker', 1, cfg.vol * 0.34);
      }

      this.bgmStep++;
    }, cfg.tempoMs + 24 + tempoAdjust);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.bgmGain && this.ctx) {
      try {
        this.bgmGain.gain.setValueAtTime(0, this.ctx.currentTime);
        this.bgmGain.disconnect();
      } catch {}
      this.bgmGain = null;
    }
  }
}

export const soundEngine = new SoundEngine();
