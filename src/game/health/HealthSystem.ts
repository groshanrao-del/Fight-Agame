export type LifeState = 'ALIVE' | 'KNOCKDOWN' | 'DEAD';

export interface HealthConfig {
  maxHealth: number;
  regenEnabled: boolean;
  regenPerSecond: number;
  regenDelaySeconds: number;
}

const DEFAULT_HEALTH_CONFIG: HealthConfig = {
  maxHealth: 100,
  regenEnabled: false, // Disabled by default unless explicitly configured
  regenPerSecond: 3,
  regenDelaySeconds: 6,
};

/**
 * Modular Health System (initial HP = 100).
 * Supports damage, healing clamped to max, optional regeneration, knockdown/death
 * placeholders, and clean respawn reset.
 */
export class HealthSystem {
  public readonly config: HealthConfig;
  public currentHealth: number;
  public lifeState: LifeState = 'ALIVE';
  private timeSinceDamage = 99;

  constructor(config?: Partial<HealthConfig>) {
    this.config = { ...DEFAULT_HEALTH_CONFIG, ...config };
    this.currentHealth = this.config.maxHealth;
  }

  public get maxHealth(): number {
    return this.config.maxHealth;
  }

  public applyDamage(amount: number): number {
    if (amount <= 0 || this.lifeState === 'DEAD') return 0;
    const prev = this.currentHealth;
    this.currentHealth = Math.max(0, this.currentHealth - amount);
    this.timeSinceDamage = 0;

    if (this.currentHealth <= 0) {
      this.lifeState = 'KNOCKDOWN';
    }
    return prev - this.currentHealth;
  }

  public heal(amount: number): number {
    if (amount <= 0 || this.lifeState === 'DEAD') return 0;
    const prev = this.currentHealth;
    this.currentHealth = Math.min(this.config.maxHealth, this.currentHealth + amount);
    if (this.currentHealth > 0 && this.lifeState === 'KNOCKDOWN') {
      this.lifeState = 'ALIVE';
    }
    return this.currentHealth - prev;
  }

  public update(dt: number): void {
    this.timeSinceDamage += dt;
    if (
      this.config.regenEnabled &&
      this.lifeState === 'ALIVE' &&
      this.currentHealth < this.config.maxHealth &&
      this.timeSinceDamage >= this.config.regenDelaySeconds
    ) {
      this.heal(this.config.regenPerSecond * dt);
    }
  }

  public reset(): void {
    this.currentHealth = this.config.maxHealth;
    this.lifeState = 'ALIVE';
    this.timeSinceDamage = 99;
  }
}
