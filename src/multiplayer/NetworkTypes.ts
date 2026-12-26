import type { AnimationState, CharacterId, MovementMode, WeaponId, WeaponSlotKey } from '../game/types';

export type MatchPhase =
  | 'waiting'
  | 'countdown'
  | 'starting'
  | 'active'
  | 'shrinking'
  | 'ended';

export interface SyncedPlayerData {
  sessionId: string;
  name: string;
  characterId: CharacterId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  movementMode: MovementMode;
  animState: AnimationState;
  grounded: boolean;
  crouching: boolean;
  isAiming: boolean;
  vehicleId?: string;
  vehicleSeat?: string;
  skinId?: string;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  alive: boolean;
  connected: boolean;
  inSafeZone: boolean;
  inHazardZone?: boolean;
  activeSlot: WeaponSlotKey;
  activeWeaponId: WeaponId;
  primaryWeaponId: WeaponId;
  secondaryWeaponId: WeaponId;
  primaryAmmo: number;
  secondaryAmmo: number;
  reserveLight: number;
  reserveMedium: number;
  reserveHeavy: number;
  isReloading: boolean;
  medkits: number;
  bandages: number;
  armorPlates: number;
  isHealing: boolean;
  ready: boolean;
  isHost: boolean;
  eliminations: number;
  damageDealt: number;
  placement: number;
  survivalTime: number;
}

export interface SyncedSafeZone {
  centerX: number;
  centerZ: number;
  radius: number;
  nextCenterX: number;
  nextCenterZ: number;
  nextRadius: number;
  stage: number;
  shrinking: boolean;
  phaseTimer: number;
  damagePerSecond: number;
}

export interface SyncedSupplyItem {
  id: string;
  category: 'ammo' | 'consumable' | 'weapon' | 'container';
  itemKey: string;
  rarity?: 'common' | 'rare' | 'epic';
  amount: number;
  x: number;
  z: number;
  collected: boolean;
}

export interface SyncedAirdrop {
  id: string;
  x: number;
  y: number;
  z: number;
  groundY: number;
  landed: boolean;
  opened: boolean;
  active: boolean;
  rewardWeaponId: string;
}

export interface SyncedVehicle {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  health: number;
  maxHealth: number;
  destroyed: boolean;
  driverId: string;
  passengerId: string;
}

export interface KillFeedEntry {
  id: number;
  text: string;
  isZone: boolean;
}

export interface ShotEventPayload {
  shooterId: string;
  weaponId: WeaponId;
  origin: { x: number; y: number; z: number };
  endPoint: { x: number; y: number; z: number };
  hitPlayerId?: string;
  damage?: number;
  critical?: boolean;
  eliminated?: boolean;
}
