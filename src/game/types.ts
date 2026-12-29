export type AppScreen =
  | 'home'
  | 'characters'
  | 'environment'
  | 'play'
  | 'lobby'
  | 'multiplayer-play'
  | 'portal'
  | 'levels'
  | 'campaign-play'
  | 'maps';

export type CharacterId = 'nova' | 'shadow' | 'blaze' | 'titan' | 'ghost';

export type RegionId =
  | 'green-valley'
  | 'desert-town'
  | 'dark-forest'
  | 'military-base'
  | 'lake-side';

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

export type TouchHandedness = 'right' | 'left';
export type MobileAdsMode = 'hold' | 'toggle';
export type SightType = 'none' | 'iron' | 'red-dot' | 'telescopic';
export type SniperZoomLevel = 2 | 4 | 6 | 8;

export type BindableAction =
  | 'moveForward'
  | 'moveBackward'
  | 'moveLeft'
  | 'moveRight'
  | 'sprint'
  | 'jump'
  | 'crouch'
  | 'dodge'
  | 'reload'
  | 'dropWeapon'
  | 'useHeal'
  | 'interact'
  | 'inventory'
  | 'pause';

export type MovementMode =
  | 'IDLE'
  | 'WALK'
  | 'RUN'
  | 'SPRINT'
  | 'BACKWARD'
  | 'STRAFE'
  | 'JUMP'
  | 'FALL'
  | 'LAND'
  | 'CROUCH'
  | 'CROUCH_WALK'
  | 'SLIDE'
  | 'DODGE';

export type AnimationState =
  | 'IDLE'
  | 'WALK'
  | 'RUN'
  | 'SPRINT'
  | 'JUMP'
  | 'FALL'
  | 'LAND'
  | 'CROUCH'
  | 'CROUCH_WALK'
  | 'SLIDE'
  | 'DODGE'
  | 'AIM'
  | 'SHOOT'
  | 'RELOAD'
  | 'WEAPON_SWITCH'
  | 'MELEE_ATTACK'
  | 'HIT'
  | 'KNOCKDOWN'
  | 'VICTORY'
  | 'GREET'
  | 'DANCE';

export type WeaponId =
  | 'assault-rifle'
  | 'smg'
  | 'shotgun'
  | 'sniper-rifle'
  | 'pistol'
  | 'melee';
export type WeaponSlotKey = 'primary' | 'secondary' | 'melee';
export type WeaponType = 'auto' | 'semi' | 'bolt' | 'spread' | 'melee';
export type AmmoType = 'none' | 'light' | 'medium' | 'heavy';
export type ConsumableType = 'medkit' | 'bandage' | 'armorPlate';

export interface Vec3Tuple {
  0: number;
  1: number;
  2: number;
}

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  gender: 'female' | 'male';
  role: string;
  weaponSpecialty: string;
  startingWeaponId: WeaponId;
  tagline: string;
  description: string;
  accentColor: string;
  secondaryColor: string;
  glowColor: string;
  glbPath: string;
  stats: {
    stealth: number;
    power: number;
    speed: number;
    armor: number;
  };
  traits: string[];
}

export interface RegionDefinition {
  id: RegionId;
  name: string;
  shortTag: string;
  description: string;
  accentColor: string;
  center: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  radius: number;
}

export interface ColliderBox {
  id: string;
  regionId: RegionId;
  shape: 'box' | 'cylinder';
  position: [number, number, number];
  size: [number, number, number];
  label: string;
}

export interface GameSettings {
  quality: QualityLevel;
  showShadows: boolean;
  showClouds: boolean;
  showColliders: boolean;
  showRegionLabels: boolean;
  autoRotatePreview: boolean;
  cameraDamping: boolean;
  mouseSensitivity: number;
  cameraDistance: number;
  cameraHeight: number;
  invertY: boolean;
  soundEnabled: boolean;
  muted: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  batterySaver: boolean;
  touchHandedness: TouchHandedness;
  joystickSensitivity: number;
  touchCameraSensitivity: number;
  touchJoystickScale: number;
  touchButtonScale: number;
  touchButtonOpacity: number;
  adsSensitivity: number;
  mobileAdsMode: MobileAdsMode;
  keyBindings: Partial<Record<BindableAction, string>>;
}

export interface PlayerHudSnapshot {
  movementMode: MovementMode;
  animationState: AnimationState;
  speed: number;
  grounded: boolean;
  isAiming: boolean;
  pointerLocked: boolean;
  currentRegionName: string;
  currentRegionAccent: string;
  headingDeg: number;
}

export interface CombatSlotSnapshot {
  weaponId: WeaponId | null;
  name: string;
  magAmmo: number;
  magSize: number;
  ammoType: AmmoType;
  reserveAmmo: number;
  isMelee: boolean;
}

export interface CombatHudSnapshot {
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  lifeState: 'ALIVE' | 'KNOCKDOWN' | 'DEAD';
  activeSlot: WeaponSlotKey;
  slots: Record<WeaponSlotKey, CombatSlotSnapshot>;
  ammoReserves: Record<Exclude<AmmoType, 'none'>, number>;
  consumables: Record<ConsumableType, number>;
  isReloading: boolean;
  reloadProgress: number;
  isSwitching: boolean;
  isHealing: boolean;
  healingType: ConsumableType | null;
  healingProgress: number;
  hitMarkerActive: boolean;
  hitMarkerCritical: boolean;
  hitMarkerKill: boolean;
  damageFlash: number;
  nearbyPickupLabel: string | null;
  aimFovOverride: number | null;
  targetsDestroyed: number;
}

export interface NotificationItem {
  id: number;
  text: string;
  tone: 'info' | 'pickup' | 'combat' | 'heal' | 'warning';
}

export interface DamageIndicatorItem {
  id: number;
  amount: number;
  hits: number;
  armored: boolean;
  critical: boolean;
  side: 'left' | 'right';
  createdAt: number;
  expiresAt: number;
}

export interface DamageArcItem {
  bucket: number; // 0..7 compass sector (45 deg steps around camera forward = 0)
  angleDeg: number; // 0 = ahead/top, 90 = right, 180 = behind/bottom, -90 = left
  intensity: number; // 0..1
  expiresAt: number;
}
