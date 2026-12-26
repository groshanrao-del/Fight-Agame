import { audioEngine } from '../audio/AudioEngine';
import { musicManager } from '../audio/MusicManager';
import type { MusicTrackId } from '../audio/musicTracks';
import type { WeaponId } from '../types';

export type MusicMood = 'none' | 'menu' | 'lobby' | 'match' | 'victory' | 'defeat';

export interface AudioVolumes {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
  musicEnabled?: boolean;
  sfxEnabled?: boolean;
}

/**
 * Complete Sound Effects Engine (backwards-compatible with all Phases 1–12 callers):
 * - Routed through `audioEngine` central mixer buses (Master / SFX / Mute / SFX Enable).
 * - Supports ALL weapon, movement, UI, progression, vehicle, parachute, grenade,
 *   victory/defeat, elimination, and positional 3D spatial sounds.
 * - Delegates music mood switches cleanly to `musicManager`.
 */
class SoundEffectsEngine {
  public enabled = true;

  public setVolumes(next: Partial<AudioVolumes>): void {
    audioEngine.updateSettings({
      masterVolume: next.master ?? audioEngine.settings.masterVolume,
      musicVolume: next.music ?? audioEngine.settings.musicVolume,
      sfxVolume: next.sfx ?? audioEngine.settings.sfxVolume,
      muted: next.muted ?? audioEngine.settings.muted,
      musicEnabled: next.musicEnabled ?? audioEngine.settings.musicEnabled,
      sfxEnabled: next.sfxEnabled ?? audioEngine.settings.sfxEnabled,
    });
    musicManager.syncPlaybackPreference();
  }

  private canPlaySfx(): boolean {
    return this.enabled && !audioEngine.settings.muted && audioEngine.settings.sfxEnabled;
  }

  private playNoiseBurst(
    duration: number,
    filterFreq: number,
    volume: number,
    worldPos?: { x: number; y: number; z: number }
  ): void {
    if (!this.canPlaySfx()) return;
    const ctx = audioEngine.ensureContext();
    const bus = audioEngine.getSfxBus();
    if (!ctx || !bus) return;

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
    if (worldPos) {
      const panner = audioEngine.createPanner(worldPos);
      if (panner) {
        gain.connect(panner);
        panner.connect(bus);
      } else {
        gain.connect(bus);
      }
    } else {
      gain.connect(bus);
    }
    src.start(now);
    src.stop(now + duration);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    worldPos?: { x: number; y: number; z: number }
  ): void {
    if (!this.canPlaySfx()) return;
    const ctx = audioEngine.ensureContext();
    const bus = audioEngine.getSfxBus();
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    if (worldPos) {
      const panner = audioEngine.createPanner(worldPos);
      if (panner) {
        gain.connect(panner);
        panner.connect(bus);
      } else {
        gain.connect(bus);
      }
    } else {
      gain.connect(bus);
    }
    osc.start(now);
    osc.stop(now + duration);
  }

  // === Weapons (optional 3D world position for spatial panning) ===
  public playShot(weaponId: WeaponId, worldPos?: { x: number; y: number; z: number }): void {
    switch (weaponId) {
      case 'assault-rifle':
        this.playNoiseBurst(0.11, 2200, 0.16, worldPos);
        this.playTone(190, 65, 0.08, 'sawtooth', 0.08, worldPos);
        break;
      case 'smg':
        this.playNoiseBurst(0.06, 3200, 0.12, worldPos);
        this.playTone(340, 120, 0.045, 'square', 0.06, worldPos);
        break;
      case 'shotgun':
        this.playNoiseBurst(0.24, 1400, 0.28, worldPos);
        this.playTone(125, 36, 0.19, 'sawtooth', 0.18, worldPos);
        break;
      case 'sniper-rifle':
        this.playNoiseBurst(0.3, 1600, 0.26, worldPos);
        this.playTone(155, 38, 0.24, 'triangle', 0.16, worldPos);
        break;
      case 'pistol':
        this.playNoiseBurst(0.08, 2800, 0.13, worldPos);
        this.playTone(320, 110, 0.06, 'square', 0.06, worldPos);
        break;
      case 'melee':
        this.playNoiseBurst(0.12, 1100, 0.08, worldPos);
        this.playTone(540, 180, 0.12, 'sine', 0.08, worldPos);
        break;
    }
  }

  public playBulletImpact(worldPos?: { x: number; y: number; z: number }): void {
    this.playNoiseBurst(0.06, 3600, 0.09, worldPos);
    this.playTone(900, 260, 0.05, 'triangle', 0.05, worldPos);
  }

  public playGrenade(worldPos?: { x: number; y: number; z: number }): void {
    this.playTone(180, 90, 0.18, 'triangle', 0.08, worldPos);
    window.setTimeout(() => this.playExplosion(worldPos), 650);
  }

  public playExplosion(worldPos?: { x: number; y: number; z: number }): void {
    this.playNoiseBurst(0.55, 900, 0.34, worldPos);
    this.playTone(95, 28, 0.45, 'sawtooth', 0.24, worldPos);
  }

  // === Movement & Vehicles ===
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

  public playVehicleEngine(speedRatio = 0.4): void {
    const pitch = 68 + Math.min(1, Math.max(0, speedRatio)) * 95;
    this.playTone(pitch, pitch * 1.05, 0.14, 'sawtooth', 0.045);
  }

  public playParachuteOpen(): void {
    this.playNoiseBurst(0.32, 1600, 0.16);
    this.playTone(260, 140, 0.24, 'sine', 0.06);
  }

  // === UI & Progression ===
  public playButtonClick(): void {
    this.playTone(620, 440, 0.045, 'triangle', 0.055);
  }

  public playMenuNav(): void {
    this.playTone(480, 680, 0.06, 'sine', 0.05);
  }

  public playCharSelect(): void {
    this.playTone(392, 587.33, 0.11, 'triangle', 0.075);
    window.setTimeout(() => this.playTone(587.33, 783.99, 0.14, 'triangle', 0.06), 65);
  }

  public playCountdownTick(urgent = false): void {
    this.playTone(urgent ? 880 : 520, urgent ? 960 : 520, urgent ? 0.16 : 0.09, 'square', urgent ? 0.1 : 0.06);
  }

  public playElimination(): void {
    this.playTone(740, 320, 0.14, 'sawtooth', 0.09);
    window.setTimeout(() => this.playTone(987, 1318, 0.16, 'triangle', 0.08), 80);
  }

  public playVictory(): void {
    [392, 523.25, 659.25, 783.99].forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, n, 0.24, 'triangle', 0.09), idx * 110);
    });
  }

  public playDefeat(): void {
    [330, 293.66, 261.63, 220].forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, n * 0.96, 0.26, 'sine', 0.085), idx * 140);
    });
  }

  public playLevelUp(): void {
    [440, 554.37, 659.25, 880].forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, n, 0.18, 'triangle', 0.09), idx * 75);
    });
  }

  public playMapUnlock(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, n * 1.01, 0.22, 'sine', 0.1), idx * 90);
    });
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
    this.playParachuteOpen();
    this.playTone(523, 659, 0.22, 'triangle', 0.09);
    window.setTimeout(() => this.playTone(659, 784, 0.28, 'triangle', 0.09), 210);
  }

  // === Backwards-compatible Music API ===
  public setMusicMood(mood: MusicMood): void {
    if (mood === 'none') {
      musicManager.stopAll();
      return;
    }
    const map: Record<Exclude<MusicMood, 'none'>, MusicTrackId> = {
      menu: 'menu',
      lobby: 'lobby',
      match: 'gameplay',
      victory: 'victory',
      defeat: 'defeat',
    };
    musicManager.playTrack(map[mood]);
  }
}

export const soundFx = new SoundEffectsEngine();
