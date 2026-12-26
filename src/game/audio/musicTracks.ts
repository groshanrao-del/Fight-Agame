export type MusicTrackId =
  | 'menu'
  | 'character-select'
  | 'lobby'
  | 'countdown'
  | 'gameplay'
  | 'battle'
  | 'final-zone'
  | 'victory'
  | 'defeat'
  | 'map-green-valley'
  | 'map-desert-storm'
  | 'map-dark-forest'
  | 'map-frozen-fortress'
  | 'map-volcano-island';

export interface MusicTrackDefinition {
  id: MusicTrackId;
  title: string;
  style: string;
  bpm: number;
  loop: boolean;
  /** Optional licensed external audio file path (e.g. '/audio/music/menu/horizon-call.mp3'). */
  externalFileUrl?: string;
  /** Chord root frequencies (Hz) cycled 1 chord per bar (4 beats). */
  chords: number[][];
  /** Melodic step offsets in Hz (0 = rest), 16 steps = 2 bars of eighth notes. */
  melody: number[];
  /** Bass note Hz per beat (8 steps = 2 bars). */
  bass: number[];
  padWave: OscillatorType;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  drumPattern: {
    kick: boolean[];   // 8 eighth-note steps
    snare: boolean[];  // 8 eighth-note steps
    hat: boolean[];    // 8 eighth-note steps
  };
  intensity: number;   // 0.3..1.0 mix scalar
}

/**
 * 14 genuinely distinct original procedural compositions (different keys,
 * tempos, chord progressions, basslines, timbres, and drum patterns).
 * Zero copyrighted assets; external `.mp3`/`.ogg` overrides supported via `externalFileUrl`.
 */
export const MUSIC_TRACKS: Record<MusicTrackId, MusicTrackDefinition> = {
  menu: {
    id: 'menu',
    title: 'Horizon Call',
    style: 'Cinematic Electronic Adventure',
    bpm: 106,
    loop: true,
    chords: [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [196.0, 246.94, 293.66], // G
      [164.81, 196.0, 246.94], // Em
    ],
    melody: [440, 0, 523.25, 659.25, 587.33, 0, 523.25, 0, 392, 0, 440, 523.25, 659.25, 0, 783.99, 0],
    bass: [110, 0, 110, 0, 87.31, 0, 98, 0],
    padWave: 'triangle',
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    drumPattern: {
      kick: [true, false, false, false, true, false, false, false],
      snare: [false, false, false, false, true, false, false, false],
      hat: [true, false, true, true, true, false, true, false],
    },
    intensity: 0.72,
  },
  'character-select': {
    id: 'character-select',
    title: 'Hero Forge',
    style: 'Synth Showcase',
    bpm: 116,
    loop: true,
    chords: [
      [196.0, 246.94, 293.66], // G
      [164.81, 196.0, 246.94], // Em
      [130.81, 164.81, 196.0], // C
      [146.83, 185.0, 220.0],  // D
    ],
    melody: [392, 493.88, 587.33, 0, 493.88, 659.25, 587.33, 0, 523.25, 659.25, 783.99, 0, 587.33, 0, 440, 0],
    bass: [98, 98, 82.41, 82.41, 65.41, 65.41, 73.42, 98],
    padWave: 'sine',
    leadWave: 'square',
    bassWave: 'sawtooth',
    drumPattern: {
      kick: [true, false, false, true, true, false, false, false],
      snare: [false, false, true, false, false, false, true, false],
      hat: [true, true, true, true, true, true, true, true],
    },
    intensity: 0.68,
  },
  lobby: {
    id: 'lobby',
    title: 'Squad Assemble',
    style: 'Tactical Groove',
    bpm: 98,
    loop: true,
    chords: [
      [146.83, 174.61, 220.0], // Dm
      [116.54, 146.83, 174.61], // Bb
      [130.81, 164.81, 196.0], // C
      [110.0, 130.81, 164.81], // Am
    ],
    melody: [293.66, 0, 349.23, 0, 440, 0, 392, 349.23, 329.63, 0, 293.66, 0, 261.63, 0, 329.63, 0],
    bass: [73.42, 0, 73.42, 58.27, 65.41, 0, 55.0, 0],
    padWave: 'sine',
    leadWave: 'triangle',
    bassWave: 'sine',
    drumPattern: {
      kick: [true, false, false, false, false, false, true, false],
      snare: [false, false, false, false, true, false, false, false],
      hat: [false, true, false, true, false, true, true, false],
    },
    intensity: 0.58,
  },
  countdown: {
    id: 'countdown',
    title: 'Drop Sequence',
    style: 'Urgent Percussion Pulse',
    bpm: 136,
    loop: true,
    chords: [
      [146.83, 220.0, 293.66], // D5
      [155.56, 233.08, 311.13], // Eb5 tension
    ],
    melody: [587.33, 0, 587.33, 0, 622.25, 0, 698.46, 0, 587.33, 0, 880, 0, 698.46, 622.25, 587.33, 0],
    bass: [73.42, 73.42, 73.42, 73.42, 77.78, 77.78, 82.41, 87.31],
    padWave: 'sawtooth',
    leadWave: 'square',
    bassWave: 'sawtooth',
    drumPattern: {
      kick: [true, false, true, false, true, false, true, true],
      snare: [false, false, true, false, false, false, true, false],
      hat: [true, true, true, true, true, true, true, true],
    },
    intensity: 0.85,
  },
  gameplay: {
    id: 'gameplay',
    title: 'Island Stride',
    style: 'Electronic Adventure',
    bpm: 112,
    loop: true,
    chords: [
      [261.63, 329.63, 392.0], // C
      [196.0, 246.94, 293.66], // G
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
    ],
    melody: [523.25, 0, 659.25, 587.33, 523.25, 0, 392, 0, 440, 0, 523.25, 440, 392, 0, 329.63, 0],
    bass: [130.81, 0, 98, 0, 110, 0, 87.31, 98],
    padWave: 'triangle',
    leadWave: 'triangle',
    bassWave: 'triangle',
    drumPattern: {
      kick: [true, false, false, false, true, false, false, true],
      snare: [false, false, true, false, false, false, true, false],
      hat: [true, false, true, false, true, false, true, false],
    },
    intensity: 0.62,
  },
  battle: {
    id: 'battle',
    title: 'Firefight Protocol',
    style: 'Energetic Combat Percussion',
    bpm: 144,
    loop: true,
    chords: [
      [164.81, 196.0, 246.94], // Em
      [130.81, 164.81, 196.0], // C
      [146.83, 185.0, 220.0],  // D
      [123.47, 155.56, 185.0], // B
    ],
    melody: [659.25, 0, 659.25, 783.99, 739.99, 0, 659.25, 587.33, 523.25, 0, 659.25, 0, 739.99, 783.99, 987.77, 0],
    bass: [82.41, 82.41, 82.41, 65.41, 73.42, 73.42, 61.74, 73.42],
    padWave: 'sawtooth',
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    drumPattern: {
      kick: [true, true, false, true, true, false, true, false],
      snare: [false, false, true, false, false, true, true, false],
      hat: [true, true, true, true, true, true, true, true],
    },
    intensity: 0.9,
  },
  'final-zone': {
    id: 'final-zone',
    title: 'Last Circle',
    style: 'Suspenseful Final Battle',
    bpm: 150,
    loop: true,
    chords: [
      [138.59, 164.81, 207.65], // C#m
      [130.81, 155.56, 196.0],  // Cm tension
      [123.47, 146.83, 185.0],  // Bm
      [116.54, 146.83, 174.61], // Bb
    ],
    melody: [554.37, 0, 523.25, 0, 493.88, 0, 659.25, 554.37, 493.88, 0, 466.16, 0, 554.37, 622.25, 659.25, 0],
    bass: [69.3, 69.3, 65.41, 65.41, 61.74, 61.74, 58.27, 69.3],
    padWave: 'sawtooth',
    leadWave: 'square',
    bassWave: 'sawtooth',
    drumPattern: {
      kick: [true, false, true, true, true, false, true, true],
      snare: [false, true, false, true, false, true, false, true],
      hat: [true, true, true, true, true, true, true, true],
    },
    intensity: 0.96,
  },
  victory: {
    id: 'victory',
    title: "Champion's Fanfare",
    style: 'Triumphant Orchestral',
    bpm: 118,
    loop: false,
    chords: [
      [261.63, 329.63, 392.0], // C
      [196.0, 246.94, 293.66], // G
      [220.0, 261.63, 329.63], // Am
      [261.63, 329.63, 523.25], // C high resolve
    ],
    melody: [392, 523.25, 659.25, 783.99, 0, 659.25, 783.99, 1046.5, 0, 0, 1046.5, 0, 0, 0, 0, 0],
    bass: [130.81, 0, 98, 0, 110, 0, 130.81, 0],
    padWave: 'triangle',
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    drumPattern: {
      kick: [true, false, false, true, true, false, false, false],
      snare: [false, false, true, false, true, false, true, true],
      hat: [true, false, true, false, true, false, false, false],
    },
    intensity: 0.85,
  },
  defeat: {
    id: 'defeat',
    title: 'Fallen Ember',
    style: 'Somber Orchestral Ambient',
    bpm: 76,
    loop: false,
    chords: [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [146.83, 174.61, 220.0], // Dm
      [164.81, 196.0, 246.94], // Em
    ],
    melody: [440, 0, 392, 0, 349.23, 0, 329.63, 0, 293.66, 0, 261.63, 0, 246.94, 0, 220, 0],
    bass: [110, 0, 87.31, 0, 73.42, 0, 82.41, 0],
    padWave: 'sine',
    leadWave: 'sine',
    bassWave: 'sine',
    drumPattern: {
      kick: [true, false, false, false, false, false, false, false],
      snare: [false, false, false, false, false, false, false, false],
      hat: [false, false, false, false, false, false, false, false],
    },
    intensity: 0.56,
  },
  'map-green-valley': {
    id: 'map-green-valley',
    title: 'Emerald Breeze',
    style: 'Adventurous Forest & Nature',
    bpm: 108,
    loop: true,
    chords: [
      [174.61, 220.0, 261.63], // F
      [261.63, 329.63, 392.0], // C
      [146.83, 174.61, 220.0], // Dm
      [233.08, 293.66, 349.23], // Bb
    ],
    melody: [523.25, 0, 587.33, 698.46, 659.25, 0, 523.25, 0, 440, 523.25, 587.33, 0, 523.25, 0, 349.23, 0],
    bass: [87.31, 0, 130.81, 0, 73.42, 0, 116.54, 0],
    padWave: 'sine',
    leadWave: 'triangle',
    bassWave: 'sine',
    drumPattern: {
      kick: [true, false, false, false, true, false, false, false],
      snare: [false, false, false, false, true, false, false, false],
      hat: [true, false, true, false, true, false, true, true],
    },
    intensity: 0.58,
  },
  'map-desert-storm': {
    id: 'map-desert-storm',
    title: 'Dune Mirage',
    style: 'Desert Adventure & Percussion',
    bpm: 118,
    loop: true,
    // D Phrygian dominant feel (D - Eb - F# - G - A - Bb - C)
    chords: [
      [146.83, 185.0, 220.0],  // D
      [155.56, 196.0, 233.08], // Eb
      [146.83, 185.0, 220.0],  // D
      [130.81, 155.56, 196.0], // Cm
    ],
    melody: [293.66, 311.13, 369.99, 0, 440, 369.99, 311.13, 0, 293.66, 0, 369.99, 392, 311.13, 0, 293.66, 0],
    bass: [73.42, 0, 73.42, 77.78, 73.42, 0, 65.41, 77.78],
    padWave: 'triangle',
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    drumPattern: {
      kick: [true, false, true, false, true, false, false, true],
      snare: [false, true, false, false, true, false, true, false],
      hat: [true, true, false, true, true, true, false, true],
    },
    intensity: 0.68,
  },
  'map-dark-forest': {
    id: 'map-dark-forest',
    title: 'Whispering Pines',
    style: 'Mysterious Suspenseful Ambient',
    bpm: 84,
    loop: true,
    chords: [
      [164.81, 196.0, 246.94], // Em
      [130.81, 164.81, 196.0], // C
      [123.47, 146.83, 185.0], // Bm
      [138.59, 164.81, 207.65], // C#dim-ish color
    ],
    melody: [329.63, 0, 0, 392, 0, 0, 311.13, 0, 246.94, 0, 0, 293.66, 0, 0, 246.94, 0],
    bass: [82.41, 0, 0, 0, 65.41, 0, 61.74, 0],
    padWave: 'sine',
    leadWave: 'sine',
    bassWave: 'sine',
    drumPattern: {
      kick: [true, false, false, false, false, false, false, false],
      snare: [false, false, false, false, false, false, true, false],
      hat: [false, false, true, false, false, false, true, false],
    },
    intensity: 0.5,
  },
  'map-frozen-fortress': {
    id: 'map-frozen-fortress',
    title: 'Arctic Citadel',
    style: 'Cold Atmospheric Orchestral',
    bpm: 94,
    loop: true,
    chords: [
      [233.08, 277.18, 349.23], // Bbm
      [174.61, 207.65, 261.63], // Fm
      [185.0, 233.08, 277.18],  // Gb
      [207.65, 261.63, 311.13], // Ab
    ],
    melody: [466.16, 0, 698.46, 0, 622.25, 0, 554.37, 0, 415.3, 0, 554.37, 622.25, 698.46, 0, 830.61, 0],
    bass: [58.27, 0, 0, 87.31, 92.5, 0, 103.83, 0],
    padWave: 'sine',
    leadWave: 'triangle',
    bassWave: 'triangle',
    drumPattern: {
      kick: [true, false, false, false, false, false, true, false],
      snare: [false, false, false, false, true, false, false, false],
      hat: [true, false, false, true, true, false, false, true],
    },
    intensity: 0.62,
  },
  'map-volcano-island': {
    id: 'map-volcano-island',
    title: 'Caldera Rising',
    style: 'Intense Dramatic Volcanic',
    bpm: 132,
    loop: true,
    chords: [
      [110.0, 164.81, 220.0], // A5 power
      [116.54, 174.61, 233.08], // Bb5
      [98.0, 146.83, 196.0],  // G5
      [103.83, 155.56, 207.65], // Ab5
    ],
    melody: [220, 0, 329.63, 293.66, 233.08, 0, 220, 0, 196, 0, 293.66, 261.63, 220, 0, 233.08, 0],
    bass: [55, 55, 58.27, 58.27, 49, 49, 51.91, 55],
    padWave: 'sawtooth',
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    drumPattern: {
      kick: [true, false, true, false, true, true, false, true],
      snare: [false, false, true, false, false, false, true, false],
      hat: [true, false, true, true, true, false, true, true],
    },
    intensity: 0.88,
  },
};
