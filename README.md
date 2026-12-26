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
