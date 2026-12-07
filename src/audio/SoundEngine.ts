import { EnemyKind, WeaponId } from '../game/types';

/**
 * Zero-dependency 16-bit Arcade Chiptune & SFX Web Audio synthesizer.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentTrack: 'none' | 'stage' | 'boss' | 'victory' | 'endless' = 'none';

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
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute) {
      this.stopBgmLoop();
    } else if (this.currentTrack !== 'none') {
      const t = this.currentTrack;
      this.currentTrack = 'none';
      this.playBgm(t);
    }
  }

  public playBgm(track: 'none' | 'stage' | 'boss' | 'victory' | 'endless'): void {
    if (this.currentTrack === track && this.bgmTimer !== null) return;
    this.stopBgmLoop();
    this.currentTrack = track;
    if (track === 'none' || this.muted) return;

    this.bgmStep = 0;
    const tempoMs =
      track === 'boss' ? 128 : track === 'endless' ? 132 : track === 'victory' ? 145 : 148;

    // Funky GTA-meets-Double-Dragon 16-bit synth bass & lead patterns (Hz)
    const stageBass = [110, 0, 110, 130.8, 146.8, 0, 130.8, 98, 110, 0, 110, 164.8, 146.8, 130.8, 110, 98];
    const stageLead = [440, 0, 523.25, 0, 587.33, 523.25, 440, 0, 392, 440, 523.25, 0, 659.25, 587.33, 523.25, 0];

    const bossBass = [98, 98, 116.5, 98, 130.8, 98, 146.8, 130.8, 98, 98, 116.5, 130.8, 146.8, 130.8, 116.5, 98];
    const bossLead = [392, 0, 466.16, 392, 523.25, 0, 587.33, 523.25, 659.25, 587.33, 523.25, 466.16, 523.25, 0, 392, 0];

    // Upbeat 05:30 Morning Radio Calisthenics march-funk rhythm! ("1-2-3-4, 2-2-3-4!")
    const endlessBass = [130.8, 0, 196, 0, 146.8, 0, 196, 0, 164.8, 0, 196, 0, 174.6, 164.8, 146.8, 196];
    const endlessLead = [523.25, 523.25, 659.25, 783.99, 659.25, 0, 587.33, 659.25, 783.99, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 0];

    const victoryLead = [523.25, 659.25, 783.99, 1046.5, 0, 783.99, 1046.5, 0, 587.33, 739.99, 880, 1174.6, 0, 880, 1046.5, 0];
    const victoryBass = [130.8, 0, 164.8, 0, 196, 0, 164.8, 0, 146.8, 0, 185, 0, 196, 0, 130.8, 0];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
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

      if (bass[step] > 0) {
        this.tone(bass[step], 0.11, 'triangle', 0.085);
      }
      if (lead[step] > 0) {
        this.tone(lead[step], 0.09, 'square', 0.032);
      }
      // Crisp 16-bit snare/kick pulse
      if (step % 4 === 0) {
        this.pitchSweep(140, 42, 0.07, 'sine', 0.09);
      } else if (step % 4 === 2) {
        this.noiseBurst(0.04, 0.035);
      }
    }, tempoMs);
  }

  private stopBgmLoop(): void {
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

  private tone(freq: number, dur: number, type: OscillatorType, vol: number): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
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
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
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
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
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
