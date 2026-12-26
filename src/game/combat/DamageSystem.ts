import type { WeaponDefinition } from '../weapons/WeaponConfig';
import type { ArmorSystem } from '../health/ArmorSystem';
import type { HealthSystem } from '../health/HealthSystem';

export type HitZone = 'body' | 'head';

export interface DamageCalculationInput {
  baseDamage: number;
  zone: HitZone;
  headshotMultiplier?: number;
  distance?: number;
  maxRange?: number;
  armorRatio?: number; // Fraction of incoming damage absorbed by armor first
  currentArmor?: number;
}

export interface DamageCalculationResult {
  rawDamage: number;
  finalDamage: number;
  armorDamage: number;
  healthDamage: number;
  isCritical: boolean;
}

/**
 * Pure deterministic damage calculation shared by player damage and target damage.
 * NOTE: Client-authoritative prototype only; Phase 4 server MUST recompute damage.
 */
export function calculateDamage(input: DamageCalculationInput): DamageCalculationResult {
  const isCritical = input.zone === 'head' && (input.headshotMultiplier ?? 1) > 1;
  let dmg = input.baseDamage * (isCritical ? input.headshotMultiplier ?? 1 : 1);

  // Subtle realistic falloff near max range (> 65% of effective range)
  if (input.distance !== undefined && input.maxRange && input.maxRange > 0) {
    const ratio = input.distance / input.maxRange;
    if (ratio > 0.65) {
      const falloff = Math.max(0.55, 1 - (ratio - 0.65) * 0.9);
      dmg *= falloff;
    }
  }

  const finalDamage = Math.max(1, Math.round(dmg));
  const armorAvailable = Math.max(0, input.currentArmor ?? 0);
  const armorRatio = input.armorRatio ?? 0.5;
  const maxArmorAbsorb = Math.round(finalDamage * armorRatio);
  const armorDamage = Math.min(armorAvailable, maxArmorAbsorb);
  const healthDamage = Math.max(0, finalDamage - armorDamage);

  return {
    rawDamage: input.baseDamage,
    finalDamage,
    armorDamage,
    healthDamage,
    isCritical,
  };
}

export function applyDamageToPlayer(
  health: HealthSystem,
  armor: ArmorSystem,
  rawDamage: number,
  zone: HitZone = 'body'
): DamageCalculationResult {
  const result = calculateDamage({
    baseDamage: rawDamage,
    zone,
    headshotMultiplier: 1.5,
    currentArmor: armor.currentArmor,
    armorRatio: armor.absorptionRatio,
  });

  armor.consume(result.armorDamage);
  health.applyDamage(result.healthDamage);
  return result;
}

export function computeWeaponHitDamage(
  weapon: WeaponDefinition,
  zone: HitZone,
  distance: number
): DamageCalculationResult {
  return calculateDamage({
    baseDamage: weapon.damage,
    zone,
    headshotMultiplier: weapon.headshotMultiplier,
    distance,
    maxRange: weapon.range,
    currentArmor: 0,
    armorRatio: 0,
  });
}
