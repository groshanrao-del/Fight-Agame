/**
 * Server mirror of all 5 distinct Battle Royale maps:
 * terrain math, colliders, spawn points, safe zones, randomized loot tables,
 * vehicles, and environmental hazard zones.
 */

export type ServerMapId =
  | 'green-valley'
  | 'desert-storm'
  | 'dark-forest'
  | 'frozen-fortress'
  | 'volcano-island';

export interface ServerMapSpawn {
  x: number;
  z: number;
  yaw: number;
}

export interface ServerMapCollider {
  id: string;
  shape: 'box' | 'cylinder';
  position: [number, number, number];
  size: [number, number, number];
}

export interface ServerHazardZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  damagePerSecond: number;
  label: string;
}

export interface ServerMapDef {
  id: ServerMapId;
  name: string;
  requiredLevel: number;
  boundaryRadius: number;
  initialZoneRadius: number;
  spawns: ServerMapSpawn[];
  vehicleSpawns: Array<{ id: string; name: string; x: number; z: number; yaw: number }>;
  lootSlots: Array<{ x: number; z: number; rarityBias?: 'common' | 'rare' | 'epic' }>;
  hazards: ServerHazardZone[];
  colliders: ServerMapCollider[];
}

export const MAP_UNLOCK_LEVELS: Record<ServerMapId, number> = {
  'green-valley': 1,
  'desert-storm': 2,
  'dark-forest': 3,
  'frozen-fortress': 4,
  'volcano-island': 5,
};

export const ALLOWED_MAP_IDS: ServerMapId[] = [
  'green-valley',
  'desert-storm',
  'dark-forest',
  'frozen-fortress',
  'volcano-island',
];

export function isServerMapId(value: unknown): value is ServerMapId {
  return typeof value === 'string' && (ALLOWED_MAP_IDS as string[]).includes(value);
}

export function getUnlockedMapsForLevel(level: number): ServerMapId[] {
  const lv = Math.max(1, Math.floor(level));
  return ALLOWED_MAP_IDS.filter((id) => lv >= MAP_UNLOCK_LEVELS[id]);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

import {
  SERVER_COLLIDERS as GV_COLLIDERS,
  SERVER_SPAWN_POINTS as GV_SPAWNS,
  fbm2D,
  getCoastRadius,
  getSupportGroundHeight as getGvSupportGroundHeight,
  getTerrainHeight as getGvTerrainHeight,
} from './worldData';

export const SERVER_MAP_DEFS: Record<ServerMapId, ServerMapDef> = {
  'green-valley': {
    id: 'green-valley',
    name: 'GREEN VALLEY',
    requiredLevel: 1,
    boundaryRadius: 72,
    initialZoneRadius: 70,
    spawns: GV_SPAWNS,
    vehicleSpawns: [
      { id: 'buggy-gv', name: 'VALLEY BUGGY', x: -13, z: 27, yaw: Math.PI * 0.5 },
      { id: 'buggy-dt', name: 'DESERT RUNNER', x: -33, z: 12, yaw: 0 },
    ],
    lootSlots: [
      { x: -3.2, z: 21.0, rarityBias: 'epic' },
      { x: -1.2, z: 22.4, rarityBias: 'rare' },
      { x: 1.5, z: 22.8, rarityBias: 'rare' },
      { x: 35.0, z: -23.0, rarityBias: 'epic' },
      { x: -41.5, z: 16.0, rarityBias: 'rare' },
      { x: 24.0, z: 32.0, rarityBias: 'rare' },
      { x: 6.5, z: 23.0, rarityBias: 'rare' },
      { x: 37.0, z: -15.0, rarityBias: 'epic' },
      { x: -24.0, z: -29.0, rarityBias: 'rare' },
      { x: 3.4, z: 21.2 },
      { x: 5.2, z: 20.4 },
      { x: 4.3, z: 19.0 },
      { x: 39.0, z: -14.0 },
      { x: -21.0, z: -26.0 },
      { x: -5.2, z: 20.8 },
      { x: -6.8, z: 20.0 },
      { x: -4.2, z: 19.0 },
      { x: 32.0, z: -15.0 },
    ],
    hazards: [],
    colliders: GV_COLLIDERS,
  },
  'desert-storm': {
    id: 'desert-storm',
    name: 'DESERT STORM',
    requiredLevel: 2,
    boundaryRadius: 72,
    initialZoneRadius: 70,
    spawns: [
      { x: 0, z: 42, yaw: Math.PI },
      { x: -34, z: 22, yaw: Math.PI * 0.65 },
      { x: 34, z: 24, yaw: -Math.PI * 0.6 },
      { x: -36, z: -22, yaw: Math.PI * 0.25 },
      { x: 32, z: -26, yaw: -Math.PI * 0.25 },
      { x: 0, z: -40, yaw: 0 },
      { x: 14, z: 6, yaw: -Math.PI * 0.5 },
      { x: -16, z: -6, yaw: Math.PI * 0.5 },
    ],
    vehicleSpawns: [
      { id: 'buggy-ds1', name: 'DUNE RAIDER', x: -8, z: 24, yaw: Math.PI * 0.3 },
      { id: 'buggy-ds2', name: 'SANDVIPER', x: 22, z: -12, yaw: -Math.PI * 0.5 },
    ],
    lootSlots: [
      { x: 0, z: 20, rarityBias: 'rare' },
      { x: -24, z: 14, rarityBias: 'epic' },
      { x: -18, z: 6 },
      { x: 22, z: 14, rarityBias: 'rare' },
      { x: 28, z: 10, rarityBias: 'epic' },
      { x: -22, z: -18, rarityBias: 'rare' },
      { x: -14, z: -24 },
      { x: 18, z: -22, rarityBias: 'epic' },
      { x: 26, z: -16 },
      { x: 4, z: 2, rarityBias: 'rare' },
      { x: -4, z: -4 },
      { x: 12, z: 28 },
      { x: -14, z: 32 },
      { x: 0, z: -24, rarityBias: 'rare' },
      { x: -34, z: 0 },
      { x: 34, z: 2 },
    ],
    hazards: [],
    colliders: [
      { id: 'ds-town-1', shape: 'box', position: [-26, 6.2, 16], size: [8.4, 5.8, 7.2] },
      { id: 'ds-town-2', shape: 'box', position: [-20, 6.0, 26], size: [6.8, 4.8, 6.2] },
      { id: 'ds-town-3', shape: 'box', position: [-36, 6.2, 6], size: [7.6, 5.2, 6.5] },
      { id: 'ds-depot-1', shape: 'box', position: [26, 6.4, 18], size: [10.0, 5.6, 7.4] },
      { id: 'ds-depot-2', shape: 'box', position: [34, 6.0, 6], size: [6.6, 4.6, 6.6] },
      { id: 'ds-ruin-1', shape: 'box', position: [22, 6.6, -24], size: [8.2, 5.6, 7.6] },
      { id: 'ds-ruin-2', shape: 'box', position: [-24, 6.8, -22], size: [8.6, 5.8, 7.0] },
      { id: 'ds-monolith-1', shape: 'cylinder', position: [-42, 11.0, -34], size: [8.5, 18.0, 8.5] },
      { id: 'ds-monolith-2', shape: 'cylinder', position: [42, 11.0, -34], size: [8.8, 18.5, 8.8] },
      { id: 'ds-tower', shape: 'cylinder', position: [0, 8.2, -14], size: [3.2, 9.5, 3.2] },
    ],
  },
  'dark-forest': {
    id: 'dark-forest',
    name: 'DARK FOREST',
    requiredLevel: 3,
    boundaryRadius: 72,
    initialZoneRadius: 70,
    spawns: [
      { x: 0, z: 38, yaw: Math.PI },
      { x: -34, z: 24, yaw: Math.PI * 0.6 },
      { x: 34, z: 20, yaw: -Math.PI * 0.6 },
      { x: -32, z: -26, yaw: Math.PI * 0.25 },
      { x: 30, z: -28, yaw: -Math.PI * 0.25 },
      { x: 0, z: -42, yaw: 0 },
      { x: -16, z: 4, yaw: Math.PI * 0.5 },
      { x: 18, z: -4, yaw: -Math.PI * 0.5 },
    ],
    vehicleSpawns: [
      { id: 'buggy-df1', name: 'TIMBER ROVER', x: -12, z: 30, yaw: Math.PI * 0.7 },
      { id: 'buggy-df2', name: 'NIGHT SCOUT', x: 20, z: -18, yaw: -Math.PI * 0.3 },
    ],
    lootSlots: [
      { x: 0, z: 18, rarityBias: 'rare' },
      { x: -14, z: 16 },
      { x: 16, z: 14, rarityBias: 'epic' },
      { x: -28, z: -4, rarityBias: 'rare' },
      { x: 28, z: -2 },
      { x: 0, z: 0, rarityBias: 'epic' },
      { x: -18, z: -22, rarityBias: 'rare' },
      { x: 20, z: -24, rarityBias: 'epic' },
      { x: -2, z: -28, rarityBias: 'rare' },
      { x: -32, z: 14 },
      { x: 30, z: 14 },
      { x: 8, z: 26 },
      { x: -8, z: -14 },
      { x: 10, z: -14, rarityBias: 'rare' },
      { x: 0, z: 30 },
      { x: -24, z: -32 },
    ],
    hazards: [],
    colliders: [
      { id: 'df-chapel', shape: 'box', position: [0, 7.2, -16], size: [9.0, 6.4, 11.0] },
      { id: 'df-cabin-w', shape: 'box', position: [-28, 6.5, 16], size: [7.4, 5.2, 6.6] },
      { id: 'df-mill-e', shape: 'box', position: [28, 6.8, 12], size: [10.0, 5.8, 7.8] },
      { id: 'df-watch-n', shape: 'box', position: [24, 9.2, -28], size: [4.8, 10.0, 4.8] },
      { id: 'df-ruin-w', shape: 'cylinder', position: [-26, 7.0, -24], size: [4.5, 4.5, 4.5] },
      { id: 'df-lodge-s', shape: 'box', position: [-14, 6.2, 28], size: [6.5, 4.8, 6.0] },
      { id: 'df-shack-e', shape: 'box', position: [14, 6.2, 26], size: [6.0, 4.6, 5.6] },
    ],
  },
  'frozen-fortress': {
    id: 'frozen-fortress',
    name: 'FROZEN FORTRESS',
    requiredLevel: 4,
    boundaryRadius: 72,
    initialZoneRadius: 70,
    spawns: [
      { x: 0, z: 38, yaw: Math.PI },
      { x: -34, z: 24, yaw: Math.PI * 0.65 },
      { x: 34, z: 24, yaw: -Math.PI * 0.6 },
      { x: -34, z: -22, yaw: Math.PI * 0.25 },
      { x: 32, z: -24, yaw: -Math.PI * 0.25 },
      { x: 0, z: -40, yaw: 0 },
      { x: -18, z: -2, yaw: Math.PI * 0.5 },
      { x: 18, z: 4, yaw: -Math.PI * 0.5 },
    ],
    vehicleSpawns: [
      { id: 'buggy-ff1', name: 'FROST CRAWLER', x: -12, z: 22, yaw: Math.PI * 0.4 },
      { id: 'buggy-ff2', name: 'GLACIER 4X4', x: 16, z: -18, yaw: -Math.PI * 0.7 },
    ],
    lootSlots: [
      { x: 0, z: 10, rarityBias: 'epic' },
      { x: -20, z: 16, rarityBias: 'rare' },
      { x: 20, z: 16, rarityBias: 'rare' },
      { x: 0, z: -16, rarityBias: 'epic' },
      { x: -26, z: -18, rarityBias: 'epic' },
      { x: 26, z: -16, rarityBias: 'rare' },
      { x: -14, z: 2 },
      { x: 14, z: -2 },
      { x: 0, z: 28 },
      { x: -34, z: 6 },
      { x: 34, z: 4, rarityBias: 'rare' },
      { x: -10, z: -32 },
      { x: 12, z: -32 },
      { x: 24, z: 26 },
      { x: -24, z: 28 },
      { x: 8, z: 18, rarityBias: 'rare' },
    ],
    hazards: [],
    colliders: [
      { id: 'ff-citadel', shape: 'box', position: [0, 8.8, -22], size: [18.0, 8.2, 11.0] },
      { id: 'ff-hangar-e', shape: 'box', position: [30, 8.0, -8], size: [12.0, 6.8, 9.6] },
      { id: 'ff-barracks-w', shape: 'box', position: [-30, 7.6, -16], size: [10.0, 5.8, 9.0] },
      { id: 'ff-tower-nw', shape: 'box', position: [-20, 11.0, -32], size: [4.2, 12.0, 4.2] },
      { id: 'ff-tower-ne', shape: 'box', position: [20, 11.0, -32], size: [4.2, 12.0, 4.2] },
      { id: 'ff-bunker-se', shape: 'box', position: [28, 6.5, 22], size: [8.4, 5.2, 7.2] },
      { id: 'ff-gate-sw', shape: 'box', position: [-14, 6.5, 32], size: [8.0, 4.4, 3.2] },
      { id: 'ff-gate-se', shape: 'box', position: [14, 6.5, 32], size: [8.0, 4.4, 3.2] },
    ],
  },
  'volcano-island': {
    id: 'volcano-island',
    name: 'VOLCANO ISLAND',
    requiredLevel: 5,
    boundaryRadius: 72,
    initialZoneRadius: 70,
    spawns: [
      { x: 0, z: 40, yaw: Math.PI },
      { x: -34, z: 24, yaw: Math.PI * 0.65 },
      { x: 34, z: 22, yaw: -Math.PI * 0.6 },
      { x: -36, z: -20, yaw: Math.PI * 0.25 },
      { x: 34, z: -22, yaw: -Math.PI * 0.25 },
      { x: 0, z: -42, yaw: 0 },
      { x: -20, z: 6, yaw: Math.PI * 0.5 },
      { x: 20, z: 6, yaw: -Math.PI * 0.5 },
    ],
    vehicleSpawns: [
      { id: 'buggy-vi1', name: 'MAGMA RIG', x: -12, z: 32, yaw: Math.PI * 0.4 },
      { id: 'buggy-vi2', name: 'CINDER RUNNER', x: 16, z: 28, yaw: -Math.PI * 0.5 },
    ],
    lootSlots: [
      { x: 0, z: 24, rarityBias: 'rare' },
      { x: -24, z: 16, rarityBias: 'epic' },
      { x: 24, z: 16, rarityBias: 'epic' },
      { x: -30, z: -6, rarityBias: 'rare' },
      { x: 30, z: -8, rarityBias: 'epic' },
      { x: 0, z: -28, rarityBias: 'epic' },
      { x: -22, z: -26, rarityBias: 'rare' },
      { x: 22, z: -26, rarityBias: 'rare' },
      { x: 10, z: 34 },
      { x: -10, z: 34 },
      { x: -16, z: -12 },
      { x: 16, z: -12 },
      { x: 0, z: 14, rarityBias: 'epic' },
      { x: -38, z: 4 },
      { x: 38, z: 4 },
      { x: 4, z: -36, rarityBias: 'rare' },
    ],
    hazards: [
      { id: 'lava-west', x: -18, z: -2, radius: 7.2, damagePerSecond: 12, label: 'MOLTEN LAVA POOL' },
      { id: 'lava-east', x: 18, z: -2, radius: 7.2, damagePerSecond: 12, label: 'MOLTEN LAVA POOL' },
      { id: 'lava-crater', x: 0, z: -4, radius: 9.2, damagePerSecond: 18, label: 'VOLCANO CALDERA' },
    ],
    colliders: [
      { id: 'vi-volcano', shape: 'cylinder', position: [0, 12.0, -4], size: [8.8, 22.0, 8.8] },
      { id: 'vi-fort-w', shape: 'box', position: [-30, 7.2, 18], size: [8.8, 5.8, 7.6] },
      { id: 'vi-fort-e', shape: 'box', position: [30, 7.2, 16], size: [9.0, 6.2, 7.8] },
      { id: 'vi-tower-n', shape: 'box', position: [28, 10.5, -24], size: [5.0, 11.2, 5.0] },
      { id: 'vi-shrine-nw', shape: 'box', position: [-28, 7.6, -24], size: [8.4, 5.6, 8.0] },
      { id: 'vi-lab-s', shape: 'box', position: [0, 6.8, 28], size: [10.0, 5.2, 6.6] },
    ],
  },
};

export function getMapTerrainHeightServer(mapId: ServerMapId, x: number, z: number): number {
  if (mapId === 'green-valley') return getGvTerrainHeight(x, z);

  const dist = Math.hypot(x, z);
  const angle = Math.atan2(z, x);

  if (mapId === 'desert-storm') {
    const edgeR = 66 + Math.sin(angle * 4) * 4.5 + Math.cos(angle * 2) * 3.0;
    const edge = dist / edgeR;
    if (edge >= 1.2) return -4.0;
    const drop = 1 - smoothstep(0.84, 1.08, edge);
    let h =
      4.1 +
      Math.sin(x * 0.08 + z * 0.05) * 1.45 +
      Math.cos(z * 0.1 - x * 0.03) * 0.9 +
      fbm2D(x * 0.7, z * 0.7) * 0.65;
    const oasisD = Math.hypot(x, z);
    h = h * smoothstep(6, 16, oasisD) + 3.2 * (1 - smoothstep(6, 16, oasisD));
    const mesaW = Math.max(0, 1 - Math.hypot(x + 42, z + 34) / 14);
    const mesaE = Math.max(0, 1 - Math.hypot(x - 42, z + 34) / 14);
    h += Math.pow(mesaW, 1.2) * 14.5 + Math.pow(mesaE, 1.2) * 15.0;
    return -4.0 * (1 - drop) + h * drop;
  }

  if (mapId === 'dark-forest') {
    const edgeR = 66 + Math.cos(angle * 3 - 0.5) * 5.0 + Math.sin(angle * 5) * 3.0;
    const edge = dist / edgeR;
    if (edge >= 1.22) return -4.5;
    const drop = 1 - smoothstep(0.82, 1.07, edge);
    let h = 5.4 + fbm2D(x * 0.9, z * 0.9) * 1.7 + Math.sin(x * 0.06) * Math.cos(z * 0.06) * 1.1;
    const pathX = 1 - smoothstep(2.5, 8.5, Math.abs(x - Math.sin(z * 0.07) * 5));
    const pathZ = 1 - smoothstep(2.5, 8.5, Math.abs(z - Math.cos(x * 0.07) * 5));
    h -= Math.max(pathX, pathZ) * 0.95;
    h += smoothstep(38, 58, dist) * 3.8;
    return -4.5 * (1 - drop) + h * drop;
  }

  if (mapId === 'frozen-fortress') {
    const edgeR = 66 + Math.sin(angle * 3 + 1.1) * 4.0 + Math.cos(angle * 6) * 2.5;
    const edge = dist / edgeR;
    if (edge >= 1.22) return -4.5;
    const drop = 1 - smoothstep(0.84, 1.08, edge);
    let h = 5.0 + Math.sin(x * 0.06) * Math.cos(z * 0.05) * 1.0 + fbm2D(x * 0.8, z * 0.8) * 0.7;
    const fortPad = 1 - smoothstep(14, 24, Math.hypot(x, z + 18));
    h = h * (1 - fortPad * 0.92) + 5.2 * (fortPad * 0.92);
    const iceLake = 1 - smoothstep(9.5, 13.5, Math.hypot(x + 18, z - 4));
    h = h * (1 - iceLake * 0.96) + 3.4 * (iceLake * 0.96);
    if (z < -36) {
      h += smoothstep(-36, -62, z) * (11.5 + Math.abs(Math.sin(x * 0.14)) * 7.5);
    }
    return -4.5 * (1 - drop) + h * drop;
  }

  // volcano-island
  const coastR = getCoastRadius(angle) * 1.02;
  const edge = dist / coastR;
  if (edge >= 1.22) return -5.5;
  const drop = 1 - smoothstep(0.8, 1.06, edge);
  let h = 3.8 + fbm2D(x * 1.05, z * 1.05) * 1.2;
  const vDist = Math.hypot(x, z + 4);
  const cone = Math.pow(Math.max(0, 1 - vDist / 26), 1.38) * 21.5;
  const craterDip = 1 - smoothstep(4.5, 9.5, vDist);
  h += cone - craterDip * 7.0;
  const labPad = 1 - smoothstep(8, 17, Math.hypot(x, z - 28));
  h = h * (1 - labPad * 0.85) + 4.3 * (labPad * 0.85);
  return -5.5 * (1 - drop) + h * drop;
}

export function getMapSupportGroundHeightServer(mapId: ServerMapId, x: number, z: number): number {
  if (mapId === 'green-valley') {
    let g = getGvSupportGroundHeight(x, z);
    if (Math.abs(x) <= 2.4 && z >= 29.5 && z <= 37.5) g = Math.max(g, 4.95);
    return g;
  }
  let g = getMapTerrainHeightServer(mapId, x, z);
  if (mapId === 'frozen-fortress' && Math.hypot(x + 18, z - 4) < 12.0) g = Math.max(g, 3.45);
  if (mapId === 'desert-storm' && Math.hypot(x, z) < 7.0) g = Math.max(g, 2.95);
  return Math.max(g, -0.35);
}

/** Generates randomized per-match loot from the selected map's valid loot coordinates. */
export function generateRandomizedMapSupplies(mapId: ServerMapId): Array<{
  id: string;
  category: 'ammo' | 'consumable' | 'weapon' | 'container';
  itemKey: string;
  rarity: 'common' | 'rare' | 'epic';
  amount: number;
  x: number;
  z: number;
}> {
  const def = SERVER_MAP_DEFS[mapId];
  const shuffled = [...def.lootSlots].sort(() => Math.random() - 0.5);
  const weapons = ['sniper-rifle', 'smg', 'shotgun', 'assault-rifle'];
  const ammoTypes = [
    { key: 'medium', amount: 30 },
    { key: 'light', amount: 24 },
    { key: 'heavy', amount: 8 },
  ];
  const consumables = [
    { key: 'medkit', amount: 1 },
    { key: 'bandage', amount: 2 },
    { key: 'armorPlate', amount: 1 },
  ];

  return shuffled.map((slot, idx) => {
    const jitterX = Number((slot.x + (Math.random() - 0.5) * 1.4).toFixed(2));
    const jitterZ = Number((slot.z + (Math.random() - 0.5) * 1.4).toFixed(2));
    const rarity = slot.rarityBias ?? (Math.random() < 0.2 ? 'epic' : Math.random() < 0.55 ? 'rare' : 'common');

    if (idx < 4) {
      const wep = weapons[(idx + Math.floor(Math.random() * weapons.length)) % weapons.length];
      return { id: `${mapId}-wep-${idx}`, category: 'weapon', itemKey: wep, rarity: rarity === 'common' ? 'rare' : rarity, amount: 1, x: jitterX, z: jitterZ };
    }
    if (idx < 7) {
      return { id: `${mapId}-crate-${idx}`, category: 'container', itemKey: 'crate', rarity: rarity === 'common' ? 'rare' : rarity, amount: 1, x: jitterX, z: jitterZ };
    }
    if (idx < 11) {
      const c = consumables[idx % consumables.length];
      return { id: `${mapId}-con-${idx}`, category: 'consumable', itemKey: c.key, rarity: c.key === 'bandage' ? 'common' : 'rare', amount: c.amount, x: jitterX, z: jitterZ };
    }
    const a = ammoTypes[idx % ammoTypes.length];
    return { id: `${mapId}-ammo-${idx}`, category: 'ammo', itemKey: a.key, rarity: 'common', amount: a.amount, x: jitterX, z: jitterZ };
  });
}
