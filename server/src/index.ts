import http from 'http';
import crypto from 'crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { db } from './data/database';
import {
  ALLOWED_MAP_IDS,
  MAP_UNLOCK_LEVELS,
  SERVER_MAP_DEFS,
  getUnlockedMapsForLevel,
} from './data/mapData';
import { roomCodeManager } from './managers/RoomCodeManager';
import { BattleRoyaleRoom } from './rooms/BattleRoyaleRoom';
import {
  createOrResumeAnonymousSession,
  toPublicProfile,
  updateAnonymousDisplayName,
  verifySessionToken,
} from './services/SessionService';
import {
  ACHIEVEMENTS,
  BATTLE_PASS_TIERS,
  COSMETIC_SKINS,
  buyOrEquipSkin,
  claimBattlePassTier,
  claimMissionReward,
} from './services/ProgressionService';

const PORT = Number(process.env.PORT || 2567);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const app = express();
app.use(cors({ origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',') }));
app.use(express.json({ limit: '64kb' }));

// Lightweight IP rate limiter for REST endpoints
const ipBuckets = new Map<string, { start: number; count: number }>();
app.use((req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || 'local';
  const now = Date.now();
  const b = ipBuckets.get(ip);
  if (!b || now - b.start > 60_000) {
    ipBuckets.set(ip, { start: now, count: 1 });
  } else {
    b.count += 1;
    if (b.count > 120) {
      db.recordSuspiciousAction(`REST rate limit exceeded: ${req.path}`, ip);
      res.status(429).json({ ok: false, error: 'Too many requests. Please slow down.' });
      return;
    }
  }
  next();
});

function requireAuth(req: Request, res: Response): string | null {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const uid = verifySessionToken(token);
  if (!uid) {
    res.status(401).json({ ok: false, error: 'Authentication required.' });
    return null;
  }
  return uid;
}

// Health check
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    game: 'BATTLE ROYALE',
    phase: 12,
    uptime: Math.round(process.uptime()),
  });
});

// Canonical server map progression catalog
app.get('/api/maps', (req, res) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const uid = verifySessionToken(token);
  const user = uid ? db.getUserById(uid) : undefined;
  const level = user?.level ?? 1;
  const unlocked = getUnlockedMapsForLevel(level);
  res.json({
    ok: true,
    playerLevel: level,
    unlockedMaps: unlocked,
    maps: ALLOWED_MAP_IDS.map((id) => ({
      id,
      name: SERVER_MAP_DEFS[id].name,
      requiredLevel: MAP_UNLOCK_LEVELS[id],
      unlocked: unlocked.includes(id),
    })),
  });
});

// Room code lookup
app.get('/api/rooms/by-code/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const roomId = roomCodeManager.getRoomId(code);
  if (!roomId) {
    res.status(404).json({ ok: false, message: `No active room found for code "${code}".` });
    return;
  }
  res.json({ ok: true, code, roomId });
});

// === Zero-Login Anonymous Player Sessions (NO email, NO password, NO login) ===
app.post('/api/session/anonymous', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const bodyToken = typeof req.body?.token === 'string' ? req.body.token : '';
  const preferredName = typeof req.body?.name === 'string' ? req.body.name : undefined;
  const session = createOrResumeAnonymousSession(bearer || bodyToken || undefined, preferredName);
  res.json({ ok: true, token: session.token, profile: session.profile });
});

app.get('/api/session/profile', (req, res) => {
  const uid = requireAuth(req, res);
  if (!uid) return;
  const user = db.getUserById(uid);
  if (!user) {
    res.status(404).json({ ok: false, error: 'Session not found.' });
    return;
  }
  res.json({ ok: true, profile: toPublicProfile(user) });
});

app.patch('/api/session/name', (req, res) => {
  const uid = requireAuth(req, res);
  if (!uid) return;
  const profile = updateAnonymousDisplayName(uid, String(req.body?.name ?? ''));
  if (!profile) {
    res.status(404).json({ ok: false, error: 'Session not found.' });
    return;
  }
  res.json({ ok: true, profile });
});

// Real server-backed leaderboard (NO fake/mock rows!)
app.get('/api/leaderboard', (req, res) => {
  const scope = String(req.query.scope || 'global');
  const sort = String(req.query.sort || 'wins');
  const users = db.getAllUsers();

  const rows = users.map((u) => ({
    id: u.id,
    username: u.username,
    avatarColor: u.avatarColor,
    level: u.level,
    wins: scope === 'weekly' ? u.weeklyWins : scope === 'monthly' ? u.monthlyWins : u.wins,
    eliminations: scope === 'weekly' ? u.weeklyElims : scope === 'monthly' ? u.monthlyElims : u.eliminations,
    totalMatches: u.totalMatches,
  }));

  rows.sort((a, b) => {
    if (sort === 'eliminations') return b.eliminations - a.eliminations || b.wins - a.wins;
    if (sort === 'level') return b.level - a.level || b.wins - a.wins;
    return b.wins - a.wins || b.eliminations - a.eliminations;
  });

  res.json({ ok: true, scope, sort, entries: rows.slice(0, 50) });
});

// === Phase 8: Progression, Missions, Skins, Battle Pass ===
app.get('/api/progression/catalog', (_req, res) => {
  res.json({
    ok: true,
    achievements: ACHIEVEMENTS,
    skins: COSMETIC_SKINS,
    battlePassTiers: BATTLE_PASS_TIERS,
  });
});

app.post('/api/missions/claim', (req, res) => {
  const uid = requireAuth(req, res);
  if (!uid) return;
  const result = claimMissionReward(uid, String(req.body?.missionId ?? ''));
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  const user = db.getUserById(uid)!;
  res.json({ ok: true, reward: result, profile: toPublicProfile(user) });
});

app.post('/api/battle-pass/claim', (req, res) => {
  const uid = requireAuth(req, res);
  if (!uid) return;
  const result = claimBattlePassTier(uid, Number(req.body?.tier));
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  const user = db.getUserById(uid)!;
  res.json({ ok: true, reward: result, profile: toPublicProfile(user) });
});

app.post('/api/skins/select', (req, res) => {
  const uid = requireAuth(req, res);
  if (!uid) return;
  const result = buyOrEquipSkin(uid, String(req.body?.skinId ?? ''));
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  const user = db.getUserById(uid)!;
  res.json({ ok: true, action: result.action, profile: toPublicProfile(user) });
});

// === Phase 12: Community Feedback & Lightweight Telemetry ===
app.post('/api/feedback', (req, res) => {
  const message = String(req.body?.message ?? '').trim().slice(0, 600);
  const type = req.body?.type === 'bug' ? 'bug' : 'feedback';
  const username = String(req.body?.username ?? 'Guest').trim().slice(0, 24);
  if (message.length < 5) {
    res.status(400).json({ ok: false, error: 'Message must be at least 5 characters.' });
    return;
  }
  const report = {
    id: `fb_${crypto.randomBytes(4).toString('hex')}`,
    type,
    username,
    message,
    createdAt: new Date().toISOString(),
  } as const;
  db.addFeedback(report);
  res.status(201).json({ ok: true, report });
});

app.get('/api/analytics', (_req, res) => {
  const stats = db.getAnalytics();
  const avgDuration =
    stats.totalMatchesCompleted > 0
      ? Math.round(stats.totalDurationSeconds / stats.totalMatchesCompleted)
      : 0;
  res.json({
    ok: true,
    registeredPlayers: db.getAllUsers().length,
    totalMatchesCompleted: stats.totalMatchesCompleted,
    averageMatchDurationSec: avgDuration,
    totalEliminations: stats.totalEliminations,
    suspiciousActionsLogged: stats.suspiciousActions,
    serverErrors: stats.serverErrors,
    uptimeSec: Math.round(process.uptime()),
  });
});

// Global error guard
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  db.recordServerError();
  console.error('[SERVER ERROR]', err);
  res.status(500).json({ ok: false, error: 'Internal server error.' });
});

const httpServer = http.createServer(app);
const gameServer = new Server({
  transport: new WebSocketTransport({
    server: httpServer,
  }),
});

gameServer.define('battle_royale', BattleRoyaleRoom).filterBy(['isPrivate']);

httpServer.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(` BATTLE ROYALE Server (Phases 4–12) listening on :${PORT}`);
  console.log(` Health : http://localhost:${PORT}/health`);
  console.log(`=======================================================`);
});
