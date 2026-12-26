import type { ColliderBox } from '../types';

export type MapId =
  | 'green-valley'
  | 'desert-storm'
  | 'dark-forest'
  | 'frozen-fortress'
  | 'volcano-island';

export interface MapSpawnPoint {
  x: number;
  z: number;
  yaw: number;
  label: string;
}

export interface MapHazardZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  damagePerSecond: number;
  label: string;
}

export interface MapDefinition {
  id: MapId;
  order: 1 | 2 | 3 | 4 | 5;
  name: string;
  subtitle: string;
  requiredLevel: number;
  description: string;
  features: string[];
  accentColor: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  boundaryRadius: number;
  initialZoneRadius: number;
  minSafeZoneRadius: number;
  weatherLabel: string;
  hasHazardZones: boolean;
  previewGradient: string;
  previewAccent: string;
  spawnPoints: MapSpawnPoint[];
  vehicleSpawns: Array<{ id: string; name: string; x: number; z: number; yaw: number }>;
  lootSlots: Array<{ x: number; z: number; rarityBias?: 'common' | 'rare' | 'epic' }>;
  hazardZones: MapHazardZone[];
  colliders: ColliderBox[];
}

/**
 * Unlock progression table (Levels 1 -> 5).
 * Note: Change `requiredLevel` values here to adjust unlock spacing globally.
 */
export const MAP_DEFINITIONS: MapDefinition[] = [
  {
    id: 'green-valley',
    order: 1,
    name: 'GREEN VALLEY',
    subtitle: 'MAP 01 · TEMPERATE ISLAND',
    requiredLevel: 1,
    description:
      'Lush emerald island with rolling hills, freshwater lake & wooden bridges, desert village outskirts, military compound, and bright sunny skies.',
    features: ['Green Forests', 'Freshwater Lake', 'Small Villages', 'Hills', 'Wooden Bridges', 'Grasslands'],
    accentColor: '#58d66b',
    skyTop: '#2f82e6',
    skyHorizon: '#b9ebff',
    fogColor: '#bfeaff',
    boundaryRadius: 72,
    initialZoneRadius: 70,
    minSafeZoneRadius: 4,
    weatherLabel: 'Clear Sky',
    hasHazardZones: false,
    previewGradient: 'linear-gradient(155deg, #2784e8 0%, #7fd4ff 40%, #52bf5f 70%, #2b6e37 100%)',
    previewAccent: '#69f083',
    spawnPoints: [
      { x: 0, z: 30, yaw: Math.PI, label: 'South Meadow' },
      { x: -41, z: 12, yaw: Math.PI * 0.5, label: 'Desert Outpost' },
      { x: -25, z: -20, yaw: 0.4, label: 'Forest Trail' },
      { x: 36, z: -19, yaw: -Math.PI * 0.65, label: 'Base Courtyard' },
      { x: 18, z: 29, yaw: -Math.PI * 0.4, label: 'Lake Pier' },
      { x: -12, z: 36, yaw: Math.PI * 0.85, label: 'Valley Bridge' },
      { x: 12, z: 38, yaw: -Math.PI * 0.8, label: 'Shoreline' },
      { x: -18, z: -4, yaw: Math.PI * 0.35, label: 'Mid Ridge' },
    ],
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
    hazardZones: [],
    colliders: [], // Green Valley delegates to existing STATIC_COLLIDERS + EXTRA_GAMEPLAY_COLLIDERS
  },
  {
    id: 'desert-storm',
    order: 2,
    name: 'DESERT STORM',
    subtitle: 'MAP 02 · ARID DUNES & CANYONS',
    requiredLevel: 2,
    description:
      'Sun-scorched expanse of sweeping sand dunes, canyon rock arches, abandoned highway towns, oasis ruins, and swirling golden dust storms.',
    features: ['Sand Dunes', 'Desert Towns', 'Rocky Mountains', 'Abandoned Buildings', 'Dust Storm Atmosphere'],
    accentColor: '#f5a623',
    skyTop: '#8f4f20',
    skyHorizon: '#f2ca80',
    fogColor: '#dfb06c',
    boundaryRadius: 72,
    initialZoneRadius: 70,
    minSafeZoneRadius: 4,
    weatherLabel: 'Sandstorm Haze',
    hasHazardZones: false,
    previewGradient: 'linear-gradient(155deg, #9d511c 0%, #e6b460 44%, #c97f2e 72%, #6e3d19 100%)',
    previewAccent: '#ffd166',
    spawnPoints: [
      { x: 0, z: 42, yaw: Math.PI, label: 'South Dune' },
      { x: -34, z: 22, yaw: Math.PI * 0.65, label: 'Bazaar Street' },
      { x: 34, z: 24, yaw: -Math.PI * 0.6, label: 'Abandoned Depot' },
      { x: -36, z: -22, yaw: Math.PI * 0.25, label: 'West Canyon' },
      { x: 32, z: -26, yaw: -Math.PI * 0.25, label: 'East Ruins' },
      { x: 0, z: -40, yaw: 0, label: 'North Ridge' },
      { x: 14, z: 6, yaw: -Math.PI * 0.5, label: 'Oasis Rim' },
      { x: -16, z: -6, yaw: Math.PI * 0.5, label: 'Canyon Pass' },
    ],
    vehicleSpawns: [
      { id: 'buggy-ds1', name: 'DUNE RAIDER', x: -8, z: 24, yaw: Math.PI * 0.3 },
      { id: 'buggy-ds2', name: 'SANDVIPER', x: 22, z: -12, yaw: -Math.PI * 0.5 },
    ],
    lootSlots: [
      { x: 0, z: 20, rarityBias: 'rare' },
      { x: -24, z: 14, rarityBias: 'epic' },
      { x: -18, z: 6, rarityBias: 'common' },
      { x: 22, z: 14, rarityBias: 'rare' },
      { x: 28, z: 10, rarityBias: 'epic' },
      { x: -22, z: -18, rarityBias: 'rare' },
      { x: -14, z: -24, rarityBias: 'common' },
      { x: 18, z: -22, rarityBias: 'epic' },
      { x: 26, z: -16, rarityBias: 'common' },
      { x: 4, z: 2, rarityBias: 'rare' },
      { x: -4, z: -4, rarityBias: 'common' },
      { x: 12, z: 28, rarityBias: 'common' },
      { x: -14, z: 32, rarityBias: 'common' },
      { x: 0, z: -24, rarityBias: 'rare' },
      { x: -34, z: 0, rarityBias: 'common' },
      { x: 34, z: 2, rarityBias: 'common' },
    ],
    hazardZones: [],
    colliders: [
      { id: 'ds-town-1', regionId: 'desert-town', shape: 'box', position: [-26, 6.2, 16], size: [8.4, 5.8, 7.2], label: 'Adobe Hall' },
      { id: 'ds-town-2', regionId: 'desert-town', shape: 'box', position: [-20, 6.0, 26], size: [6.8, 4.8, 6.2], label: 'Market House' },
      { id: 'ds-town-3', regionId: 'desert-town', shape: 'box', position: [-36, 6.2, 6], size: [7.6, 5.2, 6.5], label: 'Old Inn' },
      { id: 'ds-depot-1', regionId: 'desert-town', shape: 'box', position: [26, 6.4, 18], size: [10.0, 5.6, 7.4], label: 'Abandoned Depot' },
      { id: 'ds-depot-2', regionId: 'desert-town', shape: 'box', position: [34, 6.0, 6], size: [6.6, 4.6, 6.6], label: 'Fuel Bunker' },
      { id: 'ds-ruin-1', regionId: 'desert-town', shape: 'box', position: [22, 6.6, -24], size: [8.2, 5.6, 7.6], label: 'North Ruins' },
      { id: 'ds-ruin-2', regionId: 'desert-town', shape: 'box', position: [-24, 6.8, -22], size: [8.6, 5.8, 7.0], label: 'Canyon Outpost' },
      { id: 'ds-monolith-1', regionId: 'desert-town', shape: 'cylinder', position: [-42, 11.0, -34], size: [8.5, 18.0, 8.5], label: 'West Mesa' },
      { id: 'ds-monolith-2', regionId: 'desert-town', shape: 'cylinder', position: [42, 11.0, -34], size: [8.8, 18.5, 8.8], label: 'East Mesa' },
      { id: 'ds-tower', regionId: 'desert-town', shape: 'cylinder', position: [0, 8.2, -14], size: [3.2, 9.5, 3.2], label: 'Sandstone Spire' },
    ],
  },
  {
    id: 'dark-forest',
    order: 3,
    name: 'DARK FOREST',
    subtitle: 'MAP 03 · HAUNTED TIMBERLANDS',
    requiredLevel: 3,
    description:
      'Dense ancient evergreens cloaked in twilight fog, abandoned ranger cabins, crumbling stone ruins, glowing lanterns, and winding hidden dirt trails.',
    features: ['Dense Trees', 'Thick Fog', 'Abandoned Structures', 'Dark Atmosphere', 'Hidden Pathways'],
    accentColor: '#3ec78e',
    skyTop: '#0d1f29',
    skyHorizon: '#2a4d4c',
    fogColor: '#1f3b3b',
    boundaryRadius: 72,
    initialZoneRadius: 70,
    minSafeZoneRadius: 4,
    weatherLabel: 'Heavy Fog',
    hasHazardZones: false,
    previewGradient: 'linear-gradient(155deg, #0b1922 0%, #1d3c3b 42%, #20523c 72%, #0d241b 100%)',
    previewAccent: '#48f0a4',
    spawnPoints: [
      { x: 0, z: 38, yaw: Math.PI, label: 'South Trailhead' },
      { x: -34, z: 24, yaw: Math.PI * 0.6, label: 'Mossy Hollow' },
      { x: 34, z: 20, yaw: -Math.PI * 0.6, label: 'Old Sawmill' },
      { x: -32, z: -26, yaw: Math.PI * 0.25, label: 'Witch Ring' },
      { x: 30, z: -28, yaw: -Math.PI * 0.25, label: 'Ranger Cabin' },
      { x: 0, z: -42, yaw: 0, label: 'North Ravine' },
      { x: -16, z: 4, yaw: Math.PI * 0.5, label: 'Lantern Fork' },
      { x: 18, z: -4, yaw: -Math.PI * 0.5, label: 'Ruined Arch' },
    ],
    vehicleSpawns: [
      { id: 'buggy-df1', name: 'TIMBER ROVER', x: -12, z: 30, yaw: Math.PI * 0.7 },
      { id: 'buggy-df2', name: 'NIGHT SCOUT', x: 20, z: -18, yaw: -Math.PI * 0.3 },
    ],
    lootSlots: [
      { x: 0, z: 18, rarityBias: 'rare' },
      { x: -14, z: 16, rarityBias: 'common' },
      { x: 16, z: 14, rarityBias: 'epic' },
      { x: -28, z: -4, rarityBias: 'rare' },
      { x: 28, z: -2, rarityBias: 'common' },
      { x: 0, z: 0, rarityBias: 'epic' },
      { x: -18, z: -22, rarityBias: 'rare' },
      { x: 20, z: -24, rarityBias: 'epic' },
      { x: -2, z: -28, rarityBias: 'rare' },
      { x: -32, z: 14, rarityBias: 'common' },
      { x: 30, z: 14, rarityBias: 'common' },
      { x: 8, z: 26, rarityBias: 'common' },
      { x: -8, z: -14, rarityBias: 'common' },
      { x: 10, z: -14, rarityBias: 'rare' },
      { x: 0, z: 30, rarityBias: 'common' },
      { x: -24, z: -32, rarityBias: 'common' },
    ],
    hazardZones: [],
    colliders: [
      { id: 'df-chapel', regionId: 'dark-forest', shape: 'box', position: [0, 7.2, -16], size: [9.0, 6.4, 11.0], label: 'Abandoned Chapel' },
      { id: 'df-cabin-w', regionId: 'dark-forest', shape: 'box', position: [-28, 6.5, 16], size: [7.4, 5.2, 6.6], label: 'West Cabin' },
      { id: 'df-mill-e', regionId: 'dark-forest', shape: 'box', position: [28, 6.8, 12], size: [10.0, 5.8, 7.8], label: 'Old Sawmill' },
      { id: 'df-watch-n', regionId: 'dark-forest', shape: 'box', position: [24, 9.2, -28], size: [4.8, 10.0, 4.8], label: 'Ranger Tower' },
      { id: 'df-ruin-w', regionId: 'dark-forest', shape: 'cylinder', position: [-26, 7.0, -24], size: [4.5, 4.5, 4.5], label: 'Standing Stones' },
      { id: 'df-lodge-s', regionId: 'dark-forest', shape: 'box', position: [-14, 6.2, 28], size: [6.5, 4.8, 6.0], label: 'Abandoned Lodge' },
      { id: 'df-shack-e', regionId: 'dark-forest', shape: 'box', position: [14, 6.2, 26], size: [6.0, 4.6, 5.6], label: 'Woodshed' },
    ],
  },
  {
    id: 'frozen-fortress',
    order: 4,
    name: 'FROZEN FORTRESS',
    subtitle: 'MAP 04 · ARCTIC CITADEL',
    requiredLevel: 4,
    description:
      'Snow-blanketed alpine stronghold with fortified concrete hangars, frozen ice lakes, jagged snow peaks, glowing ice beacons, and howling snowstorms.',
    features: ['Snow Terrain', 'Military Buildings', 'Frozen Lakes', 'Snow Mountains', 'Snowstorm Effects'],
    accentColor: '#7be3ff',
    skyTop: '#24456b',
    skyHorizon: '#d9f0ff',
    fogColor: '#c4e2f7',
    boundaryRadius: 72,
    initialZoneRadius: 70,
    minSafeZoneRadius: 4,
    weatherLabel: 'Blizzard',
    hasHazardZones: false,
    previewGradient: 'linear-gradient(155deg, #274a75 0%, #99cceb 42%, #e6f5ff 74%, #6a8eb0 100%)',
    previewAccent: '#9cf0ff',
    spawnPoints: [
      { x: 0, z: 38, yaw: Math.PI, label: 'South Gate' },
      { x: -34, z: 24, yaw: Math.PI * 0.65, label: 'Ice Lake Shore' },
      { x: 34, z: 24, yaw: -Math.PI * 0.6, label: 'Snow Barracks' },
      { x: -34, z: -22, yaw: Math.PI * 0.25, label: 'Radar Ridge' },
      { x: 32, z: -24, yaw: -Math.PI * 0.25, label: 'East Hangar' },
      { x: 0, z: -40, yaw: 0, label: 'Citadel Wall' },
      { x: -18, z: -2, yaw: Math.PI * 0.5, label: 'Frozen Pond' },
      { x: 18, z: 4, yaw: -Math.PI * 0.5, label: 'Fuel Yard' },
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
      { x: -14, z: 2, rarityBias: 'common' },
      { x: 14, z: -2, rarityBias: 'common' },
      { x: 0, z: 28, rarityBias: 'common' },
      { x: -34, z: 6, rarityBias: 'common' },
      { x: 34, z: 4, rarityBias: 'rare' },
      { x: -10, z: -32, rarityBias: 'common' },
      { x: 12, z: -32, rarityBias: 'common' },
      { x: 24, z: 26, rarityBias: 'common' },
      { x: -24, z: 28, rarityBias: 'common' },
      { x: 8, z: 18, rarityBias: 'rare' },
    ],
    hazardZones: [],
    colliders: [
      { id: 'ff-citadel', regionId: 'military-base', shape: 'box', position: [0, 8.8, -22], size: [18.0, 8.2, 11.0], label: 'Fortress Citadel' },
      { id: 'ff-hangar-e', regionId: 'military-base', shape: 'box', position: [30, 8.0, -8], size: [12.0, 6.8, 9.6], label: 'East Hangar' },
      { id: 'ff-barracks-w', regionId: 'military-base', shape: 'box', position: [-30, 7.6, -16], size: [10.0, 5.8, 9.0], label: 'West Barracks' },
      { id: 'ff-tower-nw', regionId: 'military-base', shape: 'box', position: [-20, 11.0, -32], size: [4.2, 12.0, 4.2], label: 'North-West Tower' },
      { id: 'ff-tower-ne', regionId: 'military-base', shape: 'box', position: [20, 11.0, -32], size: [4.2, 12.0, 4.2], label: 'North-East Tower' },
      { id: 'ff-bunker-se', regionId: 'military-base', shape: 'box', position: [28, 6.5, 22], size: [8.4, 5.2, 7.2], label: 'South Bunker' },
      { id: 'ff-gate-sw', regionId: 'military-base', shape: 'box', position: [-14, 6.5, 32], size: [8.0, 4.4, 3.2], label: 'Gate Wall W' },
      { id: 'ff-gate-se', regionId: 'military-base', shape: 'box', position: [14, 6.5, 32], size: [8.0, 4.4, 3.2], label: 'Gate Wall E' },
    ],
  },
  {
    id: 'volcano-island',
    order: 5,
    name: 'VOLCANO ISLAND',
    subtitle: 'MAP 05 · MOLTEN CALDERA',
    requiredLevel: 5,
    description:
      'Apocalyptic volcanic island dominated by a smoking caldera peak, flowing magma rivers, basalt fortresses, ashfall embers, and dangerous lava hazard zones.',
    features: ['Active Volcano', 'Lava Hazard Zones', 'Obsidian Terrain', 'Ash & Embers', 'Basalt Strongholds'],
    accentColor: '#ff5238',
    skyTop: '#1d0d1d',
    skyHorizon: '#8a2b1c',
    fogColor: '#4c1e1a',
    boundaryRadius: 72,
    initialZoneRadius: 70,
    minSafeZoneRadius: 4,
    weatherLabel: 'Ashfall & Heat',
    hasHazardZones: true,
    previewGradient: 'linear-gradient(155deg, #1b0c1c 0%, #6e1f1b 42%, #d94a24 72%, #ff9a3c 100%)',
    previewAccent: '#ff8a5b',
    spawnPoints: [
      { x: 0, z: 40, yaw: Math.PI, label: 'Ash Beach' },
      { x: -34, z: 24, yaw: Math.PI * 0.65, label: 'Basalt Ridge' },
      { x: 34, z: 22, yaw: -Math.PI * 0.6, label: 'Sulfur Dock' },
      { x: -36, z: -20, yaw: Math.PI * 0.25, label: 'West Crag' },
      { x: 34, z: -22, yaw: -Math.PI * 0.25, label: 'Obsidian Fort' },
      { x: 0, z: -42, yaw: 0, label: 'North Rim' },
      { x: -20, z: 6, yaw: Math.PI * 0.5, label: 'Bridge West' },
      { x: 20, z: 6, yaw: -Math.PI * 0.5, label: 'Bridge East' },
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
      { x: 10, z: 34, rarityBias: 'common' },
      { x: -10, z: 34, rarityBias: 'common' },
      { x: -16, z: -12, rarityBias: 'common' },
      { x: 16, z: -12, rarityBias: 'common' },
      { x: 0, z: 14, rarityBias: 'epic' },
      { x: -38, z: 4, rarityBias: 'common' },
      { x: 38, z: 4, rarityBias: 'common' },
      { x: 4, z: -36, rarityBias: 'rare' },
    ],
    // Dangerous molten lava pools dealing periodic damage!
    hazardZones: [
      { id: 'lava-west', x: -18, z: -2, radius: 7.2, damagePerSecond: 12, label: 'MOLTEN LAVA POOL' },
      { id: 'lava-east', x: 18, z: -2, radius: 7.2, damagePerSecond: 12, label: 'MOLTEN LAVA POOL' },
      { id: 'lava-crater', x: 0, z: -4, radius: 9.2, damagePerSecond: 18, label: 'VOLCANO CALDERA' },
    ],
    colliders: [
      { id: 'vi-volcano', regionId: 'military-base', shape: 'cylinder', position: [0, 12.0, -4], size: [8.8, 22.0, 8.8], label: 'Caldera Core' },
      { id: 'vi-fort-w', regionId: 'military-base', shape: 'box', position: [-30, 7.2, 18], size: [8.8, 5.8, 7.6], label: 'Basalt Bunker W' },
      { id: 'vi-fort-e', regionId: 'military-base', shape: 'box', position: [30, 7.2, 16], size: [9.0, 6.2, 7.8], label: 'Obsidian Fort E' },
      { id: 'vi-tower-n', regionId: 'military-base', shape: 'box', position: [28, 10.5, -24], size: [5.0, 11.2, 5.0], label: 'Volcanic Watchtower' },
      { id: 'vi-shrine-nw', regionId: 'military-base', shape: 'box', position: [-28, 7.6, -24], size: [8.4, 5.6, 8.0], label: 'Ash Outpost' },
      { id: 'vi-lab-s', regionId: 'military-base', shape: 'box', position: [0, 6.8, 28], size: [10.0, 5.2, 6.6], label: 'Research Station' },
    ],
  },
];

export const MAP_DEFINITION_MAP: Record<MapId, MapDefinition> = MAP_DEFINITIONS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<MapId, MapDefinition>
);

export function getUnlockedMapsForLevel(level: number): MapId[] {
  const safeLevel = Math.max(1, Math.floor(level));
  return MAP_DEFINITIONS.filter((m) => safeLevel >= m.requiredLevel).map((m) => m.id);
}

export function isMapUnlocked(mapId: MapId, level: number): boolean {
  const def = MAP_DEFINITION_MAP[mapId];
  return Boolean(def && Math.max(1, Math.floor(level)) >= def.requiredLevel);
}
