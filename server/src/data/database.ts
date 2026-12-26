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
  email: string;
  passwordHash: string;
  passwordSalt: string;
  avatarColor: string;
  createdAt: string;

  // Progression (server-authoritative)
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

/**
 * Lightweight file-backed persistent JSON database for local/single-node deployment.
 * Swap cleanly for Postgres/Supabase in multi-region production (documented in README & Phase 11).
 * Passwords are ALWAYS stored as random-salted scrypt hashes — never plain text.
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
        const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
        return {
          users: parsed.users ?? {},
          feedback: parsed.feedback ?? [],
          analytics: {
            ...createEmptyDb().analytics,
            ...(parsed.analytics ?? {}),
          },
        };
      }
    } catch (err) {
      console.error('[DB] Failed to load DB file, initializing fresh state:', err);
    }
    return createEmptyDb();
  }

  public save(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmp = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmp, DB_FILE);
    } catch (err) {
      console.error('[DB] Failed to save DB:', err);
    }
  }

  public getUserById(id: string): UserRecord | undefined {
    return this.data.users[id];
  }

  public getUserByUsername(username: string): UserRecord | undefined {
    const lower = username.trim().toLowerCase();
    return Object.values(this.data.users).find((u) => u.username.toLowerCase() === lower);
  }

  public getUserByEmail(email: string): UserRecord | undefined {
    const lower = email.trim().toLowerCase();
    return Object.values(this.data.users).find((u) => u.email.toLowerCase() === lower);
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
