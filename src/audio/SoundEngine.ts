import { EnemyKind, WeaponId } from '../game/types';

export type BgmTrack = 'none' | 'stage' | 'boss' | 'victory' | 'endless';

export type VoiceId =
  | 'teacher_start'
  | 'teacher_endless'
  | 'teacher_dodge'
  | 'teacher_throw'
  | 'teacher_piledriver'
  | 'teacher_tape'
  | 'teacher_finisher'
  | 'teacher_victory'
  | 'boss_snack_mom'
  | 'boss_blame_dad'
  | 'boss_group_mom'
  | 'boss_complaint_dad'
  | 'boss_form_director'
  | 'boss_dean'
  | 'boss_principal'
  | 'boss_ko';

const LYRIA_TRACK_URLS: Record<Exclude<BgmTrack, 'none'>, string> = {
  stage: './assets/audio/bgm-stage.mp3',
  boss: './assets/audio/bgm-boss.mp3',
  endless: './assets/audio/bgm-endless.mp3',
  victory: './assets/audio/bgm-victory.mp3',
};

const VOICE_IDS: VoiceId[] = [
  'teacher_start',
  'teacher_endless',
  'teacher_dodge',
  'teacher_throw',
  'teacher_piledriver',
  'teacher_tape',
  'teacher_finisher',
  'teacher_victory',
  'boss_snack_mom',
  'boss_blame_dad',
  'boss_group_mom',
  'boss_complaint_dad',
  'boss_form_director',
  'boss_dean',
  'boss_principal',
  'boss_ko',
];

/**
 * Hybrid Studio Music (Lyria 3.5 MP3) + Expressive Chinese Voiceover (Gemini 3.8 Flash TTS)
 * + Zero-Latency 16-bit Arcade Web Audio SFX Engine with automatic BGM ducking.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  public musicMuted = false;
  public sfxMuted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentTrack: BgmTrack = 'none';
  private audioPool: Partial<Record<Exclude<BgmTrack, 'none'>, HTMLAudioElement>> = {};
  private voicePool: Partial<Record<VoiceId, HTMLAudioElement>> = {};
  private activeAudio: HTMLAudioElement | null = null;
  private activeVoice: HTMLAudioElement | null = null;
  private lastVoiceTime = 0;
  private voiceCooldowns: Partial<Record<VoiceId, number>> = {};
  private fadeTimer: number | null = null;
  private readonly targetBgmVolume = 0.42;
  private readonly duckedBgmVolume = 0.19;

  public get muted(): boolean {
    return this.musicMuted && this.sfxMuted;
  }

  public set muted(val: boolean) {
    this.setMuted(val);
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    // Resume pending HTML5 BGM if user interacted for the first time
    if (!this.musicMuted && this.currentTrack !== 'none' && this.activeAudio && this.activeAudio.paused) {
      this.activeAudio.play().catch(() => {});
    }
  }

  public setMuted(mute: boolean): void {
    this.setMusicMuted(mute);
    this.setSfxMuted(mute);
  }

  public setMusicMuted(mute: boolean): void {
    this.musicMuted = mute;
    if (mute) {
      this.stopAllBgm();
    } else if (this.currentTrack !== 'none') {
      const t = this.currentTrack;
      this.currentTrack = 'none';
      this.playBgm(t);
    }
  }

  public setSfxMuted(mute: boolean): void {
    this.sfxMuted = mute;
    if (mute && this.activeVoice) {
      this.activeVoice.pause();
      this.activeVoice.currentTime = 0;
      this.activeVoice = null;
      this.restoreBgmDuck();
    }
  }

  public preloadVoices(): void {
    if (typeof Audio === 'undefined') return;
    for (const id of VOICE_IDS) {
      if (!this.voicePool[id]) {
        const el = new Audio(`./assets/audio/voices/${id}.mp3`);
        el.preload = 'auto';
        el.volume = 0.96;
        this.voicePool[id] = el;
      }
    }
  }

  /**
   * Plays an expressive Gemini 3.8 Flash TTS Mandarin voice clip on a single dedicated
   * voice channel with automatic BGM ducking so speech cuts cleanly through the music!
   */
  public playVoice(id: VoiceId, priority: 'normal' | 'high' = 'normal'): void {
    if (this.sfxMuted || typeof Audio === 'undefined') return;
    const now = performance.now();
    // Prevent rapid combat voice spam
    if (priority === 'normal') {
      if (this.activeVoice && !this.activeVoice.paused && !this.activeVoice.ended) return;
      if (now - this.lastVoiceTime < 900) return;
      const lastId = this.voiceCooldowns[id] ?? 0;
      if (now - lastId < 2600) return;
    }

    if (this.activeVoice) {
      this.activeVoice.pause();
      this.activeVoice.currentTime = 0;
      this.activeVoice = null;
    }

    let el = this.voicePool[id];
    if (!el) {
      el = new Audio(`./assets/audio/voices/${id}.mp3`);
      el.preload = 'auto';
      el.volume = 0.96;
      this.voicePool[id] = el;
    }

    this.lastVoiceTime = now;
    this.voiceCooldowns[id] = now;
    this.activeVoice = el;
    el.currentTime = 0;
    this.duckBgmForVoice();

    el.onended = () => {
      if (this.activeVoice === el) {
        this.activeVoice = null;
        this.restoreBgmDuck();
      }
    };
    el.onerror = () => {
      if (this.activeVoice === el) {
        this.activeVoice = null;
        this.restoreBgmDuck();
      }
    };
    el.play().catch(() => {
      if (this.activeVoice === el) {
        this.activeVoice = null;
        this.restoreBgmDuck();
      }
    });
  }

  private duckBgmForVoice(): void {
    if (this.activeAudio && !this.musicMuted) {
      this.activeAudio.volume = Math.min(this.activeAudio.volume, this.duckedBgmVolume);
    }
  }

  private restoreBgmDuck(): void {
    if (this.activeAudio && !this.musicMuted) {
      this.activeAudio.volume = this.targetBgmVolume;
    }
  }

  private getOrCreateAudio(track: Exclude<BgmTrack, 'none'>): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    if (!this.audioPool[track]) {
      const el = new Audio(LYRIA_TRACK_URLS[track]);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0;
      this.audioPool[track] = el;
    }
    return this.audioPool[track] ?? null;
  }

  public playBgm(track: BgmTrack): void {
    if (this.currentTrack === track && (this.activeAudio || this.bgmTimer !== null)) return;
    this.stopAllBgm();
    this.currentTrack = track;
    if (track === 'none' || this.musicMuted) return;

    const audio = this.getOrCreateAudio(track);
    if (audio) {
      audio.currentTime = 0;
      audio.volume = 0.02;
      this.activeAudio = audio;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (this.activeAudio !== audio || this.musicMuted) return;
            this.fadeInAudio(audio);
          })
          .catch(() => {
            // If blocked before gesture, keep activeAudio ready to resume on unlock()
            // Only fall back to synth if audio element errored out
            if (audio.error) {
              this.activeAudio = null;
              this.startSynthBgm(track);
            }
          });
      } else {
        this.fadeInAudio(audio);
      }
      return;
    }

    this.startSynthBgm(track);
  }

  private fadeInAudio(audio: HTMLAudioElement): void {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    let vol = 0.04;
    this.fadeTimer = window.setInterval(() => {
      if (this.activeAudio !== audio || this.musicMuted) {
        if (this.fadeTimer !== null) clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        return;
      }
      vol = Math.min(this.targetBgmVolume, vol + 0.05);
      audio.volume = vol;
      if (vol >= this.targetBgmVolume) {
        if (this.fadeTimer !== null) clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 35);
  }

  private startSynthBgm(track: Exclude<BgmTrack, 'none'>): void {
    this.bgmStep = 0;
    const tempoMs =
      track === 'boss' ? 128 : track === 'endless' ? 132 : track === 'victory' ? 145 : 148;

    const stageBass = [110, 0, 110, 130.8, 146.8, 0, 130.8, 98, 110, 0, 110, 164.8, 146.8, 130.8, 110, 98];
    const stageLead = [440, 0, 523.25, 0, 587.33, 523.25, 440, 0, 392, 440, 523.25, 0, 659.25, 587.33, 523.25, 0];

    const bossBass = [98, 98, 116.5, 98, 130.8, 98, 146.8, 130.8, 98, 98, 116.5, 130.8, 146.8, 130.8, 116.5, 98];
    const bossLead = [392, 0, 466.16, 392, 523.25, 0, 587.33, 523.25, 659.25, 587.33, 523.25, 466.16, 523.25, 0, 392, 0];

    const endlessBass = [130.8, 0, 196, 0, 146.8, 0, 196, 0, 164.8, 0, 196, 0, 174.6, 164.8, 146.8, 196];
    const endlessLead = [523.25, 523.25, 659.25, 783.99, 659.25, 0, 587.33, 659.25, 783.99, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 0];

    const victoryLead = [523.25, 659.25, 783.99, 1046.5, 0, 783.99, 1046.5, 0, 587.33, 739.99, 880, 1174.6, 0, 880, 1046.5, 0];
    const victoryBass = [130.8, 0, 164.8, 0, 196, 0, 164.8, 0, 146.8, 0, 185, 0, 196, 0, 130.8, 0];

    this.bgmTimer = window.setInterval(() => {
      if (this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
      const step = this.bgmStep % 16;
      this.bgmStep++;

      const bass =
        track === 'boss'
          ? bossBass
          : track === 'endless'
            ? endlessBass
            : track === 'victory'
              ? victoryBass
              : stageBass;
      const lead =
        track === 'boss'
          ? bossLead
          : track === 'endless'
            ? endlessLead
            : track === 'victory'
              ? victoryLead
              : stageLead;

      if (bass[step] > 0) this.rawTone(bass[step], 0.11, 'triangle', 0.085);
      if (lead[step] > 0) this.rawTone(lead[step], 0.09, 'square', 0.032);
      if (step % 4 === 0) {
        this.rawPitchSweep(140, 42, 0.07, 'sine', 0.09);
      } else if (step % 4 === 2) {
        this.rawNoiseBurst(0.04, 0.035);
      }
    }, tempoMs);
  }

  private stopAllBgm(): void {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playSwing(heavy: boolean, weapon: WeaponId): void {
    if (weapon === 'giantPointer') {
      this.pitchSweep(260, 75, 0.16, 'sawtooth', 0.11);
    } else if (heavy) {
      this.pitchSweep(340, 120, 0.1, 'triangle', 0.08);
    } else {
      this.pitchSweep(440, 210, 0.06, 'sine', 0.06);
    }
  }

  public playHit(heavy: boolean, weapon: WeaponId): void {
    if (weapon === 'giantPointer') {
      // Home-run wooden bat crack!
      this.noiseBurst(0.12, 0.18);
      this.pitchSweep(520, 90, 0.15, 'square', 0.14);
      return;
    }
    if (weapon === 'ductTape') {
      this.noiseBurst(0.1, 0.12);
      this.pitchSweep(680, 960, 0.08, 'sawtooth', 0.07);
      return;
    }
    if (heavy) {
      this.noiseBurst(0.11, 0.16);
      this.pitchSweep(190, 52, 0.13, 'square', 0.14);
    } else {
      this.noiseBurst(0.06, 0.1);
      this.pitchSweep(240, 95, 0.08, 'triangle', 0.11);
    }
  }

  public playFinisher(kind: EnemyKind): void {
    this.noiseBurst(0.18, 0.2);
    if (kind === 'boss_dean') {
      // Glass shatter chime + heavy kick
      this.pitchSweep(1400, 380, 0.22, 'sawtooth', 0.12);
      this.pitchSweep(220, 48, 0.2, 'square', 0.16);
    } else if (kind === 'boss_principal') {
      // Massive home-run crack!
      this.pitchSweep(620, 72, 0.28, 'square', 0.18);
      this.tone(880, 0.15, 'triangle', 0.1);
    } else {
      this.pitchSweep(320, 55, 0.22, 'square', 0.16);
      this.tone(587.33, 0.12, 'square', 0.08);
    }
  }

  public playJump(): void {
    this.pitchSweep(190, 420, 0.1, 'square', 0.06);
  }

  public playDash(): void {
    this.noiseBurst(0.08, 0.08);
    this.pitchSweep(480, 200, 0.08, 'triangle', 0.06);
  }

  public playPlayerHurt(): void {
    this.pitchSweep(220, 85, 0.16, 'sawtooth', 0.13);
    this.noiseBurst(0.09, 0.1);
  }

  public playGoArrow(): void {
    this.tone(587.33, 0.09, 'square', 0.08);
    setTimeout(() => this.tone(880, 0.15, 'square', 0.09), 100);
  }

  public playWantedUp(): void {
    this.tone(523.25, 0.08, 'triangle', 0.08);
    setTimeout(() => this.tone(659.25, 0.08, 'triangle', 0.08), 80);
    setTimeout(() => this.tone(783.99, 0.14, 'triangle', 0.09), 160);
  }

  public playWheelToggle(open: boolean): void {
    this.pitchSweep(open ? 320 : 520, open ? 520 : 280, 0.09, 'sine', 0.07);
  }

  public playTwistAlarm(): void {
    // Classic Chinese morning-exercise bugle / alarm stinger for "05:30 早操"!
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, 0.12, 'sawtooth', 0.1), idx * 120);
    });
  }

  public playPerfectDodge(): void {
    // Crisp golden bullet-time chime!
    this.pitchSweep(420, 1180, 0.16, 'sine', 0.12);
    setTimeout(() => this.tone(1318.5, 0.14, 'triangle', 0.1), 55);
  }

  public playPickup(): void {
    this.tone(587.33, 0.07, 'square', 0.08);
    setTimeout(() => this.tone(880, 0.08, 'square', 0.08), 60);
    setTimeout(() => this.tone(1174.66, 0.12, 'triangle', 0.09), 120);
  }

  public playDeflect(): void {
    // Baseball home-run ping!
    this.pitchSweep(740, 1480, 0.12, 'square', 0.13);
    this.noiseBurst(0.08, 0.14);
  }

  public playPropBreak(): void {
    this.noiseBurst(0.14, 0.16);
    this.pitchSweep(260, 70, 0.14, 'sawtooth', 0.11);
  }

  public playGrab(): void {
    // Snappy arcade collar-grab pop!
    this.noiseBurst(0.05, 0.12);
    this.pitchSweep(310, 540, 0.07, 'triangle', 0.1);
  }

  public playSlam(): void {
    // Heavy Final Fight ground-slam earthquake thud!
    this.noiseBurst(0.22, 0.24);
    this.pitchSweep(180, 36, 0.26, 'sawtooth', 0.19);
    this.tone(72, 0.2, 'square', 0.12);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number): void {
    if (this.sfxMuted) return;
    this.rawTone(freq, dur, type, vol);
  }

  private rawTone(freq: number, dur: number, type: OscillatorType, vol: number): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  private pitchSweep(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    vol: number,
  ): void {
    if (this.sfxMuted) return;
    this.rawPitchSweep(f0, f1, dur, type, vol);
  }

  private rawPitchSweep(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    vol: number,
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  private noiseBurst(dur: number, vol: number): void {
    if (this.sfxMuted) return;
    this.rawNoiseBurst(dur, vol);
  }

  private rawNoiseBurst(dur: number, vol: number): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }
}
