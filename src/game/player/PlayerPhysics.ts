import type { AnimationState, MovementMode, RegionId } from '../types';
import { getSupportGroundHeight } from './PlayerCollision';

export const PHYSICS_CONSTANTS = {
  gravity: -25.5,
  playerRadius: 0.48,
  standingHeight: 2.05,
  crouchingHeight: 1.25,
  maxFallSpeed: -36,
  coyoteTime: 0.12,
  jumpBufferTime: 0.12,
  landRecoveryMinVel: -5.5,
  maxStepSlope: 0.9,
} as const;

export interface PlayerSimulationState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  turnVelocity: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  landTimer: number;
  slideTimer: number;
  slideCooldown: number;
  slideDirX: number;
  slideDirZ: number;
  dodgeTimer: number;
  dodgeCooldown: number;
  dodgeDirX: number;
  dodgeDirZ: number;
  crouching: boolean;
  isAiming: boolean;
  movementMode: MovementMode;
  animationState: AnimationState;
  cameraYaw: number;
  cameraPitch: number;
  cameraDistance: number;
  justLanded: boolean;
  justJumped: boolean;
  landImpactSpeed: number;
}

export const REGION_SPAWN_POINTS: Record<RegionId, [number, number]> = {
  'green-valley': [0, 26],
  'desert-town': [-41, 12],
  'dark-forest': [-26, -21],
  'military-base': [36, -19],
  'lake-side': [18.5, 29],
};

export function createInitialPlayerState(regionId: RegionId = 'green-valley'): PlayerSimulationState {
  const [sx, sz] = REGION_SPAWN_POINTS[regionId];
  const sy = getSupportGroundHeight(sx, sz);

  return {
    x: sx,
    y: sy,
    z: sz,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI, // Facing inward toward the island/north
    turnVelocity: 0,
    grounded: true,
    coyoteTimer: PHYSICS_CONSTANTS.coyoteTime,
    jumpBufferTimer: 0,
    landTimer: 0,
    slideTimer: 0,
    slideCooldown: 0,
    slideDirX: 0,
    slideDirZ: -1,
    dodgeTimer: 0,
    dodgeCooldown: 0,
    dodgeDirX: 0,
    dodgeDirZ: -1,
    crouching: false,
    isAiming: false,
    movementMode: 'IDLE',
    animationState: 'IDLE',
    cameraYaw: 0,
    cameraPitch: 0.24,
    cameraDistance: 6.2,
    justLanded: false,
    justJumped: false,
    landImpactSpeed: 0,
  };
}

/**
 * Integrates vertical gravity, jump buffering/coyote time, ground snapping, and landing detection.
 */
export function stepVerticalPhysics(
  state: PlayerSimulationState,
  dt: number,
  jumpVelocity: number
): void {
  state.justLanded = false;
  state.justJumped = false;

  if (state.grounded) {
    state.coyoteTimer = PHYSICS_CONSTANTS.coyoteTime;
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  // Trigger buffered jump when grounded or within coyote window
  if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0 && state.slideTimer <= 0.15) {
    state.vy = jumpVelocity;
    state.grounded = false;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    state.slideTimer = 0;
    state.justJumped = true;
  } else {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }

  // Gravity
  state.vy = Math.max(
    PHYSICS_CONSTANTS.maxFallSpeed,
    state.vy + PHYSICS_CONSTANTS.gravity * dt
  );

  const prevY = state.y;
  state.y += state.vy * dt;

  const groundY = getSupportGroundHeight(state.x, state.z);

  if (state.y <= groundY) {
    const impact = state.vy;
    state.y = groundY;
    state.vy = 0;

    if (!state.grounded && impact < PHYSICS_CONSTANTS.landRecoveryMinVel * 0.5) {
      state.justLanded = true;
      state.landImpactSpeed = Math.abs(impact);
      state.landTimer = Math.min(0.32, Math.max(0.14, Math.abs(impact) * 0.018));
    }
    state.grounded = true;
  } else if (state.grounded && prevY - groundY < 0.72 && state.vy <= 0 && !state.justJumped) {
    // Stick firmly while descending gentle slopes & stairs
    state.y = groundY;
    state.vy = 0;
  } else {
    state.grounded = false;
  }
}
