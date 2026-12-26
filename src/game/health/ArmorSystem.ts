/**
 * Configurable Armor System reducing health damage while armor points remain.
 */
export class ArmorSystem {
  public readonly maxArmor: number;
  public readonly absorptionRatio: number;
  public currentArmor: number;

  constructor(maxArmor = 100, initialArmor = 50, absorptionRatio = 0.5) {
    this.maxArmor = maxArmor;
    this.currentArmor = Math.max(0, Math.min(maxArmor, initialArmor));
    this.absorptionRatio = absorptionRatio;
  }

  public consume(amount: number): number {
    if (amount <= 0) return 0;
    const prev = this.currentArmor;
    this.currentArmor = Math.max(0, this.currentArmor - amount);
    return prev - this.currentArmor;
  }

  public add(amount: number): number {
    if (amount <= 0) return 0;
    const prev = this.currentArmor;
    this.currentArmor = Math.min(this.maxArmor, this.currentArmor + amount);
    return this.currentArmor - prev;
  }

  public reset(initialArmor = 50): void {
    this.currentArmor = Math.max(0, Math.min(this.maxArmor, initialArmor));
  }
}
