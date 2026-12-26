import type { WeaponId } from '../types';

export type MusicMood = 'none' | 'menu' | 'lobby' | 'match' | 'victory' | 'defeat';

export interface AudioVolumes {
  master: number; // 0..1
  music: number;  // 0..1
  sfx: number;    // 0..1
  muted: boolean;
}

/**
 * Complete Phase 9 Procedural Web Audio Engine:
 * - Zero external audio assets required; degrades silently if blocked.
 * - Distinct gunfire synthesis for ALL 6 weapon classes (AR, SMG, Shotgun, Sniper, Pistol, Melee).
 * - Footsteps, jump, land, explosions, vehicle engine pulse, zone warning, pickups & healing.
 * - Mood-driven ambient background music synthesizer (Menu, Lobby, Match, Victory, Defeat).
 * - Master, Music, SFX, and Mute volume controls.
 */
class SoundEffectsEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private currentMood: MusicMood = 'none';
  private stepIdx = 0;

  public enabled = true;
  public volumes: AudioVolumes = {
    master: 0.75,
    music: 0.35,
    sfx: 0.85,
    muted: false,
  };

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.volumes.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain.connect(this.masterGain);
        this.musicGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.applyVolumes();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolumes(next: Partial<AudioVolumes>): void {
    this.volumes = { ...this.volumes, ...next };
    this.applyVolumes();
    if (this.volumes.muted) {
      this.stopMusicTimer();
    } else if (this.currentMood !== 'none' && this.musicTimer === null) {
      this.startMusicLoop(this.currentMood);
    }
  }

  private applyVolumes(): void {
    if (!this.masterGain || !this.sfxGain || !this.musicGain) return;
    this.masterGain.gain.value = this.volumes.muted ? 0 : this.volumes.master;
    this.sfxGain.gain.value = this.volumes.sfx;
    this.musicGain.gain.value = this.volumes.music * 0.28;
  }

  private playNoiseBurst(duration: number, filterFreq: number, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 1.7);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    dest: 'sfx' | 'music' = 'sfx'
  ): void {
    const ctx = this.ensureContext();
    const target = dest === 'music' ? this.musicGain : this.sfxGain;
    if (!ctx || !target) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(target);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playShot(weaponId: WeaponId): void {
    switch (weaponId) {
      case 'assault-rifle':
        this.playNoiseBurst(0.11, 2200, 0.16);
        this.playTone(190, 65, 0.08, 'sawtooth', 0.08);
        break;
      case 'smg':
        this.playNoiseBurst(0.06, 3200, 0.12);
        this.playTone(340, 120, 0.045, 'square', 0.06);
        break;
      case 'shotgun':
        this.playNoiseBurst(0.24, 1400, 0.28);
        this.playTone(125, 36, 0.19, 'sawtooth', 0.18);
        break;
      case 'sniper-rifle':
        this.playNoiseBurst(0.3, 1600, 0.26);
        this.playTone(155, 38, 0.24, 'triangle', 0.16);
        break;
      case 'pistol':
        this.playNoiseBurst(0.08, 2800, 0.13);
        this.playTone(320, 110, 0.06, 'square', 0.06);
        break;
      case 'melee':
        this.playNoiseBurst(0.12, 1100, 0.08);
        this.playTone(540, 180, 0.12, 'sine', 0.08);
        break;
    }
  }

  public playFootstep(): void {
    this.playNoiseBurst(0.045, 700, 0.04);
  }

  public playJump(): void {
    this.playTone(190, 380, 0.11, 'sine', 0.06);
  }

  public playLand(): void {
    this.playNoiseBurst(0.08, 520, 0.09);
    this.playTone(110, 50, 0.08, 'triangle', 0.07);
  }

  public playExplosion(): void {
    this.playNoiseBurst(0.55, 900, 0.32);
    this.playTone(95, 28, 0.45, 'sawtooth', 0.22);
  }

  public playZoneWarning(): void {
    this.playTone(440, 320, 0.18, 'triangle', 0.08);
  }

  public playEmptyClick(): void {
    this.playTone(900, 420, 0.04, 'square', 0.06);
  }

  public playReload(): void {
    this.playTone(320, 520, 0.08, 'triangle', 0.06);
    window.setTimeout(() => this.playTone(580, 420, 0.06, 'triangle', 0.05), 110);
  }

  public playHit(critical = false): void {
    this.playTone(critical ? 1280 : 880, critical ? 1680 : 620, critical ? 0.09 : 0.055, 'triangle', 0.09);
  }

  public playTargetBreak(): void {
    this.playTone(620, 110, 0.22, 'sawtooth', 0.1);
    this.playNoiseBurst(0.16, 1800, 0.12);
  }

  public playPickup(): void {
    this.playTone(520, 780, 0.09, 'sine', 0.08);
    window.setTimeout(() => this.playTone(780, 1040, 0.1, 'sine', 0.07), 70);
  }

  public playHeal(): void {
    this.playTone(440, 880, 0.25, 'sine', 0.08);
  }

  public playAirdropAlert(): void {
    this.playTone(523, 659, 0.22, 'triangle', 0.09);
    window.setTimeout(() => this.playTone(659, 784, 0.28, 'triangle', 0.09), 210);
  }

  public setMusicMood(mood: MusicMood): void {
    if (mood === this.currentMood) return;
    this.currentMood = mood;
    this.stopMusicTimer();
    if (mood === 'none' || this.volumes.muted || !this.enabled) return;
    this.startMusicLoop(mood);
  }

  private stopMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startMusicLoop(mood: MusicMood): void {
    const patterns: Record<Exclude<MusicMood, 'none'>, { notes: number[]; tempoMs: number; wave: OscillatorType }> = {
      menu: { notes: [262, 330, 392, 523, 392, 330], tempoMs: 420, wave: 'triangle' },
      lobby: { notes: [294, 349, 440, 392, 349, 330], tempoMs: 360, wave: 'sine' },
      match: { notes: [147, 147, 175, 196, 147, 220], tempoMs: 280, wave: 'triangle' },
      victory: { notes: [392, 494, 587, 784], tempoMs: 240, wave: 'triangle' },
      defeat: { notes: [262, 233, 208, 175], tempoMs: 420, wave: 'sine' },
    };
    const cfg = patterns[mood as Exclude<MusicMood, 'none'>];
    if (!cfg) return;

    this.stepIdx = 0;
    this.musicTimer = window.setInterval(() => {
      if (this.volumes.muted || !this.enabled) return;
      const note = cfg.notes[this.stepIdx % cfg.notes.length];
      this.stepIdx += 1;
      this.playTone(note, note * 0.995, (cfg.tempoMs / 1000) * 0.92, cfg.wave, 0.24, 'music');
    }, cfg.tempoMs);
  }
}

export const soundFx = new SoundEffectsEngine();
