import crypto from 'crypto';
import { db, type MissionProgress, type UserRecord } from '../data/database';
import { getUnlockedMapsForLevel } from '../data/mapData';

const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_SECRET = (() => {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (IS_PROD) {
    console.warn(
      '[SECURITY WARNING] SESSION_SECRET not set in production — generating ephemeral random secret (sessions reset on restart). Set SESSION_SECRET env var!'
    );
    return crypto.randomBytes(32).toString('hex');
  }
  return crypto.createHash('sha256').update('battle-royale-local-dev-secret-change-in-prod').digest('hex');
})();

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days anonymous session persistence

export interface PublicProfile {
  id: string;
  username: string;
  avatarColor: string;
  createdAt: string;
  level: number;
  xp: number;
  xpForNextLevel: number;
  coins: number;
  seasonXp: number;
  claimedPassTiers: number[];
  unlockedSkins: string[];
  equippedSkin: string;
  unlockedMaps: string[];
  totalMatches: number;
  wins: number;
  eliminations: number;
  totalDamage: number;
  totalSurvivalTime: number;
  achievements: string[];
  missions: MissionProgress[];
  matchHistory: UserRecord['matchHistory'];
}

export function xpRequiredForLevel(level: number): number {
  return 250 + (level - 1) * 150;
}

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function sanitizeDisplayName(raw: string, fallback = 'Survivor'): string {
  const cleaned = String(raw || '')
    .replace(/[<>&"'`\x00-\x1F\x7F]/g, '')
    .trim()
    .slice(0, 18);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function generateDailyMissions(dateKey = getTodayKey()): MissionProgress[] {
  return [
    { id: 'play-1', title: 'Play 1 Match', target: 1, progress: 0, xpReward: 120, coinReward: 60, claimed: false, dateKey },
    { id: 'survive-90', title: 'Survive 90 Seconds', target: 90, progress: 0, xpReward: 150, coinReward: 80, claimed: false, dateKey },
    { id: 'collect-3', title: 'Collect 3 Loot Items', target: 3, progress: 0, xpReward: 110, coinReward: 50, claimed: false, dateKey },
    { id: 'elim-1', title: 'Score 1 Elimination', target: 1, progress: 0, xpReward: 180, coinReward: 100, claimed: false, dateKey },
    { id: 'win-1', title: 'Win a Match', target: 1, progress: 0, xpReward: 300, coinReward: 200, claimed: false, dateKey },
  ];
}

function signToken(playerId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: playerId, exp: Date.now() + TOKEN_TTL_MS })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid: string;
      exp: number;
    };
    if (!parsed.uid || Date.now() > parsed.exp) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

export function toPublicProfile(user: UserRecord): PublicProfile {
  return {
    id: user.id,
    username: user.username,
    avatarColor: user.avatarColor,
    createdAt: user.createdAt,
    level: user.level,
    xp: user.xp,
    xpForNextLevel: xpRequiredForLevel(user.level),
    coins: user.coins,
    seasonXp: user.seasonXp,
    claimedPassTiers: user.claimedPassTiers,
    unlockedSkins: user.unlockedSkins,
    equippedSkin: user.equippedSkin,
    unlockedMaps: getUnlockedMapsForLevel(user.level),
    totalMatches: user.totalMatches,
    wins: user.wins,
    eliminations: user.eliminations,
    totalDamage: user.totalDamage,
    totalSurvivalTime: user.totalSurvivalTime,
    achievements: user.achievements,
    missions: user.missions,
    matchHistory: user.matchHistory.slice(0, 15),
  };
}

/**
 * Creates or resumes a secure anonymous session with ZERO login, email, or password.
 */
export function createOrResumeAnonymousSession(
  existingToken?: string,
  preferredName?: string
): { token: string; profile: PublicProfile } {
  const existingId = verifySessionToken(existingToken);
  if (existingId) {
    const existing = db.getUserById(existingId);
    if (existing) {
      if (existing.missions[0]?.dateKey !== getTodayKey()) {
        existing.missions = generateDailyMissions();
      }
      existing.unlockedMaps = getUnlockedMapsForLevel(existing.level);
      db.setUser(existing);
      return { token: signToken(existing.id), profile: toPublicProfile(existing) };
    }
  }

  const rand = crypto.randomBytes(6).toString('hex');
  const id = `anon_${rand}`;
  const defaultName = `Survivor-${rand.slice(0, 4).toUpperCase()}`;
  const palette = ['#6c3be8', '#e85d2a', '#2c68b8', '#08b8d6', '#38a3a5'];

  const record: UserRecord = {
    id,
    username: sanitizeDisplayName(preferredName || '', defaultName),
    avatarColor: palette[Math.floor(Math.random() * palette.length)],
    createdAt: new Date().toISOString(),
    level: 1,
    xp: 0,
    coins: 150,
    seasonXp: 0,
    claimedPassTiers: [],
    unlockedSkins: ['default'],
    equippedSkin: 'default',
    unlockedMaps: getUnlockedMapsForLevel(1),
    totalMatches: 0,
    wins: 0,
    eliminations: 0,
    totalDamage: 0,
    totalSurvivalTime: 0,
    weeklyWins: 0,
    weeklyElims: 0,
    monthlyWins: 0,
    monthlyElims: 0,
    achievements: [],
    missions: generateDailyMissions(),
    matchHistory: [],
  };

  db.setUser(record);
  return { token: signToken(id), profile: toPublicProfile(record) };
}

export function updateAnonymousDisplayName(
  playerId: string,
  rawName: string
): PublicProfile | null {
  const user = db.getUserById(playerId);
  if (!user) return null;
  user.username = sanitizeDisplayName(rawName, user.username);
  db.setUser(user);
  return toPublicProfile(user);
}
