/**
 * Deterministic procedural terrain math for the Phase 1 Battle Royale island.
 *
 * Every mesh (terrain vertices, trees, buildings, rocks, docks, props) queries
 * `getTerrainHeight(x, z)` so objects are firmly grounded with zero floating.
 */

export const WATER_LEVEL = 0.0;
export const LAKE_CENTER = { x: 31, z: 29 };
export const LAKE_RADIUS = 11.8;
export const LAKE_LEVEL = 1.65;

export const ISLAND_RADIUS_BASE = 64;
export const TERRAIN_SIZE = 166;
export const TERRAIN_SEGMENTS = 108;

/** Deterministic pseudo-random helper in [0, 1). */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Simple smooth 2D trigonometric value noise (fast, deterministic, zero deps). */
export function fbm2D(x: number, z: number): number {
  const n1 = Math.sin(x * 0.055 + 0.7) * Math.cos(z * 0.052 - 0.4);
  const n2 = Math.sin(x * 0.11 - z * 0.09 + 1.4) * 0.48;
  const n3 = Math.cos(x * 0.21 + z * 0.17 - 0.8) * 0.22;
  const n4 = Math.sin(x * 0.34 - z * 0.29 + 2.1) * 0.1;
  return n1 + n2 + n3 + n4;
}

/** Returns smooth proximity weight [0..1] to a circular zone. */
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

/** Irregular organic island coastline radius at angle theta. */
export function getCoastRadius(angle: number): number {
  return (
    ISLAND_RADIUS_BASE +
    Math.sin(angle * 3.0 + 0.5) * 6.5 +
    Math.cos(angle * 5.0 - 0.8) * 4.2 +
    Math.sin(angle * 7.0 + 1.2) * 2.0
  );
}

export interface BiomeWeights {
  greenValley: number;
  desertTown: number;
  darkForest: number;
  militaryBase: number;
  lakeSide: number;
  centralPeak: number;
}

export function getBiomeWeights(x: number, z: number): BiomeWeights {
  const greenValley = zoneWeight(x, z, 0, 20, 11, 28);
  const desertTown = zoneWeight(x, z, -40, 12, 13, 27);
  const darkForest = zoneWeight(x, z, -26, -32, 14, 28);
  const militaryBase = zoneWeight(x, z, 36, -22, 15, 27);
  const lakeSide = zoneWeight(x, z, LAKE_CENTER.x, LAKE_CENTER.z, 13, 26);
  const centralPeak = zoneWeight(x, z, 2, -14, 2.5, 19);

  return {
    greenValley,
    desertTown,
    darkForest,
    militaryBase,
    lakeSide,
    centralPeak,
  };
}

/**
 * Computes exact terrain surface elevation (Y) for world coordinates (x, z).
 * Negative values are submerged ocean floor.
 */
export function getTerrainHeight(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const angle = Math.atan2(z, x);
  const coastR = getCoastRadius(angle);
  const edgeRatio = dist / coastR;

  // Base island dome with crisp coastal cliff dropoff
  const coastDrop = 1 - smoothstep(0.76, 1.04, edgeRatio);
  const beachShelf = 1 - smoothstep(0.92, 1.18, edgeRatio);
  const seaFloor = -5.8 + fbm2D(x * 0.7, z * 0.7) * 0.8;

  if (edgeRatio >= 1.24) {
    return seaFloor;
  }

  const w = getBiomeWeights(x, z);
  const gentleNoise = fbm2D(x, z) * 1.45;
  const microTerrace = Math.sin(x * 0.08) * Math.cos(z * 0.07) * 0.85;

  // Base rolling green height
  let landHeight = 5.0 + gentleNoise + microTerrace;

  // Terrace effect on mid-elevation hills for crisp stylized low-poly look
  landHeight += Math.sin(landHeight * 1.1) * 0.25;

  // Flatten playable pads for each region so buildings & props sit cleanly
  const gvTarget = 4.6 + Math.sin(x * 0.09) * 0.55 + Math.cos(z * 0.09) * 0.45;
  landHeight = landHeight * (1 - w.greenValley * 0.7) + gvTarget * (w.greenValley * 0.7);

  // Desert Town: warm flat mesa
  const dtTarget = 4.4 + Math.sin((x + z) * 0.06) * 0.35;
  landHeight = landHeight * (1 - w.desertTown * 0.88) + dtTarget * (w.desertTown * 0.88);

  // Dark Forest: slightly elevated lush plateau
  const dfTarget = 6.2 + fbm2D(x * 1.1, z * 1.1) * 0.65;
  landHeight = landHeight * (1 - w.darkForest * 0.78) + dfTarget * (w.darkForest * 0.78);

  // Military Base: crisp flat tactical plateau
  const mbTarget = 6.0;
  landHeight = landHeight * (1 - w.militaryBase * 0.96) + mbTarget * (w.militaryBase * 0.96);

  // Lake Side: gentle sandy basin sloping up to buildable banks
  const lakeDist = Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z);
  const lakeRim = smoothstep(LAKE_RADIUS - 3.5, LAKE_RADIUS + 4.5, lakeDist);
  const lakeBankHeight = -0.35 + lakeRim * 3.15;
  const lakeBlend = zoneWeight(x, z, LAKE_CENTER.x, LAKE_CENTER.z, 15, 25);
  landHeight = landHeight * (1 - lakeBlend * 0.94) + lakeBankHeight * (lakeBlend * 0.94);

  // Dramatic Central Rocky Peak (signature island silhouette)
  const peakDist = Math.hypot(x - 2, z + 14);
  const peakCone = Math.pow(Math.max(0, 1 - peakDist / 18.5), 1.55) * 20.5;
  const peakCrags =
    Math.abs(Math.sin(x * 0.28 + z * 0.14)) *
    2.4 *
    smoothstep(18, 4, peakDist);
  const subRidgeDist = Math.hypot(x + 9, z + 11);
  const subRidge = Math.pow(Math.max(0, 1 - subRidgeDist / 12.5), 1.6) * 10.2;
  landHeight += peakCone + peakCrags + subRidge;

  // Blend smoothly into cliff dropoff & sandy coastal shelf
  const coastalLift = beachShelf * 1.35;
  let h = seaFloor * (1 - coastDrop) + landHeight * coastDrop;

  // Give a small beach rim near shoreline (except steep northern cliffs)
  const beachSide = smoothstep(-35, 30, z);
  if (edgeRatio > 0.78 && edgeRatio < 1.07) {
    h = Math.max(h, seaFloor + coastalLift * (0.4 + beachSide * 0.85));
  }

  return h;
}

/** Checks if a coordinate sits inside the inland freshwater lake water. */
export function isInsideLake(x: number, z: number, margin = 0): boolean {
  return Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z) < LAKE_RADIUS + margin;
}
