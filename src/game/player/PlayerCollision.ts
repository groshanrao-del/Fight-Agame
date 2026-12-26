import * as THREE from 'three';
import {
  ISLAND_WORLD_BOUNDARY_RADIUS,
  REGIONS,
  STATIC_COLLIDERS,
} from '../environment/regionConfig';
import {
  LAKE_CENTER,
  LAKE_LEVEL,
  LAKE_RADIUS,
  WATER_LEVEL,
  getTerrainHeight,
} from '../environment/terrainMath';
import { MAP_DEFINITION_MAP } from '../maps/mapConfig';
import { getActiveMapId, getMapSupportGroundHeight, getMapTerrainHeight } from '../maps/mapTerrain';
import type { ColliderBox, RegionDefinition } from '../types';

/**
 * Additional gameplay colliders supplementing Phase 1 `STATIC_COLLIDERS`
 * (extra desert houses & military barricades so players cannot clip through them).
 */
const EXTRA_GAMEPLAY_COLLIDERS: ColliderBox[] = [
  {
    id: 'dt-house-5',
    regionId: 'desert-town',
    shape: 'box',
    position: [-53, 6.2, 11],
    size: [5.6, 4.5, 5.2],
    label: 'Desert House E',
  },
  {
    id: 'dt-house-6',
    regionId: 'desert-town',
    shape: 'box',
    position: [-29, 6.2, 16],
    size: [5.0, 4.5, 4.8],
    label: 'Desert House F',
  },
  {
    id: 'mb-barricade-1',
    regionId: 'military-base',
    shape: 'box',
    position: [27, 6.6, -21],
    size: [3.4, 1.5, 1.1],
    label: 'Barricade A',
  },
  {
    id: 'mb-barricade-2',
    regionId: 'military-base',
    shape: 'box',
    position: [32, 6.6, -16],
    size: [3.4, 1.5, 1.1],
    label: 'Barricade B',
  },
  {
    id: 'mb-barricade-3',
    regionId: 'military-base',
    shape: 'box',
    position: [40, 6.6, -17],
    size: [3.4, 1.5, 1.1],
    label: 'Barricade C',
  },
];

export const ALL_PLAYER_COLLIDERS: ColliderBox[] = [
  ...STATIC_COLLIDERS,
  ...EXTRA_GAMEPLAY_COLLIDERS,
];

export interface ArenaCollisionOverride {
  radius: number;
  floorY: number;
  pillars: Array<{ id: string; x: number; z: number; radius: number; height: number }>;
}

let activeArenaOverride: ArenaCollisionOverride | null = null;

/** Enables/disables an isolated flat arena collision mode (used by Level 5 Boss Arena). */
export function setActiveArenaOverride(arena: ArenaCollisionOverride | null): void {
  activeArenaOverride = arena;
}

export function getActiveArenaOverride(): ArenaCollisionOverride | null {
  return activeArenaOverride;
}

/** Returns active map colliders (Green Valley preserves Phase 1+2 colliders verbatim). */
export function getActiveMapColliders(): ColliderBox[] {
  const mapId = getActiveMapId();
  if (mapId === 'green-valley') return ALL_PLAYER_COLLIDERS;
  return MAP_DEFINITION_MAP[mapId].colliders;
}

/** Returns walkable ground elevation, accounting for boss arena, active map terrain, pier, ice lake & ocean floor. */
export function getSupportGroundHeight(x: number, z: number): number {
  if (activeArenaOverride) {
    return activeArenaOverride.floorY;
  }

  const mapId = getActiveMapId();
  if (mapId !== 'green-valley') {
    return getMapSupportGroundHeight(mapId, x, z);
  }

  let ground = getTerrainHeight(x, z);

  // Lake Side wooden pier deck (matches LakeSide.tsx placement at x=19.8, z=29, width=10.5 centered +3.6)
  if (x >= 18.0 && x <= 28.8 && Math.abs(z - 29) <= 1.5) {
    ground = Math.max(ground, LAKE_LEVEL + 0.68);
  }

  // Valley wooden footbridge
  if (Math.abs(x) <= 2.4 && z >= 29.5 && z <= 37.5) {
    ground = Math.max(ground, 4.95);
  }

  // Shallow lake wading floor (prevents vanishing beneath the lake surface)
  if (Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z) < LAKE_RADIUS - 0.5) {
    ground = Math.max(ground, LAKE_LEVEL - 0.45);
  }

  // Coastal water minimum floor
  ground = Math.max(ground, WATER_LEVEL - 0.4);

  return ground;
}

/**
 * Resolves horizontal collisions against static boxes/cylinders and the circular island boundary.
 * Mutates `out` directly for zero per-frame garbage allocation.
 */
export function resolvePlayerCollisions(
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
  out: { x: number; z: number; collided: boolean }
): void {
  let px = x;
  let pz = z;
  let collided = false;

  if (activeArenaOverride) {
    const { pillars, radius: arenaR, floorY } = activeArenaOverride;
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      if (y + height <= floorY || y >= floorY + p.height) continue;
      const dx = px - p.x;
      const dz = pz - p.z;
      const minDist = p.radius + radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = minDist - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          px += minDist;
        }
        collided = true;
      }
    }
    const distFromOrigin = Math.hypot(px, pz);
    const maxR = Math.max(8, arenaR - radius - 0.8);
    if (distFromOrigin > maxR) {
      const scale = maxR / distFromOrigin;
      px *= scale;
      pz *= scale;
      collided = true;
    }
    out.x = px;
    out.z = pz;
    out.collided = collided;
    return;
  }

  const mapColliders = getActiveMapColliders();
  for (let i = 0; i < mapColliders.length; i++) {
    const col = mapColliders[i];
    const [cx, cy, cz] = col.position;
    const [sx, sy, sz] = col.size;

    // Vertical overlap check
    const minY = cy - sy * 0.5;
    const maxY = cy + sy * 0.5;
    if (y + height <= minY || y >= maxY) continue;

    if (col.shape === 'cylinder') {
      const dx = px - cx;
      const dz = pz - cz;
      const distSq = dx * dx + dz * dz;
      const minDist = sx + radius;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = minDist - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          px += minDist;
        }
        collided = true;
      }
    } else {
      // Axis-aligned box pushout
      const halfX = sx * 0.5;
      const halfZ = sz * 0.5;
      const closestX = Math.max(cx - halfX, Math.min(px, cx + halfX));
      const closestZ = Math.max(cz - halfZ, Math.min(pz, cz + halfZ));
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          // Center inside AABB — eject along shallowest axis
          const penLeft = px - (cx - halfX);
          const penRight = cx + halfX - px;
          const penBack = pz - (cz - halfZ);
          const penFront = cz + halfZ - pz;
          const minPen = Math.min(penLeft, penRight, penBack, penFront);
          if (minPen === penLeft) px = cx - halfX - radius;
          else if (minPen === penRight) px = cx + halfX + radius;
          else if (minPen === penBack) pz = cz - halfZ - radius;
          else pz = cz + halfZ + radius;
        }
        collided = true;
      }
    }
  }

  // Soft clamp to playable island boundary (keeps player cleanly on land/shallows)
  const distFromOrigin = Math.hypot(px, pz);
  const maxR = ISLAND_WORLD_BOUNDARY_RADIUS - 6.5;
  if (distFromOrigin > maxR) {
    const scale = maxR / distFromOrigin;
    px *= scale;
    pz *= scale;
    collided = true;
  }

  out.x = px;
  out.z = pz;
  out.collided = collided;
}

/** Ray-vs-AABB slab test for camera spring arm anti-clipping. */
function rayIntersectBox(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  maxDist: number,
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number
): number {
  let tmin = 0;
  let tmax = maxDist;

  // X
  if (Math.abs(dir.x) < 1e-6) {
    if (origin.x < cx - hx || origin.x > cx + hx) return maxDist;
  } else {
    let t1 = (cx - hx - origin.x) / dir.x;
    let t2 = (cx + hx - origin.x) / dir.x;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return maxDist;
  }

  // Y
  if (Math.abs(dir.y) < 1e-6) {
    if (origin.y < cy - hy || origin.y > cy + hy) return maxDist;
  } else {
    let t1 = (cy - hy - origin.y) / dir.y;
    let t2 = (cy + hy - origin.y) / dir.y;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return maxDist;
  }

  // Z
  if (Math.abs(dir.z) < 1e-6) {
    if (origin.z < cz - hz || origin.z > cz + hz) return maxDist;
  } else {
    let t1 = (cz - hz - origin.z) / dir.z;
    let t2 = (cz + hz - origin.z) / dir.z;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return maxDist;
  }

  return tmin > 0.05 ? tmin : maxDist;
}

const _camDir = new THREE.Vector3();

/**
 * Pulls camera inward if any static building collider or terrain slope sits between
 * the player pivot and desired camera position.
 */
export function resolveCameraClip(
  pivot: THREE.Vector3,
  desiredPos: THREE.Vector3,
  out: THREE.Vector3,
  terrainClearance = 0.85,
  padding = 0.55
): THREE.Vector3 {
  _camDir.subVectors(desiredPos, pivot);
  const fullDist = _camDir.length();
  if (fullDist < 0.01) {
    return out.copy(desiredPos);
  }
  _camDir.multiplyScalar(1 / fullDist);

  let bestDist = fullDist;

  if (activeArenaOverride) {
    const { pillars, floorY, radius: arenaR } = activeArenaOverride;
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      const hit = rayIntersectBox(
        pivot,
        _camDir,
        bestDist,
        p.x,
        floorY + p.height * 0.5,
        p.z,
        p.radius + padding,
        p.height * 0.5 + padding,
        p.radius + padding
      );
      if (hit < bestDist) bestDist = Math.max(1.2, hit - 0.15);
    }
    out.copy(pivot).addScaledVector(_camDir, bestDist);
    const camR = Math.hypot(out.x, out.z);
    if (camR > arenaR + 3.2) {
      const s = (arenaR + 3.2) / camR;
      out.x *= s;
      out.z *= s;
    }
    if (out.y < floorY + terrainClearance) {
      out.y = floorY + terrainClearance;
    }
    return out;
  }

  const camColliders = getActiveMapColliders();
  for (let i = 0; i < camColliders.length; i++) {
    const col = camColliders[i];
    const [cx, cy, cz] = col.position;
    const [sx, sy, sz] = col.size;
    const hx = (col.shape === 'cylinder' ? sx : sx * 0.5) + padding;
    const hy = sy * 0.5 + padding;
    const hz = (col.shape === 'cylinder' ? sx : sz * 0.5) + padding;
    const hit = rayIntersectBox(pivot, _camDir, bestDist, cx, cy, cz, hx, hy, hz);
    if (hit < bestDist) {
      bestDist = Math.max(1.2, hit - 0.15);
    }
  }

  out.copy(pivot).addScaledVector(_camDir, bestDist);

  // Sample terrain along the arm so hills don't occlude the player
  const activeMap = getActiveMapId();
  const groundAtCam = getMapTerrainHeight(activeMap, out.x, out.z) + terrainClearance;
  if (out.y < groundAtCam) {
    out.y = groundAtCam;
  }

  return out;
}

/** Identifies the closest map region to (x, z) for the gameplay HUD indicator. */
export function findNearestRegion(x: number, z: number): RegionDefinition {
  let nearest = REGIONS[0];
  let bestDistSq = Infinity;
  for (let i = 0; i < REGIONS.length; i++) {
    const r = REGIONS[i];
    const dx = x - r.center[0];
    const dz = z - r.center[2];
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      nearest = r;
    }
  }
  return nearest;
}
