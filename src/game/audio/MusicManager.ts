import { audioEngine } from './AudioEngine';
import { MUSIC_TRACKS, type MusicTrackDefinition, type MusicTrackId } from './musicTracks';

interface ActiveTrackSlot {
  trackId: MusicTrackId;
  gainNode: GainNode | null;
  intervalId: number | null;
  audioEl: HTMLAudioElement | null;
  mediaSource: MediaElementAudioSourceNode | null;
  step: number;
  stopped: boolean;
}

/**
 * Professional Music Manager with:
 * - Zero duplicate track playback (same trackId never restarts on React rerenders)
 * - Smooth gain crossfades between tracks
 * - Optional external `.mp3`/`.ogg` streaming with automatic fallback to original procedural synth
 * - Multi-voice synthesis: warm pad chords, filtered lead melody, sub/synth bass, kick/snare/hi-hat kit
 * - Strict cleanup & autoplay unlock handling
 */
class MusicManagerService {
  private currentTrackId: MusicTrackId | null = null;
  private activeSlot: ActiveTrackSlot | null = null;
  private fadingSlots = new Set<ActiveTrackSlot>();
  private listeners = new Set<(track: MusicTrackDefinition | null) => void>();
  private initialized = false;

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;
    audioEngine.installAutoplayUnlock();
    audioEngine.onUnlocked(() => {
      if (this.currentTrackId && !this.activeSlot) {
        this.startTrackInternal(this.currentTrackId, 0.8);
      }
    });
  }

  public getCurrentTrack(): MusicTrackDefinition | null {
    return this.currentTrackId ? MUSIC_TRACKS[this.currentTrackId] : null;
  }

  public subscribe(listener: (track: MusicTrackDefinition | null) => void): () => void {
    this.listeners.add(listener);
    listener(this.getCurrentTrack());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const track = this.getCurrentTrack();
    this.listeners.forEach((fn) => fn(track));
  }

  /** Transitions smoothly to `trackId`; no-op if already playing that exact track! */
  public playTrack(trackId: MusicTrackId, fadeSeconds = 1.1): void {
    this.init();
    if (this.currentTrackId === trackId && this.activeSlot && !this.activeSlot.stopped) {
      return;
    }

    this.currentTrackId = trackId;
    this.emit();

    // Fade out existing slot cleanly
    if (this.activeSlot) {
      this.fadeOutAndDispose(this.activeSlot, Math.min(fadeSeconds, 1.4));
      this.activeSlot = null;
    }

    if (!audioEngine.settings.musicEnabled || audioEngine.settings.muted) {
      return;
    }

    this.startTrackInternal(trackId, fadeSeconds);
  }

  public syncPlaybackPreference(): void {
    const shouldPlay = audioEngine.settings.musicEnabled && !audioEngine.settings.muted;
    if (!shouldPlay) {
      if (this.activeSlot) {
        this.fadeOutAndDispose(this.activeSlot, 0.25);
        this.activeSlot = null;
      }
    } else if (this.currentTrackId && !this.activeSlot) {
      this.startTrackInternal(this.currentTrackId, 0.6);
    }
  }

  public stopAll(fadeSeconds = 0.3): void {
    this.currentTrackId = null;
    if (this.activeSlot) {
      this.fadeOutAndDispose(this.activeSlot, fadeSeconds);
      this.activeSlot = null;
    }
    this.fadingSlots.forEach((slot) => this.disposeSlot(slot));
    this.fadingSlots.clear();
    this.emit();
  }

  private startTrackInternal(trackId: MusicTrackId, fadeSeconds: number): void {
    const ctx = audioEngine.ensureContext();
    const bus = audioEngine.getMusicBus();
    if (!ctx || !bus) return;

    const def = MUSIC_TRACKS[trackId];
    const slotGain = ctx.createGain();
    slotGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    slotGain.gain.exponentialRampToValueAtTime(def.intensity, ctx.currentTime + Math.max(0.12, fadeSeconds));
    slotGain.connect(bus);

    const slot: ActiveTrackSlot = {
      trackId,
      gainNode: slotGain,
      intervalId: null,
      audioEl: null,
      mediaSource: null,
      step: 0,
      stopped: false,
    };
    this.activeSlot = slot;

    // If user later provides an external licensed audio file URL, stream it w/ graceful fallback!
    if (def.externalFileUrl) {
      try {
        const el = new Audio(def.externalFileUrl);
        el.loop = def.loop;
        el.crossOrigin = 'anonymous';
        const src = ctx.createMediaElementSource(el);
        src.connect(slotGain);
        slot.audioEl = el;
        slot.mediaSource = src;
        el.play().catch(() => {
          if (!slot.stopped) {
            this.cleanupAudioEl(slot);
            this.startProceduralSequencer(slot, def, ctx, slotGain);
          }
        });
        return;
      } catch {
        this.cleanupAudioEl(slot);
      }
    }

    this.startProceduralSequencer(slot, def, ctx, slotGain);
  }

  private startProceduralSequencer(
    slot: ActiveTrackSlot,
    def: MusicTrackDefinition,
    ctx: AudioContext,
    slotGain: GainNode
  ): void {
    const eighthMs = Math.round((60 / def.bpm / 2) * 1000);
    const stepSec = eighthMs / 1000;

    const tick = () => {
      if (slot.stopped || !audioEngine.settings.musicEnabled || audioEngine.settings.muted) return;
      if (ctx.state !== 'running') return;

      const s = slot.step;
      const barStep = s % 8;
      const now = ctx.currentTime;

      // 1. Warm chord pad every bar (8 eighth-note steps)
      if (barStep === 0) {
        const chordIdx = Math.floor(s / 8) % def.chords.length;
        const chord = def.chords[chordIdx];
        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          const filt = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = def.padWave;
          osc.frequency.setValueAtTime(freq, now);
          filt.type = 'lowpass';
          filt.frequency.setValueAtTime(def.padWave === 'sawtooth' ? 920 : 1400, now);
          const dur = stepSec * 7.8;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.08, now + 0.14);
          g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
          osc.connect(filt);
          filt.connect(g);
          g.connect(slotGain);
          osc.start(now);
          osc.stop(now + dur + 0.05);
        });
      }

      // 2. Melodic lead voice
      const mFreq = def.melody[s % def.melody.length];
      if (mFreq > 0) {
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = def.leadWave;
        osc.frequency.setValueAtTime(mFreq, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(2200, now);
        const dur = stepSec * 1.45;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(filt);
        filt.connect(g);
        g.connect(slotGain);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      }

      // 3. Bass pulse
      const bFreq = def.bass[barStep];
      if (bFreq > 0) {
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = def.bassWave;
        osc.frequency.setValueAtTime(bFreq, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(420, now);
        const dur = stepSec * 0.92;
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(filt);
        filt.connect(g);
        g.connect(slotGain);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }

      // 4. Drum kit (Kick / Snare / Hi-Hat)
      if (def.drumPattern.kick[barStep]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
        g.gain.setValueAtTime(0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g);
        g.connect(slotGain);
        osc.start(now);
        osc.stop(now + 0.18);
      }
      if (def.drumPattern.snare[barStep]) {
        this.playDrumNoise(ctx, slotGain, 0.11, 1800, 0.12);
      }
      if (def.drumPattern.hat[barStep]) {
        this.playDrumNoise(ctx, slotGain, 0.035, 6500, 0.045, 'highpass');
      }

      slot.step += 1;

      // Non-looping fanfare / defeat stingers stop gracefully after 16 steps (2 bars)
      if (!def.loop && slot.step >= 16) {
        if (slot.intervalId !== null) {
          window.clearInterval(slot.intervalId);
          slot.intervalId = null;
        }
      }
    };

    tick();
    slot.intervalId = window.setInterval(tick, eighthMs);
  }

  private playDrumNoise(
    ctx: AudioContext,
    dest: AudioNode,
    duration: number,
    freq: number,
    vol: number,
    filterType: BiquadFilterType = 'bandpass'
  ): void {
    const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 1.9);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start();
    src.stop(ctx.currentTime + duration + 0.01);
  }

  private fadeOutAndDispose(slot: ActiveTrackSlot, durationSec: number): void {
    this.fadingSlots.add(slot);
    if (slot.intervalId !== null) {
      window.clearInterval(slot.intervalId);
      slot.intervalId = null;
    }
    const ctx = audioEngine.getContext();
    if (ctx && slot.gainNode) {
      const now = ctx.currentTime;
      slot.gainNode.gain.cancelScheduledValues(now);
      slot.gainNode.gain.setValueAtTime(Math.max(0.0001, slot.gainNode.gain.value), now);
      slot.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.08, durationSec));
    }
    window.setTimeout(() => {
      this.disposeSlot(slot);
      this.fadingSlots.delete(slot);
    }, Math.max(100, durationSec * 1000 + 60));
  }

  private cleanupAudioEl(slot: ActiveTrackSlot): void {
    if (slot.audioEl) {
      slot.audioEl.pause();
      slot.audioEl.src = '';
      slot.audioEl = null;
    }
    if (slot.mediaSource) {
      try {
        slot.mediaSource.disconnect();
      } catch {
        // ignore
      }
      slot.mediaSource = null;
    }
  }

  private disposeSlot(slot: ActiveTrackSlot): void {
    slot.stopped = true;
    if (slot.intervalId !== null) {
      window.clearInterval(slot.intervalId);
      slot.intervalId = null;
    }
    this.cleanupAudioEl(slot);
    if (slot.gainNode) {
      try {
        slot.gainNode.disconnect();
      } catch {
        // ignore
      }
      slot.gainNode = null;
    }
  }
}

export const musicManager = new MusicManagerService();
