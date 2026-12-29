# BATTLE ROYALE — Master Project (Phases 1–12)

Original browser-based **multiplayer 3D cartoon Battle Royale** built with **React**, **TypeScript**, **Vite**, **Three.js**, **React Three Fiber**, **@react-three/drei**, **Zustand**, and a **Node.js + Colyseus** authoritative backend.

---

## Completed Phases Overview

| Phase | Highlights |
|---|---|
| **1. Foundation & World** | 5-region low-poly island (`Green Valley`, `Desert Town`, `Dark Forest`, `Military Base`, `Lake Side`), 4 original heroes (`SHADOW`, `BLAZE`, `TITAN`, `NOVA`), character preview & island explorer. |
| **2. Movement & Animations** | Third-person controller, mouse look/zoom/anti-clip camera, `WALK`/`RUN`/`SPRINT`/`JUMP`/`FALL`/`LAND`/`CROUCH`/`SLIDE`/`DODGE`, building/terrain collisions, distinct articulated animation rigs. |
| **3. Combat System** | Solo Training Range, hitscan shooting, recoil, tracers, sparks, damage numbers, health/armor/healing, inventory (`TAB`), destructible targets. |
| **4. Multiplayer & Matchmaking** | Colyseus server (`2–5 players`), private 6-char room codes, public Quick Match, lobby roster/ready/host, 20 Hz server-authoritative physics/combat/raycasts, 4-stage shrinking Safe Zone + radar minimap, winner detection, reconnection window. |
| **5. Advanced Gameplay** | Expanded to **6 distinct weapons** (`APEX-R1 Rifle`, `VIPER-S4 SMG`, `THUNDER-8 Shotgun` [6-pellet burst], `STRATOS-S9 Sniper` [scope], `VEX-9 Pistol`, `ION Blade`), rare loot containers, **Airdrop events** (parachute + smoke + epic loot), driveable **Island Buggies** (driver/passenger, collisions, vehicle HP), centralized balance config. |
| **6. Graphics & Details** | Timber bridge linking regions, route lantern posts, valley wildflowers, glowing Dark Forest spores/fireflies, gliding seabirds circling the central peak. |
| **7. Website & Accounts** | Gaming Hub portal (`About`, `Characters`, `Modes`, `Leaderboard`, `Account`, `Rewards`, `Support`, `Terms & Privacy`). Real **salted `scrypt` password hashing**, HMAC-signed session tokens, persistent file-backed DB (`server/data/battle-royale-db.json`), server-validated Global/Weekly/Monthly leaderboards. |
| **8. Progression & Rewards** | Server-authoritative XP, Levels, Coins, Daily Missions (claimable), Achievements, Cosmetic Skins (fair, zero pay-to-win), Free Battle Pass track + Premium preview (no real-money payments). |
| **9. Audio & UX** | Web Audio procedural SFX for all 6 weapons, footsteps, jump, land, explosion, airdrop, zone warning, pickups & healing; mood-based ambient music (`menu`, `lobby`, `match`, `victory`, `defeat`); Master/Music/SFX/Mute sliders. |
| **10. Optimization, Security & Mobile** | Lazy-loaded page bundles, instanced meshes, pooled VFX, REST + WS rate limiting, suspicious-action logging, server-authoritative combat/pickups/rewards, responsive touch controls (`MobileControls.tsx`). |
| **11. Deployment Prep** | [netlify.toml](netlify.toml), [server/Dockerfile](server/Dockerfile), [server/render.yaml](server/render.yaml), and full [DEPLOYMENT.md](DEPLOYMENT.md) checklist (external hosting deployment awaits your accounts/domain). |
| **12. Post-Launch Foundations** | Data-driven [contentRegistry.ts](src/game/content/contentRegistry.ts) for future maps, skins, modes (`Duo`, `Squad`, `TDM` marked `planned`), community feedback/bug-report API, update notes & `/api/analytics`. |

---

## Local Quick Start

Double-click **`start-local.bat`** (Windows), or run two terminals:

```bash
# Terminal 1 — Colyseus + REST API Server (:2567)
npm run server:build
npm run server:start

# Terminal 2 — Vite Frontend (:5173)
npm run dev
```

Open **`http://localhost:5173`** (or **`http://127.0.0.1:5173`** if using a proxy).

---

## Environment Variables

- Client (`.env`): `VITE_MULTIPLAYER_SERVER_URL=ws://localhost:2567` (defaults dynamically to `ws://<current-hostname>:2567`).
- Server (`server/.env`): `PORT=2567`, `CORS_ORIGIN=*`, `SESSION_SECRET=...`, `MIN_PLAYERS_TO_START=2`, `MAX_PLAYERS_PER_ROOM=5`.

---

## Backups & Rollback Checkpoints

- `_backup_phase3/` — Snapshot prior to Phase 4 multiplayer integration.
- `_backup_phase4/` — Snapshot prior to Phases 5–12 master build.

## Honest Limitations & External Steps Remaining

- Character, weapon, vehicle, and supply models are **stylized procedural low-poly placeholder rigs** ready for Blender `.glb` replacement (no external Blender `.glb` files bundled).
- Audio uses **Web Audio API synthesis** (no external `.mp3`/`.wav` recordings bundled).
- Tested for **2–5 concurrent players** per room (do not advertise 10–20 players without real load testing).
- External public deployment (Netlify / Render / managed Postgres / TLS domain) requires your own hosting accounts — see [DEPLOYMENT.md](DEPLOYMENT.md).


---

## Map Progression & Unlocking System (5 Distinct Maps)

| Map | Unlock Level | Theme & Landmarks |
|---|---|---|
| **1. GREEN VALLEY** | Level **1** | Multi-region temperate island, freshwater lake, villages, hills, grasslands, wooden footbridge & pier. |
| **2. DESERT STORM** | Level **2** | Sweeping sand dunes, adobe town, abandoned depot, rocky sandstone mesas, oasis pool, cacti & swirling dust storm particles. |
| **3. DARK FOREST** | Level **3** | Dense evergreens, thick twilight fog, abandoned chapel/cabins/sawmill, standing stones, lantern-lit sunken dirt paths & fireflies. |
| **4. FROZEN FORTRESS** | Level **4** | Snow terrain, fortified military citadel & hangars, walkable frozen ice lake, northern snow mountains & falling blizzard snowstorm. |
| **5. VOLCANO ISLAND** | Level **5** | Obsidian caldera volcano, smoke plume, rising embers, basalt strongholds & **active molten lava hazard zones** (periodic server damage). |

*Unlock spacing note*: Follows the explicit Levels `1 / 2 / 3 / 4 / 5` progression schedule and test criteria (configurable via `requiredLevel` in `src/game/maps/mapConfig.ts` and `MAP_UNLOCK_LEVELS` in `server/src/data/mapData.ts`).

### Architecture Highlights
- **Lazy Single-Map Loading**: `src/game/maps/MapEnvironmentLoader.tsx` lazy-loads only the selected map via `React.lazy()` and disposes GPU geometries on unmount so all 5 maps are never loaded simultaneously.
- **Server-Authoritative Sync & Unlock Validation**: `BattleRoyaleRoom` validates `mapId` and the host's authenticated account `level` (`user.level >= requiredLevel`) on room creation and `select_map`. Guests strictly remain Level 1 (`green-valley`). Every player in a room receives `state.mapId` and loads the exact same map.
- **Per-Match Variation**: On each match start, the server shuffles spawn slots, generates randomized loot from valid map locations, and randomizes shrinking safe-zone centers inside the map boundary.
- **Persistent Progression**: `unlockedMaps` is computed server-side from `user.level` in `AuthService.ts` and `ProgressionService.ts`, persisted inside `server/data/battle-royale-db.json`, and restored cleanly across logout/login.
- **Five Human Heroes & Campaign Update**: `NOVA` (F), `SHADOW` (F), `BLAZE` (F), `TITAN` (M), `GHOST` (M), 5-level campaign with moving Enemy AI (hard cap: **10 active**), and Level 5 Giant Boss **COLOSSUS**.


---

## Professional Music & Sound System

- **Architecture**: `src/game/audio/AudioEngine.ts` (shared `AudioContext`, Master / Music / SFX / Mute / Enable buses, autoplay unlock, HRTF 3D `PannerNode` & `AudioListener`), `src/game/audio/MusicManager.ts` (zero-duplicate track controller, smooth crossfades, external file override with automatic fallback), `src/game/audio/musicTracks.ts` (14 distinct original multi-voice procedural compositions), `src/game/effects/SoundEffects.ts`, `src/hooks/useMusicDirector.ts`, and `src/components/MusicPlayerWidget.tsx`.
- **14 Distinct Soundtrack Themes**:
  - Menus/States: `Horizon Call` (Main Menu), `Hero Forge` (Character Select), `Squad Assemble` (Lobby/Levels), `Drop Sequence` (Countdown), `Island Stride` (Gameplay), `Firefight Protocol` (Intense Battle), `Last Circle` (Final Safe Zone), `Champion's Fanfare` (Victory), `Fallen Ember` (Defeat).
  - Map-Specific: `Emerald Breeze` (Green Valley), `Dune Mirage` (Desert Storm), `Whispering Pines` (Dark Forest), `Arctic Citadel` (Frozen Fortress), `Caldera Rising` (Volcano Island).
- **SFX Coverage**: UI clicks, menu nav, character select, countdown ticks, footsteps, jump, land, gunfire (all 6 classes w/ 3D panning), reload, bullet impacts (3D), explosions, grenades, item pickups, vehicle engine pulse, parachute opening, safe zone warning, elimination, victory, defeat, level-up, and map unlock chimes.
- **Asset Licensing & Custom Tracks**: All built-in compositions and SFX are original procedural Web Audio synthesis (zero copyrighted PUBG/Free Fire audio). Drop-in folders live under `public/audio/music/` and `public/audio/sfx/` — see [public/audio/README.md](public/audio/README.md) to attach licensed `.mp3`/`.ogg` tracks via `externalFileUrl`.
- **Default Music Volume**: `100%` (`1.0` in `AudioEngine.ts` and `useGameStore.ts`, keeping the internal `* 0.42` mix bus scaling so music stays balanced beneath SFX).

---

## Mobile & Tablet Responsive Gameplay

- **Device & Orientation Tagging**: `src/App.tsx` exposes `data-device="phone|tablet|desktop"`, `data-orientation="portrait|landscape"`, and `data-touch="true|false"` from `src/game/platform/deviceDetection.ts` (including viewport fallbacks for resized/emulated browsers without touch events).
- **Dedicated Responsive HUDs**:
  - Removed the duplicated Phase 3 CSS block and broken `position: static; width: 100%` mobile overrides in `src/styles/ui.css`.
  - **Phone Landscape**: slim translucent bottom-center vitals + weapon dock clear of both thumbs, compact top-right circular radar (`84×84px`), desktop hints hidden.
  - **Phone Portrait**: split translucent vitals + weapon bar positioned above the two-thumb controls, dynamic portrait FOV widening in `src/game/camera/ThirdPersonCamera.tsx`, and a dismissible Rotate to Landscape suggestion.
  - **Tablet (Landscape & Portrait)**: roomy circular controls, `110×110px` top-right radar, and centered translucent dual-bar dock with quick `BND`/`MED`/`ARM` buttons.
  - **Desktop**: full original HUD and keyboard/mouse layout preserved, with `MusicPlayerWidget` tucked clear of footer pills.
- **Two-Thumb Translucent Touch Controls (`src/components/MobileControls.tsx`)**:
  - Single authoritative `virtualTouchInput` path (removed duplicate synthetic `onFire`/`onReload` callbacks across `GameHUD`, `CampaignHUD`, and `MultiplayerHUD`).
  - Analog joystick with `0.14` dead zone, auto-sprint rim, Sprint Lock toggle, and secondary Left Fire button.
  - Ergonomic curved circular combat arc: `FIRE` (full-auto enabled across Solo, Campaign, and Multiplayer), `ADS`, `JMP`, `CRC`, `RLD`, `SWP` (cycle primary/secondary/melee), `HEAL`, `PICK`, and `GRN`.
  - Customizable in **Settings**: Left/Right handedness, **Joystick Size**, **Touch Button Scale**, **Touch Control Opacity**, Joystick Sensitivity, Touch Camera Sensitivity, **Mobile ADS Mode** (`Hold to Aim` / `Tap to Toggle`), **ADS / Scope Sensitivity**, plus draggable `EDIT` mode (`localStorage` key `br-touch-layout-v2`).

---

## Scope & Aim Down Sight (ADS) System

- **Per-Weapon Sight Profiles** (`src/game/weapons/WeaponConfig.ts` & `src/components/ScopeOverlay.tsx`):
  - **Melee (`ION BLADE`)**: no scope, normal camera.
  - **Pistol (`VEX-9`)**: crisp iron sights (`44°` FOV, zero dark mask).
  - **Shotgun (`THUNDER-8`)**: wide iron sights with subtle spread brackets (`46°` FOV).
  - **Assault Rifle (`APEX-R1`) & SMG (`VIPER-S4`)**: holographic red-dot optic (`36°` / `39°` FOV) with clear peripheral vision.
  - **Sniper Rifle (`STRATOS-S9`)**: true **first-person optical view** (local body hidden while scoped to avoid clipping) with circular telescopic lens, mil-dot windage/drop stadia markings, and adjustable **`2×` (`26°`), `4×` (`15°`), `6×` (`10°`), `8×` (`7.5°`)** optical zoom.
- **Controls**:
  - **Desktop**: `RMB` hold to ADS, **`Z`** or **Mouse Wheel** while scoped in sniper to cycle `2× / 4× / 6× / 8×`, `LMB` fire directly along camera reticle ray.
  - **Mobile / Tablet**: configurable **Hold** or **Toggle** ADS button plus a compact **`2×`/`4×`/`6×`/`8×`** zoom toggle button above ADS when Sniper Rifle is equipped (and clickable zoom pill on the scope rim).
- **Multiplayer Sync & Accuracy**: `isAiming` and `animState: 'AIM'` synchronize at 20 Hz to Colyseus so remote players display aiming animations while the server keeps validating firing, ammo, fire rate, hits, and damage. Independent ADS sensitivity scales smoothly with zoom level; hip/ADS/move/airborne spread and weapon recoil remain active.
