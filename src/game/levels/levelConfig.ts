import type { EnemySpawnSpec } from '../enemies/EnemyTypes';
import type { RegionId } from '../types';

export interface LevelReward {
  xp: number;
  coins: number;
  badge: string;
}

export interface LevelDefinition {
  id: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle: string;
  difficulty: 'EASY' | 'NORMAL' | 'HARD' | 'EXTREME' | 'BOSS';
  regionId: RegionId | 'boss-arena';
  regionName: string;
  accentColor: string;
  playerSpawn: [number, number]; // [x, z]
  isBossLevel: boolean;
  bossName?: string;
  bossMaxHp?: number;
  objectives: string[];
  enemies: EnemySpawnSpec[];
  reward: LevelReward;
  briefing: string;
}

export const CAMPAIGN_LEVELS: LevelDefinition[] = [
  {
    id: 1,
    title: 'TRAINING GROUND',
    subtitle: 'LEVEL 01 · GREEN VALLEY',
    difficulty: 'EASY',
    regionId: 'green-valley',
    regionName: 'Green Valley',
    accentColor: '#37e39c',
    playerSpawn: [0, 29],
    isBossLevel: false,
    briefing:
      'Practice movement, aiming, reloading, and cover against two rookie patrol guards in Green Valley.',
    objectives: [
      'Move with WASD · Sprint with Shift · Jump with Space',
      'Aim (RMB) and eliminate 2 patrolling enemies',
      'Reload (R) or Heal (H) as needed',
    ],
    enemies: [
      {
        id: 'l1-scout-1',
        archetype: 'scout',
        waypoints: [
          [-5, 19],
          [5, 19],
          [2, 13],
        ],
        hpMultiplier: 0.78,
        damageMultiplier: 0.65,
        speedMultiplier: 0.85,
        aggression: 0.65,
      },
      {
        id: 'l1-soldier-1',
        archetype: 'soldier',
        waypoints: [
          [7, 16],
          [-2, 15],
          [5, 10],
        ],
        hpMultiplier: 0.8,
        damageMultiplier: 0.65,
        speedMultiplier: 0.82,
        aggression: 0.65,
      },
    ],
    reward: { xp: 200, coins: 120, badge: 'Rookie Striker' },
  },
  {
    id: 2,
    title: 'ENEMY VILLAGE',
    subtitle: 'LEVEL 02 · DESERT TOWN',
    difficulty: 'NORMAL',
    regionId: 'desert-town',
    regionName: 'Desert Town',
    accentColor: '#ffb703',
    playerSpawn: [-24, 24],
    isBossLevel: false,
    briefing:
      'Clear four patrolling hostiles weaving between colorful houses in Desert Town. Watch flanks and use houses for cover.',
    objectives: [
      'Eliminate 4 patrolling & chasing enemies',
      'Use buildings to break enemy line of sight',
      'Stay mobile when enemies flank',
    ],
    enemies: [
      {
        id: 'l2-scout-1',
        archetype: 'scout',
        waypoints: [
          [-34, 15],
          [-43, 18],
          [-38, 7],
        ],
        hpMultiplier: 0.95,
        damageMultiplier: 0.82,
        aggression: 0.85,
      },
      {
        id: 'l2-soldier-1',
        archetype: 'soldier',
        waypoints: [
          [-40, 11],
          [-32, 9],
          [-37, 16],
        ],
        hpMultiplier: 0.95,
        damageMultiplier: 0.82,
        aggression: 0.88,
      },
      {
        id: 'l2-soldier-2',
        archetype: 'soldier',
        waypoints: [
          [-46, 12],
          [-44, 5],
          [-39, 5],
        ],
        hpMultiplier: 1.0,
        damageMultiplier: 0.85,
        aggression: 0.9,
      },
      {
        id: 'l2-scout-2',
        archetype: 'scout',
        waypoints: [
          [-31, 4],
          [-41, 18],
          [-49, 16],
        ],
        hpMultiplier: 0.92,
        damageMultiplier: 0.8,
        aggression: 0.9,
      },
    ],
    reward: { xp: 350, coins: 220, badge: 'Village Raider' },
  },
  {
    id: 3,
    title: 'JUNGLE WAR',
    subtitle: 'LEVEL 03 · DARK FOREST',
    difficulty: 'HARD',
    regionId: 'dark-forest',
    regionName: 'Dark Forest',
    accentColor: '#36c98e',
    playerSpawn: [-14, -18],
    isBossLevel: false,
    briefing:
      'Six battle-hardened enemies — including dodging Scouts and long-range Marksmen — ambush players inside Dark Forest.',
    objectives: [
      'Defeat 6 stronger forest ambushers',
      'Watch out for Marksman long-range laser fire',
      'Counter dodging Scouts using SMG or Shotgun',
    ],
    enemies: [
      {
        id: 'l3-sniper-1',
        archetype: 'sniper',
        waypoints: [
          [-34, -36],
          [-26, -39],
        ],
        hpMultiplier: 1.05,
        damageMultiplier: 0.95,
        aggression: 1.0,
      },
      {
        id: 'l3-sniper-2',
        archetype: 'sniper',
        waypoints: [
          [-22, -40],
          [-31, -30],
        ],
        hpMultiplier: 1.05,
        damageMultiplier: 0.95,
        aggression: 1.0,
      },
      {
        id: 'l3-scout-1',
        archetype: 'scout',
        waypoints: [
          [-21, -24],
          [-28, -28],
          [-19, -31],
        ],
        hpMultiplier: 1.1,
        damageMultiplier: 0.95,
        speedMultiplier: 1.1,
        aggression: 1.08,
      },
      {
        id: 'l3-scout-2',
        archetype: 'scout',
        waypoints: [
          [-30, -25],
          [-23, -34],
        ],
        hpMultiplier: 1.1,
        damageMultiplier: 0.95,
        speedMultiplier: 1.1,
        aggression: 1.08,
      },
      {
        id: 'l3-soldier-1',
        archetype: 'soldier',
        waypoints: [
          [-26, -31],
          [-33, -33],
        ],
        hpMultiplier: 1.15,
        damageMultiplier: 1.0,
        aggression: 1.05,
      },
      {
        id: 'l3-soldier-2',
        archetype: 'soldier',
        waypoints: [
          [-19, -33],
          [-27, -26],
        ],
        hpMultiplier: 1.15,
        damageMultiplier: 1.0,
        aggression: 1.05,
      },
    ],
    reward: { xp: 520, coins: 340, badge: 'Forest Phantom' },
  },
  {
    id: 4,
    title: 'ENEMY BASE',
    subtitle: 'LEVEL 04 · MILITARY BASE',
    difficulty: 'EXTREME',
    regionId: 'military-base',
    regionName: 'Military Base',
    accentColor: '#ff7043',
    playerSpawn: [18, -11],
    isBossLevel: false,
    briefing:
      'Full 10-enemy stronghold assault at Military Base featuring Scouts, Soldiers, Marksmen, and heavily armored Enforcers.',
    objectives: [
      'Eliminate all 10 hostile defenders (Max Squad)',
      'Break heavy Enforcer armor with headshots',
      'Clear the base to unlock the Giant Boss Arena',
    ],
    enemies: [
      { id: 'l4-scout-1', archetype: 'scout', waypoints: [[26, -15], [32, -19], [28, -24]], hpMultiplier: 1.05, aggression: 1.12 },
      { id: 'l4-scout-2', archetype: 'scout', waypoints: [[35, -14], [42, -18]], hpMultiplier: 1.05, aggression: 1.12 },
      { id: 'l4-soldier-1', archetype: 'soldier', waypoints: [[30, -21], [37, -21]], hpMultiplier: 1.12, aggression: 1.12 },
      { id: 'l4-soldier-2', archetype: 'soldier', waypoints: [[38, -24], [44, -20]], hpMultiplier: 1.12, aggression: 1.12 },
      { id: 'l4-soldier-3', archetype: 'soldier', waypoints: [[29, -28], [36, -29]], hpMultiplier: 1.15, aggression: 1.15 },
      { id: 'l4-sniper-1', archetype: 'sniper', waypoints: [[42, -31], [46, -27]], hpMultiplier: 1.1, aggression: 1.1 },
      { id: 'l4-sniper-2', archetype: 'sniper', waypoints: [[25, -31], [31, -34]], hpMultiplier: 1.1, aggression: 1.1 },
      { id: 'l4-heavy-1', archetype: 'heavy', waypoints: [[34, -22], [39, -26]], hpMultiplier: 1.1, aggression: 1.15 },
      { id: 'l4-heavy-2', archetype: 'heavy', waypoints: [[41, -22], [35, -17]], hpMultiplier: 1.1, aggression: 1.15 },
      { id: 'l4-scout-3', archetype: 'scout', waypoints: [[33, -15], [27, -23]], hpMultiplier: 1.08, aggression: 1.18 },
    ],
    reward: { xp: 750, coins: 500, badge: 'Base Breaker' },
  },
  {
    id: 5,
    title: 'GIANT BOSS BATTLE',
    subtitle: 'LEVEL 05 · COLOSSUS ARENA',
    difficulty: 'BOSS',
    regionId: 'boss-arena',
    regionName: 'Volcanic Colosseum',
    accentColor: '#ff3b5c',
    playerSpawn: [0, 24],
    isBossLevel: true,
    bossName: 'COLOSSUS',
    bossMaxHp: 2200,
    briefing:
      'Enter the volcanic colosseum and defeat the towering 8-meter monster COLOSSUS. Watch telegraphed attacks and use stone pillars for cover!',
    objectives: [
      'Survive COLOSSUS entrance roar & 5 attack patterns',
      'Dodge Ground Smash rings, Charge lanes & Magma Orbs',
      'Aim for glowing head & chest core to trigger Enrage & Victory',
    ],
    enemies: [],
    reward: { xp: 1500, coins: 1200, badge: 'Colossus Slayer' },
  },
];

export const LEVEL_MAP: Record<number, LevelDefinition> = CAMPAIGN_LEVELS.reduce(
  (acc, lvl) => {
    acc[lvl.id] = lvl;
    return acc;
  },
  {} as Record<number, LevelDefinition>
);
