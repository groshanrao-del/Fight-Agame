import crypto from 'crypto';
import { db, type MissionProgress, type UserRecord } from '../data/database';
import { getUnlockedMapsForLevel } from '../data/mapData';

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update('battle-royale-local-dev-secret-change-in-prod').digest('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface PublicProfile {
  id: string;
  username: string;
  email: string;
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

export function generateDailyMissions(dateKey = getTodayKey()): MissionProgress[] {
  return [
    { id: 'play-1', title: 'Play 1 Match', target: 1, progress: 0, xpReward: 120, coinReward: 60, claimed: false, dateKey },
    { id: 'survive-90', title: 'Survive 90 Seconds', target: 90, progress: 0, xpReward: 150, coinReward: 80, claimed: false, dateKey },
    { id: 'collect-3', title: 'Collect 3 Loot Items', target: 3, progress: 0, xpReward: 110, coinReward: 50, claimed: false, dateKey },
    { id: 'elim-1', title: 'Score 1 Elimination', target: 1, progress: 0, xpReward: 180, coinReward: 100, claimed: false, dateKey },
    { id: 'win-1', title: 'Win a Match', target: 1, progress: 0, xpReward: 300, coinReward: 200, claimed: false, dateKey },
  ];
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + TOKEN_TTL_MS })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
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
    email: user.email,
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

export function registerUser(
  username: string,
  email: string,
  password: string
): { ok: true; token: string; profile: PublicProfile } | { ok: false; error: string } {
  const cleanUser = username.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanUser.length < 3 || cleanUser.length > 18 || !/^[a-zA-Z0-9_-]+$/.test(cleanUser)) {
    return { ok: false, error: 'Username must be 3–18 letters, numbers, _ or -.' };
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  if (db.getUserByUsername(cleanUser)) {
    return { ok: false, error: 'That username is already taken.' };
  }
  if (db.getUserByEmail(cleanEmail)) {
    return { ok: false, error: 'An account with that email already exists.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const id = `usr_${crypto.randomBytes(8).toString('hex')}`;
  const palette = ['#6c3be8', '#e85d2a', '#2c68b8', '#08b8d6', '#38a3a5'];

  const record: UserRecord = {
    id,
    username: cleanUser,
    email: cleanEmail,
    passwordSalt: salt,
    passwordHash: hashPassword(password, salt),
    avatarColor: palette[Math.floor(Math.random() * palette.length)],
    createdAt: new Date().toISOString(),
    level: 1,
    xp: 0,
    coins: 150, // Starter welcome coins (cosmetic only)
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
  return { ok: true, token: signToken(id), profile: toPublicProfile(record) };
}

export function loginUser(
  identifier: string,
  password: string
): { ok: true; token: string; profile: PublicProfile } | { ok: false; error: string } {
  const clean = identifier.trim();
  const user = clean.includes('@')
    ? db.getUserByEmail(clean)
    : db.getUserByUsername(clean);
  if (!user) {
    return { ok: false, error: 'Invalid username/email or password.' };
  }

  const candidate = hashPassword(password, user.passwordSalt);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(user.passwordHash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: 'Invalid username/email or password.' };
  }

  // Refresh daily missions automatically when a new day starts
  if (user.missions[0]?.dateKey !== getTodayKey()) {
    user.missions = generateDailyMissions();
  }
  user.unlockedMaps = getUnlockedMapsForLevel(user.level);
  db.setUser(user);

  return { ok: true, token: signToken(user.id), profile: toPublicProfile(user) };
}
