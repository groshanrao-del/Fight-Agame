import http from 'http';
import crypto from 'crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { Server, matchMaker } from '@colyseus/core';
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
const parsedOrigins =
  CORS_ORIGIN === '*'
    ? true
    : CORS_ORIGIN.split(',')
        .map((s) => s.trim())
        .filter(Boolean);

const app = express();
const corsOptions: cors.CorsOptions = {
  origin: parsedOrigins,
  methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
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

// Public aggregate room telemetry (never exposes private room codes)
app.get('/api/rooms/status', async (_req, res) => {
  try {
    const rooms = await matchMaker.query({ name: 'battle_royale' });
    let publicRooms = 0;
    let privateRooms = 0;
    let totalPlayers = 0;
    for (const r of rooms) {
      totalPlayers += Number(r.clients || 0);
      if (r.private || r.metadata?.isPrivate) privateRooms += 1;
      else publicRooms += 1;
    }
    res.json({
      ok: true,
      publicRooms,
      privateRooms,
      totalRooms: rooms.length,
      totalPlayers,
      uptimeSec: Math.round(process.uptime()),
    });
  } catch (err) {
    console.error('[ROOMS STATUS ERROR]', err);
    res.status(500).json({ ok: false, error: 'Unable to read room status.' });
  }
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

// Room code lookup with live Colyseus matchMaker validation
app.get('/api/rooms/by-code/:code', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  if (!roomCodeManager.isValidFormat(code)) {
    res.status(400).json({
      ok: false,
      code: 'INVALID_CODE',
      message: 'Invalid room code format. Enter a 6-character code (letters A–Z, digits 2–9).',
    });
    return;
  }

  const roomId = roomCodeManager.getRoomId(code);
  if (!roomId) {
    console.log(`[Matchmaking] Room code lookup miss: ${code}`);
    res.status(404).json({
      ok: false,
      code: 'NOT_FOUND',
      message: `Room code "${code}" was not found or has expired.`,
    });
    return;
  }

  try {
    const matches = await matchMaker.query({ roomId });
    const listing = matches[0];
    if (!listing) {
      roomCodeManager.release(roomId);
      console.log(`[Matchmaking] Cleaned stale room code mapping: ${code} -> ${roomId}`);
      res.status(404).json({
        ok: false,
        code: 'EXPIRED',
        message: `Room "${code}" is no longer active.`,
      });
      return;
    }

    const phase = String(listing.metadata?.phase || 'waiting');
    if (phase !== 'waiting') {
      res.status(409).json({
        ok: false,
        code: 'STARTED',
        message: `Match in room "${code}" has already started.`,
      });
      return;
    }

    if (listing.locked || listing.clients >= listing.maxClients) {
      res.status(409).json({
        ok: false,
        code: 'ROOM_FULL',
        message: `Room "${code}" is full (${listing.clients}/${listing.maxClients}).`,
      });
      return;
    }

    res.json({
      ok: true,
      code,
      roomId,
      players: listing.clients,
      maxPlayers: listing.maxClients,
      mapId: listing.metadata?.mapId || 'green-valley',
      isPrivate: Boolean(listing.metadata?.isPrivate),
    });
  } catch (err) {
    console.error(`[Matchmaking] Lookup error for code ${code}:`, err);
    res.status(500).json({
      ok: false,
      code: 'SERVER_ERROR',
      message: 'Server failed to verify that room code. Please try again.',
    });
  }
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

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`=======================================================`);
  console.log(` BATTLE ROYALE Server (Phases 4–12) listening on 0.0.0.0:${PORT}`);
  console.log(` Health : http://localhost:${PORT}/health`);
  console.log(` Status : http://localhost:${PORT}/api/rooms/status`);
  console.log(` CORS   : ${Array.isArray(parsedOrigins) ? parsedOrigins.join(', ') : '*'}`);
  console.log(`=======================================================`);
});

const shutdown = async (signal: string) => {
  console.log(`[Server] Received ${signal}, shutting down gracefully...`);
  try {
    await gameServer.gracefullyShutdown(false);
  } catch {
    // ignore shutdown errors
  }
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
};
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
