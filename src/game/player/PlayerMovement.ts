import { CHARACTER_ANIMATION_PROFILES } from '../animations/CharacterAnimationConfig';
import type { InputSnapshot } from '../input/InputManager';
import type { CharacterId, MovementMode } from '../types';
import { resolvePlayerCollisions } from './PlayerCollision';
import {
  PHYSICS_CONSTANTS,
  stepVerticalPhysics,
  type PlayerSimulationState,
} from './PlayerPhysics';

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

const _colOut = { x: 0, z: 0, collided: false };

export interface MovementStepResult {
  speed: number;
  speedRatio: number;
  isBackward: boolean;
  strafeSign: number;
  movementMode: MovementMode;
}

/**
 * Pure state-based third-person player movement update.
 * Camera-relative WASD, smooth acceleration/deceleration, sprint, jump, coyote
 * time, crouch, sprint-only slide with friction, dodge dash, and solid collisions.
 */
export function stepPlayerMovement(
  state: PlayerSimulationState,
  input: InputSnapshot,
  characterId: CharacterId,
  dt: number
): MovementStepResult {
  const profile = CHARACTER_ANIMATION_PROFILES[characterId];
  const clampedDt = Math.min(dt, 0.05);

  // Cooldowns & recovery timers
  state.slideCooldown = Math.max(0, state.slideCooldown - clampedDt);
  state.dodgeCooldown = Math.max(0, state.dodgeCooldown - clampedDt);
  state.landTimer = Math.max(0, state.landTimer - clampedDt);
  state.isAiming = input.aimHeld;

  if (input.jumpPressed) {
    state.jumpBufferTimer = PHYSICS_CONSTANTS.jumpBufferTime;
  }

  // Camera-relative horizontal basis vectors
  const forwardX = -Math.sin(state.cameraYaw);
  const forwardZ = -Math.cos(state.cameraYaw);
  const rightX = Math.cos(state.cameraYaw);
  const rightZ = -Math.sin(state.cameraYaw);

  let wishX = forwardX * input.moveZ + rightX * input.moveX;
  let wishZ = forwardZ * input.moveZ + rightZ * input.moveX;
  const wishMag = Math.hypot(wishX, wishZ);
  if (wishMag > 0.001) {
    wishX /= wishMag;
    wishZ /= wishMag;
  }

  const hasInput = wishMag > 0.05;
  const horizSpeed = Math.hypot(state.vx, state.vz);
  const isSprintingNow =
    state.grounded &&
    input.sprint &&
    input.moveZ > 0 &&
    !state.crouching &&
    !state.isAiming &&
    horizSpeed > profile.walkSpeed * 0.85;

  // Trigger sprint-only SLIDE on crouch press while sprinting
  if (
    input.crouch &&
    state.grounded &&
    state.slideTimer <= 0 &&
    state.slideCooldown <= 0 &&
    state.dodgeTimer <= 0 &&
    isSprintingNow
  ) {
    state.slideTimer = profile.slideDuration;
    state.slideCooldown = 0.55;
    state.slideDirX = hasInput ? wishX : -Math.sin(state.yaw);
    state.slideDirZ = hasInput ? wishZ : -Math.cos(state.yaw);
    state.vx = state.slideDirX * profile.slideInitialSpeed;
    state.vz = state.slideDirZ * profile.slideInitialSpeed;
  }

  // Trigger DODGE evade dash
  if (
    input.dodgePressed &&
    state.dodgeTimer <= 0 &&
    state.dodgeCooldown <= 0 &&
    state.slideTimer <= 0
  ) {
    state.dodgeTimer = profile.dodgeDuration;
    state.dodgeCooldown = 0.85;
    state.dodgeDirX = hasInput ? wishX : forwardX;
    state.dodgeDirZ = hasInput ? wishZ : forwardZ;
    state.vx = state.dodgeDirX * profile.dodgeSpeed;
    state.vz = state.dodgeDirZ * profile.dodgeSpeed;
  }

  // Crouch state (holds low while sliding or pressing Ctrl/C)
  state.crouching = state.slideTimer > 0 || (input.crouch && state.grounded);

  // Horizontal velocity integration
  if (state.slideTimer > 0) {
    state.slideTimer = Math.max(0, state.slideTimer - clampedDt);
    const curSpd = Math.hypot(state.vx, state.vz);
    const nextSpd = Math.max(profile.crouchSpeed * 0.65, curSpd - profile.slideFriction * clampedDt);
    if (curSpd > 0.001) {
      state.vx = (state.vx / curSpd) * nextSpd;
      state.vz = (state.vz / curSpd) * nextSpd;
    }
    if (!state.grounded) {
      state.slideTimer = 0;
    }
  } else if (state.dodgeTimer > 0) {
    state.dodgeTimer = Math.max(0, state.dodgeTimer - clampedDt);
    state.vx = state.dodgeDirX * profile.dodgeSpeed * (0.68 + 0.32 * (state.dodgeTimer / profile.dodgeDuration));
    state.vz = state.dodgeDirZ * profile.dodgeSpeed * (0.68 + 0.32 * (state.dodgeTimer / profile.dodgeDuration));
  } else {
    let targetSpeed = 0;
    if (hasInput) {
      if (state.crouching) {
        targetSpeed = profile.crouchSpeed;
      } else if (state.isAiming || input.moveZ < 0) {
        targetSpeed = profile.walkSpeed;
      } else if (input.sprint && input.moveZ > 0) {
        targetSpeed = profile.sprintSpeed;
      } else if (Math.abs(input.moveX) > 0 && input.moveZ === 0) {
        targetSpeed = profile.runSpeed * 0.85;
      } else {
        targetSpeed = profile.runSpeed;
      }
    }

    const targetVx = wishX * targetSpeed;
    const targetVz = wishZ * targetSpeed;
    const rate = hasInput
      ? profile.accel * (state.grounded ? 1 : profile.airControl)
      : profile.decel * (state.grounded ? 1 : 0.25);

    const dvx = targetVx - state.vx;
    const dvz = targetVz - state.vz;
    const dLen = Math.hypot(dvx, dvz);
    const maxDelta = rate * clampedDt;
    if (dLen <= maxDelta || dLen < 0.0001) {
      state.vx = targetVx;
      state.vz = targetVz;
    } else {
      state.vx += (dvx / dLen) * maxDelta;
      state.vz += (dvz / dLen) * maxDelta;
    }
  }

  // Integrate X/Z & resolve building/rock/island boundary collisions
  const activeHeight = state.crouching
    ? PHYSICS_CONSTANTS.crouchingHeight
    : PHYSICS_CONSTANTS.standingHeight;

  const candidateX = state.x + state.vx * clampedDt;
  const candidateZ = state.z + state.vz * clampedDt;
  resolvePlayerCollisions(
    candidateX,
    state.y,
    candidateZ,
    PHYSICS_CONSTANTS.playerRadius,
    activeHeight,
    _colOut
  );
  state.x = _colOut.x;
  state.z = _colOut.z;

  // Vertical physics (gravity, coyote time, jump buffering, landing)
  stepVerticalPhysics(state, clampedDt, profile.jumpVelocity);

  // Character yaw orientation (Three.js character models face +Z -> atan2(dirX, dirZ))
  const prevYaw = state.yaw;
  let desiredYaw = state.yaw;

  if (state.isAiming) {
    desiredYaw = Math.atan2(forwardX, forwardZ);
  } else if (state.slideTimer > 0) {
    desiredYaw = Math.atan2(state.slideDirX, state.slideDirZ);
  } else if (state.dodgeTimer > 0) {
    desiredYaw = Math.atan2(state.dodgeDirX, state.dodgeDirZ);
  } else if (hasInput && input.moveZ >= 0) {
    desiredYaw = Math.atan2(wishX, wishZ);
  } else if (hasInput && input.moveZ < 0) {
    // Keep facing mostly forward while walking backward for crisp TPS feel
    desiredYaw = Math.atan2(forwardX, forwardZ);
  }

  const yawDiff = shortestAngleDiff(state.yaw, desiredYaw);
  const yawStep = Math.sign(yawDiff) * Math.min(Math.abs(yawDiff), profile.turnSpeed * clampedDt);
  state.yaw += yawStep;
  state.turnVelocity = (state.yaw - prevYaw) / Math.max(clampedDt, 0.001);

  // Classify state-based MovementMode
  const speed = Math.hypot(state.vx, state.vz);
  let movementMode: MovementMode = 'IDLE';

  if (state.dodgeTimer > 0) {
    movementMode = 'DODGE';
  } else if (state.slideTimer > 0) {
    movementMode = 'SLIDE';
  } else if (!state.grounded) {
    movementMode = state.vy > 0.8 ? 'JUMP' : 'FALL';
  } else if (state.landTimer > 0) {
    movementMode = 'LAND';
  } else if (state.crouching) {
    movementMode = speed > 0.45 ? 'CROUCH_WALK' : 'CROUCH';
  } else if (speed < 0.35) {
    movementMode = 'IDLE';
  } else if (input.moveZ < 0) {
    movementMode = 'BACKWARD';
  } else if (Math.abs(input.moveX) > 0 && input.moveZ === 0) {
    movementMode = 'STRAFE';
  } else if (speed > profile.runSpeed + 0.9) {
    movementMode = 'SPRINT';
  } else if (speed > profile.walkSpeed + 0.6) {
    movementMode = 'RUN';
  } else {
    movementMode = 'WALK';
  }

  state.movementMode = movementMode;

  return {
    speed,
    speedRatio: Math.min(1, speed / profile.sprintSpeed),
    isBackward: input.moveZ < 0,
    strafeSign: input.moveX,
    movementMode,
  };
}
