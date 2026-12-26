import { db, type UserRecord } from '../data/database';
import { getUnlockedMapsForLevel } from '../data/mapData';
import {
  generateDailyMissions,
  getTodayKey,
  xpRequiredForLevel,
} from './SessionService';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  coinReward: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-match', title: 'First Drop', description: 'Complete your first match.', coinReward: 50 },
  { id: 'first-elim', title: 'First Elimination', description: 'Eliminate an opponent.', coinReward: 100 },
  { id: 'first-win', title: 'Champion Rookie', description: 'Win your first Battle Royale.', coinReward: 200 },
  { id: 'survivor', title: 'Island Survivor', description: 'Accumulate 300s total survival time.', coinReward: 120 },
  { id: 'veteran', title: 'Experienced Player', description: 'Reach Level 5.', coinReward: 250 },
];

export interface CosmeticsDef {
  id: string;
  name: string;
  cost: number;
  tintHex: string;
  description: string;
}

export const COSMETIC_SKINS: CosmeticsDef[] = [
  { id: 'default', name: 'Standard Issue', cost: 0, tintHex: '#ffffff', description: 'Classic hero armor palette.' },
  { id: 'arctic', name: 'Arctic Frost', cost: 200, tintHex: '#cceeff', description: 'Cool alpine cosmetic trim (no gameplay bonus).' },
  { id: 'solar', name: 'Solar Flare', cost: 300, tintHex: '#ffd166', description: 'Sun-forged gold cosmetic sheen.' },
  { id: 'neon', name: 'Cyber Pulse', cost: 400, tintHex: '#7ef9ff', description: 'Electric cyan cosmetic visor trim.' },
];

export interface BattlePassTier {
  tier: number;
  seasonXpRequired: number;
  freeRewardLabel: string;
  freeCoins: number;
  premiumPreviewLabel: string;
}

export const BATTLE_PASS_TIERS: BattlePassTier[] = [
  { tier: 1, seasonXpRequired: 150, freeRewardLabel: '100 Coins', freeCoins: 100, premiumPreviewLabel: 'Holo Trail (Preview)' },
  { tier: 2, seasonXpRequired: 350, freeRewardLabel: '150 Coins', freeCoins: 150, premiumPreviewLabel: 'Gold Emblem (Preview)' },
  { tier: 3, seasonXpRequired: 600, freeRewardLabel: '200 Coins', freeCoins: 200, premiumPreviewLabel: 'Storm Skin (Preview)' },
  { tier: 4, seasonXpRequired: 900, freeRewardLabel: '250 Coins', freeCoins: 250, premiumPreviewLabel: 'Nova Wings (Preview)' },
  { tier: 5, seasonXpRequired: 1250, freeRewardLabel: '400 Coins', freeCoins: 400, premiumPreviewLabel: 'Champion Crown (Preview)' },
];

function applyXp(user: UserRecord, gain: number): number {
  let levelsGained = 0;
  user.xp += gain;
  user.seasonXp += gain;
  while (user.xp >= xpRequiredForLevel(user.level)) {
    user.xp -= xpRequiredForLevel(user.level);
    user.level += 1;
    levelsGained += 1;
    user.coins += 75; // Level-up bonus coins
  }
  user.unlockedMaps = getUnlockedMapsForLevel(user.level);
  return levelsGained;
}

function unlockAchievement(user: UserRecord, id: string): void {
  if (user.achievements.includes(id)) return;
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return;
  user.achievements.push(id);
  user.coins += def.coinReward;
}

/**
 * Server-authoritative match result processor.
 * Clients CANNOT call this directly — only BattleRoyaleRoom invokes it on match end!
 */
export function recordAuthoritativeMatchResult(
  userId: string,
  matchId: string,
  summary: {
    characterId: string;
    placement: number;
    eliminations: number;
    damageDealt: number;
    survivalTime: number;
    itemsCollected: number;
    won: boolean;
  }
): { xpEarned: number; coinsEarned: number; levelsGained: number } | null {
  const user = db.getUserById(userId);
  if (!user) return null;

  if (user.missions[0]?.dateKey !== getTodayKey()) {
    user.missions = generateDailyMissions();
  }

  const xpEarned =
    80 +
    Math.min(200, Math.round(summary.survivalTime * 1.1)) +
    summary.eliminations * 95 +
    (summary.won ? 220 : 0);
  const coinsEarned =
    35 + summary.eliminations * 40 + (summary.won ? 120 : 0);

  user.totalMatches += 1;
  user.eliminations += summary.eliminations;
  user.totalDamage += summary.damageDealt;
  user.totalSurvivalTime += Math.round(summary.survivalTime);
  user.weeklyElims += summary.eliminations;
  user.monthlyElims += summary.eliminations;
  if (summary.won) {
    user.wins += 1;
    user.weeklyWins += 1;
    user.monthlyWins += 1;
  }
  user.coins += coinsEarned;

  const levelsGained = applyXp(user, xpEarned);

  // Update daily missions server-side
  user.missions.forEach((m) => {
    if (m.claimed) return;
    if (m.id === 'play-1') m.progress = Math.min(m.target, m.progress + 1);
    if (m.id === 'survive-90') m.progress = Math.min(m.target, m.progress + Math.round(summary.survivalTime));
    if (m.id === 'collect-3') m.progress = Math.min(m.target, m.progress + summary.itemsCollected);
    if (m.id === 'elim-1') m.progress = Math.min(m.target, m.progress + summary.eliminations);
    if (m.id === 'win-1' && summary.won) m.progress = 1;
  });

  // Unlock achievements
  unlockAchievement(user, 'first-match');
  if (user.eliminations >= 1) unlockAchievement(user, 'first-elim');
  if (user.wins >= 1) unlockAchievement(user, 'first-win');
  if (user.totalSurvivalTime >= 300) unlockAchievement(user, 'survivor');
  if (user.level >= 5) unlockAchievement(user, 'veteran');

  user.matchHistory.unshift({
    matchId,
    dateIso: new Date().toISOString(),
    characterId: summary.characterId,
    placement: summary.placement,
    eliminations: summary.eliminations,
    damageDealt: summary.damageDealt,
    survivalTime: Math.round(summary.survivalTime),
    xpEarned,
    coinsEarned,
    won: summary.won,
  });
  if (user.matchHistory.length > 20) user.matchHistory.length = 20;

  db.setUser(user);
  return { xpEarned, coinsEarned, levelsGained };
}

export function claimMissionReward(
  userId: string,
  missionId: string
): { ok: true; xp: number; coins: number } | { ok: false; error: string } {
  const user = db.getUserById(userId);
  if (!user) return { ok: false, error: 'Account not found.' };
  const mission = user.missions.find((m) => m.id === missionId);
  if (!mission) return { ok: false, error: 'Mission not found.' };
  if (mission.claimed) return { ok: false, error: 'Reward already claimed.' };
  if (mission.progress < mission.target) return { ok: false, error: 'Mission not yet completed.' };

  mission.claimed = true;
  user.coins += mission.coinReward;
  applyXp(user, mission.xpReward);
  db.setUser(user);
  return { ok: true, xp: mission.xpReward, coins: mission.coinReward };
}

export function claimBattlePassTier(
  userId: string,
  tier: number
): { ok: true; coins: number } | { ok: false; error: string } {
  const user = db.getUserById(userId);
  if (!user) return { ok: false, error: 'Account not found.' };
  const def = BATTLE_PASS_TIERS.find((t) => t.tier === tier);
  if (!def) return { ok: false, error: 'Invalid pass tier.' };
  if (user.claimedPassTiers.includes(tier)) return { ok: false, error: 'Tier reward already claimed.' };
  if (user.seasonXp < def.seasonXpRequired) return { ok: false, error: 'Not enough Season XP yet.' };

  user.claimedPassTiers.push(tier);
  user.coins += def.freeCoins;
  db.setUser(user);
  return { ok: true, coins: def.freeCoins };
}

export function buyOrEquipSkin(
  userId: string,
  skinId: string
): { ok: true; action: 'unlocked' | 'equipped' } | { ok: false; error: string } {
  const user = db.getUserById(userId);
  if (!user) return { ok: false, error: 'Account not found.' };
  const skin = COSMETIC_SKINS.find((s) => s.id === skinId);
  if (!skin) return { ok: false, error: 'Skin not found.' };

  if (user.unlockedSkins.includes(skinId)) {
    user.equippedSkin = skinId;
    db.setUser(user);
    return { ok: true, action: 'equipped' };
  }

  if (user.coins < skin.cost) {
    return { ok: false, error: `Need ${skin.cost} coins to unlock.` };
  }

  user.coins -= skin.cost;
  user.unlockedSkins.push(skinId);
  user.equippedSkin = skinId;
  db.setUser(user);
  return { ok: true, action: 'unlocked' };
}
