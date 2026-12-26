export type ServerWeaponId =
  | 'assault-rifle'
  | 'smg'
  | 'shotgun'
  | 'sniper-rifle'
  | 'pistol'
  | 'melee';
export type ServerAmmoType = 'none' | 'light' | 'medium' | 'heavy';
export type ServerCharacterId = 'nova' | 'shadow' | 'blaze' | 'titan' | 'ghost';

export interface ServerWeaponSpec {
  id: ServerWeaponId;
  slot: 'primary' | 'secondary' | 'melee';
  ammoType: ServerAmmoType;
  damage: number;
  pellets: number;
  spread: number;
  headshotMultiplier: number;
  fireRate: number;
  magSize: number;
  reloadTime: number;
  range: number;
  rarity: 'common' | 'rare' | 'epic';
}

export const SERVER_WEAPONS: Record<ServerWeaponId, ServerWeaponSpec> = {
  'assault-rifle': {
    id: 'assault-rifle',
    slot: 'primary',
    ammoType: 'medium',
    damage: 22,
    pellets: 1,
    spread: 0.014,
    headshotMultiplier: 1.65,
    fireRate: 8.5,
    magSize: 30,
    reloadTime: 1.75,
    range: 95,
    rarity: 'common',
  },
  smg: {
    id: 'smg',
    slot: 'primary',
    ammoType: 'light',
    damage: 14,
    pellets: 1,
    spread: 0.032,
    headshotMultiplier: 1.45,
    fireRate: 12.5,
    magSize: 36,
    reloadTime: 1.35,
    range: 48,
    rarity: 'rare',
  },
  shotgun: {
    id: 'shotgun',
    slot: 'primary',
    ammoType: 'heavy',
    damage: 11,
    pellets: 6,
    spread: 0.082,
    headshotMultiplier: 1.35,
    fireRate: 1.15,
    magSize: 6,
    reloadTime: 2.15,
    range: 26,
    rarity: 'rare',
  },
  'sniper-rifle': {
    id: 'sniper-rifle',
    slot: 'primary',
    ammoType: 'heavy',
    damage: 78,
    pellets: 1,
    spread: 0.002,
    headshotMultiplier: 2.0,
    fireRate: 0.85,
    magSize: 5,
    reloadTime: 2.45,
    range: 155,
    rarity: 'epic',
  },
  pistol: {
    id: 'pistol',
    slot: 'secondary',
    ammoType: 'light',
    damage: 16,
    pellets: 1,
    spread: 0.015,
    headshotMultiplier: 1.5,
    fireRate: 5.5,
    magSize: 15,
    reloadTime: 1.15,
    range: 55,
    rarity: 'common',
  },
  melee: {
    id: 'melee',
    slot: 'melee',
    ammoType: 'none',
    damage: 38,
    pellets: 1,
    spread: 0,
    headshotMultiplier: 1.25,
    fireRate: 2.3,
    magSize: 0,
    reloadTime: 0,
    range: 3.8,
    rarity: 'common',
  },
};

export const SERVER_CHARACTER_SPEEDS: Record<
  ServerCharacterId,
  { walk: number; run: number; sprint: number; jump: number }
> = {
  shadow: { walk: 4.5, run: 7.4, sprint: 10.6, jump: 11.4 },
  blaze: { walk: 4.4, run: 7.6, sprint: 10.9, jump: 11.6 },
  titan: { walk: 3.6, run: 6.1, sprint: 8.6, jump: 10.2 },
  nova: { walk: 4.8, run: 8.0, sprint: 11.5, jump: 12.2 },
  ghost: { walk: 4.7, run: 7.9, sprint: 11.4, jump: 12.1 },
};

export const SERVER_CONSUMABLES = {
  medkit: { restoreHealth: 75, restoreArmor: 0, duration: 2.2, maxStack: 3 },
  bandage: { restoreHealth: 25, restoreArmor: 0, duration: 1.15, maxStack: 6 },
  armorPlate: { restoreHealth: 0, restoreArmor: 50, duration: 1.65, maxStack: 4 },
} as const;

export const ALLOWED_CHARACTERS = new Set<string>(['nova', 'shadow', 'blaze', 'titan', 'ghost']);
export const ALLOWED_ANIM_STATES = new Set<string>([
  'IDLE', 'WALK', 'RUN', 'SPRINT', 'JUMP', 'FALL', 'LAND',
  'CROUCH', 'CROUCH_WALK', 'SLIDE', 'DODGE', 'AIM', 'SHOOT',
  'RELOAD', 'WEAPON_SWITCH', 'MELEE_ATTACK', 'HIT', 'KNOCKDOWN',
  'VICTORY', 'GREET', 'DANCE',
]);
export const ALLOWED_MOVEMENT_MODES = new Set<string>([
  'IDLE', 'WALK', 'RUN', 'SPRINT', 'BACKWARD', 'STRAFE',
  'JUMP', 'FALL', 'LAND', 'CROUCH', 'CROUCH_WALK', 'SLIDE', 'DODGE',
]);
