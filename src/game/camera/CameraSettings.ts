/**
 * Tunable constraints and defaults for the third-person camera rig.
 */
export const CAMERA_CONFIG = {
  minDistance: 3.4,
  maxDistance: 12.5,
  defaultDistance: 6.2,

  minHeight: 1.4,
  maxHeight: 3.6,
  defaultHeight: 2.35,

  minSensitivity: 0.3,
  maxSensitivity: 2.4,
  defaultSensitivity: 1.0,

  minPitch: -0.35, // Looking slightly upward from behind feet
  maxPitch: 1.15, // High angled view looking down
  defaultPitch: 0.24,

  shoulderOffsetX: 0.52,
  aimDistanceFactor: 0.58,
  aimShoulderOffsetX: 0.88,
  aimHeightOffset: 0.12,
  crouchHeightDrop: 0.55,
  slideHeightDrop: 0.78,

  baseFov: 52,
  sprintFov: 60,
  slideFov: 64,
  aimFov: 41,

  terrainClearance: 0.85,
  colliderPadding: 0.55,
  followLerpRate: 14,
  zoomStep: 0.0045,
  yawRateBase: 0.0034,
  pitchRateBase: 0.0028,
} as const;
