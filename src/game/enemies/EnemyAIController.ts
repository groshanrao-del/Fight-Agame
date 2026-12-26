import {
  getActiveMapColliders,
  getSupportGroundHeight,
  resolvePlayerCollisions,
} from '../player/PlayerCollision';
import {
  ENEMY_ARCHETYPES,
  type EnemyAIState,
  type EnemyArchetypeConfig,
  type EnemySpawnSpec,
  type SharedPlayerPose,
} from './EnemyTypes';

const _colOut = { x: 0, z: 0, collided: false };

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

/** Fast 2D segment-vs-AABB LOS check against buildings & walls so enemies cannot see through houses. */
export function hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return true;
  const invX = Math.abs(dx) > 1e-5 ? 1 / dx : 1e9;
  const invZ = Math.abs(dz) > 1e-5 ? 1 / dz : 1e9;

  const colliders = getActiveMapColliders();
  for (let i = 0; i < colliders.length; i++) {
    const col = colliders[i];
    // Low barricades (< 1.7m) don't fully block standing eye line-of-sight
    if (col.size[1] < 1.7) continue;
    const [cx, , cz] = col.position;
    const hx = col.shape === 'cylinder' ? col.size[0] : col.size[0] * 0.5;
    const hz = col.shape === 'cylinder' ? col.size[0] : col.size[2] * 0.5;

    let t1 = (cx - hx - ax) * invX;
    let t2 = (cx + hx - ax) * invX;
    if (t1 > t2) [t1, t2] = [t2, t1];
    let t3 = (cz - hz - az) * invZ;
    let t4 = (cz + hz - az) * invZ;
    if (t3 > t4) [t3, t4] = [t4, t3];

    const tmin = Math.max(0.05, t1, t3);
    const tmax = Math.min(0.95, t2, t4);
    if (tmin <= tmax) return false;
  }
  return true;
}

/** Finds nearest solid cover point on the far side of a building/barricade away from player. */
function findCoverPoint(ex: number, ez: number, px: number, pz: number): [number, number] | null {
  let bestScore = Infinity;
  let bestX = ex;
  let bestZ = ez;
  let found = false;

  const colliders = getActiveMapColliders();
  for (let i = 0; i < colliders.length; i++) {
    const col = colliders[i];
    const [cx, , cz] = col.position;
    const distToEnemy = Math.hypot(cx - ex, cz - ez);
    if (distToEnemy > 18) continue;

    // Direction away from player through collider center
    const awayX = cx - px;
    const awayZ = cz - pz;
    const awayLen = Math.hypot(awayX, awayZ);
    if (awayLen < 1.5) continue;

    const halfExt = Math.max(col.size[0], col.size[2]) * 0.5 + 1.3;
    const coverX = cx + (awayX / awayLen) * halfExt;
    const coverZ = cz + (awayZ / awayLen) * halfExt;
    const score = Math.hypot(coverX - ex, coverZ - ez);
    if (score < bestScore && score > 0.8) {
      bestScore = score;
      bestX = coverX;
      bestZ = coverZ;
      found = true;
    }
  }
  return found ? [bestX, bestZ] : null;
}

export interface EnemyShotAction {
  origin: [number, number, number];
  end: [number, number, number];
  hitPlayer: boolean;
  damage: number;
  isMelee: boolean;
}

/**
 * Reusable pure-TypeScript Enemy AI controller implementing all 8 states:
 * IDLE -> PATROL -> DETECT -> CHASE -> ATTACK -> TAKE_COVER -> SEARCH -> DEAD
 */
export class EnemyAIController {
  public readonly id: string;
  public readonly cfg: EnemyArchetypeConfig;
  public readonly spec: EnemySpawnSpec;
  public readonly maxHp: number;
  public hp: number;

  public x: number;
  public y: number;
  public z: number;
  public yaw = 0;

  public state: EnemyAIState = 'PATROL';
  public stateTime = 0;
  public hitFlashTimer = 0;
  public deathTimer = 0;
  public speed = 0;
  public walkPhase = Math.random() * Math.PI * 2;
  public recoilPulse = 0;
  public muzzlePulse = 0;

  private waypointIdx = 0;
  private waitTimer = 0;
  private lastKnownX = 0;
  private lastKnownZ = 0;
  private coverX = 0;
  private coverZ = 0;
  private fireCooldown = 0.6;
  private magAmmo: number;
  private reloadTimer = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 2.0;
  private dodgeDirX = 0;
  private dodgeDirZ = 0;
  private recentlyHit = false;
  private aggression: number;
  private damageScale: number;
  private speedScale: number;
  private strafeSign = Math.random() < 0.5 ? 1 : -1;

  constructor(spec: EnemySpawnSpec) {
    this.id = spec.id;
    this.spec = spec;
    this.cfg = ENEMY_ARCHETYPES[spec.archetype];
    this.maxHp = Math.round(this.cfg.maxHp * (spec.hpMultiplier ?? 1));
    this.hp = this.maxHp;
    this.damageScale = spec.damageMultiplier ?? 1;
    this.speedScale = spec.speedMultiplier ?? 1;
    this.aggression = spec.aggression ?? 1;
    this.magAmmo = this.cfg.magSize;

    const [sx, sz] = spec.waypoints[0] ?? [0, 20];
    this.x = sx;
    this.z = sz;
    this.y = getSupportGroundHeight(sx, sz);
    this.lastKnownX = sx;
    this.lastKnownZ = sz;
  }

  public isAlive(): boolean {
    return this.state !== 'DEAD';
  }

  public applyDamage(amount: number, attackerX: number, attackerZ: number): boolean {
    if (this.state === 'DEAD') return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.16;
    this.recentlyHit = true;
    this.lastKnownX = attackerX;
    this.lastKnownZ = attackerZ;

    if (this.hp <= 0) {
      this.setState('DEAD');
      this.deathTimer = 0;
      return true;
    }

    // Snap into alert/combat when shot while patrolling
    if (this.state === 'IDLE' || this.state === 'PATROL' || this.state === 'SEARCH') {
      this.setState('DETECT');
    } else if (
      this.dodgeCooldown <= 0 &&
      Math.random() < this.cfg.dodgeChance * 0.9 &&
      this.state !== 'TAKE_COVER'
    ) {
      this.startDodge(attackerX, attackerZ);
    } else if (
      this.hp / this.maxHp < this.cfg.coverHpThreshold &&
      Math.random() < 0.45 &&
      this.state !== 'TAKE_COVER'
    ) {
      const cover = findCoverPoint(this.x, this.z, attackerX, attackerZ);
      if (cover) {
        this.coverX = cover[0];
        this.coverZ = cover[1];
        this.setState('TAKE_COVER');
      }
    }
    return false;
  }

  private setState(next: EnemyAIState): void {
    if (this.state !== next) {
      this.state = next;
      this.stateTime = 0;
    }
  }

  private startDodge(px: number, pz: number): void {
    const toPx = px - this.x;
    const toPz = pz - this.z;
    const len = Math.max(0.1, Math.hypot(toPx, toPz));
    this.strafeSign = Math.random() < 0.5 ? -1 : 1;
    // Perpendicular evade burst
    this.dodgeDirX = (-toPz / len) * this.strafeSign;
    this.dodgeDirZ = (toPx / len) * this.strafeSign;
    this.dodgeTimer = 0.42;
    this.dodgeCooldown = 2.6 + Math.random() * 1.4;
  }

  public update(
    dt: number,
    player: SharedPlayerPose,
    siblings: EnemyAIController[]
  ): EnemyShotAction | null {
    this.stateTime += dt;
    this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.recoilPulse = Math.max(0, this.recoilPulse - dt * 6);
    this.muzzlePulse = Math.max(0, this.muzzlePulse - dt * 16);
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);

    if (this.state === 'DEAD') {
      this.deathTimer += dt;
      this.speed = 0;
      return null;
    }

    // Handle reload timer
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.magAmmo = this.cfg.magSize;
      }
    }

    const dxP = player.x - this.x;
    const dzP = player.z - this.z;
    const distP = Math.hypot(dxP, dzP);
    const dirPx = distP > 0.001 ? dxP / distP : 0;
    const dirPz = distP > 0.001 ? dzP / distP : 1;

    // Vision detection: cone check + close proximity + building LOS
    const lookX = Math.sin(this.yaw);
    const lookZ = Math.cos(this.yaw);
    const facingDot = lookX * dirPx + lookZ * dirPz;
    const effectiveDetect = this.cfg.detectRange * (player.crouching ? 0.78 : 1.0) * Math.min(1.2, this.aggression);
    const inVision =
      player.alive &&
      distP <= effectiveDetect &&
      (facingDot >= this.cfg.fovDot || distP <= 9.5 || this.recentlyHit) &&
      hasLineOfSight(this.x, this.z, player.x, player.z);

    if (inVision) {
      this.lastKnownX = player.x;
      this.lastKnownZ = player.z;
      this.recentlyHit = false;
    }

    let moveX = 0;
    let moveZ = 0;
    let targetSpeed = 0;
    let lookTargetX = this.x + lookX * 4;
    let lookTargetZ = this.z + lookZ * 4;
    let shot: EnemyShotAction | null = null;

    switch (this.state) {
      case 'IDLE': {
        this.waitTimer -= dt;
        if (inVision) this.setState('DETECT');
        else if (this.waitTimer <= 0) this.setState('PATROL');
        break;
      }

      case 'PATROL': {
        if (inVision) {
          this.setState('DETECT');
          break;
        }
        const wp = this.spec.waypoints[this.waypointIdx % this.spec.waypoints.length];
        if (wp) {
          const d = Math.hypot(wp[0] - this.x, wp[1] - this.z);
          if (d < 1.3) {
            this.waypointIdx = (this.waypointIdx + 1) % this.spec.waypoints.length;
            this.waitTimer = 1.0 + Math.random() * 1.4;
            this.setState('IDLE');
          } else {
            moveX = (wp[0] - this.x) / d;
            moveZ = (wp[1] - this.z) / d;
            targetSpeed = this.cfg.patrolSpeed * this.speedScale;
            lookTargetX = wp[0];
            lookTargetZ = wp[1];
          }
        }
        break;
      }

      case 'DETECT': {
        lookTargetX = this.lastKnownX;
        lookTargetZ = this.lastKnownZ;
        if (!player.alive) {
          this.setState('PATROL');
        } else if (this.stateTime >= Math.max(0.22, 0.52 / this.aggression)) {
          this.setState(distP <= this.cfg.attackRange ? 'ATTACK' : 'CHASE');
        }
        break;
      }

      case 'CHASE': {
        if (!player.alive) {
          this.setState('PATROL');
          break;
        }
        if (inVision && distP <= this.cfg.attackRange) {
          this.setState('ATTACK');
          break;
        }
        const tx = inVision ? player.x : this.lastKnownX;
        const tz = inVision ? player.z : this.lastKnownZ;
        const d = Math.hypot(tx - this.x, tz - this.z);
        if (d > 1.2) {
          moveX = (tx - this.x) / d;
          moveZ = (tz - this.z) / d;
          targetSpeed = this.cfg.chaseSpeed * this.speedScale;
          lookTargetX = tx;
          lookTargetZ = tz;
        } else if (!inVision) {
          this.setState('SEARCH');
        }
        if (!inVision && this.stateTime > 5.0) {
          this.setState('SEARCH');
        }
        break;
      }

      case 'ATTACK': {
        if (!player.alive) {
          this.setState('PATROL');
          break;
        }
        if (!inVision) {
          this.setState('SEARCH');
          break;
        }
        lookTargetX = player.x;
        lookTargetZ = player.z;

        // Reload or seek cover if empty
        if (this.magAmmo <= 0 && this.reloadTimer <= 0) {
          this.reloadTimer = this.cfg.reloadTime;
          const cover = findCoverPoint(this.x, this.z, player.x, player.z);
          if (cover) {
            this.coverX = cover[0];
            this.coverZ = cover[1];
            this.setState('TAKE_COVER');
            break;
          }
        }

        // Maintain preferred engagement range with strafing/dodging
        if (this.dodgeTimer > 0) {
          this.dodgeTimer -= dt;
          moveX = this.dodgeDirX;
          moveZ = this.dodgeDirZ;
          targetSpeed = this.cfg.chaseSpeed * 1.15 * this.speedScale;
        } else if (distP > this.cfg.attackRange * 0.96) {
          this.setState('CHASE');
          break;
        } else if (distP > this.cfg.preferredRange + 2.5) {
          moveX = dirPx * 0.72 - dirPz * this.strafeSign * 0.45;
          moveZ = dirPz * 0.72 + dirPx * this.strafeSign * 0.45;
          targetSpeed = this.cfg.chaseSpeed * 0.78 * this.speedScale;
        } else if (distP < Math.max(3.2, this.cfg.preferredRange * 0.45) && this.cfg.id === 'sniper') {
          moveX = -dirPx;
          moveZ = -dirPz;
          targetSpeed = this.cfg.patrolSpeed * 1.15;
        } else {
          // Light tactical strafe
          if (Math.random() < dt * 0.7) this.strafeSign *= -1;
          moveX = -dirPz * this.strafeSign;
          moveZ = dirPx * this.strafeSign;
          targetSpeed = this.cfg.patrolSpeed * 0.82 * this.speedScale;
        }

        // Periodic dodge impulse
        if (this.dodgeCooldown <= 0 && Math.random() < this.cfg.dodgeChance * dt * 0.45) {
          this.startDodge(player.x, player.z);
        }

        // Melee close-quarters strike OR ranged weapon fire
        if (this.fireCooldown <= 0 && this.reloadTimer <= 0) {
          if (distP <= this.cfg.meleeRange) {
            this.fireCooldown = 1.05 / this.aggression;
            this.recoilPulse = 1.0;
            shot = {
              origin: [this.x, this.y + 1.35, this.z],
              end: [player.x, player.y + 1.25, player.z],
              hitPlayer: true,
              damage: Math.round(this.cfg.meleeDamage * this.damageScale),
              isMelee: true,
            };
          } else if (this.magAmmo > 0) {
            this.magAmmo -= 1;
            this.fireCooldown = (this.cfg.fireCooldown / this.aggression) * (0.85 + Math.random() * 0.35);
            this.recoilPulse = 1.0;
            this.muzzlePulse = 1.0;

            const scatter = this.cfg.accuracySpread * (player.crouching ? 1.25 : 1.0);
            const aimYaw = Math.atan2(dxP, dzP) + (Math.random() - 0.5) * 2 * scatter;
            const aimPitch = (Math.random() - 0.5) * scatter * 0.5;
            const shotLen = Math.min(distP + 2.5, this.cfg.attackRange + 4);
            const endX = this.x + Math.sin(aimYaw) * shotLen;
            const endY = this.y + 1.45 + Math.sin(aimPitch) * shotLen * 0.45;
            const endZ = this.z + Math.cos(aimYaw) * shotLen;

            // Generous ray-to-player hit approximation based on angular scatter
            const err = Math.abs(shortestAngleDiff(Math.atan2(dxP, dzP), aimYaw)) * distP;
            const hitPlayer = err < (player.crouching ? 0.58 : 0.72) && distP <= this.cfg.attackRange;

            shot = {
              origin: [this.x + lookX * 0.65, this.y + 1.42, this.z + lookZ * 0.65],
              end: [hitPlayer ? player.x : endX, hitPlayer ? player.y + 1.15 : endY, hitPlayer ? player.z : endZ],
              hitPlayer,
              damage: Math.round(this.cfg.damage * this.damageScale),
              isMelee: false,
            };
          }
        }
        break;
      }

      case 'TAKE_COVER': {
        if (!player.alive) {
          this.setState('PATROL');
          break;
        }
        const d = Math.hypot(this.coverX - this.x, this.coverZ - this.z);
        if (d > 1.0 && this.stateTime < 2.2) {
          moveX = (this.coverX - this.x) / d;
          moveZ = (this.coverZ - this.z) / d;
          targetSpeed = this.cfg.chaseSpeed * 1.08 * this.speedScale;
          lookTargetX = this.coverX;
          lookTargetZ = this.coverZ;
        } else {
          lookTargetX = player.x;
          lookTargetZ = player.z;
          // Peek back out once reload finishes & brief pause elapses
          if (this.reloadTimer <= 0 && this.stateTime > 1.8) {
            this.setState(inVision ? 'ATTACK' : 'CHASE');
          }
        }
        break;
      }

      case 'SEARCH': {
        if (inVision) {
          this.setState('ATTACK');
          break;
        }
        const d = Math.hypot(this.lastKnownX - this.x, this.lastKnownZ - this.z);
        if (d > 1.6 && this.stateTime < 3.6) {
          moveX = (this.lastKnownX - this.x) / d;
          moveZ = (this.lastKnownZ - this.z) / d;
          targetSpeed = this.cfg.patrolSpeed * 1.25 * this.speedScale;
          lookTargetX = this.lastKnownX;
          lookTargetZ = this.lastKnownZ;
        } else {
          // Sweep head side-to-side while searching
          const sweep = this.yaw + Math.sin(this.stateTime * 2.4) * 1.2 * dt;
          lookTargetX = this.x + Math.sin(sweep) * 5;
          lookTargetZ = this.z + Math.cos(sweep) * 5;
          if (this.stateTime > 5.8) {
            this.setState('PATROL');
          }
        }
        break;
      }
    }

    // Soft separation from other enemies so squads never stack in one spot
    for (let i = 0; i < siblings.length; i++) {
      const other = siblings[i];
      if (other === this || !other.isAlive()) continue;
      const ox = this.x - other.x;
      const oz = this.z - other.z;
      const od = Math.hypot(ox, oz);
      if (od > 0.01 && od < 2.2) {
        const push = (2.2 - od) * 0.55;
        moveX += (ox / od) * push;
        moveZ += (oz / od) * push;
      }
    }

    // Move & resolve world collisions
    const mLen = Math.hypot(moveX, moveZ);
    if (mLen > 0.01 && targetSpeed > 0) {
      moveX /= mLen;
      moveZ /= mLen;
      this.speed = targetSpeed;
      resolvePlayerCollisions(
        this.x + moveX * targetSpeed * dt,
        this.y,
        this.z + moveZ * targetSpeed * dt,
        this.cfg.bodyRadius,
        this.cfg.bodyHeight,
        _colOut
      );
      this.x = _colOut.x;
      this.z = _colOut.z;
      this.walkPhase += dt * (2.6 + targetSpeed * 1.35);
    } else {
      this.speed = 0;
    }

    // Ground height follow
    const groundY = getSupportGroundHeight(this.x, this.z);
    this.y += (groundY - this.y) * Math.min(1, dt * 14);

    // Smooth yaw turn
    const targetYaw = Math.atan2(lookTargetX - this.x, lookTargetZ - this.z);
    const diff = shortestAngleDiff(this.yaw, targetYaw);
    this.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 6.2 * dt);

    return shot;
  }
}
