# BATTLE ROYALE — Audio Assets & Licensing Guide

This project ships with **100% original, zero-copyright-risk procedural Web Audio compositions and sound effects** generated live in the browser (`src/game/audio/`). **No copyrighted tracks** from PUBG, Free Fire, or any third-party game are bundled or downloaded.

## Folder Structure (Drop-In Override Slots)

```text
public/audio/
├── music/
│   ├── menu/       (horizon-call.mp3, hero-forge.mp3)
│   ├── lobby/      (squad-assemble.mp3, drop-sequence.mp3)
│   ├── gameplay/   (island-stride.mp3)
│   ├── battle/     (firefight-protocol.mp3, last-circle.mp3)
│   ├── victory/    (champions-fanfare.mp3)
│   ├── defeat/     (fallen-ember.mp3)
│   └── maps/       (green-valley.mp3, desert-storm.mp3, dark-forest.mp3,
│                    frozen-fortress.mp3, volcano-island.mp3)
└── sfx/
    ├── weapons/
    ├── movement/
    ├── ui/
    ├── environment/
    └── vehicles/
```

## Replacing Built-In Tracks With Custom Licensed Audio

1. Place a properly licensed royalty-free or original compressed `.mp3`/`.ogg` file inside the matching folder above.
2. Open `src/game/audio/musicTracks.ts`, set `externalFileUrl: '/audio/music/...'` on the target track entry.
3. `MusicManager` will automatically stream your file via `HTMLAudioElement` with smooth crossfading and fall back cleanly to the built-in original procedural synth track if the file fails to load.

## Licensing

- Built-in synthesized compositions & SFX: Original procedural compositions created inside this repository (free to use, modify, and redistribute with the game).
- External tracks (optional): Only add audio you own or have explicit royalty-free / CC0 / commercial redistribution rights to use in a browser game.
