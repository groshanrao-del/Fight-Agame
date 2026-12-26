import {
  WATER_LEVEL,
  fbm2D,
  getCoastRadius,
  getTerrainHeight as getGreenValleyHeight,
} from '../environment/terrainMath';
import {
  MAP_DEFINITION_MAP,
  type MapHazardZone,
  type MapId,
} from './mapConfig';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Active map tracked globally so PlayerCollision, HitDetection & AI share it seamlessly. */
let activeMapId: MapId = 'green-valley';

export function setActiveMapId(mapId: MapId): void {
  activeMapId = mapId in MAP_DEFINITION_MAP ? mapId : 'green-valley';
}

export function getActiveMapId(): MapId {
  return activeMapId;
}

/** Distinct deterministic terrain elevation per map (exact mirror of server/src/data/mapData.ts). */
export function getMapTerrainHeight(mapId: MapId, x: number, z: number): number {
  if (mapId === 'green-valley') {
    return getGreenValleyHeight(x, z);
  }

  const dist = Math.hypot(x, z);
  const angle = Math.atan2(z, x);

  if (mapId === 'desert-storm') {
    const edgeR = 66 + Math.sin(angle * 4) * 4.5 + Math.cos(angle * 2) * 3.0;
    const edge = dist / edgeR;
    if (edge >= 1.2) return -4.0;
    const drop = 1 - smoothstep(0.84, 1.08, edge);

    // Sweeping wind-carved sand dunes + two corner sandstone mesas
    let h =
      4.1 +
      Math.sin(x * 0.08 + z * 0.05) * 1.45 +
      Math.cos(z * 0.1 - x * 0.03) * 0.9 +
      fbm2D(x * 0.7, z * 0.7) * 0.65;

    // Flatten town & depot pads
    const oasisD = Math.hypot(x - 0, z - 0);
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

    // Undulating shadowed ridge + sunken misty valley cross-paths
    let h = 5.4 + fbm2D(x * 0.9, z * 0.9) * 1.7 + Math.sin(x * 0.06) * Math.cos(z * 0.06) * 1.1;
    // Carve slightly depressed winding dirt trail corridors along X=0 and Z=0
    const pathX = 1 - smoothstep(2.5, 8.5, Math.abs(x - Math.sin(z * 0.07) * 5));
    const pathZ = 1 - smoothstep(2.5, 8.5, Math.abs(z - Math.cos(x * 0.07) * 5));
    h -= Math.max(pathX, pathZ) * 0.95;

    // Gentle hill perimeter ridge
    const rim = smoothstep(38, 58, dist);
    h += rim * 3.8;

    return -4.5 * (1 - drop) + h * drop;
  }

  if (mapId === 'frozen-fortress') {
    const edgeR = 66 + Math.sin(angle * 3 + 1.1) * 4.0 + Math.cos(angle * 6) * 2.5;
    const edge = dist / edgeR;
    if (edge >= 1.22) return -4.5;
    const drop = 1 - smoothstep(0.84, 1.08, edge);

    // Crisp alpine plateau around central fortress + frozen ice basin at (-16, 4)
    let h = 5.0 + Math.sin(x * 0.06) * Math.cos(z * 0.05) * 1.0 + fbm2D(x * 0.8, z * 0.8) * 0.7;

    // Flat military citadel pad
    const fortPad = 1 - smoothstep(14, 24, Math.hypot(x, z + 18));
    h = h * (1 - fortPad * 0.92) + 5.2 * (fortPad * 0.92);

    // Flat frozen lake surface at (-18, 4)
    const iceLake = 1 - smoothstep(9.5, 13.5, Math.hypot(x + 18, z - 4));
    h = h * (1 - iceLake * 0.96) + 3.4 * (iceLake * 0.96);

    // Jagged snow mountains along far northern arc
    if (z < -36) {
      const mtn = smoothstep(-36, -62, z);
      h += mtn * (11.5 + Math.abs(Math.sin(x * 0.14)) * 7.5);
    }

    return -4.5 * (1 - drop) + h * drop;
  }

  // volcano-island
  const coastR = getCoastRadius(angle) * 1.02;
  const edge = dist / coastR;
  if (edge >= 1.22) return -5.5;
  const drop = 1 - smoothstep(0.8, 1.06, edge);

  // Sloping obsidian basalt shelf rising into a huge central smoking caldera
  let h = 3.8 + fbm2D(x * 1.05, z * 1.05) * 1.2;
  const vDist = Math.hypot(x, z + 4);
  const cone = Math.pow(Math.max(0, 1 - vDist / 26), 1.38) * 21.5;
  // Carve flat crater rim depression at very center
  const craterDip = 1 - smoothstep(4.5, 9.5, vDist);
  h += cone - craterDip * 7.0;

  // Flat southern landing beach / lab plateau
  const labPad = 1 - smoothstep(8, 17, Math.hypot(x, z - 28));
  h = h * (1 - labPad * 0.85) + 4.3 * (labPad * 0.85);

  return -5.5 * (1 - drop) + h * drop;
}

export function getMapSupportGroundHeight(mapId: MapId, x: number, z: number): number {
  let g = getMapTerrainHeight(mapId, x, z);

  if (mapId === 'green-valley') {
    // Lake Side pier + lake floor
    if (x >= 18.0 && x <= 28.8 && Math.abs(z - 29) <= 1.5) {
      g = Math.max(g, 1.65 + 0.68);
    }
    if (Math.hypot(x - 31, z - 29) < 11.3) {
      g = Math.max(g, 1.2);
    }
    // Valley stream wooden footbridge at (-4..4, 32..37)
    if (Math.abs(x) <= 2.4 && z >= 29.5 && z <= 37.5) {
      g = Math.max(g, 4.95);
    }
  } else if (mapId === 'frozen-fortress') {
    // Frozen ice lake is fully solid/walkable
    if (Math.hypot(x + 18, z - 4) < 12.0) {
      g = Math.max(g, 3.45);
    }
  } else if (mapId === 'desert-storm') {
    // Shallow oasis pool
    if (Math.hypot(x, z) < 7.0) {
      g = Math.max(g, 2.95);
    }
  }

  return Math.max(g, WATER_LEVEL - 0.35);
}

export function getHazardAtPoint(mapId: MapId, x: number, z: number): MapHazardZone | null {
  const def = MAP_DEFINITION_MAP[mapId];
  for (let i = 0; i < def.hazardZones.length; i++) {
    const hz = def.hazardZones[i];
    if (Math.hypot(x - hz.x, z - hz.z) <= hz.radius) {
      return hz;
    }
  }
  return null;
}
