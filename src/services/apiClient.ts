const DEFAULT_HOST =
  typeof window !== 'undefined' && window.location.hostname
    ? window.location.hostname
    : '127.0.0.1';
const WS_URL =
  import.meta.env.VITE_MULTIPLAYER_SERVER_URL || `ws://${DEFAULT_HOST}:2567`;
export const API_BASE_URL = WS_URL.replace(/^ws:/, 'http:').replace(/^wss:/, 'https:');

export interface MissionItem {
  id: string;
  title: string;
  target: number;
  progress: number;
  xpReward: number;
  coinReward: number;
  claimed: boolean;
  dateKey: string;
}

export interface MatchHistoryRow {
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

export interface UserProfile {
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
  missions: MissionItem[];
  matchHistory: MatchHistoryRow[];
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  avatarColor: string;
  level: number;
  wins: number;
  eliminations: number;
  totalMatches: number;
}

export interface ProgressionCatalog {
  achievements: Array<{ id: string; title: string; description: string; coinReward: number }>;
  skins: Array<{ id: string; name: string; cost: number; tintHex: string; description: string }>;
  battlePassTiers: Array<{
    tier: number;
    seasonXpRequired: number;
    freeRewardLabel: string;
    freeCoins: number;
    premiumPreviewLabel: string;
  }>;
}

async function requestJson<T>(path: string, init?: RequestInit, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) ?? {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const data = (await res.json()) as T & { ok?: boolean; error?: string };
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export const apiClient = {
  initAnonymousSession: (existingToken?: string | null, preferredName?: string) =>
    requestJson<{ ok: true; token: string; profile: UserProfile }>(
      '/api/session/anonymous',
      {
        method: 'POST',
        body: JSON.stringify({
          token: existingToken ?? undefined,
          name: preferredName ?? undefined,
        }),
      },
      existingToken
    ),
  sessionProfile: (token: string) =>
    requestJson<{ ok: true; profile: UserProfile }>('/api/session/profile', undefined, token),
  updateDisplayName: (token: string, name: string) =>
    requestJson<{ ok: true; profile: UserProfile }>(
      '/api/session/name',
      { method: 'PATCH', body: JSON.stringify({ name }) },
      token
    ),
  leaderboard: (scope: 'global' | 'weekly' | 'monthly', sort: 'wins' | 'eliminations' | 'level') =>
    requestJson<{ ok: true; entries: LeaderboardEntry[] }>(
      `/api/leaderboard?scope=${scope}&sort=${sort}`
    ),
  catalog: () => requestJson<{ ok: true } & ProgressionCatalog>('/api/progression/catalog'),
  claimMission: (token: string, missionId: string) =>
    requestJson<{ ok: true; profile: UserProfile }>(
      '/api/missions/claim',
      { method: 'POST', body: JSON.stringify({ missionId }) },
      token
    ),
  claimPassTier: (token: string, tier: number) =>
    requestJson<{ ok: true; profile: UserProfile }>(
      '/api/battle-pass/claim',
      { method: 'POST', body: JSON.stringify({ tier }) },
      token
    ),
  selectSkin: (token: string, skinId: string) =>
    requestJson<{ ok: true; action: 'unlocked' | 'equipped'; profile: UserProfile }>(
      '/api/skins/select',
      { method: 'POST', body: JSON.stringify({ skinId }) },
      token
    ),
  submitFeedback: (type: 'feedback' | 'bug', username: string, message: string) =>
    requestJson<{ ok: true }>('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ type, username, message }),
    }),
};
