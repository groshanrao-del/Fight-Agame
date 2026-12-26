# BATTLE ROYALE — Production Deployment Guide (Phase 11)

> **Honest status:** Deployment configuration files are prepared in this repo, but **external hosting deployment has NOT been performed** because no Netlify, Render/Fly/Railway, domain, or Postgres credentials are connected.

## Recommended Split Architecture

Static frontend hosts cannot run long-lived Colyseus WebSocket servers, so deploy in two parts:

1. **Frontend (Static SPA)** → **Netlify** (configured via [netlify.toml](netlify.toml)) or Cloudflare Pages / Vercel
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Env var: `VITE_MULTIPLAYER_SERVER_URL=wss://<your-server-domain>`
2. **Multiplayer + API Server (Node.js + Colyseus)** → **Render** ([server/render.yaml](server/render.yaml)) / **Fly.io** / **Railway** / **VPS + Docker** ([server/Dockerfile](server/Dockerfile))
   - Health check path: `/health`
   - Env vars:
     - `PORT=2567`
     - `CORS_ORIGIN=https://<your-frontend-domain>`
     - `SESSION_SECRET=<strong-random-32+-byte-secret>`
     - `MIN_PLAYERS_TO_START=2`
     - `MAX_PLAYERS_PER_ROOM=5`

## Database Upgrade Path (Before Public Scale)

- Local development uses file-backed `server/data/battle-royale-db.json` (random-salted `scrypt` password hashes).
- Before scaling past one container or running ephemeral hosts, swap `server/src/data/database.ts` for **Managed Postgres (Supabase / Neon / RDS)** and never expose database URLs in frontend env vars.

## Estimated Operating Costs (Early Indie Launch)

- Static frontend (Netlify / Cloudflare Pages free tier): **\$0 / month**
- Single small Node.js WebSocket instance (Render / Railway / Fly hobby tier): **\$0 – \$7 / month**
- Managed Postgres free/starter tier: **\$0 – \$15 / month**
- Custom domain (optional): **~\$10 – \$15 / year**

## Pre-Launch Verification Checklist

- [ ] Set strong `SESSION_SECRET` & lock `CORS_ORIGIN` to production HTTPS domain
- [ ] Verify `wss://` TLS WebSocket connection from production frontend
- [ ] Test Register / Login / Logout & password hashing against persistent DB
- [ ] Test Quick Match, Private Room Code join, full combat, Airdrop, Vehicle, Safe Zone & Winner screen across 2+ real devices
- [ ] Test mobile touch controls on iOS Safari & Android Chrome
- [ ] Enable automated backups, uptime monitoring on `/health`, and error alerting
- [ ] Load-test concurrent room counts before raising `MAX_PLAYERS_PER_ROOM` above 5
