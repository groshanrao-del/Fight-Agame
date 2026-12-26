import type { WeaponId } from '../types';

/** Hard cap: no more than 10 enemies may be simultaneously active in any level. */
export const MAX_ACTIVE_ENEMIES = 10;

export type EnemyArchetype = 'scout' | 'soldier' | 'sniper' | 'heavy';

export type EnemyAIState =
  | 'IDLE'
  | 'PATROL'
  | 'DETECT'
  | 'CHASE'
  | 'ATTACK'
  | 'TAKE_COVER'
  | 'SEARCH'
  | 'DEAD';

export interface SharedPlayerPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  crouching: boolean;
  alive: boolean;
}

export interface EnemyArchetypeConfig {
  id: EnemyArchetype;
  label: string;
  maxHp: number;
  patrolSpeed: number;
  chaseSpeed: number;
  attackRange: number;
  preferredRange: number;
  detectRange: number;
  fovDot: number; // cosine of half-cone angle
  damage: number;
  meleeDamage: number;
  meleeRange: number;
  fireCooldown: number;
  accuracySpread: number; // radians
  magSize: number;
  reloadTime: number;
  dodgeChance: number; // 0..1 per firefight pulse
  coverHpThreshold: number; // fraction of HP triggering cover logic
  scoreValue: number;
  scale: number;
  bodyRadius: number;
  bodyHeight: number;
  headCenterY: number;
  headRadius: number;
  weaponId: WeaponId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinColor: string;
}

export const ENEMY_ARCHETYPES: Record<EnemyArchetype, EnemyArchetypeConfig> = {
  scout: {
    id: 'scout',
    label: 'SCOUT',
    maxHp: 65,
    patrolSpeed: 3.1,
    chaseSpeed: 6.2,
    attackRange: 18,
    preferredRange: 9,
    detectRange: 26,
    fovDot: 0.25,
    damage: 6,
    meleeDamage: 12,
    meleeRange: 2.3,
    fireCooldown: 0.58,
    accuracySpread: 0.095,
    magSize: 12,
    reloadTime: 1.5,
    dodgeChance: 0.65,
    coverHpThreshold: 0.45,
    scoreValue: 120,
    scale: 0.94,
    bodyRadius: 0.46,
    bodyHeight: 1.48,
    headCenterY: 1.72,
    headRadius: 0.3,
    weaponId: 'smg',
    primaryColor: '#3a3430',
    secondaryColor: '#e07a32',
    accentColor: '#ffb703',
    skinColor: '#e6b898',
  },
  soldier: {
    id: 'soldier',
    label: 'SOLDIER',
    maxHp: 95,
    patrolSpeed: 2.6,
    chaseSpeed: 4.9,
    attackRange: 26,
    preferredRange: 14,
    detectRange: 30,
    fovDot: 0.2,
    damage: 8,
    meleeDamage: 14,
    meleeRange: 2.4,
    fireCooldown: 0.72,
    accuracySpread: 0.075,
    magSize: 15,
    reloadTime: 1.9,
    dodgeChance: 0.35,
    coverHpThreshold: 0.55,
    scoreValue: 160,
    scale: 1.0,
    bodyRadius: 0.5,
    bodyHeight: 1.55,
    headCenterY: 1.82,
    headRadius: 0.32,
    weaponId: 'assault-rifle',
    primaryColor: '#485942',
    secondaryColor: '#283029',
    accentColor: '#ff5d47',
    skinColor: '#dbb08f',
  },
  sniper: {
    id: 'sniper',
    label: 'MARKSMAN',
    maxHp: 75,
    patrolSpeed: 2.2,
    chaseSpeed: 4.2,
    attackRange: 44,
    preferredRange: 28,
    detectRange: 46,
    fovDot: 0.12,
    damage: 18,
    meleeDamage: 9,
    meleeRange: 2.1,
    fireCooldown: 2.25,
    accuracySpread: 0.032,
    magSize: 4,
    reloadTime: 2.4,
    dodgeChance: 0.5,
    coverHpThreshold: 0.65,
    scoreValue: 220,
    scale: 0.98,
    bodyRadius: 0.46,
    bodyHeight: 1.56,
    headCenterY: 1.82,
    headRadius: 0.31,
    weaponId: 'sniper-rifle',
    primaryColor: '#5c2c2c',
    secondaryColor: '#2b1b21',
    accentColor: '#ff3b5c',
    skinColor: '#d9b59c',
  },
  heavy: {
    id: 'heavy',
    label: 'ENFORCER',
    maxHp: 175,
    patrolSpeed: 1.95,
    chaseSpeed: 3.65,
    attackRange: 19,
    preferredRange: 10,
    detectRange: 28,
    fovDot: 0.2,
    damage: 13,
    meleeDamage: 20,
    meleeRange: 2.65,
    fireCooldown: 1.15,
    accuracySpread: 0.11,
    magSize: 6,
    reloadTime: 2.5,
    dodgeChance: 0.12,
    coverHpThreshold: 0.35,
    scoreValue: 280,
    scale: 1.18,
    bodyRadius: 0.66,
    bodyHeight: 1.82,
    headCenterY: 2.08,
    headRadius: 0.36,
    weaponId: 'shotgun',
    primaryColor: '#2a3342',
    secondaryColor: '#4c596e',
    accentColor: '#ff922b',
    skinColor: '#c9a188',
  },
};

export interface EnemySpawnSpec {
  id: string;
  archetype: EnemyArchetype;
  waypoints: Array<[number, number]>; // [x, z]
  hpMultiplier?: number;
  damageMultiplier?: number;
  speedMultiplier?: number;
  aggression?: number; // 0.6 (easy) .. 1.35 (hard)
}

export interface EnemyHudStatus {
  id: string;
  hp: number;
  maxHp: number;
  aiState: EnemyAIState;
  hitFlash: boolean;
}
