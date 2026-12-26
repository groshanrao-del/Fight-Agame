import { combatEvents } from '../combat/CombatEvents';
import type { InventorySystem } from '../inventory/InventorySystem';
import type { WeaponId, WeaponSlotKey } from '../types';
import { ReloadSystem } from './ReloadSystem';
import { WEAPON_CONFIGS, type WeaponDefinition } from './WeaponConfig';

/**
 * Coordinates equipped slot switching, firing cooldowns, recoil recovery,
 * reload transitions, dropping, and pickups.
 * Separated cleanly from input & rendering for Phase 4 server handoff.
 */
export class WeaponController {
  public readonly inventory: InventorySystem;
  public readonly reload = new ReloadSystem();

  public fireCooldown = 0;
  public switchTimer = 0;
  public recoilKick = 0; // Visual gun kick 0..1
  public muzzleFlashTimer = 0;
  public emptyClickCooldown = 0;
  public semiTriggerReleased = true;

  constructor(inventory: InventorySystem) {
    this.inventory = inventory;
  }

  public getActiveWeapon(): WeaponDefinition | null {
    const id = this.inventory.getActiveWeaponId();
    return id ? WEAPON_CONFIGS[id] : null;
  }

  public get isSwitching(): boolean {
    return this.switchTimer > 0;
  }

  public switchToSlot(slot: WeaponSlotKey): boolean {
    if (this.inventory.activeSlot === slot) return false;
    const weaponId = this.inventory.slots[slot].weaponId;
    if (!weaponId) return false;

    this.reload.cancel();
    this.inventory.activeSlot = slot;
    this.switchTimer = WEAPON_CONFIGS[weaponId].switchTime;
    this.fireCooldown = Math.max(this.fireCooldown, this.switchTimer * 0.65);

    combatEvents.emit({
      type: 'WEAPON_SWITCHED',
      slot,
      weaponId,
    });
    return true;
  }

  public dropCurrent(dropPos: [number, number, number]): WeaponId | null {
    const dropped = this.inventory.dropActiveWeapon();
    if (!dropped) return null;

    this.reload.cancel();
    const next = this.getActiveWeapon();
    this.switchTimer = next ? next.switchTime : 0.2;
    combatEvents.emit({
      type: 'WEAPON_DROPPED',
      weaponId: dropped,
      position: dropPos,
    });
    return dropped;
  }

  public startReload(): boolean {
    if (this.switchTimer > 0) return false;
    const weapon = this.getActiveWeapon();
    if (!weapon || weapon.ammoType === 'none') return false;

    const slotState = this.inventory.getActiveSlotState();
    const reserve = this.inventory.ammo[weapon.ammoType];
    const started = this.reload.start(weapon, slotState.magAmmo, reserve);

    if (started) {
      combatEvents.emit({
        type: 'RELOAD_STARTED',
        weaponId: weapon.id,
        duration: weapon.reloadTime,
      });
    }
    return started;
  }

  public canAttemptFire(triggerDown: boolean, triggerPressed: boolean): boolean {
    const weapon = this.getActiveWeapon();
    if (!weapon) return false;
    if (this.switchTimer > 0 || this.reload.isReloading || this.fireCooldown > 0) return false;

    if (weapon.type === 'auto') {
      return triggerDown;
    }
    return triggerPressed || (triggerDown && this.semiTriggerReleased);
  }

  public consumeRoundAndCooldown(weapon: WeaponDefinition): 'ok' | 'empty' {
    if (weapon.type === 'melee') {
      this.fireCooldown = 1 / weapon.fireRate;
      this.recoilKick = 1.0;
      return 'ok';
    }

    const slotState = this.inventory.getActiveSlotState();
    if (slotState.magAmmo <= 0) {
      if (this.emptyClickCooldown <= 0) {
        this.emptyClickCooldown = 0.28;
        combatEvents.emit({ type: 'EMPTY_MAG', weaponId: weapon.id });
      }
      return 'empty';
    }

    slotState.magAmmo -= 1;
    this.fireCooldown = 1 / weapon.fireRate;
    this.recoilKick = 1.0;
    this.muzzleFlashTimer = 0.065;
    this.semiTriggerReleased = false;
    return 'ok';
  }

  public update(dt: number, triggerDown: boolean): void {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.switchTimer = Math.max(0, this.switchTimer - dt);
    this.emptyClickCooldown = Math.max(0, this.emptyClickCooldown - dt);
    this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    this.recoilKick = Math.max(0, this.recoilKick - dt * 8.5);

    if (!triggerDown) {
      this.semiTriggerReleased = true;
    }

    const weapon = this.getActiveWeapon();
    if (weapon && weapon.ammoType !== 'none' && this.reload.isReloading) {
      const slotState = this.inventory.getActiveSlotState();
      const reserve = this.inventory.ammo[weapon.ammoType];
      const result = this.reload.update(dt, weapon, slotState.magAmmo, reserve);
      if (result.completed) {
        slotState.magAmmo += result.loadedRounds;
        this.inventory.ammo[weapon.ammoType] = result.remainingReserve;
        combatEvents.emit({
          type: 'RELOAD_COMPLETED',
          weaponId: weapon.id,
          loaded: result.loadedRounds,
        });
      }
    }
  }
}
