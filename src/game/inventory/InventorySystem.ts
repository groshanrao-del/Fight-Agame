import { CONSUMABLE_CONFIGS } from '../items/HealingItems';
import type { AmmoType, ConsumableType, WeaponId, WeaponSlotKey } from '../types';
import { WEAPON_CONFIGS } from '../weapons/WeaponConfig';

export interface InventorySlotState {
  weaponId: WeaponId | null;
  magAmmo: number;
}

const MAX_AMMO_RESERVES: Record<Exclude<AmmoType, 'none'>, number> = {
  light: 120,
  medium: 180,
  heavy: 40,
};

/**
 * Modular player inventory preventing duplicate weapon entries or invalid ammo/item counts.
 * Cleanly serializable for future Phase 4 server-authoritative sync.
 */
export class InventorySystem {
  public activeSlot: WeaponSlotKey = 'primary';

  public slots: Record<WeaponSlotKey, InventorySlotState> = {
    primary: { weaponId: 'assault-rifle', magAmmo: WEAPON_CONFIGS['assault-rifle'].magSize },
    secondary: { weaponId: 'pistol', magAmmo: WEAPON_CONFIGS.pistol.magSize },
    melee: { weaponId: 'melee', magAmmo: 0 },
  };

  public ammo: Record<Exclude<AmmoType, 'none'>, number> = {
    light: 45,
    medium: 90,
    heavy: 15,
  };

  public consumables: Record<ConsumableType, number> = {
    medkit: 1,
    bandage: 3,
    armorPlate: 1,
  };

  public getActiveWeaponId(): WeaponId | null {
    return this.slots[this.activeSlot].weaponId;
  }

  public getActiveSlotState(): InventorySlotState {
    return this.slots[this.activeSlot];
  }

  public hasWeapon(weaponId: WeaponId): boolean {
    return (
      this.slots.primary.weaponId === weaponId ||
      this.slots.secondary.weaponId === weaponId ||
      this.slots.melee.weaponId === weaponId
    );
  }

  public equipWeapon(weaponId: WeaponId): { pickedUp: boolean; replaced: WeaponId | null; slot: WeaponSlotKey } {
    const def = WEAPON_CONFIGS[weaponId];
    const targetSlot = def.slot;

    // Prevent duplicate weapons already carried in the same slot
    if (this.slots[targetSlot].weaponId === weaponId) {
      return { pickedUp: false, replaced: null, slot: targetSlot };
    }

    const replaced = this.slots[targetSlot].weaponId;
    this.slots[targetSlot] = {
      weaponId,
      magAmmo: def.magSize,
    };
    this.activeSlot = targetSlot;

    return { pickedUp: true, replaced, slot: targetSlot };
  }

  public dropActiveWeapon(): WeaponId | null {
    // Keep melee blade always available as fallback
    if (this.activeSlot === 'melee') return null;
    const dropped = this.slots[this.activeSlot].weaponId;
    if (!dropped) return null;

    this.slots[this.activeSlot] = { weaponId: null, magAmmo: 0 };

    // Auto-select another equipped slot
    if (this.slots.primary.weaponId) this.activeSlot = 'primary';
    else if (this.slots.secondary.weaponId) this.activeSlot = 'secondary';
    else this.activeSlot = 'melee';

    return dropped;
  }

  public addAmmo(type: Exclude<AmmoType, 'none'>, amount: number): number {
    if (amount <= 0) return 0;
    const prev = this.ammo[type];
    this.ammo[type] = Math.min(MAX_AMMO_RESERVES[type], prev + amount);
    return this.ammo[type] - prev;
  }

  public consumeAmmo(type: Exclude<AmmoType, 'none'>, amount: number): number {
    if (amount <= 0) return 0;
    const prev = this.ammo[type];
    const used = Math.min(prev, amount);
    this.ammo[type] = prev - used;
    return used;
  }

  public addConsumable(type: ConsumableType, amount = 1): number {
    if (amount <= 0) return 0;
    const maxStack = CONSUMABLE_CONFIGS[type].maxStack;
    const prev = this.consumables[type];
    this.consumables[type] = Math.min(maxStack, prev + amount);
    return this.consumables[type] - prev;
  }

  public consumeItem(type: ConsumableType): boolean {
    if (this.consumables[type] <= 0) return false;
    this.consumables[type] -= 1;
    return true;
  }

  public reset(): void {
    this.activeSlot = 'primary';
    this.slots = {
      primary: { weaponId: 'assault-rifle', magAmmo: WEAPON_CONFIGS['assault-rifle'].magSize },
      secondary: { weaponId: 'pistol', magAmmo: WEAPON_CONFIGS.pistol.magSize },
      melee: { weaponId: 'melee', magAmmo: 0 },
    };
    this.ammo = {
      light: 45,
      medium: 90,
      heavy: 15,
    };
    this.consumables = {
      medkit: 1,
      bandage: 3,
      armorPlate: 1,
    };
  }
}
