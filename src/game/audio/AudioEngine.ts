/**
 * Central Web Audio Engine managing:
 * - Lazy AudioContext creation & browser autoplay unlocking on first user interaction
 * - Independent Master, Music, SFX, Mute-All, Music-Enable & SFX-Enable gain buses
 * - Spatial 3D AudioListener updates for positional world SFX (gunfire, explosions, impacts)
 */
class CoreAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private unlocked = false;
  private unlockBound = false;

  public settings = {
    masterVolume: 0.75,
    musicVolume: 0.35,
    sfxVolume: 0.85,
    muted: false,
    musicEnabled: true,
    sfxEnabled: true,
  };

  private unlockListeners = new Set<() => void>();

  public installAutoplayUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;

    const unlock = () => {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        this.unlocked = true;
        this.unlockListeners.forEach((cb) => cb());
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  public onUnlocked(cb: () => void): () => void {
    this.unlockListeners.add(cb);
    if (this.unlocked) cb();
    return () => {
      this.unlockListeners.delete(cb);
    };
  }

  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.applyGains();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended' && this.unlocked) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getContext(): AudioContext | null {
    return this.ctx;
  }

  public getMusicBus(): GainNode | null {
    const ctx = this.ensureContext();
    return ctx ? this.musicGain : null;
  }

  public getSfxBus(): GainNode | null {
    const ctx = this.ensureContext();
    return ctx ? this.sfxGain : null;
  }

  public updateSettings(partial: Partial<typeof this.settings>): void {
    this.settings = { ...this.settings, ...partial };
    this.applyGains();
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const masterVal = this.settings.muted ? 0 : Math.max(0, Math.min(1, this.settings.masterVolume));
    const musicVal = this.settings.musicEnabled ? Math.max(0, Math.min(1, this.settings.musicVolume)) * 0.42 : 0;
    const sfxVal = this.settings.sfxEnabled ? Math.max(0, Math.min(1, this.settings.sfxVolume)) : 0;

    this.masterGain.gain.setTargetAtTime(masterVal, now, 0.04);
    this.musicGain.gain.setTargetAtTime(musicVal, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(sfxVal, now, 0.04);
  }

  /** Syncs Web Audio 3D listener with the active Three.js camera for stereo spatial SFX. */
  public updateListener(
    pos: { x: number; y: number; z: number },
    fwd: { x: number; y: number; z: number },
    up: { x: number; y: number; z: number } = { x: 0, y: 1, z: 0 }
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const l = ctx.listener;
    if (l.positionX) {
      l.positionX.value = pos.x;
      l.positionY.value = pos.y;
      l.positionZ.value = pos.z;
      l.forwardX.value = fwd.x;
      l.forwardY.value = fwd.y;
      l.forwardZ.value = fwd.z;
      l.upX.value = up.x;
      l.upY.value = up.y;
      l.upZ.value = up.z;
    } else if (typeof l.setPosition === 'function') {
      l.setPosition(pos.x, pos.y, pos.z);
      l.setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z);
    }
  }

  public createPanner(pos: { x: number; y: number; z: number }): PannerNode | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 5;
    panner.maxDistance = 120;
    panner.rolloffFactor = 1.1;
    if (panner.positionX) {
      panner.positionX.value = pos.x;
      panner.positionY.value = pos.y;
      panner.positionZ.value = pos.z;
    } else if (typeof panner.setPosition === 'function') {
      panner.setPosition(pos.x, pos.y, pos.z);
    }
    return panner;
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
    }
  }
}

export const audioEngine = new CoreAudioEngine();
