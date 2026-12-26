import type { ColliderBox, RegionDefinition, RegionId } from '../types';

/**
 * Canonical definitions for the five distinct regions of the Phase 1 island.
 * Coordinates match `terrainMath.ts` heightmap plateaus.
 */
export const REGIONS: RegionDefinition[] = [
  {
    id: 'green-valley',
    name: 'GREEN VALLEY',
    shortTag: 'CENTRAL MEADOWS',
    description:
      'Rolling emerald hills, winding dirt trails, a hillside windmill, and clusters of stylized pines and boulders.',
    accentColor: '#69d457',
    center: [0, 6.2, 20],
    cameraPosition: [4, 24, 58],
    cameraTarget: [0, 5, 18],
    radius: 26,
  },
  {
    id: 'desert-town',
    name: 'DESERT TOWN',
    shortTag: 'SUNLIT OUTPOST',
    description:
      'Warm terracotta sands, colorful cartoon houses, market awnings, sandy roads, crates, and saguaro cacti.',
    accentColor: '#f4a24a',
    center: [-40, 5.2, 12],
    cameraPosition: [-76, 23, 38],
    cameraTarget: [-39, 5, 12],
    radius: 23,
  },
  {
    id: 'dark-forest',
    name: 'DARK FOREST',
    shortTag: 'SHADOWED PINES',
    description:
      'Dense tiers of dark evergreen trees, mossy stone cover, fallen logs, and an ancient open shrine clearing.',
    accentColor: '#48b88a',
    center: [-26, 7.2, -32],
    cameraPosition: [-64, 26, -64],
    cameraTarget: [-26, 7, -32],
    radius: 25,
  },
  {
    id: 'military-base',
    name: 'MILITARY BASE',
    shortTag: 'FORTIFIED PLATEAU',
    description:
      'Tactical concrete compound featuring a hangar, barracks, dual watchtowers, spinning radar, helipad, and supply crates.',
    accentColor: '#8aa4c2',
    center: [36, 6.6, -22],
    cameraPosition: [74, 25, -52],
    cameraTarget: [36, 6.5, -22],
    radius: 25,
  },
  {
    id: 'lake-side',
    name: 'LAKE SIDE',
    shortTag: 'AZURE COVE',
    description:
      'Clear blue freshwater lake rimmed by sandy shores, a wooden pier, boathouse, moored rowboat, reeds, and lantern posts.',
    accentColor: '#36d1ff',
    center: [31, 3.0, 29],
    cameraPosition: [66, 22, 62],
    cameraTarget: [31, 2.5, 29],
    radius: 23,
  },
];

export const REGION_MAP: Record<RegionId, RegionDefinition> = REGIONS.reduce(
  (acc, region) => {
    acc[region.id] = region;
    return acc;
  },
  {} as Record<RegionId, RegionDefinition>
);

export const DEFAULT_ISLAND_CAMERA: {
  position: [number, number, number];
  target: [number, number, number];
} = {
  position: [12, 48, 108],
  target: [0, 5, 4],
};

export const HOME_ISLAND_CAMERA: {
  position: [number, number, number];
  target: [number, number, number];
} = {
  position: [36, 36, 98],
  target: [-2, 6, 4],
};

/**
 * Collision-ready simplified bounding volumes for future gameplay phases
 * (player movement, projectile occlusion, cover placement).
 * Toggle visibility in Settings -> Show Colliders.
 */
export const STATIC_COLLIDERS: ColliderBox[] = [
  // Green Valley structures
  {
    id: 'gv-cottage',
    regionId: 'green-valley',
    shape: 'box',
    position: [-8, 7.6, 17],
    size: [7.5, 6.2, 6.2],
    label: 'Valley Cottage',
  },
  {
    id: 'gv-windmill',
    regionId: 'green-valley',
    shape: 'cylinder',
    position: [10, 10.5, 13],
    size: [3.4, 11.5, 3.4],
    label: 'Hillside Windmill',
  },
  // Desert Town houses
  {
    id: 'dt-house-1',
    regionId: 'desert-town',
    shape: 'box',
    position: [-47, 7.0, 5],
    size: [7.0, 5.2, 6.0],
    label: 'Desert House A',
  },
  {
    id: 'dt-house-2',
    regionId: 'desert-town',
    shape: 'box',
    position: [-36, 7.2, 2],
    size: [6.4, 6.0, 6.0],
    label: 'Desert House B',
  },
  {
    id: 'dt-house-3',
    regionId: 'desert-town',
    shape: 'box',
    position: [-48, 7.0, 18],
    size: [6.8, 5.0, 6.2],
    label: 'Desert House C',
  },
  {
    id: 'dt-house-4',
    regionId: 'desert-town',
    shape: 'box',
    position: [-35, 7.2, 21],
    size: [7.2, 5.5, 5.8],
    label: 'Desert House D',
  },
  {
    id: 'dt-watertower',
    regionId: 'desert-town',
    shape: 'cylinder',
    position: [-29, 9.6, 10],
    size: [2.6, 9.0, 2.6],
    label: 'Water Tower',
  },
  // Dark Forest central stones
  {
    id: 'df-shrine',
    regionId: 'dark-forest',
    shape: 'cylinder',
    position: [-26, 8.6, -32],
    size: [5.2, 3.5, 5.2],
    label: 'Forest Shrine Ring',
  },
  // Military Base structures
  {
    id: 'mb-hangar',
    regionId: 'military-base',
    shape: 'box',
    position: [31, 9.5, -29],
    size: [14.0, 7.0, 10.0],
    label: 'Main Hangar',
  },
  {
    id: 'mb-barracks',
    regionId: 'military-base',
    shape: 'box',
    position: [45, 8.6, -24],
    size: [9.0, 5.0, 12.0],
    label: 'Barracks',
  },
  {
    id: 'mb-tower-1',
    regionId: 'military-base',
    shape: 'box',
    position: [23, 11.5, -14],
    size: [4.0, 11.0, 4.0],
    label: 'West Watchtower',
  },
  {
    id: 'mb-tower-2',
    regionId: 'military-base',
    shape: 'box',
    position: [47, 11.5, -12],
    size: [4.0, 11.0, 4.0],
    label: 'East Watchtower',
  },
  {
    id: 'mb-containers',
    regionId: 'military-base',
    shape: 'box',
    position: [35, 7.6, -11],
    size: [8.0, 3.0, 4.0],
    label: 'Storage Containers',
  },
  // Lake Side structures
  {
    id: 'ls-boathouse',
    regionId: 'lake-side',
    shape: 'box',
    position: [40, 4.2, 22],
    size: [7.2, 5.2, 6.2],
    label: 'Boathouse',
  },
  {
    id: 'ls-cabin',
    regionId: 'lake-side',
    shape: 'box',
    position: [21, 4.6, 36],
    size: [6.4, 4.8, 5.4],
    label: 'Lakeside Cabin',
  },
  // Central peak boundary
  {
    id: 'peak-spire',
    regionId: 'green-valley',
    shape: 'cylinder',
    position: [2, 13.0, -14],
    size: [14.5, 22.0, 14.5],
    label: 'Central Peak Boundary',
  },
];

export const ISLAND_WORLD_BOUNDARY_RADIUS = 72;
