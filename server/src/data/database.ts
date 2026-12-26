import fs from 'fs';
import path from 'path';

export interface MatchHistoryRecord {
  matchId: string;
  dateIso: string;
  characterId: string;
  placement: number;
  eliminations: number;
  damageDealt: number;
  survivalTime: number;
  xpEarned: number;
  coinsEarned: number;
  won: boolean;
}

export interface MissionProgress {
  id: string;
  title: string;
  target: number;
  progress: number;
  xpReward: number;
  coinReward: number;
  claimed: boolean;
  dateKey: string;
}

export interface UserRecord {
  id: string;
  username: string;
  avatarColor: string;
  createdAt: string;

  // Progression (server-authoritative, anonymous zero-login)
  level: number;
  xp: number;
  coins: number;
  seasonXp: number;
  claimedPassTiers: number[];
  unlockedSkins: string[];
  equippedSkin: string;
  unlockedMaps: string[];

  // Aggregate Stats (server-validated from real matches only)
  totalMatches: number;
  wins: number;
  eliminations: number;
  totalDamage: number;
  totalSurvivalTime: number;
  weeklyWins: number;
  weeklyElims: number;
  monthlyWins: number;
  monthlyElims: number;

  achievements: string[];
  missions: MissionProgress[];
  matchHistory: MatchHistoryRecord[];
}

export interface FeedbackReport {
  id: string;
  type: 'feedback' | 'bug';
  username: string;
  message: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalMatchesCompleted: number;
  totalDurationSeconds: number;
  totalEliminations: number;
  serverErrors: number;
  suspiciousActions: number;
  activeSessions: number;
}

interface DatabaseSchema {
  users: Record<string, UserRecord>;
  feedback: FeedbackReport[];
  analytics: AnalyticsSummary;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'battle-royale-db.json');

function createEmptyDb(): DatabaseSchema {
  return {
    users: {},
    feedback: [],
    analytics: {
      totalMatchesCompleted: 0,
      totalDurationSeconds: 0,
      totalEliminations: 0,
      serverErrors: 0,
      suspiciousActions: 0,
      activeSessions: 0,
    },
  };
}

function sanitizeLoadedUser(raw: Record<string, unknown>, id: string): UserRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  // Scrub any legacy pre-zero-login credential fields if present on disk
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : id,
    username: typeof raw.username === 'string' && raw.username ? raw.username : 'Survivor',
    avatarColor: typeof raw.avatarColor === 'string' ? raw.avatarColor : '#08b8d6',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    level: Math.max(1, Number(raw.level) || 1),
    xp: Math.max(0, Number(raw.xp) || 0),
    coins: Math.max(0, Number(raw.coins) || 0),
    seasonXp: Math.max(0, Number(raw.seasonXp) || 0),
    claimedPassTiers: Array.isArray(raw.claimedPassTiers) ? raw.claimedPassTiers.filter((x) => typeof x === 'number') : [],
    unlockedSkins: Array.isArray(raw.unlockedSkins) ? raw.unlockedSkins.filter((x) => typeof x === 'string') : ['default'],
    equippedSkin: typeof raw.equippedSkin === 'string' ? raw.equippedSkin : 'default',
    unlockedMaps: Array.isArray(raw.unlockedMaps) ? raw.unlockedMaps.filter((x) => typeof x === 'string') : ['green-valley'],
    totalMatches: Math.max(0, Number(raw.totalMatches) || 0),
    wins: Math.max(0, Number(raw.wins) || 0),
    eliminations: Math.max(0, Number(raw.eliminations) || 0),
    totalDamage: Math.max(0, Number(raw.totalDamage) || 0),
    totalSurvivalTime: Math.max(0, Number(raw.totalSurvivalTime) || 0),
    weeklyWins: Math.max(0, Number(raw.weeklyWins) || 0),
    weeklyElims: Math.max(0, Number(raw.weeklyElims) || 0),
    monthlyWins: Math.max(0, Number(raw.monthlyWins) || 0),
    monthlyElims: Math.max(0, Number(raw.monthlyElims) || 0),
    achievements: Array.isArray(raw.achievements) ? raw.achievements.filter((x) => typeof x === 'string') : [],
    missions: Array.isArray(raw.missions) ? (raw.missions as MissionProgress[]) : [],
    matchHistory: Array.isArray(raw.matchHistory) ? (raw.matchHistory as MatchHistoryRecord[]) : [],
  };
}

/**
 * Lightweight file-backed persistent JSON database for anonymous zero-login progression.
 * Swap cleanly for Postgres/Supabase in multi-region production (see DEPLOYMENT.md).
 * Stores NO emails, NO passwords, and NO personal credentials.
 */
class LocalDatabase {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        const safeUsers: Record<string, UserRecord> = {};
        if (parsed.users && typeof parsed.users === 'object' && !Array.isArray(parsed.users)) {
          for (const [id, rec] of Object.entries(parsed.users as Record<string, Record<string, unknown>>)) {
            const clean = sanitizeLoadedUser(rec, id);
            if (clean) safeUsers[id] = clean;
          }
        }
        return {
          users: safeUsers,
          feedback: Array.isArray(parsed.feedback) ? (parsed.feedback as FeedbackReport[]) : [],
          analytics: {
            ...createEmptyDb().analytics,
            ...(parsed.analytics && typeof parsed.analytics === 'object'
              ? (parsed.analytics as Partial<AnalyticsSummary>)
              : {}),
          },
        };
      }
    } catch (err) {
      console.error('[DB] Failed to load DB file, initializing fresh state:', err);
    }
    return createEmptyDb();
  }

  public save(): void {
    const tmp = `${DB_FILE}.tmp`;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const serialized = JSON.stringify(this.data, null, 2);
      fs.writeFileSync(tmp, serialized, 'utf-8');
      try {
        fs.renameSync(tmp, DB_FILE);
      } catch {
        // Fallback for transient Windows file locks (antivirus / indexer)
        fs.writeFileSync(DB_FILE, serialized, 'utf-8');
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
      }
    } catch (err) {
      console.error('[DB] Failed to save DB:', err);
      try {
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
      } catch {
        // ignore cleanup failure
      }
    }
  }

  public getUserById(id: string): UserRecord | undefined {
    return this.data.users[id];
  }

  public getUserByUsername(username: string): UserRecord | undefined {
    const lower = username.trim().toLowerCase();
    return Object.values(this.data.users).find((u) => u.username.toLowerCase() === lower);
  }

  public getAllUsers(): UserRecord[] {
    return Object.values(this.data.users);
  }

  public setUser(user: UserRecord): void {
    this.data.users[user.id] = user;
    this.save();
  }

  public addFeedback(report: FeedbackReport): void {
    this.data.feedback.unshift(report);
    if (this.data.feedback.length > 200) this.data.feedback.length = 200;
    this.save();
  }

  public getFeedback(): FeedbackReport[] {
    return this.data.feedback.slice(0, 50);
  }

  public getAnalytics(): AnalyticsSummary {
    return this.data.analytics;
  }

  public recordMatchAnalytics(durationSec: number, elims: number): void {
    this.data.analytics.totalMatchesCompleted += 1;
    this.data.analytics.totalDurationSeconds += Math.round(durationSec);
    this.data.analytics.totalEliminations += elims;
    this.save();
  }

  public recordSuspiciousAction(reason: string, user?: string): void {
    this.data.analytics.suspiciousActions += 1;
    console.warn(`[SECURITY] Suspicious action (${user ?? 'anon'}): ${reason}`);
  }

  public recordServerError(): void {
    this.data.analytics.serverErrors += 1;
  }
}

export const db = new LocalDatabase();
