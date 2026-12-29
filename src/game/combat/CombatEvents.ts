import type { ConsumableType, WeaponId, WeaponSlotKey } from '../types';

/**
 * Strongly typed combat event bus preparing clean boundaries for Phase 4 multiplayer.
 *
 * IMPORTANT: In Phase 3 these events are emitted & handled locally
 * (client-authoritative prototype). In Phase 4, the server must validate
 * shots, cooldowns, ammunition, hit zones, and damage before broadcasting.
 */
export type CombatEvent =
  | { type: 'SHOT_FIRED'; weaponId: WeaponId; origin: [number, number, number]; dir: [number, number, number] }
  | { type: 'EMPTY_MAG'; weaponId: WeaponId }
  | { type: 'RELOAD_STARTED'; weaponId: WeaponId; duration: number }
  | { type: 'RELOAD_COMPLETED'; weaponId: WeaponId; loaded: number }
  | { type: 'WEAPON_SWITCHED'; slot: WeaponSlotKey; weaponId: WeaponId | null }
  | { type: 'WEAPON_PICKED_UP'; weaponId: WeaponId }
  | { type: 'WEAPON_DROPPED'; weaponId: WeaponId; position: [number, number, number] }
  | { type: 'HIT_CONFIRMED'; targetId: string; damage: number; critical: boolean; destroyed: boolean; point: [number, number, number] }
  | { type: 'TARGET_RESPAWNED'; targetId: string }
  | { type: 'PLAYER_DAMAGED'; rawDamage: number; healthDamage: number; armorDamage: number }
  | { type: 'PLAYER_HEALED'; amount: number; source: ConsumableType }
  | { type: 'PLAYER_ARMOR_ADDED'; amount: number; source: ConsumableType }
  | { type: 'PLAYER_KNOCKED_OUT' }
  | { type: 'PLAYER_RESPAWNED' }
  | { type: 'ITEM_PICKED_UP'; label: string }
  | { type: 'HEAL_STARTED'; item: ConsumableType; duration: number }
  | { type: 'HEAL_CANCELLED'; item: ConsumableType }
  | { type: 'CAMPAIGN_PLAYER_DAMAGE'; amount: number; sourceLabel: string; sourcePos?: [number, number]; shake?: number; knockback?: [number, number] };

export type CombatEventListener = (event: CombatEvent) => void;

export class CombatEventBus {
  private listeners = new Set<CombatEventListener>();

  public subscribe(listener: CombatEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public emit(event: CombatEvent): void {
    this.listeners.forEach((listener) => {
      listener(event);
    });
  }

  public clear(): void {
    this.listeners.clear();
  }
}

export const combatEvents = new CombatEventBus();
