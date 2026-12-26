import * as THREE from 'three';
import { getActiveMapId, getMapTerrainHeight } from '../maps/mapTerrain';
import {
  getActiveArenaOverride,
  getActiveMapColliders,
} from '../player/PlayerCollision';
import type { HitZone } from './DamageSystem';

export interface TargetHitVolume {
  id: string;
  label: string;
  position: [number, number, number]; // Base ground point
  bodyCenterY: number;
  bodyRadius: number;
  bodyHeight: number;
  headCenterY: number;
  headRadius: number;
  alive: boolean;
}

export interface HitscanResult {
  hit: boolean;
  kind: 'none' | 'target' | 'world' | 'terrain';
  targetId?: string;
  zone: HitZone;
  distance: number;
  point: THREE.Vector3;
  normal: THREE.Vector3;
}

/** Shared registry of active training targets so hitscan runs in pure math (zero tree traversal). */
export class TargetRegistry {
  private targets = new Map<string, TargetHitVolume>();
  private damageHandlers = new Map<string, (damage: number, zone: HitZone, point: THREE.Vector3) => boolean>();

  public register(
    volume: TargetHitVolume,
    onDamage: (damage: number, zone: HitZone, point: THREE.Vector3) => boolean
  ): () => void {
    this.targets.set(volume.id, volume);
    this.damageHandlers.set(volume.id, onDamage);
    return () => {
      this.targets.delete(volume.id);
      this.damageHandlers.delete(volume.id);
    };
  }

  public getAll(): IterableIterator<TargetHitVolume> {
    return this.targets.values();
  }

  public setAlive(id: string, alive: boolean): void {
    const vol = this.targets.get(id);
    if (vol) vol.alive = alive;
  }

  public applyDamage(id: string, damage: number, zone: HitZone, point: THREE.Vector3): boolean {
    const handler = this.damageHandlers.get(id);
    return handler ? handler(damage, zone, point) : false;
  }
}

export const targetRegistry = new TargetRegistry();

function raySphereDist(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  cx: number,
  cy: number,
  cz: number,
  r: number,
  maxDist: number
): number {
  const ox = origin.x - cx;
  const oy = origin.y - cy;
  const oz = origin.z - cz;
  const b = ox * dir.x + oy * dir.y + oz * dir.z;
  const c = ox * ox + oy * oy + oz * oz - r * r;
  const disc = b * b - c;
  if (disc < 0) return maxDist + 1;
  const t = -b - Math.sqrt(disc);
  return t > 0.05 && t <= maxDist ? t : maxDist + 1;
}

function rayAabbDist(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
  maxDist: number
): { dist: number; nx: number; ny: number; nz: number } | null {
  let tmin = 0;
  let tmax = maxDist;
  let nx = 0;
  let ny = 0;
  let nz = 0;

  // X slab
  if (Math.abs(dir.x) < 1e-6) {
    if (origin.x < cx - hx || origin.x > cx + hx) return null;
  } else {
    const inv = 1 / dir.x;
    let t1 = (cx - hx - origin.x) * inv;
    let t2 = (cx + hx - origin.x) * inv;
    let sign = -1;
    if (t1 > t2) {
      [t1, t2] = [t2, t1];
      sign = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = sign;
      ny = 0;
      nz = 0;
    }
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  // Y slab
  if (Math.abs(dir.y) < 1e-6) {
    if (origin.y < cy - hy || origin.y > cy + hy) return null;
  } else {
    const inv = 1 / dir.y;
    let t1 = (cy - hy - origin.y) * inv;
    let t2 = (cy + hy - origin.y) * inv;
    let sign = -1;
    if (t1 > t2) {
      [t1, t2] = [t2, t1];
      sign = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = 0;
      ny = sign;
      nz = 0;
    }
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  // Z slab
  if (Math.abs(dir.z) < 1e-6) {
    if (origin.z < cz - hz || origin.z > cz + hz) return null;
  } else {
    const inv = 1 / dir.z;
    let t1 = (cz - hz - origin.z) * inv;
    let t2 = (cz + hz - origin.z) * inv;
    let sign = -1;
    if (t1 > t2) {
      [t1, t2] = [t2, t1];
      sign = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = 0;
      ny = 0;
      nz = sign;
    }
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  if (tmin <= 0.05 || tmin > maxDist) return null;
  return { dist: tmin, nx, ny, nz };
}

/**
 * Analytic hitscan ray test against solid map colliders, terrain heightfield,
 * and active training targets (with separate head/body hit zones on targets).
 *
 * NOTE: Client-side prototype only. Phase 4 server must re-run hit validation.
 */
export function performHitscan(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  maxRange: number
): HitscanResult {
  let bestDist = maxRange;
  let kind: HitscanResult['kind'] = 'none';
  let targetId: string | undefined;
  let zone: HitZone = 'body';
  const normal = new THREE.Vector3(0, 1, 0);

  const arenaOverride = getActiveArenaOverride();

  if (arenaOverride) {
    // 1. Arena cover pillars block shots cleanly
    for (let i = 0; i < arenaOverride.pillars.length; i++) {
      const p = arenaOverride.pillars[i];
      const hit = rayAabbDist(
        origin,
        dir,
        p.x,
        arenaOverride.floorY + p.height * 0.5,
        p.z,
        p.radius,
        p.height * 0.5,
        p.radius,
        bestDist
      );
      if (hit && hit.dist < bestDist) {
        bestDist = hit.dist;
        kind = 'world';
        targetId = undefined;
        normal.set(hit.nx, hit.ny, hit.nz);
      }
    }
    // 2. Flat arena floor ray intersect
    if (dir.y < -1e-4) {
      const tFloor = (arenaOverride.floorY - origin.y) / dir.y;
      if (tFloor > 0.05 && tFloor < bestDist) {
        bestDist = tFloor;
        kind = 'terrain';
        targetId = undefined;
        normal.set(0, 1, 0);
      }
    }
  } else {
    // 1. Solid static world colliders for the currently active map
    const mapColliders = getActiveMapColliders();
    for (let i = 0; i < mapColliders.length; i++) {
      const col = mapColliders[i];
      const [cx, cy, cz] = col.position;
      const [sx, sy, sz] = col.size;
      const hx = col.shape === 'cylinder' ? sx : sx * 0.5;
      const hy = sy * 0.5;
      const hz = col.shape === 'cylinder' ? sx : sz * 0.5;
      const hit = rayAabbDist(origin, dir, cx, cy, cz, hx, hy, hz, bestDist);
      if (hit && hit.dist < bestDist) {
        bestDist = hit.dist;
        kind = 'world';
        targetId = undefined;
        normal.set(hit.nx, hit.ny, hit.nz);
      }
    }

    // 2. Active map terrain height marching (coarse + refined)
    const activeMap = getActiveMapId();
    const step = 1.8;
    for (let d = 1.0; d < bestDist; d += step) {
      const sx = origin.x + dir.x * d;
      const sy = origin.y + dir.y * d;
      const sz = origin.z + dir.z * d;
      if (sy <= getMapTerrainHeight(activeMap, sx, sz)) {
        bestDist = Math.max(0.2, d - step * 0.5);
        kind = 'terrain';
        targetId = undefined;
        normal.set(0, 1, 0);
        break;
      }
    }
  }

  // 3. Active training targets (distinct head sphere + body cylinder/AABB)
  for (const vol of targetRegistry.getAll()) {
    if (!vol.alive) continue;
    const [tx, ty, tz] = vol.position;

    // Head bullseye zone check first
    const headDist = raySphereDist(
      origin,
      dir,
      tx,
      ty + vol.headCenterY,
      tz,
      vol.headRadius,
      bestDist
    );
    if (headDist < bestDist) {
      bestDist = headDist;
      kind = 'target';
      targetId = vol.id;
      zone = 'head';
      normal.set(
        origin.x + dir.x * headDist - tx,
        origin.y + dir.y * headDist - (ty + vol.headCenterY),
        origin.z + dir.z * headDist - tz
      ).normalize();
    }

    // Body zone check
    const bodyHit = rayAabbDist(
      origin,
      dir,
      tx,
      ty + vol.bodyCenterY,
      tz,
      vol.bodyRadius,
      vol.bodyHeight * 0.5,
      vol.bodyRadius,
      bestDist
    );
    if (bodyHit && bodyHit.dist < bestDist) {
      bestDist = bodyHit.dist;
      kind = 'target';
      targetId = vol.id;
      zone = 'body';
      normal.set(bodyHit.nx, bodyHit.ny, bodyHit.nz);
    }
  }

  const point = new THREE.Vector3().copy(origin).addScaledVector(dir, bestDist);

  return {
    hit: kind !== 'none',
    kind,
    targetId,
    zone,
    distance: bestDist,
    point,
    normal,
  };
}
