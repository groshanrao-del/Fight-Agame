import {
  SERVER_MAP_DEFS,
  getMapSupportGroundHeightServer,
  type ServerMapId,
} from '../data/mapData';
import { SERVER_CHARACTER_SPEEDS, type ServerCharacterId } from '../data/weaponData';
import type { PlayerState } from '../schemas/BattleRoyaleState';

export interface PlayerInputPayload {
  moveX: number;
  moveZ: number;
  cameraYaw: number;
  pitch: number;
  sprint: boolean;
  crouch: boolean;
  jump: boolean;
  isAiming: boolean;
  movementMode?: string;
  animState?: string;
  seq?: number;
}

export interface RuntimePlayerPhysics {
  vx: number;
  vy: number;
  vz: number;
  coyoteTimer: number;
  slideTimer: number;
  slideCooldown: number;
  slideDirX: number;
  slideDirZ: number;
  dodgeTimer: number;
  dodgeCooldown: number;
  dodgeDirX: number;
  dodgeDirZ: number;
  fireCooldown: number;
  reloadTimer: number;
  reloadWeaponId: string;
  healTimer: number;
  healItem: '' | 'medkit' | 'bandage' | 'armorPlate';
  switchCooldown: number;
  lastInputTime: number;
  msgCountWindowStart: number;
  msgCountInWindow: number;
}

export function createRuntimePhysics(): RuntimePlayerPhysics {
  return {
    vx: 0,
    vy: 0,
    vz: 0,
    coyoteTimer: 0.12,
    slideTimer: 0,
    slideCooldown: 0,
    slideDirX: 0,
    slideDirZ: -1,
    dodgeTimer: 0,
    dodgeCooldown: 0,
    dodgeDirX: 0,
    dodgeDirZ: -1,
    fireCooldown: 0,
    reloadTimer: 0,
    reloadWeaponId: '',
    healTimer: 0,
    healItem: '',
    switchCooldown: 0,
    lastInputTime: Date.now(),
    msgCountWindowStart: Date.now(),
    msgCountInWindow: 0,
  };
}

export function resolveHorizontalCollisions(
  x: number,
  y: number,
  z: number,
  radius = 0.48,
  height = 2.05,
  mapId: ServerMapId = 'green-valley'
): { x: number; z: number } {
  let px = x;
  let pz = z;
  const mapDef = SERVER_MAP_DEFS[mapId] ?? SERVER_MAP_DEFS['green-valley'];
  const colliders = mapDef.colliders;

  for (let i = 0; i < colliders.length; i++) {
    const col = colliders[i];
    const [cx, cy, cz] = col.position;
    const [sx, sy, sz] = col.size;
    if (y + height <= cy - sy * 0.5 || y >= cy + sy * 0.5) continue;

    if (col.shape === 'cylinder') {
      const dx = px - cx;
      const dz = pz - cz;
      const distSq = dx * dx + dz * dz;
      const minDist = sx + radius;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          px += (dx / dist) * (minDist - dist);
          pz += (dz / dist) * (minDist - dist);
        } else {
          px += minDist;
        }
      }
    } else {
      const hx = sx * 0.5;
      const hz = sz * 0.5;
      const closestX = Math.max(cx - hx, Math.min(px, cx + hx));
      const closestZ = Math.max(cz - hz, Math.min(pz, cz + hz));
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          px += (dx / dist) * (radius - dist);
          pz += (dz / dist) * (radius - dist);
        } else {
          const penL = px - (cx - hx);
          const penR = cx + hx - px;
          const penB = pz - (cz - hz);
          const penF = cz + hz - pz;
          const m = Math.min(penL, penR, penB, penF);
          if (m === penL) px = cx - hx - radius;
          else if (m === penR) px = cx + hx + radius;
          else if (m === penB) pz = cz - hz - radius;
          else pz = cz + hz + radius;
        }
      }
    }
  }

  const distFromCenter = Math.hypot(px, pz);
  const maxR = mapDef.boundaryRadius - 6.5;
  if (distFromCenter > maxR) {
    const s = maxR / distFromCenter;
    px *= s;
    pz *= s;
  }

  return { x: px, z: pz };
}

/**
 * Authoritatively advances one player's physics step from validated input intents.
 * Rejects arbitrary client position claims — clients send ONLY directional inputs.
 */
export function stepPlayerServerPhysics(
  player: PlayerState,
  rt: RuntimePlayerPhysics,
  input: PlayerInputPayload,
  dt: number,
  mapId: ServerMapId = 'green-valley'
): void {
  if (!player.alive) {
    rt.vx = 0;
    rt.vz = 0;
    return;
  }

  const charKey = (player.characterId in SERVER_CHARACTER_SPEEDS
    ? player.characterId
    : 'shadow') as ServerCharacterId;
  const spec = SERVER_CHARACTER_SPEEDS[charKey];

  rt.slideCooldown = Math.max(0, rt.slideCooldown - dt);
  rt.dodgeCooldown = Math.max(0, rt.dodgeCooldown - dt);

  const mx = Math.max(-1, Math.min(1, Number.isFinite(input.moveX) ? input.moveX : 0));
  const mz = Math.max(-1, Math.min(1, Number.isFinite(input.moveZ) ? input.moveZ : 0));
  const camYaw = Number.isFinite(input.cameraYaw) ? input.cameraYaw : 0;
  player.pitch = Math.max(-1.2, Math.min(1.2, Number.isFinite(input.pitch) ? input.pitch : 0));
  player.isAiming = Boolean(input.isAiming);

  const forwardX = -Math.sin(camYaw);
  const forwardZ = -Math.cos(camYaw);
  const rightX = Math.cos(camYaw);
  const rightZ = -Math.sin(camYaw);

  let wishX = forwardX * mz + rightX * mx;
  let wishZ = forwardZ * mz + rightZ * mx;
  const mag = Math.hypot(wishX, wishZ);
  if (mag > 0.001) {
    wishX /= mag;
    wishZ /= mag;
  }

  const hasInput = mag > 0.05;
  const curHoriz = Math.hypot(rt.vx, rt.vz);

  // Sprint-only slide trigger
  if (
    input.crouch &&
    player.grounded &&
    input.sprint &&
    mz > 0 &&
    curHoriz > spec.walk * 0.8 &&
    rt.slideTimer <= 0 &&
    rt.slideCooldown <= 0
  ) {
    rt.slideTimer = 0.72;
    rt.slideCooldown = 0.55;
    rt.slideDirX = hasInput ? wishX : forwardX;
    rt.slideDirZ = hasInput ? wishZ : forwardZ;
    rt.vx = rt.slideDirX * (spec.sprint * 1.24);
    rt.vz = rt.slideDirZ * (spec.sprint * 1.24);
  }

  player.crouching = rt.slideTimer > 0 || (Boolean(input.crouch) && player.grounded);

  if (rt.slideTimer > 0) {
    rt.slideTimer = Math.max(0, rt.slideTimer - dt);
    const spd = Math.hypot(rt.vx, rt.vz);
    const nextSpd = Math.max(spec.walk * 0.55, spd - 9.8 * dt);
    if (spd > 0.001) {
      rt.vx = (rt.vx / spd) * nextSpd;
      rt.vz = (rt.vz / spd) * nextSpd;
    }
  } else if (rt.dodgeTimer > 0) {
    rt.dodgeTimer = Math.max(0, rt.dodgeTimer - dt);
    const spd = spec.sprint * 1.32;
    rt.vx = rt.dodgeDirX * spd;
    rt.vz = rt.dodgeDirZ * spd;
  } else {
    let targetSpeed = 0;
    if (hasInput) {
      if (player.crouching) targetSpeed = spec.walk * 0.8;
      else if (player.isAiming || mz < 0) targetSpeed = spec.walk;
      else if (input.sprint && mz > 0) targetSpeed = spec.sprint;
      else targetSpeed = spec.run;
    }
    const tx = wishX * targetSpeed;
    const tz = wishZ * targetSpeed;
    const rate = hasInput ? 30 : 26;
    const dvx = tx - rt.vx;
    const dvz = tz - rt.vz;
    const dLen = Math.hypot(dvx, dvz);
    const step = rate * dt;
    if (dLen <= step || dLen < 0.0001) {
      rt.vx = tx;
      rt.vz = tz;
    } else {
      rt.vx += (dvx / dLen) * step;
      rt.vz += (dvz / dLen) * step;
    }
  }

  // Clamp max absolute horizontal speed anti-cheat guard
  const maxAllowed = spec.sprint * 1.4;
  const spdNow = Math.hypot(rt.vx, rt.vz);
  if (spdNow > maxAllowed) {
    rt.vx = (rt.vx / spdNow) * maxAllowed;
    rt.vz = (rt.vz / spdNow) * maxAllowed;
  }

  const resolved = resolveHorizontalCollisions(
    player.x + rt.vx * dt,
    player.y,
    player.z + rt.vz * dt,
    0.48,
    player.crouching ? 1.25 : 2.05,
    mapId
  );
  player.x = resolved.x;
  player.z = resolved.z;

  // Vertical physics (gravity, coyote time, ground clamp)
  if (player.grounded) rt.coyoteTimer = 0.12;
  else rt.coyoteTimer = Math.max(0, rt.coyoteTimer - dt);

  if (input.jump && rt.coyoteTimer > 0 && rt.slideTimer <= 0.15) {
    rt.vy = spec.jump;
    player.grounded = false;
    rt.coyoteTimer = 0;
    rt.slideTimer = 0;
  }

  rt.vy = Math.max(-36, rt.vy - 25.5 * dt);
  player.y += rt.vy * dt;

  const groundY = getMapSupportGroundHeightServer(mapId, player.x, player.z);
  if (player.y <= groundY) {
    player.y = groundY;
    rt.vy = 0;
    player.grounded = true;
  } else {
    player.grounded = false;
  }

  // Authoritative facing yaw
  if (player.isAiming || mz < 0) {
    player.yaw = Math.atan2(forwardX, forwardZ);
  } else if (hasInput) {
    player.yaw = Math.atan2(wishX, wishZ);
  }

  // Derive synced movementMode cleanly
  const speed = Math.hypot(rt.vx, rt.vz);
  if (rt.dodgeTimer > 0) player.movementMode = 'DODGE';
  else if (rt.slideTimer > 0) player.movementMode = 'SLIDE';
  else if (!player.grounded) player.movementMode = rt.vy > 0.8 ? 'JUMP' : 'FALL';
  else if (player.crouching) player.movementMode = speed > 0.45 ? 'CROUCH_WALK' : 'CROUCH';
  else if (speed < 0.35) player.movementMode = 'IDLE';
  else if (mz < 0) player.movementMode = 'BACKWARD';
  else if (input.sprint && speed > spec.run + 0.6) player.movementMode = 'SPRINT';
  else if (speed > spec.walk + 0.5) player.movementMode = 'RUN';
  else player.movementMode = 'WALK';
}
