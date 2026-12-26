import { SERVER_BALANCE } from '../config/balanceConfig';
import {
  SERVER_CONSUMABLES,
  SERVER_WEAPONS,
  type ServerWeaponId,
} from '../data/weaponData';
import {
  SERVER_MAP_DEFS,
  getMapTerrainHeightServer,
  isServerMapId,
} from '../data/mapData';
import type { BattleRoyaleState, PlayerState, VehicleState } from '../schemas/BattleRoyaleState';
import type { RuntimePlayerPhysics } from './PhysicsSystem';
import type { VehicleSystem } from './VehicleSystem';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ServerShotResult {
  allowed: boolean;
  reason?: string;
  weaponId?: ServerWeaponId;
  origin?: Vec3;
  endPoint?: Vec3;
  hitPlayerId?: string;
  hitPlayerName?: string;
  hitVehicleId?: string;
  vehicleDestroyed?: boolean;
  damage?: number;
  armorDamage?: number;
  healthDamage?: number;
  critical?: boolean;
  eliminated?: boolean;
  pelletCount?: number;
}

function rayAabbDist(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  cx: number, cy: number, cz: number,
  hx: number, hy: number, hz: number,
  maxDist: number
): number | null {
  let tmin = 0;
  let tmax = maxDist;

  if (Math.abs(dx) < 1e-6) {
    if (ox < cx - hx || ox > cx + hx) return null;
  } else {
    let t1 = (cx - hx - ox) / dx;
    let t2 = (cx + hx - ox) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  if (Math.abs(dy) < 1e-6) {
    if (oy < cy - hy || oy > cy + hy) return null;
  } else {
    let t1 = (cy - hy - oy) / dy;
    let t2 = (cy + hy - oy) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  if (Math.abs(dz) < 1e-6) {
    if (oz < cz - hz || oz > cz + hz) return null;
  } else {
    let t1 = (cz - hz - oz) / dz;
    let t2 = (cz + hz - oz) / dz;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  return tmin > 0.05 && tmin <= maxDist ? tmin : null;
}

function raySphereDist(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  cx: number, cy: number, cz: number,
  r: number,
  maxDist: number
): number | null {
  const vx = ox - cx;
  const vy = oy - cy;
  const vz = oz - cz;
  const b = vx * dx + vy * dy + vz * dz;
  const c = vx * vx + vy * vy + vz * vz - r * r;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  return t > 0.05 && t <= maxDist ? t : null;
}

export function applyAuthoritativeDamage(
  state: BattleRoyaleState,
  victim: PlayerState,
  rawDamage: number,
  attacker?: PlayerState | null
): { armorDamage: number; healthDamage: number; eliminated: boolean } {
  if (!victim.alive || rawDamage <= 0) {
    return { armorDamage: 0, healthDamage: 0, eliminated: false };
  }

  const dmg = Math.max(1, Math.round(rawDamage));
  const armorAbsorb = Math.min(victim.armor, Math.round(dmg * SERVER_BALANCE.player.armorAbsorptionRatio));
  const healthDmg = Math.max(0, dmg - armorAbsorb);

  victim.armor = Math.max(0, victim.armor - armorAbsorb);
  victim.health = Math.max(0, victim.health - healthDmg);

  if (attacker && attacker.sessionId !== victim.sessionId) {
    attacker.damageDealt += dmg;
  }

  let eliminated = false;
  if (victim.health <= 0) {
    victim.alive = false;
    victim.movementMode = 'IDLE';
    victim.animState = 'KNOCKDOWN';
    victim.isReloading = false;
    victim.isHealing = false;
    victim.survivalTime = Math.round(state.matchElapsed);

    let remainingAlive = 0;
    state.players.forEach((p) => {
      if (p.alive) remainingAlive += 1;
    });
    victim.placement = remainingAlive + 1;
    state.aliveCount = remainingAlive;

    if (attacker && attacker.sessionId !== victim.sessionId) {
      attacker.eliminations += 1;
    }
    eliminated = true;
  }

  return { armorDamage: armorAbsorb, healthDamage: healthDmg, eliminated };
}

/**
 * Server-authoritative weapon shot validation supporting:
 * - Single-ray precision shots (AR, SMG, Sniper, Pistol, Melee)
 * - Multi-pellet spread bursts (Shotgun)
 * - Building, terrain, vehicle, and player head/body hit volumes
 */
export function processServerShot(
  state: BattleRoyaleState,
  shooter: PlayerState,
  rt: RuntimePlayerPhysics,
  rawDir: { x: number; y: number; z: number },
  vehicleSystem?: VehicleSystem
): ServerShotResult {
  if (!shooter.alive) return { allowed: false, reason: 'eliminated' };
  if (state.phase !== 'active' && state.phase !== 'shrinking') {
    return { allowed: false, reason: 'match_not_active' };
  }
  if (rt.fireCooldown > 0 || rt.reloadTimer > 0 || rt.switchCooldown > 0) {
    return { allowed: false, reason: 'cooldown' };
  }

  const weaponId = shooter.activeWeaponId as ServerWeaponId;
  const spec = SERVER_WEAPONS[weaponId];
  if (!spec) return { allowed: false, reason: 'no_weapon' };

  if (spec.ammoType !== 'none') {
    if (shooter.activeSlot === 'primary') {
      if (shooter.primaryAmmo <= 0) return { allowed: false, reason: 'empty_mag' };
      shooter.primaryAmmo -= 1;
    } else if (shooter.activeSlot === 'secondary') {
      if (shooter.secondaryAmmo <= 0) return { allowed: false, reason: 'empty_mag' };
      shooter.secondaryAmmo -= 1;
    }
  }

  if (rt.healTimer > 0) {
    rt.healTimer = 0;
    rt.healItem = '';
    shooter.isHealing = false;
  }

  rt.fireCooldown = 1 / spec.fireRate;
  shooter.animState = spec.id === 'melee' ? 'MELEE_ATTACK' : 'SHOOT';

  const len = Math.hypot(rawDir.x, rawDir.y, rawDir.z);
  if (!Number.isFinite(len) || len < 0.01) {
    return { allowed: false, reason: 'invalid_direction' };
  }
  const baseDx = rawDir.x / len;
  const baseDy = rawDir.y / len;
  const baseDz = rawDir.z / len;

  const ox = shooter.x;
  const oy = shooter.y + (shooter.crouching ? 1.15 : 1.65);
  const oz = shooter.z;

  let totalDamage = 0;
  let totalArmorDmg = 0;
  let totalHealthDmg = 0;
  let anyCrit = false;
  let anyElim = false;
  let primaryHitPlayer: PlayerState | null = null;
  let hitVehicleId: string | undefined;
  let vehicleDestroyed = false;
  let finalEndPoint: Vec3 = { x: ox + baseDx * spec.range, y: oy + baseDy * spec.range, z: oz + baseDz * spec.range };

  const pellets = spec.pellets;
  for (let p = 0; p < pellets; p++) {
    let dx = baseDx;
    let dy = baseDy;
    let dz = baseDz;
    if (spec.spread > 0 && pellets > 1) {
      dx += (Math.random() - 0.5) * spec.spread * 2;
      dy += (Math.random() - 0.5) * spec.spread * 2;
      dz += (Math.random() - 0.5) * spec.spread * 2;
      const dLen = Math.hypot(dx, dy, dz) || 1;
      dx /= dLen;
      dy /= dLen;
      dz /= dLen;
    }

    let bestDist = spec.range;
    let hitPlayer: PlayerState | null = null;
    let hitVeh: VehicleState | null = null;
    let isHeadshot = false;

    const mapId = isServerMapId(state.mapId) ? state.mapId : 'green-valley';
    const colliders = SERVER_MAP_DEFS[mapId].colliders;

    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      const [cx, cy, cz] = col.position;
      const [sx, sy, sz] = col.size;
      const hx = col.shape === 'cylinder' ? sx : sx * 0.5;
      const hy = sy * 0.5;
      const hz = col.shape === 'cylinder' ? sx : sz * 0.5;
      const d = rayAabbDist(ox, oy, oz, dx, dy, dz, cx, cy, cz, hx, hy, hz, bestDist);
      if (d !== null && d < bestDist) bestDist = d;
    }

    for (let d = 1.2; d < bestDist; d += 1.8) {
      if (oy + dy * d <= getMapTerrainHeightServer(mapId, ox + dx * d, oz + dz * d)) {
        bestDist = Math.max(0.2, d - 0.9);
        break;
      }
    }

    // Check vehicles
    state.vehicles.forEach((v) => {
      if (v.destroyed || v.id === shooter.vehicleId) return;
      const vd = rayAabbDist(ox, oy, oz, dx, dy, dz, v.x, v.y + 1.0, v.z, 1.5, 0.95, 2.0, bestDist);
      if (vd !== null && vd < bestDist) {
        bestDist = vd;
        hitVeh = v;
        hitPlayer = null;
      }
    });

    // Check opponent players
    state.players.forEach((candidate) => {
      if (candidate.sessionId === shooter.sessionId || !candidate.alive) return;
      const hScale = candidate.crouching ? 0.65 : 1.0;

      const headD = raySphereDist(
        ox, oy, oz, dx, dy, dz,
        candidate.x, candidate.y + 1.88 * hScale, candidate.z,
        0.42,
        bestDist
      );
      if (headD !== null && headD < bestDist) {
        bestDist = headD;
        hitPlayer = candidate;
        hitVeh = null;
        isHeadshot = true;
      }

      const bodyD = rayAabbDist(
        ox, oy, oz, dx, dy, dz,
        candidate.x, candidate.y + 0.95 * hScale, candidate.z,
        0.56, 0.85 * hScale, 0.56,
        bestDist
      );
      if (bodyD !== null && bodyD < bestDist) {
        bestDist = bodyD;
        hitPlayer = candidate;
        hitVeh = null;
        isHeadshot = false;
      }
    });

    if (p === 0) {
      finalEndPoint = { x: ox + dx * bestDist, y: oy + dy * bestDist, z: oz + dz * bestDist };
    }

    if (hitPlayer) {
      const target = hitPlayer as PlayerState;
      let dmg = spec.damage * SERVER_BALANCE.weapons.globalDamageMultiplier * (isHeadshot ? spec.headshotMultiplier : 1);
      const ratio = bestDist / spec.range;
      if (ratio > 0.65) {
        dmg *= Math.max(0.55, 1 - (ratio - 0.65) * 0.9);
      }
      const applied = applyAuthoritativeDamage(state, target, dmg, shooter);
      primaryHitPlayer = target;
      totalDamage += applied.armorDamage + applied.healthDamage;
      totalArmorDmg += applied.armorDamage;
      totalHealthDmg += applied.healthDamage;
      if (isHeadshot) anyCrit = true;
      if (applied.eliminated) anyElim = true;
    } else if (hitVeh && vehicleSystem) {
      const vTarget = hitVeh as VehicleState;
      hitVehicleId = vTarget.id;
      const dmg = spec.damage * SERVER_BALANCE.weapons.globalDamageMultiplier;
      if (vehicleSystem.damageVehicle(state, vTarget.id, dmg)) {
        vehicleDestroyed = true;
      }
    }
  }

  return {
    allowed: true,
    weaponId: spec.id,
    origin: { x: ox, y: oy, z: oz },
    endPoint: finalEndPoint,
    hitPlayerId: primaryHitPlayer ? (primaryHitPlayer as PlayerState).sessionId : undefined,
    hitPlayerName: primaryHitPlayer ? (primaryHitPlayer as PlayerState).name : undefined,
    hitVehicleId,
    vehicleDestroyed,
    damage: totalDamage || undefined,
    armorDamage: totalArmorDmg || undefined,
    healthDamage: totalHealthDmg || undefined,
    critical: anyCrit,
    eliminated: anyElim,
    pelletCount: pellets,
  };
}

export function startServerReload(player: PlayerState, rt: RuntimePlayerPhysics): boolean {
  if (!player.alive || rt.reloadTimer > 0) return false;
  const spec = SERVER_WEAPONS[player.activeWeaponId as ServerWeaponId];
  if (!spec || spec.ammoType === 'none') return false;

  const curMag = player.activeSlot === 'primary' ? player.primaryAmmo : player.secondaryAmmo;
  if (curMag >= spec.magSize) return false;

  const reserve =
    spec.ammoType === 'light'
      ? player.reserveLight
      : spec.ammoType === 'medium'
        ? player.reserveMedium
        : player.reserveHeavy;
  if (reserve <= 0) return false;

  rt.healTimer = 0;
  rt.healItem = '';
  player.isHealing = false;
  rt.reloadTimer = spec.reloadTime;
  rt.reloadWeaponId = spec.id;
  player.isReloading = true;
  player.animState = 'RELOAD';
  return true;
}

export function tickServerReload(player: PlayerState, rt: RuntimePlayerPhysics, dt: number): boolean {
  if (rt.reloadTimer <= 0) return false;
  rt.reloadTimer -= dt;
  if (rt.reloadTimer > 0) return false;

  rt.reloadTimer = 0;
  player.isReloading = false;
  const spec = SERVER_WEAPONS[rt.reloadWeaponId as ServerWeaponId];
  if (!spec || spec.ammoType === 'none') return false;

  const curMag = player.activeSlot === 'primary' ? player.primaryAmmo : player.secondaryAmmo;
  const needed = Math.max(0, spec.magSize - curMag);
  const reserve =
    spec.ammoType === 'light'
      ? player.reserveLight
      : spec.ammoType === 'medium'
        ? player.reserveMedium
        : player.reserveHeavy;
  const loaded = Math.min(needed, reserve);

  if (player.activeSlot === 'primary') player.primaryAmmo += loaded;
  else if (player.activeSlot === 'secondary') player.secondaryAmmo += loaded;

  if (spec.ammoType === 'light') player.reserveLight -= loaded;
  else if (spec.ammoType === 'medium') player.reserveMedium -= loaded;
  else player.reserveHeavy -= loaded;

  return loaded > 0;
}

export function startServerHeal(
  player: PlayerState,
  rt: RuntimePlayerPhysics,
  item: 'medkit' | 'bandage' | 'armorPlate'
): boolean {
  if (!player.alive || rt.healTimer > 0) return false;
  const spec = SERVER_CONSUMABLES[item];
  if (item === 'medkit' && (player.medkits <= 0 || player.health >= player.maxHealth)) return false;
  if (item === 'bandage' && (player.bandages <= 0 || player.health >= player.maxHealth)) return false;
  if (item === 'armorPlate' && (player.armorPlates <= 0 || player.armor >= player.maxArmor)) return false;

  rt.reloadTimer = 0;
  player.isReloading = false;
  rt.healItem = item;
  rt.healTimer = spec.duration;
  player.isHealing = true;
  return true;
}

export function tickServerHeal(player: PlayerState, rt: RuntimePlayerPhysics, dt: number): string | null {
  if (rt.healTimer <= 0 || !rt.healItem) return null;
  rt.healTimer -= dt;
  if (rt.healTimer > 0) return null;

  const item = rt.healItem;
  const spec = SERVER_CONSUMABLES[item];
  rt.healTimer = 0;
  rt.healItem = '';
  player.isHealing = false;

  if (item === 'medkit' && player.medkits > 0) {
    player.medkits -= 1;
    player.health = Math.min(player.maxHealth, player.health + spec.restoreHealth);
    return `Used MEDKIT (+${spec.restoreHealth} HP)`;
  }
  if (item === 'bandage' && player.bandages > 0) {
    player.bandages -= 1;
    player.health = Math.min(player.maxHealth, player.health + spec.restoreHealth);
    return `Used BANDAGE (+${spec.restoreHealth} HP)`;
  }
  if (item === 'armorPlate' && player.armorPlates > 0) {
    player.armorPlates -= 1;
    player.armor = Math.min(player.maxArmor, player.armor + spec.restoreArmor);
    return `Used ARMOR PLATE (+${spec.restoreArmor} Armor)`;
  }
  return null;
}
