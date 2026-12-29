import type { AmmoType, SightType, SniperZoomLevel, WeaponId, WeaponSlotKey, WeaponType } from '../types';

export const SNIPER_ZOOM_LEVELS: readonly SniperZoomLevel[] = [2, 4, 6, 8];

const SNIPER_ZOOM_FOV_MAP: Record<SniperZoomLevel, number> = {
  2: 26,
  4: 15,
  6: 10,
  8: 7.5,
};

/**
 * Pure weapon data configuration separated completely from firing/hit logic.
 * Shared schema ready for Phase 4 authoritative server validation.
 */
export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  shortName: string;
  type: WeaponType;
  slot: WeaponSlotKey;
  ammoType: AmmoType;
  sightType: SightType;
  scopeZoomLevels?: readonly SniperZoomLevel[];
  damage: number;
  headshotMultiplier: number; // Applied only on targets exposing a reliable head zone
  fireRate: number; // Shots (or swings) per second
  magSize: number; // 0 for melee
  reloadTime: number; // Seconds
  switchTime: number; // Equip transition duration in seconds
  range: number; // Meters
  recoilPitch: number; // Camera vertical kick per shot (radians)
  recoilYawSpread: number; // Horizontal recoil jitter (radians)
  baseSpread: number; // Hip-fire angular spread (radians)
  aimSpread: number; // ADS angular spread (radians)
  moveSpreadBonus: number; // Extra spread while running/airborne
  aimFov: number; // Zoom FOV when holding Aim
  adsDistanceFactor: number; // Camera pull-in fraction during ADS
  adsShoulderOffsetX: number; // Over-the-shoulder aiming offset
  adsHeightOffset: number; // Pivot lift during ADS
  adsSensitivityScale: number; // Look damping factor while aiming
  aimFirstPerson?: boolean; // First-person optical camera when fully scoped
  pellets?: number; // Multi-pellet burst (shotgun)
  rarity?: 'common' | 'rare' | 'epic';
  color: string;
  accentColor: string;
  placeholderModelNote: string;
}

export function getScopeFovForZoom(
  weapon: WeaponDefinition,
  zoomIndex: number
): number {
  if (!weapon.scopeZoomLevels || weapon.scopeZoomLevels.length === 0) {
    return weapon.aimFov;
  }
  const safeIdx = Math.max(0, Math.min(weapon.scopeZoomLevels.length - 1, zoomIndex));
  return SNIPER_ZOOM_FOV_MAP[weapon.scopeZoomLevels[safeIdx]];
}

export function getZoomSensitivityFactor(zoomLevel: SniperZoomLevel | null): number {
  switch (zoomLevel) {
    case 2:
      return 0.72;
    case 4:
      return 0.46;
    case 6:
      return 0.32;
    case 8:
      return 0.24;
    default:
      return 1.0;
  }
}

export const WEAPON_CONFIGS: Record<WeaponId, WeaponDefinition> = {
  'assault-rifle': {
    id: 'assault-rifle',
    name: 'APEX-R1 RIFLE',
    shortName: 'APEX-R1',
    type: 'auto',
    slot: 'primary',
    ammoType: 'medium',
    sightType: 'red-dot',
    damage: 22,
    headshotMultiplier: 1.65,
    fireRate: 8.5,
    magSize: 30,
    reloadTime: 1.75,
    switchTime: 0.42,
    range: 95,
    recoilPitch: 0.022,
    recoilYawSpread: 0.011,
    baseSpread: 0.024,
    aimSpread: 0.006,
    moveSpreadBonus: 0.02,
    aimFov: 36,
    adsDistanceFactor: 0.48,
    adsShoulderOffsetX: 0.92,
    adsHeightOffset: 0.16,
    adsSensitivityScale: 0.72,
    rarity: 'common',
    color: '#2e3a48',
    accentColor: '#36d1ff',
    placeholderModelNote: 'Stylized low-poly placeholder rifle mesh',
  },
  smg: {
    id: 'smg',
    name: 'VIPER-S4 SMG',
    shortName: 'VIPER-S4',
    type: 'auto',
    slot: 'primary',
    ammoType: 'light',
    sightType: 'red-dot',
    damage: 14,
    headshotMultiplier: 1.45,
    fireRate: 12.5,
    magSize: 36,
    reloadTime: 1.35,
    switchTime: 0.28,
    range: 48,
    recoilPitch: 0.014,
    recoilYawSpread: 0.022,
    baseSpread: 0.038,
    aimSpread: 0.016,
    moveSpreadBonus: 0.015,
    aimFov: 39,
    adsDistanceFactor: 0.52,
    adsShoulderOffsetX: 0.9,
    adsHeightOffset: 0.14,
    adsSensitivityScale: 0.78,
    rarity: 'rare',
    color: '#273847',
    accentColor: '#4cf0b5',
    placeholderModelNote: 'Stylized low-poly placeholder SMG mesh',
  },
  shotgun: {
    id: 'shotgun',
    name: 'THUNDER-8 SHOTGUN',
    shortName: 'THUNDER-8',
    type: 'spread',
    slot: 'primary',
    ammoType: 'heavy',
    sightType: 'iron',
    damage: 11,
    pellets: 6,
    headshotMultiplier: 1.35,
    fireRate: 1.15,
    magSize: 6,
    reloadTime: 2.15,
    switchTime: 0.45,
    range: 26,
    recoilPitch: 0.068,
    recoilYawSpread: 0.028,
    baseSpread: 0.082,
    aimSpread: 0.056,
    moveSpreadBonus: 0.02,
    aimFov: 46,
    adsDistanceFactor: 0.66,
    adsShoulderOffsetX: 0.86,
    adsHeightOffset: 0.12,
    adsSensitivityScale: 0.9,
    rarity: 'rare',
    color: '#46332c',
    accentColor: '#ff7d47',
    placeholderModelNote: 'Stylized low-poly placeholder shotgun mesh',
  },
  'sniper-rifle': {
    id: 'sniper-rifle',
    name: 'STRATOS-S9 SNIPER',
    shortName: 'STRATOS-S9',
    type: 'bolt',
    slot: 'primary',
    ammoType: 'heavy',
    sightType: 'telescopic',
    scopeZoomLevels: SNIPER_ZOOM_LEVELS,
    damage: 78,
    headshotMultiplier: 2.0,
    fireRate: 0.85,
    magSize: 5,
    reloadTime: 2.45,
    switchTime: 0.56,
    range: 155,
    recoilPitch: 0.072,
    recoilYawSpread: 0.008,
    baseSpread: 0.048,
    aimSpread: 0.0009,
    moveSpreadBonus: 0.04,
    aimFov: 26, // Base 2x optical zoom (4x=15, 6x=10, 8x=7.5)
    adsDistanceFactor: 0.0, // First-person optical eye view
    adsShoulderOffsetX: 0,
    adsHeightOffset: 0.18,
    adsSensitivityScale: 0.62,
    aimFirstPerson: true,
    color: '#34414f',
    accentColor: '#ffae3d',
    placeholderModelNote: 'Stylized low-poly placeholder sniper mesh',
  },
  pistol: {
    id: 'pistol',
    name: 'VEX-9 PISTOL',
    shortName: 'VEX-9',
    type: 'semi',
    slot: 'secondary',
    ammoType: 'light',
    sightType: 'iron',
    damage: 16,
    headshotMultiplier: 1.5,
    fireRate: 5.5,
    magSize: 15,
    reloadTime: 1.15,
    switchTime: 0.22, // Fast sidearm swap
    range: 55,
    recoilPitch: 0.018,
    recoilYawSpread: 0.009,
    baseSpread: 0.02,
    aimSpread: 0.005,
    moveSpreadBonus: 0.012,
    aimFov: 44,
    adsDistanceFactor: 0.62,
    adsShoulderOffsetX: 0.84,
    adsHeightOffset: 0.1,
    adsSensitivityScale: 0.85,
    color: '#3f4b56',
    accentColor: '#7af0b3',
    placeholderModelNote: 'Stylized low-poly placeholder sidearm mesh',
  },
  melee: {
    id: 'melee',
    name: 'ION BLADE',
    shortName: 'ION BLADE',
    type: 'melee',
    slot: 'melee',
    ammoType: 'none',
    sightType: 'none',
    damage: 38,
    headshotMultiplier: 1.25,
    fireRate: 2.3, // ~0.43s short cooldown
    magSize: 0,
    reloadTime: 0,
    switchTime: 0.2,
    range: 3.6,
    recoilPitch: 0,
    recoilYawSpread: 0,
    baseSpread: 0,
    aimSpread: 0,
    moveSpreadBonus: 0,
    aimFov: 52,
    adsDistanceFactor: 1.0,
    adsShoulderOffsetX: 0.52,
    adsHeightOffset: 0,
    adsSensitivityScale: 1.0,
    color: '#1e2c3d',
    accentColor: '#56e8ff',
    placeholderModelNote: 'Stylized low-poly placeholder energy blade mesh',
  },
};

export const WEAPON_LIST: WeaponDefinition[] = Object.values(WEAPON_CONFIGS);

export const AMMO_LABELS: Record<Exclude<AmmoType, 'none'>, string> = {
  light: 'LIGHT AMMO',
  medium: 'MEDIUM AMMO',
  heavy: 'HEAVY AMMO',
};
