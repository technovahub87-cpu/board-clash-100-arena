import { AudioSettings, VoiceStyleId } from '../types/game';

export type MusicMood = 'jungle' | 'sea' | 'boss' | 'suspense';
export type VoiceLanguage = 'hi' | 'en';
export type VoicePersona = 'cartoon' | 'host' | 'tease' | 'dramatic' | 'cheer';

function clampVolume(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterComp: DynamicsCompressorNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmMasterGain: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;
  private noiseCache: AudioBuffer | null = null;

  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private heartbeatTimer: number | null = null;
  private heartbeatFollowupTimer: number | null = null;
  private heartbeatBeatCount = 0;

  private currentMood: MusicMood = 'jungle';
  private themeBaseMood: 'jungle' | 'sea' = 'jungle';
  private currentLevel = 1;
  private currentSceneryStyle = 'savanna';

  private voiceLanguage: VoiceLanguage = 'hi';
  private voiceStyle: VoiceStyleId = 'chulbul_kid';
  private voiceEnabled = true;
  private voiceQueue: Array<{ text: string; lang: 'hi' | 'en'; persona: VoicePersona }> = [];
  private isSpeaking = false;
  private voiceSafetyTimer: number | null = null;
  private voiceIdleResolvers: Array<() => void> = [];
  private recentBanterHistory: string[] = [];
  private banterUseCounts = new Map<string, number>();
  private personaCycleIdx = 0;

  private musicVolume = 65;
  private voiceVolume = 90;
  private sfxVolume = 85;
  private paused = false;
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
    if (this.ctx && !this.masterComp) {
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      compressor.knee.setValueAtTime(16, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.16, this.ctx.currentTime);
      compressor.connect(this.ctx.destination);
      this.masterComp = compressor;
    }
    if (this.ctx && !this.sfxGain) {
      const sfx = this.ctx.createGain();
      sfx.gain.setValueAtTime(this.muted ? 0 : this.sfxVolume / 100, this.ctx.currentTime);
      sfx.connect(this.masterComp ?? this.ctx.destination);
      this.sfxGain = sfx;
    }
    if (this.ctx && !this.bgmDuckGain) {
      const duck = this.ctx.createGain();
      duck.gain.setValueAtTime(this.computeTargetBgmDuck(), this.ctx.currentTime);
      duck.connect(this.masterComp ?? this.ctx.destination);
      this.bgmDuckGain = duck;
    }
    if (this.ctx && !this.bgmMasterGain) {
      const bgm = this.ctx.createGain();
      bgm.gain.setValueAtTime(
        this.muted ? 0 : (this.musicVolume / 100) * 0.92,
        this.ctx.currentTime
      );
      bgm.connect(this.bgmDuckGain ?? this.masterComp ?? this.ctx.destination);
      this.bgmMasterGain = bgm;
    }
    return this.ctx;
  }

  private computeTargetBgmDuck(): number {
    if (this.currentMood === 'suspense') {
      // Smoothly pull upbeat BGM back into a tense low bed while 85+ heartbeat pulses
      return this.isSpeaking ? 0.08 : 0.14;
    }
    return this.isSpeaking ? 0.52 : 1.0;
  }

  private refreshBgmDuck(rampSec = 0.28) {
    if (!this.ctx || !this.bgmDuckGain) return;
    const now = this.ctx.currentTime;
    const target = this.computeTargetBgmDuck();
    try {
      this.bgmDuckGain.gain.cancelScheduledValues(now);
      this.bgmDuckGain.gain.setTargetAtTime(target, now, Math.max(0.03, rampSec * 0.35));
    } catch {}
  }

  private refreshMasterGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxGain) {
      const targetSfx = this.muted ? 0 : this.sfxVolume / 100;
      try {
        this.sfxGain.gain.cancelScheduledValues(now);
        this.sfxGain.gain.setTargetAtTime(targetSfx, now, 0.025);
      } catch {}
    }
    if (this.bgmMasterGain) {
      const targetBgm = this.muted ? 0 : (this.musicVolume / 100) * 0.92;
      try {
        this.bgmMasterGain.gain.cancelScheduledValues(now);
        this.bgmMasterGain.gain.setTargetAtTime(targetBgm, now, 0.03);
      } catch {}
    }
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

  public getAudioSettings(): AudioSettings {
    return {
      musicVolume: this.musicVolume,
      voiceVolume: this.voiceVolume,
      sfxVolume: this.sfxVolume,
    };
  }

  public setMusicVolume(volume: number) {
    this.musicVolume = clampVolume(volume, this.musicVolume);
    this.refreshMasterGains();
    if (this.musicVolume > 0 && !this.muted && !this.paused && this.bgmTimer === null) {
      this.startBgm(this.currentMood);
    }
  }

  public setVoiceVolume(volume: number) {
    this.voiceVolume = clampVolume(volume, this.voiceVolume);
    if (this.voiceVolume <= 0) {
      this.clearVoiceQueue();
    }
  }

  public setSfxVolume(volume: number) {
    this.sfxVolume = clampVolume(volume, this.sfxVolume);
    this.refreshMasterGains();
  }

  public applyAudioSettings(settings: Partial<AudioSettings>) {
    if (typeof settings.musicVolume === 'number') {
      this.musicVolume = clampVolume(settings.musicVolume, this.musicVolume);
    }
    if (typeof settings.voiceVolume === 'number') {
      this.voiceVolume = clampVolume(settings.voiceVolume, this.voiceVolume);
    }
    if (typeof settings.sfxVolume === 'number') {
      this.sfxVolume = clampVolume(settings.sfxVolume, this.sfxVolume);
    }
    this.refreshMasterGains();
    if (this.voiceVolume <= 0) {
      this.clearVoiceQueue();
    }
  }

  public setPaused(paused: boolean) {
    this.paused = Boolean(paused);
    if (this.paused) {
      this.stopBgm();
      this.stopHeartbeatLoop();
      this.clearVoiceQueue();
    } else if (!this.muted) {
      this.startBgm(this.currentMood);
      if (this.currentMood === 'suspense') {
        this.startHeartbeatLoop();
      }
    }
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

  public setVoiceStyle(style: VoiceStyleId) {
    this.voiceStyle = style;
  }

  public getVoiceStyle(): VoiceStyleId {
    return this.voiceStyle;
  }

  private resolveVoiceWaitersIfIdle() {
    if (!this.isSpeaking && this.voiceQueue.length === 0 && this.voiceIdleResolvers.length > 0) {
      const resolvers = this.voiceIdleResolvers.splice(0);
      resolvers.forEach((resolve) => resolve());
    }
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
    this.refreshBgmDuck(0.2);
    this.resolveVoiceWaitersIfIdle();
  }

  public stopSpeech() {
    this.clearVoiceQueue();
  }

  public waitForVoiceFinish(maxWaitMs = 5200): Promise<void> {
    if (
      this.muted ||
      !this.voiceEnabled ||
      this.voiceVolume <= 0 ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return Promise.resolve();
    }
    if (!this.isSpeaking && this.voiceQueue.length === 0) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(fallbackTimer);
        const idx = this.voiceIdleResolvers.indexOf(done);
        if (idx !== -1) this.voiceIdleResolvers.splice(idx, 1);
        resolve();
      };
      const fallbackTimer = window.setTimeout(done, Math.max(300, maxWaitMs));
      this.voiceIdleResolvers.push(done);
    });
  }

  private pickCharacterVoice(
    voices: SpeechSynthesisVoice[],
    resolved: 'hi' | 'en',
    style: VoiceStyleId
  ): SpeechSynthesisVoice | undefined {
    const langMatches = voices.filter((v) =>
      resolved === 'en'
        ? v.lang.toLowerCase().startsWith('en')
        : v.lang.toLowerCase().startsWith('hi')
    );
    const pool = langMatches.length > 0 ? langMatches : voices;
    if (pool.length === 0) return undefined;

    const scored = pool
      .map((v) => {
        const name = v.name.toLowerCase();
        const lang = v.lang.toLowerCase();
        let score = 0;

        if (/espeak|mbrola|festival|robot|compact|eloquence|sapi4/i.test(name)) {
          score -= 240;
        }
        if (/natural|online|neural|google/i.test(name)) {
          score += 78;
        }

        if (resolved === 'hi') {
          if (lang === 'hi-in') score += 95;
          else if (lang.startsWith('hi')) score += 60;
          if (/swara|lekha|kavya|neerja|kalpana|heera|aditi|madhur|hemant|google.*हिन्दी|hindi/i.test(name)) {
            score += 62;
          }
          if (style === 'chulbul_kid' && /swara|kavya|lekha|neerja|google.*हिन्दी/i.test(name)) {
            score += 28;
          } else if (style === 'masti_host' && /neerja|aditi|kalpana|swara|google.*हिन्दी/i.test(name)) {
            score += 24;
          } else if (style === 'natkhat_commentator' && /madhur|hemant|kalpana|swara|lekha/i.test(name)) {
            score += 24;
          }
        } else {
          if (lang === 'en-in') score += 74;
          else if (lang === 'en-us' || lang === 'en-gb') score += 58;
          if (/aria|jenny|raveena|neerja|sonia|samantha|karen|tessa|ava|allison|google|zira|guy|ryan/i.test(name)) {
            score += 62;
          }
          if (style === 'chulbul_kid' && /aria|jenny|raveena|samantha|ava|google us english/i.test(name)) {
            score += 28;
          } else if (style === 'masti_host' && /neerja|sonia|hazel|raveena|google uk/i.test(name)) {
            score += 24;
          } else if (style === 'natkhat_commentator' && /guy|ryan|karen|tessa|prabhat|aria/i.test(name)) {
            score += 24;
          }
        }

        if (!v.localService && /google|online|natural/i.test(name)) {
          score += 12;
        }
        return { v, score };
      })
      .sort((a, b) => b.score - a.score);

    return scored[0]?.v;
  }

  private getPersonaProsody(
    persona: VoicePersona,
    lang: 'hi' | 'en',
    cycleIdx: number,
    style: VoiceStyleId
  ): { rate: number; pitch: number } {
    const wave = ((cycleIdx % 3) - 1) * 0.015;

    let stylePitchOffset = 0.07;
    let styleRateOffset = 0.03;
    let minPitch = 1.04;
    let maxPitch = 1.26;
    let minRate = 0.99;
    let maxRate = 1.12;

    if (style === 'masti_host') {
      stylePitchOffset = 0.0;
      styleRateOffset = 0.0;
      minPitch = 0.96;
      maxPitch = 1.16;
      minRate = 0.95;
      maxRate = 1.09;
    } else if (style === 'natkhat_commentator') {
      stylePitchOffset = -0.02;
      styleRateOffset = 0.02;
      minPitch = 0.94;
      maxPitch = 1.18;
      minRate = 0.97;
      maxRate = 1.11;
    }

    let basePitch = (lang === 'en' ? 1.1 : 1.08) + stylePitchOffset;
    let baseRate = (lang === 'en' ? 1.04 : 1.01) + styleRateOffset;

    switch (persona) {
      case 'cartoon':
        basePitch += 0.07;
        baseRate += 0.03;
        break;
      case 'cheer':
        basePitch += 0.05;
        baseRate += 0.04;
        break;
      case 'tease':
        basePitch += 0.02;
        baseRate += 0.01;
        break;
      case 'dramatic':
        basePitch -= 0.08;
        baseRate -= 0.04;
        break;
      case 'host':
      default:
        break;
    }

    const pitch = Math.max(minPitch, Math.min(maxPitch, basePitch + wave));
    const rate = Math.max(minRate, Math.min(maxRate, baseRate + wave * 0.5));
    return { rate, pitch };
  }

  private drainVoiceQueue() {
    if (
      !this.voiceEnabled ||
      this.muted ||
      this.voiceVolume <= 0 ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      this.voiceQueue = [];
      this.isSpeaking = false;
      this.refreshBgmDuck(0.2);
      this.resolveVoiceWaitersIfIdle();
      return;
    }
    if (this.isSpeaking) {
      return;
    }

    const next = this.voiceQueue.shift();
    if (!next) {
      this.refreshBgmDuck(0.32);
      this.resolveVoiceWaitersIfIdle();
      return;
    }

    this.isSpeaking = true;
    this.refreshBgmDuck(0.18);

    try {
      const hadPendingOsSpeech =
        window.speechSynthesis.speaking || window.speechSynthesis.pending;
      if (hadPendingOsSpeech) {
        window.speechSynthesis.cancel();
      }

      const cycleIdx = this.personaCycleIdx++;
      const utter = new SpeechSynthesisUtterance(next.text);
      utter.lang = next.lang === 'en' ? 'en-IN' : 'hi-IN';

      const prosody = this.getPersonaProsody(
        next.persona,
        next.lang,
        cycleIdx,
        this.voiceStyle
      );
      utter.rate = prosody.rate;
      utter.pitch = prosody.pitch;
      utter.volume = Math.max(0, Math.min(1, this.voiceVolume / 100));

      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const matched = this.pickCharacterVoice(voices, next.lang, this.voiceStyle);
        if (matched) utter.voice = matched;
      }

      let advanced = false;
      const advance = () => {
        if (advanced) return;
        advanced = true;
        if (this.voiceSafetyTimer !== null) {
          window.clearTimeout(this.voiceSafetyTimer);
          this.voiceSafetyTimer = null;
        }
        this.isSpeaking = false;
        this.drainVoiceQueue();
      };

      utter.onend = advance;
      utter.onerror = advance;
      const estimatedMs = Math.max(2000, Math.min(5800, next.text.length * 70 + 1200));
      this.voiceSafetyTimer = window.setTimeout(advance, estimatedMs);

      const triggerSpeak = () => {
        if (advanced || !this.isSpeaking || this.muted || this.voiceVolume <= 0) return;
        window.speechSynthesis.speak(utter);
      };

      if (hadPendingOsSpeech) {
        window.setTimeout(triggerSpeak, 20);
      } else {
        triggerSpeak();
      }
    } catch {
      this.isSpeaking = false;
      this.refreshBgmDuck(0.25);
      this.drainVoiceQueue();
    }
  }

  public speak(
    text: string,
    lang?: VoiceLanguage | string,
    persona: VoicePersona = 'host'
  ) {
    const clean = String(text || '').trim();
    if (
      !clean ||
      !this.voiceEnabled ||
      this.muted ||
      this.voiceVolume <= 0 ||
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

    const tail = this.voiceQueue[this.voiceQueue.length - 1];
    if (tail && tail.text === clean && tail.lang === resolved) {
      return;
    }

    if (this.voiceQueue.length >= 2) {
      this.voiceQueue.shift();
    }
    const historyKey = `${resolved}:${clean}`;
    this.recentBanterHistory.push(historyKey);
    if (this.recentBanterHistory.length > 64) {
      this.recentBanterHistory.shift();
    }
    this.banterUseCounts.set(historyKey, (this.banterUseCounts.get(historyKey) ?? 0) + 1);

    this.voiceQueue.push({ text: clean, lang: resolved, persona });
    this.drainVoiceQueue();
  }

  public speakCallout(
    enText: string,
    hiTextOrLang?: string,
    persona: VoicePersona = 'host'
  ) {
    if (!enText) return;
    if (hiTextOrLang === 'en' || hiTextOrLang === 'hi') {
      this.speak(enText, hiTextOrLang, persona);
      return;
    }
    if (this.voiceLanguage === 'hi') {
      if (hiTextOrLang && hiTextOrLang.trim()) {
        this.speak(hiTextOrLang, 'hi', persona);
      }
      return;
    }
    this.speak(enText, 'en', persona);
  }

  public speakBanter(
    pool: Array<{ en: string; hi: string; persona?: VoicePersona }>
  ) {
    if (!pool || pool.length === 0) return;
    const lang = this.voiceLanguage;
    const recentSet = new Set(this.recentBanterHistory);
    const getKey = (item: { en: string; hi: string }) =>
      `${lang}:${lang === 'hi' ? item.hi : item.en}`;

    let filtered = pool.filter((item) => !recentSet.has(getKey(item)));
    if (filtered.length === 0) {
      const veryRecent = new Set(this.recentBanterHistory.slice(-10));
      filtered = pool.filter((item) => !veryRecent.has(getKey(item)));
    }
    if (filtered.length === 0) {
      const veryLast = this.recentBanterHistory[this.recentBanterHistory.length - 1];
      filtered = pool.filter((item) => getKey(item) !== veryLast);
    }

    const source = filtered.length > 0 ? filtered : pool;
    let minUses = Infinity;
    for (const item of source) {
      const uses = this.banterUseCounts.get(getKey(item)) ?? 0;
      if (uses < minUses) minUses = uses;
    }
    const leastUsed = source.filter(
      (item) => (this.banterUseCounts.get(getKey(item)) ?? 0) === minUses
    );
    const finalChoices = leastUsed.length > 0 ? leastUsed : source;
    const picked = finalChoices[Math.floor(Math.random() * finalChoices.length)];
    const personas: VoicePersona[] = ['cartoon', 'tease', 'host', 'cheer', 'dramatic'];
    const resolvedPersona =
      picked.persona ?? personas[this.personaCycleIdx % personas.length];

    this.speakCallout(picked.en, picked.hi, resolvedPersona);
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    this.refreshMasterGains();
    if (mute) {
      this.stopBgm();
      this.stopHeartbeatLoop();
      this.clearVoiceQueue();
    } else if (!this.paused) {
      this.startBgm(this.currentMood);
      if (this.currentMood === 'suspense') {
        this.startHeartbeatLoop();
      }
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
    const moodChanged = this.currentMood !== normalized;
    this.currentMood = normalized;

    if (normalized === 'suspense') {
      this.refreshBgmDuck(0.75);
      if (!this.muted && !this.paused) {
        if (this.bgmTimer === null) {
          this.startBgm('suspense');
        }
        this.startHeartbeatLoop();
      }
      return;
    }

    this.stopHeartbeatLoop();
    this.refreshBgmDuck(0.45);
    if (!this.muted && !this.paused && (moodChanged || this.bgmTimer === null)) {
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
    this.stopHeartbeatLoop();
    this.refreshBgmDuck(0.35);
    if (!this.muted && !this.paused) {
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
    if (this.sfxVolume <= 0) return;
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
    gain.gain.linearRampToValueAtTime(volume, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain ?? this.masterComp ?? ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseCache && this.noiseCache.sampleRate === ctx.sampleRate) {
      return this.noiseCache;
    }
    const sampleCount = Math.floor(ctx.sampleRate * 2.5);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseCache = buffer;
    return buffer;
  }

  public playNoiseBurst(
    duration: number,
    filterFreq = 900,
    q = 1.2,
    volume = 0.14,
    delaySec = 0
  ) {
    if (this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const noise = ctx.createBufferSource();
    if (duration <= 2.35) {
      const cached = this.getNoiseBuffer(ctx);
      noise.buffer = cached;
      const maxOffset = Math.max(0.02, cached.duration - duration - 0.05);
      const offset = Math.random() * maxOffset;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(q, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain ?? this.masterComp ?? ctx.destination);

      noise.start(now, offset, duration + 0.02);
      return;
    }

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain ?? this.masterComp ?? ctx.destination);

    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  public playLionRoar(delaySec = 0) {
    if (this.sfxVolume <= 0) return;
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
    roarGain.connect(this.sfxGain ?? this.masterComp ?? ctx.destination);

    lfo.start(now);
    growlOsc.start(now);
    lfo.stop(now + dur + 0.03);
    growlOsc.stop(now + dur + 0.03);

    this.playNoiseBurst(0.75, 420, 1.4, 0.2, delaySec + 0.03);
  }

  public playCobraHiss() {
    this.playNoiseBurst(0.48,1450,2.1,0.15,0);
    this.playTone(210,0.32,'sawtooth',0.1,95,0.08);
    this.playTone(440,0.14,'triangle',0.08,680,0.28);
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
    this.playTone(128, 0.16, 'sine', 0.15, 78, 0);
    this.playTone(112, 0.14, 'sine', 0.13, 72, 0.18);
    this.playTone(146, 0.22, 'sine', 0.16, 82, 0.34);
    this.playNoiseBurst(0.1, 620, 1.6, 0.09, 0.34);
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
    this.playTone(pitch, 0.04, 'sine', 0.06, pitch * 1.08);
  }

  public playDiceRoll() {
    for (let i = 0; i < 6; i++) {
      this.playTone(190 + i * 32, 0.05, 'sine', 0.065, undefined, i * 0.065);
    }
    this.playNoiseBurst(0.18, 950, 1.4, 0.08, 0.35);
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
    this.playTone(175, 0.36, 'sine', 0.15, 56, 0);
    this.playNoiseBurst(0.3, 410, 2.2, 0.13, 0.03);
    this.playTone(230, 0.09, 'sine', 0.1, 410, 0.14);
    this.playTone(195, 0.09, 'sine', 0.09, 360, 0.26);
  }

  public playMudEmerge() {
    this.playTone(85, 0.28, 'sine', 0.14, 290, 0);
    this.playTone(260, 0.11, 'triangle', 0.1, 490, 0.09);
    this.playNoiseBurst(0.22, 720, 1.8, 0.11, 0.03);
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
      this.playTone(freq, 0.14, 'sine', 0.09, freq * 1.03, i * 0.07);
    });
  }

  public playChestReward() {
    this.playTone(290, 0.1, 'triangle', 0.12, 520, 0);
    this.playCoinFanfare();
    this.playTone(1318.51, 0.22, 'sine', 0.1, 1567.98, 0.28);
  }

  public playMissionComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.16, 'triangle', 0.1, freq * 1.03, i * 0.075);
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

  public playHeartbeatTick() {
    // Distinct warm rhythmic "tuk-tuk" double chest heartbeat routed through SFX gain
    if (this.sfxVolume <= 0 || this.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const triggerThud = (delaySec: number, startFreq: number, endFreq: number, amp: number) => {
      const t = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.085);

      bodyGain.gain.setValueAtTime(0.001, t);
      bodyGain.gain.linearRampToValueAtTime(amp, t + 0.012);
      bodyGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.125);

      osc.connect(bodyGain);
      bodyGain.connect(this.sfxGain ?? this.masterComp ?? ctx.destination);
      osc.start(t);
      osc.stop(t + 0.14);

      // Subtle tactile "tuk" knock transient so it cuts clearly on laptop/phone speakers
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(startFreq * 1.75, t);
      clickOsc.frequency.exponentialRampToValueAtTime(endFreq * 1.4, t + 0.045);

      clickGain.gain.setValueAtTime(0.001, t);
      clickGain.gain.linearRampToValueAtTime(amp * 0.42, t + 0.006);
      clickGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.055);

      clickOsc.connect(clickGain);
      clickGain.connect(this.sfxGain ?? this.masterComp ?? ctx.destination);
      clickOsc.start(t);
      clickOsc.stop(t + 0.065);
    };

    const urgencyBoost = 1 + Math.min(0.24, this.heartbeatBeatCount * 0.015);
    triggerThud(0, 102 * urgencyBoost, 46, 0.24);
    triggerThud(0.17, 118 * urgencyBoost, 52, 0.19);
    this.heartbeatBeatCount += 1;
  }

  private startHeartbeatLoop() {
    if (this.heartbeatTimer !== null) return;
    if (this.muted || this.paused) return;
    this.heartbeatBeatCount = 0;
    this.playHeartbeatTick();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.muted || this.paused || this.currentMood !== 'suspense') {
        this.stopHeartbeatLoop();
        return;
      }
      this.playHeartbeatTick();
    }, 640);
  }

  private stopHeartbeatLoop() {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.heartbeatFollowupTimer !== null) {
      window.clearTimeout(this.heartbeatFollowupTimer);
      this.heartbeatFollowupTimer = null;
    }
    this.heartbeatBeatCount = 0;
  }

  public playDangerPulse() {
    this.playHeartbeatTick();
  }

  public playFinalStretch() {
    this.playHeartbeatTick();
    this.playTone(440, 0.2, 'triangle', 0.11, 587.33, 0.2);
  }

  public playVictory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      this.playTone(f, 0.26, 'sine', 0.13, undefined, idx * 0.14);
    });
  }

  public playVictoryCheer() {
    this.playVictory();
    this.playNoiseBurst(0.85, 1350, 0.9, 0.1, 0.15);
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
    this.playTone(980, 0.28, 'sine', 0.13, 220, 0);
    this.playTone(170, 0.22, 'triangle', 0.14, 410, 0.26);
    this.playTone(410, 0.18, 'sine', 0.11, 250, 0.42);
  }

  public playKangarooBoing() {
    this.playTone(185, 0.24, 'triangle', 0.14, 620, 0);
    this.playTone(260, 0.26, 'sine', 0.13, 840, 0.18);
    this.playTone(784, 0.16, 'sine', 0.1, 1046.5, 0.36);
  }

  public playCuteGiggleChime() {
    const notes = [587.33, 739.99, 880, 1174.66, 987.77, 1318.51];
    notes.forEach((f, i) => {
      this.playTone(f, 0.13, 'sine', 0.11, f * 1.04, i * 0.065);
    });
  }

  public playConfettiPop() {
    this.playNoiseBurst(0.14, 2200, 1.4, 0.15, 0);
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
    this.playFireworkBurst();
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

  public playRivalClashSfx(won: boolean) {
    this.playNoiseBurst(0.1, 1500, 1.5, 0.12, 0);
    if (won) {
      this.playTone(392, 0.12, 'triangle', 0.12, 587.33, 0);
      this.playTone(783.99, 0.2, 'sine', 0.12, 1046.5, 0.09);
    } else {
      this.playTone(340, 0.18, 'sawtooth', 0.08, 160, 0);
      this.playTone(220, 0.24, 'triangle', 0.1, 110, 0.1);
    }
  }

  private playLaughSyllable(
    delaySec: number,
    basePitch: number,
    dur: number,
    vol: number,
    formantFreq: number,
    isUpwardGiggle: boolean
  ) {
    if (this.sfxVolume <= 0 || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;

    // Warm vocal pulse routed through throat/mouth formant bandpass (no stiff synth buzz)
    const fundamental = ctx.createOscillator();
    fundamental.type = 'triangle';
    const endPitch = isUpwardGiggle ? basePitch * 1.18 : basePitch * 0.78;
    fundamental.frequency.setValueAtTime(basePitch, now);
    fundamental.frequency.exponentialRampToValueAtTime(Math.max(90, endPitch), now + dur);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(formantFreq, now);
    formant.Q.setValueAtTime(2.1, now);

    const vGain = ctx.createGain();
    vGain.gain.setValueAtTime(0.0008, now);
    vGain.gain.linearRampToValueAtTime(vol, now + 0.018);
    vGain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    fundamental.connect(formant);
    formant.connect(vGain);
    vGain.connect(this.sfxGain ?? this.masterComp ?? ctx.destination);
    fundamental.start(now);
    fundamental.stop(now + dur + 0.02);

    // Pre-aspirated breathy "h-ha" air puff for authentic natural human chuckle texture
    this.playNoiseBurst(
      dur * 0.85,
      formantFreq * 1.45,
      1.3,
      vol * 0.42,
      Math.max(0, delaySec - 0.01)
    );
  }

  public playComedyLaugh() {
    if (this.sfxVolume <= 0 || this.muted) return;
    // Natural ~3.8s lively group giggles & chuckles (3 overlapping human-paced voices, organic timing)
    const leadGiggle = [
      { t: 0.0, p: 520, d: 0.095, v: 0.145, fm: 1180, up: false },
      { t: 0.125, p: 565, d: 0.09, v: 0.15, fm: 1260, up: true },
      { t: 0.255, p: 505, d: 0.095, v: 0.145, fm: 1120, up: false },
      { t: 0.38, p: 615, d: 0.088, v: 0.14, fm: 1380, up: true },
      { t: 0.515, p: 675, d: 0.105, v: 0.135, fm: 1480, up: true },
      // Contagious second burst
      { t: 1.02, p: 545, d: 0.095, v: 0.14, fm: 1240, up: false },
      { t: 1.155, p: 595, d: 0.09, v: 0.145, fm: 1320, up: true },
      { t: 1.29, p: 645, d: 0.092, v: 0.14, fm: 1410, up: true },
      { t: 1.43, p: 530, d: 0.1, v: 0.135, fm: 1190, up: false },
      // Bubbly third wave giggle tail
      { t: 2.18, p: 580, d: 0.09, v: 0.125, fm: 1310, up: true },
      { t: 2.32, p: 640, d: 0.092, v: 0.125, fm: 1420, up: true },
      { t: 2.47, p: 695, d: 0.095, v: 0.115, fm: 1490, up: true },
      { t: 2.64, p: 560, d: 0.1, v: 0.1, fm: 1220, up: false },
      { t: 2.83, p: 610, d: 0.105, v: 0.085, fm: 1340, up: true },
    ];

    const midChuckle = [
      { t: 0.18, p: 365, d: 0.11, v: 0.125, fm: 880, up: false },
      { t: 0.32, p: 345, d: 0.11, v: 0.13, fm: 840, up: false },
      { t: 0.465, p: 390, d: 0.105, v: 0.125, fm: 930, up: false },
      { t: 0.96, p: 350, d: 0.115, v: 0.135, fm: 860, up: false },
      { t: 1.11, p: 330, d: 0.115, v: 0.14, fm: 820, up: false },
      { t: 1.26, p: 380, d: 0.11, v: 0.135, fm: 910, up: false },
      { t: 1.42, p: 355, d: 0.12, v: 0.12, fm: 850, up: false },
      { t: 2.08, p: 375, d: 0.11, v: 0.115, fm: 890, up: false },
      { t: 2.24, p: 345, d: 0.115, v: 0.11, fm: 835, up: false },
      { t: 2.41, p: 395, d: 0.11, v: 0.095, fm: 940, up: true },
    ];

    const heartyChuckle = [
      { t: 0.72, p: 245, d: 0.125, v: 0.12, fm: 690, up: false },
      { t: 0.89, p: 230, d: 0.125, v: 0.125, fm: 660, up: false },
      { t: 1.07, p: 255, d: 0.12, v: 0.125, fm: 720, up: false },
      { t: 1.25, p: 235, d: 0.12, v: 0.115, fm: 680, up: false },
      { t: 1.78, p: 240, d: 0.12, v: 0.11, fm: 700, up: false },
      { t: 1.96, p: 225, d: 0.125, v: 0.105, fm: 650, up: false },
      { t: 3.05, p: 265, d: 0.12, v: 0.08, fm: 740, up: false },
      { t: 3.24, p: 250, d: 0.13, v: 0.07, fm: 710, up: false },
    ];

    [...leadGiggle, ...midChuckle, ...heartyChuckle].forEach((s) => {
      const jitter = (Math.random() - 0.5) * 0.016;
      const t = Math.max(0, s.t + jitter);
      this.playLaughSyllable(t, s.p, s.d, s.v, s.fm, s.up);
    });

    // Soft playful cartoon smile chime at ~3.55s
    this.playTone(587.33, 0.11, 'sine', 0.075, 783.99, 3.52);
    this.playTone(783.99, 0.14, 'sine', 0.065, 1046.5, 3.63);
  }

  public playApplauseCheer() {
    if (this.sfxVolume <= 0 || this.muted) return;
    // Organic ~4.05s crowd applause (dual-band palm+snap bursts with human irregularity) + cheerful fanfare
    const clapCount = 74;
    for (let i = 0; i < clapCount; i++) {
      const t = i * 0.052 + (Math.random() * 0.022);
      const swell =
        i < 9
          ? 0.07 + i * 0.0085
          : i > 60
          ? Math.max(0.038, 0.135 - (i - 60) * 0.0075)
          : 0.135;

      // Warm palm resonance + crisp finger snap staggered across the room
      const palmFreq = 920 + ((i * 277) % 680);
      const snapFreq = 2150 + ((i * 463) % 1450);
      this.playNoiseBurst(0.045, palmFreq, 1.15, swell * 0.88, t);
      if (i % 2 === 0) {
        this.playNoiseBurst(0.036, snapFreq, 1.35, swell * 0.65, t + 0.009);
      }
    }

    const wave1 = [523.25, 659.25, 783.99, 1046.5];
    wave1.forEach((f, idx) => {
      this.playTone(f, 0.36, 'triangle', 0.088, f * 1.02, 0.08 + idx * 0.065);
    });
    [659.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
      this.playTone(f, 0.34, 'sine', 0.084, f * 1.03, 1.2 + idx * 0.075);
    });
    [523.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
      this.playTone(f, 0.34, 'sine', 0.078, f * 1.02, 2.34 + idx * 0.075);
    });
    [783.99, 1046.5, 1318.51, 1567.98].forEach((f, idx) => {
      this.playTone(f, 0.3, 'triangle', 0.07, f * 1.02, 3.42 + idx * 0.068);
    });
  }

  public playFireworkBurst() {
    if (this.sfxVolume <= 0 || this.muted) return;
    // Festive ~4.25s 4-wave firework sky show: whistle -> boom -> snappy "pat-pat-pat-CRACKLE!" -> star chimes
    const waves = [
      {
        start: 0.0,
        whistleFrom: 350,
        whistleTo: 1360,
        pops: [
          { offset: 0.19, bass: 170, crackle: 2500 },
          { offset: 0.31, bass: 190, crackle: 3200 },
          { offset: 0.43, bass: 210, crackle: 3750 },
          { offset: 0.58, bass: 155, crackle: 2950 },
        ],
      },
      {
        start: 1.0,
        whistleFrom: 390,
        whistleTo: 1490,
        pops: [
          { offset: 0.2, bass: 175, crackle: 2700 },
          { offset: 0.32, bass: 200, crackle: 3450 },
          { offset: 0.44, bass: 220, crackle: 3950 },
          { offset: 0.61, bass: 160, crackle: 3050 },
        ],
      },
      {
        start: 2.05,
        whistleFrom: 430,
        whistleTo: 1620,
        pops: [
          { offset: 0.19, bass: 180, crackle: 2800 },
          { offset: 0.31, bass: 205, crackle: 3550 },
          { offset: 0.43, bass: 225, crackle: 4050 },
          { offset: 0.59, bass: 165, crackle: 3150 },
        ],
      },
      {
        start: 3.12,
        whistleFrom: 470,
        whistleTo: 1720,
        pops: [
          { offset: 0.19, bass: 185, crackle: 2900 },
          { offset: 0.3, bass: 210, crackle: 3600 },
          { offset: 0.41, bass: 230, crackle: 4150 },
          { offset: 0.54, bass: 175, crackle: 3350 },
          { offset: 0.7, bass: 155, crackle: 2750 },
        ],
      },
    ];

    const starNotes = [987.77, 1174.66, 1318.51, 1567.98, 1760.0];
    waves.forEach((wave, wIdx) => {
      this.playTone(wave.whistleFrom, 0.2, 'sine', 0.1, wave.whistleTo, wave.start);
      wave.pops.forEach((pop, idx) => {
        const t = wave.start + pop.offset;
        // Chest-thump low burst + crisp rapid firecracker "pat-pat-pat" snaps
        this.playTone(pop.bass, 0.1, 'sine', 0.16, 46, t);
        this.playNoiseBurst(0.085, pop.crackle, 1.2, 0.185, t);
        this.playNoiseBurst(0.075, pop.crackle + 750, 1.45, 0.145, t + 0.045);
        this.playNoiseBurst(0.11, pop.crackle - 350, 1.15, 0.11, t + 0.095);
        const starFreq = starNotes[(idx + wIdx) % starNotes.length];
        this.playTone(starFreq, 0.2, 'sine', 0.1, starFreq * 1.05, t + 0.025);
      });
    });
    this.playTone(1760, 0.32, 'sine', 0.09, 2093.0, 3.96);
  }

  public playSurpriseReveal() {
    this.playNoiseBurst(0.08, 2200, 1.6, 0.12, 0);
    const notes = [392.0, 493.88, 659.25, 987.77, 1318.51];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.16, 'triangle', 0.11, f * 1.06, idx * 0.058);
    });
  }

  private playBgmDrum(
    kind: 'kick' | 'snare' | 'rim' | 'taiko' | 'bongo' | 'wood' | 'shaker',
    pitchMul = 1,
    vol = 0.06
  ) {
    if (this.musicVolume <= 0 || this.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmMasterGain) return;
    const now = ctx.currentTime;

    if (kind === 'shaker' || kind === 'snare') {
      const dur = kind === 'snare' ? 0.095 : 0.042;
      const samples = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < samples; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filt = ctx.createBiquadFilter();
      filt.type = kind === 'snare' ? 'bandpass' : 'highpass';
      filt.frequency.setValueAtTime(kind === 'snare' ? 1850 : 3800, now);
      if (kind === 'snare') filt.Q.setValueAtTime(1.1, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(
        kind === 'snare' ? vol * 0.78 : vol * 0.42,
        now + 0.008
      );
      g.gain.exponentialRampToValueAtTime(0.0003, now + dur);

      src.connect(filt);
      filt.connect(g);
      g.connect(this.bgmMasterGain);
      src.start(now);
      src.stop(now + dur + 0.01);

      if (kind === 'snare') {
        // Crisp snare body snap
        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(210, now);
        body.frequency.exponentialRampToValueAtTime(115, now + 0.065);
        bg.gain.setValueAtTime(0.001, now);
        bg.gain.linearRampToValueAtTime(vol * 0.65, now + 0.006);
        bg.gain.exponentialRampToValueAtTime(0.0004, now + 0.08);
        body.connect(bg);
        bg.connect(this.bgmMasterGain);
        body.start(now);
        body.stop(now + 0.09);
      }
      return;
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (kind === 'kick') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(138 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(46 * pitchMul, now + 0.14);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol * 1.65, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
      osc.connect(g);
      g.connect(this.bgmMasterGain);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (kind === 'taiko') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(52 * pitchMul, now + 0.16);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol * 1.4, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.2);
      osc.connect(g);
      g.connect(this.bgmMasterGain);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (kind === 'bongo') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(145 * pitchMul, now + 0.085);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol * 0.9, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);
      osc.connect(g);
      g.connect(this.bgmMasterGain);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === 'rim') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(720 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(480 * pitchMul, now + 0.032);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol * 0.45, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.05);
      osc.connect(g);
      g.connect(this.bgmMasterGain);
      osc.start(now);
      osc.stop(now + 0.06);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(380 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(300 * pitchMul, now + 0.055);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol * 0.36, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.075);
      osc.connect(g);
      g.connect(this.bgmMasterGain);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  }

  private playBgmVoice(
    freq: number,
    duration: number,
    timbre: 'flute' | 'marimba' | 'brass' | 'celeste' | 'bass' | 'pluck',
    vol: number
  ) {
    if (this.musicVolume <= 0 || this.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmMasterGain || freq <= 0) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';

    if (timbre === 'flute') {
      osc.type = 'sine';
      filt.frequency.setValueAtTime(1450, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.94, now + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0005, now + duration * 1.08);
    } else if (timbre === 'marimba') {
      osc.type = 'sine';
      filt.frequency.setValueAtTime(1700, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.92, now + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0005, now + Math.min(duration, 0.28));
    } else if (timbre === 'pluck') {
      osc.type = 'triangle';
      filt.frequency.setValueAtTime(2100, now);
      filt.frequency.exponentialRampToValueAtTime(700, now + 0.16);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.72, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.19);
    } else if (timbre === 'brass') {
      osc.type = 'triangle';
      filt.frequency.setValueAtTime(680, now);
      filt.frequency.exponentialRampToValueAtTime(1040, now + 0.11);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.76, now + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0005, now + duration * 1.05);
    } else if (timbre === 'celeste') {
      osc.type = 'sine';
      filt.frequency.setValueAtTime(1900, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 0.8, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + duration * 1.2);
    } else {
      osc.type = 'triangle';
      filt.frequency.setValueAtTime(340, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * 1.15, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0005, now + duration * 1.2);
    }

    osc.frequency.setValueAtTime(freq, now);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.bgmMasterGain);
    osc.start(now);
    osc.stop(now + duration + 0.08);
  }

  public startBgm(mood: MusicMood = this.currentMood) {
    this.currentMood = mood;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.muted || this.paused) return;

    this.bgmStep = 0;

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
      jungle_falls: {
        tempoMs: 185,
        leadTimbre: 'flute',
        subTimbre: 'marimba',
        lead: [329.63, 0, 392.0, 440.0, 0, 523.25, 440.0, 392.0, 329.63, 293.66, 329.63, 0, 392.0, 440.0, 523.25, 0],
        bass: [110, 0, 0, 110, 164.81, 0, 146.83, 0, 110, 0, 0, 110, 130.81, 0, 146.83, 0],
        taikoSteps: [0, 6, 8, 12],
        bongoSteps: [2, 4, 10, 14, 15],
        woodSteps: [3, 7, 11],
        vol: 0.044,
      },
      golden_savanna: {
        tempoMs: 192,
        leadTimbre: 'brass',
        subTimbre: 'marimba',
        lead: [261.63, 0, 329.63, 0, 392.0, 349.23, 329.63, 0, 293.66, 0, 329.63, 392.0, 440.0, 0, 392.0, 0],
        bass: [98.0, 0, 0, 98.0, 130.81, 0, 0, 98.0, 110.0, 0, 0, 110.0, 146.83, 0, 130.81, 0],
        taikoSteps: [0, 3, 8, 11, 14],
        bongoSteps: [2, 5, 6, 10, 13],
        woodSteps: [4, 12],
        vol: 0.042,
      },
      twilight_temple: {
        tempoMs: 178,
        leadTimbre: 'marimba',
        subTimbre: 'flute',
        lead: [293.66, 349.23, 0, 440.0, 415.3, 0, 349.23, 329.63, 293.66, 0, 349.23, 440.0, 523.25, 440.0, 349.23, 0],
        bass: [73.42, 0, 0, 110.0, 0, 73.42, 87.31, 0, 73.42, 0, 110.0, 0, 98.0, 0, 82.41, 0],
        taikoSteps: [0, 4, 6, 8, 12],
        bongoSteps: [1, 3, 7, 10, 11, 14, 15],
        woodSteps: [2, 5, 9, 13],
        vol: 0.044,
      },
      aztec_canyon: {
        tempoMs: 184,
        leadTimbre: 'flute',
        subTimbre: 'brass',
        lead: [293.66, 0, 329.63, 349.23, 0, 440.0, 392.0, 0, 349.23, 329.63, 293.66, 0, 261.63, 293.66, 329.63, 0],
        bass: [110, 0, 0, 110, 146.83, 0, 0, 130.81, 98.0, 0, 0, 98.0, 130.81, 0, 146.83, 0],
        taikoSteps: [0, 8, 12],
        bongoSteps: [2, 4, 6, 10, 14],
        woodSteps: [1, 5, 9, 13],
        vol: 0.042,
      },
      pirate_lagoon: {
        tempoMs: 176,
        leadTimbre: 'marimba',
        subTimbre: 'flute',
        lead: [329.63, 392.0, 493.88, 0, 440.0, 392.0, 329.63, 0, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 0],
        bass: [130.81, 0, 0, 196.0, 146.83, 0, 130.81, 0, 110.0, 0, 164.81, 0, 146.83, 0, 196.0, 0],
        taikoSteps: [0, 6, 8],
        bongoSteps: [2, 4, 10, 12, 14],
        woodSteps: [3, 7, 11, 15],
        vol: 0.044,
      },
      glacier_aurora: {
        tempoMs: 196,
        leadTimbre: 'celeste',
        subTimbre: 'flute',
        lead: [523.25, 0, 659.25, 587.33, 0, 493.88, 440.0, 0, 392.0, 440.0, 493.88, 0, 587.33, 523.25, 440.0, 0],
        bass: [110, 0, 0, 110, 130.81, 0, 0, 130.81, 98.0, 0, 0, 98.0, 146.83, 0, 130.81, 0],
        taikoSteps: [0, 8],
        bongoSteps: [4, 12],
        woodSteps: [2, 6, 10, 14],
        vol: 0.04,
      },
      sky_sanctuary: {
        tempoMs: 180,
        leadTimbre: 'celeste',
        subTimbre: 'marimba',
        lead: [392.0, 440.0, 523.25, 0, 587.33, 523.25, 440.0, 0, 392.0, 329.63, 392.0, 440.0, 523.25, 0, 587.33, 0],
        bass: [130.81, 0, 0, 164.81, 196.0, 0, 0, 196.0, 110.0, 0, 130.81, 0, 146.83, 0, 196.0, 0],
        taikoSteps: [0, 4, 8, 12],
        bongoSteps: [2, 6, 10, 14],
        woodSteps: [3, 7, 11, 15],
        vol: 0.043,
      },
      volcanic_caldera: {
        tempoMs: 170,
        leadTimbre: 'brass',
        subTimbre: 'marimba',
        lead: [220.0, 0, 261.63, 246.94, 220.0, 0, 293.66, 261.63, 220.0, 196.0, 220.0, 0, 329.63, 293.66, 261.63, 0],
        bass: [73.42, 0, 73.42, 0, 82.41, 0, 87.31, 0, 73.42, 0, 98.0, 0, 82.41, 0, 65.41, 0],
        taikoSteps: [0, 2, 4, 8, 10, 12, 14],
        bongoSteps: [1, 3, 6, 9, 11, 15],
        woodSteps: [5, 13],
        vol: 0.042,
      },
      boss: {
        tempoMs: 162,
        leadTimbre: 'brass',
        subTimbre: 'marimba',
        lead: [220, 0, 261.63, 293.66, 0, 329.63, 293.66, 261.63, 220, 0, 293.66, 349.23, 329.63, 293.66, 261.63, 246.94],
        bass: [73.42, 73.42, 0, 87.31, 82.41, 0, 98.0, 0, 73.42, 73.42, 0, 110.0, 98.0, 0, 82.41, 0],
        taikoSteps: [0, 2, 4, 6, 8, 10, 12, 14],
        bongoSteps: [1, 3, 5, 7, 9, 11, 13, 15],
        woodSteps: [3, 7, 11, 15],
        vol: 0.044,
      },
      suspense: {
        tempoMs: 158,
        leadTimbre: 'marimba',
        subTimbre: 'brass',
        lead: [293.66, 0, 311.13, 0, 349.23, 0, 311.13, 293.66, 261.63, 0, 293.66, 311.13, 349.23, 0, 392.0, 0],
        bass: [82.41, 0, 82.41, 0, 87.31, 0, 82.41, 0, 73.42, 0, 73.42, 0, 98.0, 0, 82.41, 0],
        taikoSteps: [0, 8],
        bongoSteps: [3, 6, 11, 14],
        woodSteps: [5, 13],
        vol: 0.03,
      },
    };

    // 10 distinct upbeat groovy drum-kit patterns cycling across levels 1..100
    const groovePatterns = [
      { kicks: [0, 6, 8, 10], snares: [4, 12], rims: [3, 11, 15], hats: [2, 6, 10, 14] },
      { kicks: [0, 3, 8, 14], snares: [4, 12], rims: [2, 7, 10], hats: [1, 5, 9, 13] },
      { kicks: [0, 4, 8, 12], snares: [4, 12], rims: [2, 6, 11, 14], hats: [2, 6, 10, 14] },
      { kicks: [0, 7, 8, 11], snares: [4, 12, 15], rims: [2, 9], hats: [0, 2, 6, 8, 10, 14] },
      { kicks: [0, 5, 8, 10], snares: [4, 12], rims: [3, 7, 14], hats: [2, 4, 6, 10, 12, 14] },
      { kicks: [0, 2, 8, 13], snares: [4, 12], rims: [6, 10, 15], hats: [1, 3, 7, 9, 11, 15] },
      { kicks: [0, 6, 10], snares: [4, 12], rims: [2, 8, 14], hats: [0, 2, 4, 6, 8, 10, 12, 14] },
      { kicks: [0, 3, 6, 10, 12], snares: [4, 13], rims: [7, 15], hats: [2, 5, 9, 14] },
      { kicks: [0, 8, 10, 14], snares: [4, 12], rims: [1, 5, 9, 11], hats: [2, 6, 10, 14] },
      { kicks: [0, 4, 7, 10], snares: [4, 12], rims: [3, 6, 14, 15], hats: [1, 5, 9, 13] },
    ];
    const groove = groovePatterns[lv % groovePatterns.length];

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
    const phraseShift = lv % 16;
    const drumShift = lv % 4;
    const tempoAdjust = (lv % 4) * 4;

    this.refreshBgmDuck(0.35);

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || this.paused || this.musicVolume <= 0) return;
      const step = this.bgmStep % 16;
      const leadIdx = (step + phraseShift) % cfg.lead.length;
      const bassIdx = step % cfg.bass.length;

      const leadFreq = cfg.lead[leadIdx] * keyMul;
      const bassFreq = cfg.bass[bassIdx] * keyMul;

      if (leadFreq > 0) {
        const useAlt = this.bgmStep >= 16 && (this.bgmStep % 32 >= 16);
        this.playBgmVoice(
          leadFreq * (useAlt && step % 4 === 0 ? 1.5 : 1),
          (cfg.tempoMs / 1000) * 1.4,
          useAlt ? cfg.subTimbre : cfg.leadTimbre,
          cfg.vol
        );
        // Subtle groovy chord stab on bar accents
        if (this.currentMood !== 'suspense' && (step === 0 || step === 8)) {
          this.playBgmVoice(leadFreq * 1.25, 0.16, 'pluck', cfg.vol * 0.62);
        }
      }

      if (bassFreq > 0) {
        const funkyOctave = this.currentMood !== 'suspense' && step === 14 ? 2 : 1;
        this.playBgmVoice(
          bassFreq * funkyOctave,
          (cfg.tempoMs / 1000) * 1.55,
          'bass',
          cfg.vol * 0.92
        );
      }

      if (this.currentMood !== 'suspense') {
        // Snappy upbeat drum groove per level!
        if (groove.kicks.includes(step)) {
          this.playBgmDrum('kick', keyMul, cfg.vol * 1.05);
        } else if (cfg.taikoSteps.includes(step)) {
          this.playBgmDrum('taiko', keyMul, cfg.vol * 0.85);
        }
        if (groove.snares.includes(step)) {
          this.playBgmDrum('snare', 1, cfg.vol * 0.72);
        }
        if (groove.rims.includes(step)) {
          this.playBgmDrum('rim', keyMul, cfg.vol * 0.52);
        }
        if (cfg.bongoSteps.includes((step + drumShift) % 16)) {
          this.playBgmDrum('bongo', keyMul * (step % 2 === 0 ? 1 : 1.14), cfg.vol * 0.72);
        }
        if (cfg.woodSteps.includes(step) && step % 2 === 1) {
          this.playBgmDrum('wood', keyMul, cfg.vol * 0.48);
        }
        if (groove.hats.includes(step)) {
          this.playBgmDrum('shaker', 1, cfg.vol * 0.42);
        }
      } else {
        // Light tense percussion texture behind the 85+ heartbeat
        if (step % 8 === 4) {
          this.playBgmDrum('shaker', 1, cfg.vol * 0.3);
        }
      }

      this.bgmStep++;
    }, cfg.tempoMs + 16 + tempoAdjust);

    if (mood === 'suspense') {
      this.startHeartbeatLoop();
    }
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.stopHeartbeatLoop();
  }
}

export const soundEngine = new SoundEngine();
