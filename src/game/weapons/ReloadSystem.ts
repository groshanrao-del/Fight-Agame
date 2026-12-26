import type { WeaponDefinition } from './WeaponConfig';

export interface ReloadCompletionResult {
  completed: boolean;
  loadedRounds: number;
  remainingReserve: number;
}

/**
 * Manages weapon reload progress, cancellation, and reserve ammo transfer.
 * NOTE: Client-authoritative prototype for Phase 3; server validates in Phase 4.
 */
export class ReloadSystem {
  public isReloading = false;
  public duration = 0;
  public elapsed = 0;

  public start(
    weapon: WeaponDefinition,
    currentMag: number,
    reserveAmmo: number
  ): boolean {
    if (weapon.ammoType === 'none' || weapon.magSize <= 0) return false;
    if (this.isReloading) return false;
    if (currentMag >= weapon.magSize) return false;
    if (reserveAmmo <= 0) return false;

    this.isReloading = true;
    this.duration = weapon.reloadTime;
    this.elapsed = 0;
    return true;
  }

  public cancel(): void {
    this.isReloading = false;
    this.duration = 0;
    this.elapsed = 0;
  }

  public getProgress(): number {
    if (!this.isReloading || this.duration <= 0) return 0;
    return Math.min(1, this.elapsed / this.duration);
  }

  public update(
    dt: number,
    weapon: WeaponDefinition | null,
    currentMag: number,
    reserveAmmo: number
  ): ReloadCompletionResult {
    if (!this.isReloading || !weapon) {
      return { completed: false, loadedRounds: 0, remainingReserve: reserveAmmo };
    }

    this.elapsed += dt;
    if (this.elapsed < this.duration) {
      return { completed: false, loadedRounds: 0, remainingReserve: reserveAmmo };
    }

    const needed = Math.max(0, weapon.magSize - currentMag);
    const loadedRounds = Math.min(needed, reserveAmmo);
    const remainingReserve = Math.max(0, reserveAmmo - loadedRounds);

    this.cancel();
    return {
      completed: true,
      loadedRounds,
      remainingReserve,
    };
  }
}
