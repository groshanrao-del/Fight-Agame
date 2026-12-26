import * as THREE from 'three';
import { combatEvents } from '../combat/CombatEvents';
import { computeWeaponHitDamage } from '../combat/DamageSystem';
import { performHitscan, targetRegistry } from '../combat/HitDetection';
import type { WeaponDefinition } from './WeaponConfig';

export interface ShotExecutionResult {
  origin: THREE.Vector3;
  endPoint: THREE.Vector3;
  normal: THREE.Vector3;
  hitKind: 'none' | 'target' | 'world' | 'terrain';
  targetId?: string;
  damage: number;
  critical: boolean;
  destroyed: boolean;
  recoilPitch: number;
  recoilYaw: number;
}

const _camDir = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();

/**
 * Hitscan firing execution aligned to the active camera center crosshair.
 * Applies weapon-specific hip/aim/movement accuracy spread, recoil kick,
 * building/terrain occlusion, and training-target damage.
 *
 * NOTE: Client-authoritative prototype for Phase 3.
 * Phase 4 server MUST validate firing direction, cooldown, ammo, and hits.
 */
export function executeWeaponShot(
  weapon: WeaponDefinition,
  camera: THREE.Camera,
  isAiming: boolean,
  isMovingFast: boolean,
  isAirborne: boolean,
  muzzleOrigin?: THREE.Vector3
): ShotExecutionResult {
  camera.getWorldDirection(_camDir).normalize();
  _right.crossVectors(_camDir, camera.up).normalize();
  _up.crossVectors(_right, _camDir).normalize();

  // Compute accuracy spread cone
  let spread = isAiming ? weapon.aimSpread : weapon.baseSpread;
  if (isMovingFast) spread += weapon.moveSpreadBonus * 0.65;
  if (isAirborne) spread += weapon.moveSpreadBonus * 1.15;

  if (spread > 0) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * spread;
    _camDir.addScaledVector(_right, Math.cos(angle) * radius);
    _camDir.addScaledVector(_up, Math.sin(angle) * radius);
    _camDir.normalize();
  }

  const rayOrigin = camera.position.clone();
  const hitRes = performHitscan(rayOrigin, _camDir, weapon.range);

  // Use muzzle tip as visual tracer start when provided
  const visualStart = muzzleOrigin ? muzzleOrigin.clone() : rayOrigin.clone().addScaledVector(_camDir, 1.4);

  let damage = 0;
  let critical = false;
  let destroyed = false;

  if (hitRes.kind === 'target' && hitRes.targetId) {
    const calc = computeWeaponHitDamage(weapon, hitRes.zone, hitRes.distance);
    damage = calc.finalDamage;
    critical = calc.isCritical;
    destroyed = targetRegistry.applyDamage(hitRes.targetId, damage, hitRes.zone, hitRes.point);

    combatEvents.emit({
      type: 'HIT_CONFIRMED',
      targetId: hitRes.targetId,
      damage,
      critical,
      destroyed,
      point: [hitRes.point.x, hitRes.point.y, hitRes.point.z],
    });
  }

  combatEvents.emit({
    type: 'SHOT_FIRED',
    weaponId: weapon.id,
    origin: [visualStart.x, visualStart.y, visualStart.z],
    dir: [_camDir.x, _camDir.y, _camDir.z],
  });

  const recoilYaw = (Math.random() - 0.5) * 2 * weapon.recoilYawSpread;

  return {
    origin: visualStart,
    endPoint: hitRes.point,
    normal: hitRes.normal,
    hitKind: hitRes.kind,
    targetId: hitRes.targetId,
    damage,
    critical,
    destroyed,
    recoilPitch: weapon.recoilPitch,
    recoilYaw,
  };
}
