import { create } from 'zustand';
import type { BossAttackState } from '../game/boss/ColossusController';
import { CAMPAIGN_LEVELS } from '../game/levels/levelConfig';

const STORAGE_KEY = 'br-campaign-v1';

interface SavedProgress {
  unlockedLevel: number;
  completedLevels: number[];
  bestScores: Record<number, number>;
  totalKills: number;
  totalCoinsEarned: number;
}

const DEFAULT_PROGRESS: SavedProgress = {
  unlockedLevel: 1,
  completedLevels: [],
  bestScores: {},
  totalKills: 0,
  totalCoinsEarned: 0,
};

function loadProgress(): SavedProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      unlockedLevel: Math.min(5, Math.max(1, Number(parsed.unlockedLevel) || 1)),
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      totalKills: Number(parsed.totalKills) || 0,
      totalCoinsEarned: Number(parsed.totalCoinsEarned) || 0,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function persistProgress(p: SavedProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

export type CampaignStatus = 'playing' | 'paused' | 'victory' | 'boss-victory' | 'gameover';

export interface BossHudState {
  name: string;
  hp: number;
  maxHp: number;
  enraged: boolean;
  state: BossAttackState;
  warningText: string | null;
  alive: boolean;
}

interface CampaignStoreState {
  unlockedLevel: number;
  completedLevels: number[];
  bestScores: Record<number, number>;
  totalKills: number;
  totalCoinsEarned: number;

  activeLevelId: 1 | 2 | 3 | 4 | 5;
  runNonce: number;
  status: CampaignStatus;
  enemiesRemaining: number;
  enemiesTotal: number;
  kills: number;
  score: number;
  bossState: BossHudState | null;

  startLevel: (levelId: 1 | 2 | 3 | 4 | 5) => void;
  restartLevel: () => void;
  setStatus: (status: CampaignStatus) => void;
  updateEnemyProgress: (remaining: number, total: number, killsDelta: number, scoreDelta: number) => void;
  setBossState: (boss: BossHudState | null) => void;
  completeActiveLevel: (isBoss: boolean) => void;
  resetProgress: () => void;
}

const initial = loadProgress();

export const useCampaignStore = create<CampaignStoreState>((set, get) => ({
  ...initial,

  activeLevelId: 1,
  runNonce: 0,
  status: 'playing',
  enemiesRemaining: 2,
  enemiesTotal: 2,
  kills: 0,
  score: 0,
  bossState: null,

  startLevel: (levelId) => {
    const level = CAMPAIGN_LEVELS.find((l) => l.id === levelId) ?? CAMPAIGN_LEVELS[0];
    set((s) => ({
      activeLevelId: level.id,
      runNonce: s.runNonce + 1,
      status: 'playing',
      enemiesRemaining: level.enemies.length,
      enemiesTotal: level.enemies.length,
      kills: 0,
      score: 0,
      bossState: level.isBossLevel
        ? {
            name: level.bossName ?? 'COLOSSUS',
            hp: level.bossMaxHp ?? 2200,
            maxHp: level.bossMaxHp ?? 2200,
            enraged: false,
            state: 'ENTRANCE',
            warningText: 'COLOSSUS APPROACHES!',
            alive: true,
          }
        : null,
    }));
  },

  restartLevel: () => {
    const id = get().activeLevelId;
    get().startLevel(id);
  },

  setStatus: (status) => set({ status }),

  updateEnemyProgress: (remaining, total, killsDelta, scoreDelta) => {
    set((s) => {
      const nextKills = s.kills + killsDelta;
      const nextScore = s.score + scoreDelta;
      const nextTotalKills = s.totalKills + killsDelta;
      const nextState: Partial<CampaignStoreState> = {
        enemiesRemaining: remaining,
        enemiesTotal: total,
        kills: nextKills,
        score: nextScore,
        totalKills: nextTotalKills,
      };
      if (total > 0 && remaining === 0 && s.status === 'playing') {
        // Trigger victory right after state applies
        window.setTimeout(() => {
          if (get().status === 'playing' && get().enemiesRemaining === 0) {
            get().completeActiveLevel(false);
          }
        }, 450);
      }
      return nextState;
    });
  },

  setBossState: (bossState) => set({ bossState }),

  completeActiveLevel: (isBoss) => {
    const s = get();
    const level = CAMPAIGN_LEVELS.find((l) => l.id === s.activeLevelId) ?? CAMPAIGN_LEVELS[0];
    const bonusScore = isBoss ? 2500 : 250 * level.id;
    const finalScore = s.score + bonusScore;
    const completed = s.completedLevels.includes(level.id)
      ? s.completedLevels
      : [...s.completedLevels, level.id].sort((a, b) => a - b);
    const unlockedLevel = Math.min(5, Math.max(s.unlockedLevel, level.id + 1));
    const bestScores = {
      ...s.bestScores,
      [level.id]: Math.max(s.bestScores[level.id] ?? 0, finalScore),
    };
    const totalCoinsEarned = s.totalCoinsEarned + level.reward.coins;

    persistProgress({
      unlockedLevel,
      completedLevels: completed,
      bestScores,
      totalKills: s.totalKills,
      totalCoinsEarned,
    });

    set({
      score: finalScore,
      completedLevels: completed,
      unlockedLevel,
      bestScores,
      totalCoinsEarned,
      status: isBoss ? 'boss-victory' : 'victory',
    });
  },

  resetProgress: () => {
    persistProgress(DEFAULT_PROGRESS);
    set({ ...DEFAULT_PROGRESS });
  },
}));
