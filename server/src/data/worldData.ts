/**
 * Server mirror of client island terrain math and static building colliders.
 * Ensures server-authoritative physics, spawning, raycasts, and safe zones
 * match the client 3D island geometry identically.
 */

export const WATER_LEVEL = 0.0;
export const LAKE_CENTER = { x: 31, z: 29 };
export const LAKE_RADIUS = 11.8;
export const LAKE_LEVEL = 1.65;
export const ISLAND_RADIUS_BASE = 64;
export const ISLAND_WORLD_BOUNDARY_RADIUS = 72;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function fbm2D(x: number, z: number): number {
  const n1 = Math.sin(x * 0.055 + 0.7) * Math.cos(z * 0.052 - 0.4);
  const n2 = Math.sin(x * 0.11 - z * 0.09 + 1.4) * 0.48;
  const n3 = Math.cos(x * 0.21 + z * 0.17 - 0.8) * 0.22;
  const n4 = Math.sin(x * 0.34 - z * 0.29 + 2.1) * 0.1;
  return n1 + n2 + n3 + n4;
}

export function zoneWeight(
  x: number,
  z: number,
  cx: number,
  cz: number,
  innerRadius: number,
  outerRadius: number
): number {
  const d = Math.hypot(x - cx, z - cz);
  return 1 - smoothstep(innerRadius, outerRadius, d);
}

export function getCoastRadius(angle: number): number {
  return (
    ISLAND_RADIUS_BASE +
    Math.sin(angle * 3.0 + 0.5) * 6.5 +
    Math.cos(angle * 5.0 - 0.8) * 4.2 +
    Math.sin(angle * 7.0 + 1.2) * 2.0
  );
}

export function getTerrainHeight(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const angle = Math.atan2(z, x);
  const coastR = getCoastRadius(angle);
  const edgeRatio = dist / coastR;

  const coastDrop = 1 - smoothstep(0.76, 1.04, edgeRatio);
  const beachShelf = 1 - smoothstep(0.92, 1.18, edgeRatio);
  const seaFloor = -5.8 + fbm2D(x * 0.7, z * 0.7) * 0.8;
  if (edgeRatio >= 1.24) return seaFloor;

  const wGV = zoneWeight(x, z, 0, 20, 11, 28);
  const wDT = zoneWeight(x, z, -40, 12, 13, 27);
  const wDF = zoneWeight(x, z, -26, -32, 14, 28);
  const wMB = zoneWeight(x, z, 36, -22, 15, 27);

  let landHeight = 5.0 + fbm2D(x, z) * 1.45 + Math.sin(x * 0.08) * Math.cos(z * 0.07) * 0.85;
  landHeight += Math.sin(landHeight * 1.1) * 0.25;

  const gvTarget = 4.6 + Math.sin(x * 0.09) * 0.55 + Math.cos(z * 0.09) * 0.45;
  landHeight = landHeight * (1 - wGV * 0.7) + gvTarget * (wGV * 0.7);

  const dtTarget = 4.4 + Math.sin((x + z) * 0.06) * 0.35;
  landHeight = landHeight * (1 - wDT * 0.88) + dtTarget * (wDT * 0.88);

  const dfTarget = 6.2 + fbm2D(x * 1.1, z * 1.1) * 0.65;
  landHeight = landHeight * (1 - wDF * 0.78) + dfTarget * (wDF * 0.78);

  const mbTarget = 6.0;
  landHeight = landHeight * (1 - wMB * 0.96) + mbTarget * (wMB * 0.96);

  const lakeDist = Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z);
  const lakeRim = smoothstep(LAKE_RADIUS - 3.5, LAKE_RADIUS + 4.5, lakeDist);
  const lakeBankHeight = -0.35 + lakeRim * 3.15;
  const lakeBlend = zoneWeight(x, z, LAKE_CENTER.x, LAKE_CENTER.z, 15, 25);
  landHeight = landHeight * (1 - lakeBlend * 0.94) + lakeBankHeight * (lakeBlend * 0.94);

  const peakDist = Math.hypot(x - 2, z + 14);
  const peakCone = Math.pow(Math.max(0, 1 - peakDist / 18.5), 1.55) * 20.5;
  const peakCrags = Math.abs(Math.sin(x * 0.28 + z * 0.14)) * 2.4 * smoothstep(18, 4, peakDist);
  const subRidgeDist = Math.hypot(x + 9, z + 11);
  const subRidge = Math.pow(Math.max(0, 1 - subRidgeDist / 12.5), 1.6) * 10.2;
  landHeight += peakCone + peakCrags + subRidge;

  const coastalLift = beachShelf * 1.35;
  let h = seaFloor * (1 - coastDrop) + landHeight * coastDrop;
  const beachSide = smoothstep(-35, 30, z);
  if (edgeRatio > 0.78 && edgeRatio < 1.07) {
    h = Math.max(h, seaFloor + coastalLift * (0.4 + beachSide * 0.85));
  }
  return h;
}

export function getSupportGroundHeight(x: number, z: number): number {
  let ground = getTerrainHeight(x, z);
  if (x >= 18.0 && x <= 28.8 && Math.abs(z - 29) <= 1.5) {
    ground = Math.max(ground, LAKE_LEVEL + 0.68);
  }
  if (Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z) < LAKE_RADIUS - 0.5) {
    ground = Math.max(ground, LAKE_LEVEL - 0.45);
  }
  return Math.max(ground, WATER_LEVEL - 0.4);
}

export interface ServerCollider {
  id: string;
  shape: 'box' | 'cylinder';
  position: [number, number, number];
  size: [number, number, number];
}

export const SERVER_COLLIDERS: ServerCollider[] = [
  { id: 'gv-cottage', shape: 'box', position: [-8, 7.6, 17], size: [7.5, 6.2, 6.2] },
  { id: 'gv-windmill', shape: 'cylinder', position: [10, 10.5, 13], size: [3.4, 11.5, 3.4] },
  { id: 'dt-house-1', shape: 'box', position: [-47, 7.0, 5], size: [7.0, 5.2, 6.0] },
  { id: 'dt-house-2', shape: 'box', position: [-36, 7.2, 2], size: [6.4, 6.0, 6.0] },
  { id: 'dt-house-3', shape: 'box', position: [-48, 7.0, 18], size: [6.8, 5.0, 6.2] },
  { id: 'dt-house-4', shape: 'box', position: [-35, 7.2, 21], size: [7.2, 5.5, 5.8] },
  { id: 'dt-house-5', shape: 'box', position: [-53, 6.2, 11], size: [5.6, 4.5, 5.2] },
  { id: 'dt-house-6', shape: 'box', position: [-29, 6.2, 16], size: [5.0, 4.5, 4.8] },
  { id: 'dt-watertower', shape: 'cylinder', position: [-29, 9.6, 10], size: [2.6, 9.0, 2.6] },
  { id: 'df-shrine', shape: 'cylinder', position: [-26, 8.6, -32], size: [5.2, 3.5, 5.2] },
  { id: 'mb-hangar', shape: 'box', position: [31, 9.5, -29], size: [14.0, 7.0, 10.0] },
  { id: 'mb-barracks', shape: 'box', position: [45, 8.6, -24], size: [9.0, 5.0, 12.0] },
  { id: 'mb-tower-1', shape: 'box', position: [23, 11.5, -14], size: [4.0, 11.0, 4.0] },
  { id: 'mb-tower-2', shape: 'box', position: [47, 11.5, -12], size: [4.0, 11.0, 4.0] },
  { id: 'mb-containers', shape: 'box', position: [35, 7.6, -11], size: [8.0, 3.0, 4.0] },
  { id: 'mb-barricade-1', shape: 'box', position: [27, 6.6, -21], size: [3.4, 1.5, 1.1] },
  { id: 'mb-barricade-2', shape: 'box', position: [32, 6.6, -16], size: [3.4, 1.5, 1.1] },
  { id: 'mb-barricade-3', shape: 'box', position: [40, 6.6, -17], size: [3.4, 1.5, 1.1] },
  { id: 'ls-boathouse', shape: 'box', position: [40, 4.2, 22], size: [7.2, 5.2, 6.2] },
  { id: 'ls-cabin', shape: 'box', position: [21, 4.6, 36], size: [6.4, 4.8, 5.4] },
  { id: 'peak-spire', shape: 'cylinder', position: [2, 13.0, -14], size: [14.5, 22.0, 14.5] },
];

/** Well-spaced valid spawn points across all 5 regions, away from buildings. */
export const SERVER_SPAWN_POINTS: Array<{ x: number; z: number; yaw: number; region: string }> = [
  { x: 0, z: 30, yaw: Math.PI, region: 'green-valley' },
  { x: -41, z: 12, yaw: Math.PI * 0.5, region: 'desert-town' },
  { x: -25, z: -20, yaw: 0.4, region: 'dark-forest' },
  { x: 36, z: -19, yaw: -Math.PI * 0.65, region: 'military-base' },
  { x: 18, z: 29, yaw: -Math.PI * 0.4, region: 'lake-side' },
  { x: -12, z: 36, yaw: Math.PI * 0.85, region: 'green-valley' },
  { x: 12, z: 38, yaw: -Math.PI * 0.8, region: 'lake-side' },
  { x: -18, z: -4, yaw: Math.PI * 0.35, region: 'desert-town' },
];

export const INITIAL_WORLD_SUPPLIES: Array<{
  id: string;
  category: 'ammo' | 'consumable' | 'weapon' | 'container';
  itemKey: string;
  rarity: 'common' | 'rare' | 'epic';
  amount: number;
  x: number;
  z: number;
}> = [
  { id: 'mp-sniper-gv', category: 'weapon', itemKey: 'sniper-rifle', rarity: 'epic', amount: 1, x: -3.2, z: 21.0 },
  { id: 'mp-smg-gv', category: 'weapon', itemKey: 'smg', rarity: 'rare', amount: 1, x: -1.2, z: 22.4 },
  { id: 'mp-shotgun-gv', category: 'weapon', itemKey: 'shotgun', rarity: 'rare', amount: 1, x: 1.5, z: 22.8 },
  { id: 'mp-sniper-mb', category: 'weapon', itemKey: 'sniper-rifle', rarity: 'epic', amount: 1, x: 35.0, z: -23.0 },
  { id: 'mp-shotgun-dt', category: 'weapon', itemKey: 'shotgun', rarity: 'rare', amount: 1, x: -41.5, z: 16.0 },
  { id: 'mp-smg-ls', category: 'weapon', itemKey: 'smg', rarity: 'rare', amount: 1, x: 24.0, z: 32.0 },
  { id: 'mp-crate-gv', category: 'container', itemKey: 'crate', rarity: 'rare', amount: 1, x: 6.5, z: 23.0 },
  { id: 'mp-crate-mb', category: 'container', itemKey: 'crate', rarity: 'epic', amount: 1, x: 37.0, z: -15.0 },
  { id: 'mp-crate-df', category: 'container', itemKey: 'crate', rarity: 'rare', amount: 1, x: -24.0, z: -29.0 },
  { id: 'mp-med-gv', category: 'consumable', itemKey: 'medkit', rarity: 'rare', amount: 1, x: 3.4, z: 21.2 },
  { id: 'mp-band-gv', category: 'consumable', itemKey: 'bandage', rarity: 'common', amount: 2, x: 5.2, z: 20.4 },
  { id: 'mp-arm-gv', category: 'consumable', itemKey: 'armorPlate', rarity: 'rare', amount: 1, x: 4.3, z: 19.0 },
  { id: 'mp-med-mb', category: 'consumable', itemKey: 'medkit', rarity: 'rare', amount: 1, x: 39.0, z: -14.0 },
  { id: 'mp-arm-df', category: 'consumable', itemKey: 'armorPlate', rarity: 'rare', amount: 1, x: -21.0, z: -26.0 },
  { id: 'mp-ammo-m1', category: 'ammo', itemKey: 'medium', rarity: 'common', amount: 30, x: -5.2, z: 20.8 },
  { id: 'mp-ammo-h1', category: 'ammo', itemKey: 'heavy', rarity: 'common', amount: 8, x: -6.8, z: 20.0 },
  { id: 'mp-ammo-l1', category: 'ammo', itemKey: 'light', rarity: 'common', amount: 24, x: -4.2, z: 19.0 },
  { id: 'mp-ammo-m2', category: 'ammo', itemKey: 'medium', rarity: 'common', amount: 30, x: 32.0, z: -15.0 },
];
