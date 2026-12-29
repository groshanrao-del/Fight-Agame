import { type MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { combatEvents } from '../combat/CombatEvents';
import { targetRegistry, type TargetHitVolume } from '../combat/HitDetection';
import { combatVfx } from '../effects/CombatEffects';
import { soundFx } from '../effects/SoundEffects';
import type { SharedPlayerPose } from '../enemies/EnemyTypes';
import { BOSS_ARENA_RADIUS } from './BossArena';
import { ColossusModel, type ColossusRigRefs } from './ColossusModel';

export type BossAttackState =
  | 'ENTRANCE'
  | 'STALK'
  | 'GROUND_SMASH'
  | 'ARM_SWING'
  | 'CHARGE'
  | 'PROJECTILE'
  | 'ROAR'
  | 'DEAD';

export interface BossHudUpdate {
  name: string;
  hp: number;
  maxHp: number;
  enraged: boolean;
  state: BossAttackState;
  warningText: string | null;
  alive: boolean;
}

interface BossProjectile {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

interface ColossusControllerProps {
  playerPosRef: MutableRefObject<SharedPlayerPose>;
  cameraShakeRef: MutableRefObject<number>;
  paused: boolean;
  maxHp?: number;
  onBossHud: (update: BossHudUpdate) => void;
  onBossDefeated: () => void;
}

const MAX_ORBS = 8;
const BOSS_ID = 'boss-colossus-01';

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

/**
 * Full AI + Skeletal Animation Controller for Giant Boss COLOSSUS:
 * - Tracks player continuously
 * - Dramatic entrance roar + Phase 2 Enrage roar at <50% HP
 * - 5 distinct, telegraphed, avoidable attacks:
 *   1. Ground Smash (expanding AoE warning ring)
 *   2. Arm Swing (frontal arc cleave)
 *   3. Charging Attack (glowing lane rush)
 *   4. Long-Range Projectile Orbs
 *   5. Roar (shockwave + enrage trigger)
 * - Dramatic kneeling death animation + Boss Victory callback
 */
export function ColossusController({
  playerPosRef,
  cameraShakeRef,
  paused,
  maxHp = 2200,
  onBossHud,
  onBossDefeated,
}: ColossusControllerProps) {
  const rigRef = useRef<ColossusRigRefs | null>(null);
  const orbMeshRef = useRef<THREE.InstancedMesh>(null);
  const orbGeo = useMemo(() => new THREE.IcosahedronGeometry(0.95, 1), []);
  const orbMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#ff5d3a' }),
    []
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const [visualState, setVisualState] = useState({ enraged: false, hitFlash: false });

  const boss = useRef({
    hp: maxHp,
    maxHp,
    x: 0,
    z: -16,
    yaw: 0,
    state: 'ENTRANCE' as BossAttackState,
    stateTime: 0,
    attackExecuted: false,
    enraged: false,
    enrageRoarDone: false,
    hitFlashTimer: 0,
    decisionCooldown: 1.4,
    chargeDirX: 0,
    chargeDirZ: 1,
    walkPhase: 0,
    victorySent: false,
    lastHudPush: 0,
    warningText: 'COLOSSUS APPROACHES!' as string | null,
    orbs: Array.from({ length: MAX_ORBS }, (): BossProjectile => ({
      active: false,
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
    })),
  });

  useEffect(() => {
    const b = boss.current;
    b.hp = maxHp;
    b.maxHp = maxHp;
    b.x = 0;
    b.z = -16;
    b.yaw = 0;
    b.state = 'ENTRANCE';
    b.stateTime = 0;
    b.enraged = false;
    b.enrageRoarDone = false;
    b.victorySent = false;
    b.warningText = 'COLOSSUS APPROACHES!';
    soundFx.playExplosion();
    cameraShakeRef.current = Math.max(cameraShakeRef.current, 0.75);

    const vol: TargetHitVolume = {
      id: BOSS_ID,
      label: 'COLOSSUS',
      position: [b.x, 0, b.z],
      bodyCenterY: 3.4,
      bodyRadius: 2.35,
      bodyHeight: 5.7,
      headCenterY: 6.95,
      headRadius: 1.35,
      alive: true,
    };

    const unsub = targetRegistry.register(vol, (damage, zone, point) => {
      if (b.state === 'DEAD') return false;
      b.hp = Math.max(0, b.hp - damage);
      b.hitFlashTimer = 0.14;
      combatVfx.addDamageNumber(point.x, point.y, point.z, damage, zone === 'head', b.hp <= 0);

      // Enrage below 50% HP!
      if (!b.enrageRoarDone && b.hp > 0 && b.hp <= b.maxHp * 0.5) {
        b.enraged = true;
        b.enrageRoarDone = true;
        b.state = 'ROAR';
        b.stateTime = 0;
        b.attackExecuted = false;
        b.warningText = 'ENRAGED! COLOSSUS ROARS!';
        soundFx.playExplosion();
        cameraShakeRef.current = Math.max(cameraShakeRef.current, 0.85);
      }

      if (b.hp <= 0) {
        b.state = 'DEAD';
        b.stateTime = 0;
        b.warningText = null;
        vol.alive = false;
        soundFx.playExplosion();
        cameraShakeRef.current = Math.max(cameraShakeRef.current, 1.1);
        onBossHud({
          name: 'COLOSSUS',
          hp: 0,
          maxHp: b.maxHp,
          enraged: b.enraged,
          state: 'DEAD',
          warningText: null,
          alive: false,
        });
        return true;
      }
      return false;
    });

    onBossHud({
      name: 'COLOSSUS',
      hp: b.hp,
      maxHp: b.maxHp,
      enraged: false,
      state: 'ENTRANCE',
      warningText: b.warningText,
      alive: true,
    });

    return () => {
      unsub();
      orbGeo.dispose();
      orbMat.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxHp]);

  useFrame((_, delta) => {
    if (paused) return;
    const dt = Math.min(delta, 0.05);
    const b = boss.current;
    const player = playerPosRef.current;
    const rig = rigRef.current;

    b.stateTime += dt;
    b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);

    const nextHitFlash = b.hitFlashTimer > 0;
    if (
      nextHitFlash !== visualState.hitFlash ||
      b.enraged !== visualState.enraged
    ) {
      setVisualState({ enraged: b.enraged, hitFlash: nextHitFlash });
    }

    const dxP = player.x - b.x;
    const dzP = player.z - b.z;
    const distP = Math.max(0.01, Math.hypot(dxP, dzP));
    const speedBoost = b.enraged ? 1.38 : 1.0;

    // Reset telegraphs by default
    if (rig?.smashRing) rig.smashRing.visible = false;
    if (rig?.chargeLane) rig.chargeLane.visible = false;
    if (rig?.swingArc) rig.swingArc.visible = false;

    const enterState = (next: BossAttackState, warn: string | null) => {
      b.state = next;
      b.stateTime = 0;
      b.attackExecuted = false;
      b.warningText = warn;
    };

    switch (b.state) {
      case 'ENTRANCE': {
        b.yaw = Math.atan2(dxP, dzP);
        if (b.stateTime >= 2.2) {
          enterState('STALK', null);
          b.decisionCooldown = 1.2;
        }
        break;
      }

      case 'ROAR': {
        b.yaw += shortestAngleDiff(b.yaw, Math.atan2(dxP, dzP)) * Math.min(1, dt * 4);
        if (rig?.smashRing) {
          rig.smashRing.visible = true;
          const r = 4 + b.stateTime * 11;
          rig.smashRing.scale.setScalar(r);
        }
        if (!b.attackExecuted && b.stateTime >= 0.7) {
          b.attackExecuted = true;
          soundFx.playExplosion();
          cameraShakeRef.current = Math.max(cameraShakeRef.current, 0.9);
          if (distP < 13.5 && player.alive) {
            combatEvents.emit({
              type: 'CAMPAIGN_PLAYER_DAMAGE',
              amount: b.enraged ? 18 : 12,
              sourceLabel: 'COLOSSUS ROAR',
              sourcePos: [b.x, b.z],
              shake: 0.75,
              knockback: [(dxP / distP) * 14, (dzP / distP) * 14],
            });
          }
        }
        if (b.stateTime >= 1.9) {
          enterState('STALK', null);
          b.decisionCooldown = b.enraged ? 0.8 : 1.3;
        }
        break;
      }

      case 'STALK': {
        const targetYaw = Math.atan2(dxP, dzP);
        b.yaw += shortestAngleDiff(b.yaw, targetYaw) * Math.min(1, dt * 3.8);
        const moveSpd = 5.2 * speedBoost;
        if (distP > 6.2) {
          b.x += (dxP / distP) * moveSpd * dt;
          b.z += (dzP / distP) * moveSpd * dt;
          b.walkPhase += dt * 4.4 * speedBoost;
        }

        b.decisionCooldown -= dt;
        if (b.decisionCooldown <= 0 && player.alive) {
          const r = Math.random();
          if (distP < 8.5) {
            if (r < 0.52) enterState('ARM_SWING', '⚠ ARM SWING — BACK UP!');
            else enterState('GROUND_SMASH', '⚠ GROUND SMASH — MOVE OUT OF RING!');
          } else if (distP < 17) {
            if (r < 0.36) enterState('GROUND_SMASH', '⚠ GROUND SMASH — MOVE OUT OF RING!');
            else if (r < 0.72) enterState('CHARGE', '⚠ CHARGING ATTACK — SIDESTEP!');
            else enterState('PROJECTILE', '⚠ MAGMA ORB INCOMING!');
          } else {
            if (r < 0.48) enterState('PROJECTILE', '⚠ MAGMA ORB INCOMING!');
            else if (r < 0.84) enterState('CHARGE', '⚠ CHARGING ATTACK — SIDESTEP!');
            else enterState('ROAR', '⚠ SHOCKWAVE ROAR!');
          }
        }
        break;
      }

      case 'GROUND_SMASH': {
        const smashRadius = b.enraged ? 12.2 : 10.2;
        if (rig?.smashRing) {
          rig.smashRing.visible = true;
          const warnT = Math.min(1, b.stateTime / 1.08);
          rig.smashRing.scale.setScalar(smashRadius * (0.35 + warnT * 0.65));
        }
        if (!b.attackExecuted && b.stateTime >= 1.1) {
          b.attackExecuted = true;
          soundFx.playExplosion();
          cameraShakeRef.current = Math.max(cameraShakeRef.current, 0.95);
          combatVfx.addImpact(new THREE.Vector3(b.x, 0.5, b.z), true, true);
          if (distP <= smashRadius && player.alive) {
            combatEvents.emit({
              type: 'CAMPAIGN_PLAYER_DAMAGE',
              amount: b.enraged ? 34 : 26,
              sourceLabel: 'GROUND SMASH',
              sourcePos: [b.x, b.z],
              shake: 0.9,
              knockback: [(dxP / distP) * 16, (dzP / distP) * 16],
            });
          }
        }
        if (b.stateTime >= 1.9) {
          enterState('STALK', null);
          b.decisionCooldown = b.enraged ? 0.9 : 1.5;
        }
        break;
      }

      case 'ARM_SWING': {
        if (b.stateTime < 0.65) {
          b.yaw += shortestAngleDiff(b.yaw, Math.atan2(dxP, dzP)) * Math.min(1, dt * 5);
        }
        if (rig?.swingArc) rig.swingArc.visible = b.stateTime < 0.85;
        if (!b.attackExecuted && b.stateTime >= 0.78) {
          b.attackExecuted = true;
          soundFx.playShot('shotgun');
          cameraShakeRef.current = Math.max(cameraShakeRef.current, 0.55);
          const fwdX = Math.sin(b.yaw);
          const fwdZ = Math.cos(b.yaw);
          const dot = (fwdX * dxP + fwdZ * dzP) / distP;
          if (distP <= 9.2 && dot > 0.2 && player.alive) {
            combatEvents.emit({
              type: 'CAMPAIGN_PLAYER_DAMAGE',
              amount: b.enraged ? 28 : 22,
              sourceLabel: 'ARM SWING',
              sourcePos: [b.x, b.z],
              shake: 0.7,
              knockback: [(dxP / distP) * 15, (dzP / distP) * 15],
            });
          }
        }
        if (b.stateTime >= 1.45) {
          enterState('STALK', null);
          b.decisionCooldown = b.enraged ? 0.85 : 1.35;
        }
        break;
      }

      case 'CHARGE': {
        if (b.stateTime < 0.92) {
          // Aim & telegraph lane
          b.yaw += shortestAngleDiff(b.yaw, Math.atan2(dxP, dzP)) * Math.min(1, dt * 6);
          b.chargeDirX = Math.sin(b.yaw);
          b.chargeDirZ = Math.cos(b.yaw);
          if (rig?.chargeLane) rig.chargeLane.visible = true;
        } else if (b.stateTime < 2.0) {
          const chargeSpd = 21.5 * speedBoost;
          b.x += b.chargeDirX * chargeSpd * dt;
          b.z += b.chargeDirZ * chargeSpd * dt;
          b.walkPhase += dt * 11;
          if (!b.attackExecuted && distP <= 4.3 && player.alive) {
            b.attackExecuted = true;
            cameraShakeRef.current = Math.max(cameraShakeRef.current, 0.85);
            combatEvents.emit({
              type: 'CAMPAIGN_PLAYER_DAMAGE',
              amount: b.enraged ? 32 : 24,
              sourceLabel: 'CHARGE RUSH',
              sourcePos: [b.x, b.z],
              shake: 0.8,
              knockback: [b.chargeDirX * 18, b.chargeDirZ * 18],
            });
          }
        } else {
          enterState('STALK', null);
          b.decisionCooldown = b.enraged ? 1.0 : 1.6;
        }
        break;
      }

      case 'PROJECTILE': {
        b.yaw += shortestAngleDiff(b.yaw, Math.atan2(dxP, dzP)) * Math.min(1, dt * 5);
        if (!b.attackExecuted && b.stateTime >= 0.72) {
          b.attackExecuted = true;
          const orbCount = b.enraged ? 3 : 1;
          for (let k = 0; k < orbCount; k++) {
            const slot = b.orbs.find((o) => !o.active);
            if (!slot) break;
            const spreadAngle = (k - (orbCount - 1) * 0.5) * 0.24;
            const baseYaw = Math.atan2(dxP, dzP) + spreadAngle;
            const spd = b.enraged ? 24 : 19;
            slot.active = true;
            slot.x = b.x + Math.sin(baseYaw) * 2.2;
            slot.y = 4.6;
            slot.z = b.z + Math.cos(baseYaw) * 2.2;
            slot.vx = Math.sin(baseYaw) * spd;
            slot.vy = ((player.y + 1.1) - 4.6) / Math.max(0.45, distP / spd);
            slot.vz = Math.cos(baseYaw) * spd;
            slot.life = 3.2;
          }
          soundFx.playShot('sniper-rifle');
        }
        if (b.stateTime >= 1.45) {
          enterState('STALK', null);
          b.decisionCooldown = b.enraged ? 0.95 : 1.5;
        }
        break;
      }

      case 'DEAD': {
        if (!b.victorySent && b.stateTime >= 2.8) {
          b.victorySent = true;
          onBossDefeated();
        }
        break;
      }
    }

    // Keep COLOSSUS inside arena boundary
    const rBoss = Math.hypot(b.x, b.z);
    if (rBoss > BOSS_ARENA_RADIUS - 3.6) {
      const s = (BOSS_ARENA_RADIUS - 3.6) / rBoss;
      b.x *= s;
      b.z *= s;
    }

    // Sync targetRegistry hit volume
    for (const vol of targetRegistry.getAll()) {
      if (vol.id === BOSS_ID) {
        vol.position[0] = b.x;
        vol.position[1] = 0;
        vol.position[2] = b.z;
        vol.alive = b.state !== 'DEAD';
        break;
      }
    }

    // Step plasma/magma projectiles
    if (orbMeshRef.current) {
      for (let i = 0; i < MAX_ORBS; i++) {
        const o = b.orbs[i];
        if (o.active) {
          o.life -= dt;
          o.x += o.vx * dt;
          o.y += o.vy * dt;
          o.z += o.vz * dt;
          const dPlayer = Math.hypot(o.x - player.x, o.z - player.z);
          if (dPlayer < 1.6 && Math.abs(o.y - (player.y + 1.1)) < 2.1 && player.alive) {
            o.active = false;
            combatVfx.addImpact(new THREE.Vector3(o.x, o.y, o.z), true, true);
            soundFx.playExplosion();
            combatEvents.emit({
              type: 'CAMPAIGN_PLAYER_DAMAGE',
              amount: b.enraged ? 24 : 18,
              sourceLabel: 'MAGMA ORB',
              sourcePos: [o.x, o.z],
              shake: 0.45,
            });
          } else if (o.life <= 0 || o.y < 0.2 || Math.hypot(o.x, o.z) > BOSS_ARENA_RADIUS + 1) {
            o.active = false;
            combatVfx.addImpact(new THREE.Vector3(o.x, Math.max(0.3, o.y), o.z), false, false);
          }
          dummy.position.set(o.x, o.y, o.z);
          dummy.rotation.set(b.stateTime * 6, b.stateTime * 4, 0);
          dummy.scale.setScalar(o.active ? (b.enraged ? 1.25 : 1.0) : 0.001);
        } else {
          dummy.position.set(0, -80, 0);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        orbMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      orbMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Drive Colossus articulated skeleton poses
    if (rig?.root) {
      rig.root.position.set(b.x, 0, b.z);
      rig.root.rotation.y = b.yaw;

      if (b.state === 'DEAD') {
        const collapse = Math.min(1, b.stateTime / 2.2);
        const eased = 1 - Math.pow(1 - collapse, 3);
        rig.root.rotation.x = eased * (Math.PI * 0.48);
        rig.root.position.y = -eased * 1.1;
        if (rig.jaw) rig.jaw.rotation.x = 0.55;
      } else {
        rig.root.rotation.x = 0;
        const t = b.stateTime;
        const walking = b.state === 'STALK' || (b.state === 'CHARGE' && t >= 0.92);
        const legSwing = walking ? Math.sin(b.walkPhase) * 0.58 : 0;
        if (rig.leftLeg) rig.leftLeg.rotation.x = legSwing;
        if (rig.rightLeg) rig.rightLeg.rotation.x = -legSwing;
        if (rig.hips) rig.hips.position.y = 2.95 + (walking ? Math.abs(Math.sin(b.walkPhase)) * 0.2 : Math.sin(t * 2.1) * 0.08);
        if (rig.jaw) {
          rig.jaw.rotation.x =
            b.state === 'ENTRANCE' || b.state === 'ROAR' ? 0.55 + Math.sin(t * 14) * 0.14 : 0.08;
        }
        if (rig.torso) {
          if (b.state === 'GROUND_SMASH') {
            rig.torso.rotation.x = t < 0.95 ? -0.35 : 0.55;
          } else if (b.state === 'ROAR' || b.state === 'ENTRANCE') {
            rig.torso.rotation.x = -0.32;
          } else if (b.state === 'CHARGE' && t >= 0.92) {
            rig.torso.rotation.x = 0.42;
          } else {
            rig.torso.rotation.x = walking ? 0.1 : 0;
          }
        }
        if (rig.leftArm && rig.rightArm) {
          if (b.state === 'GROUND_SMASH') {
            const slam = t < 0.95 ? -2.75 : -0.35;
            rig.leftArm.rotation.x = slam;
            rig.rightArm.rotation.x = slam;
            rig.leftArm.rotation.z = 0;
            rig.rightArm.rotation.z = 0;
          } else if (b.state === 'ARM_SWING') {
            const swing = t < 0.65 ? -1.4 : 1.3;
            rig.rightArm.rotation.x = -1.35;
            rig.rightArm.rotation.z = -swing * 0.95;
            rig.leftArm.rotation.x = -0.35;
            rig.leftArm.rotation.z = 0.1;
          } else if (b.state === 'ROAR' || b.state === 'ENTRANCE') {
            rig.leftArm.rotation.x = -0.85;
            rig.rightArm.rotation.x = -0.85;
            rig.leftArm.rotation.z = -0.65;
            rig.rightArm.rotation.z = 0.65;
          } else if (b.state === 'PROJECTILE') {
            rig.rightArm.rotation.x = t < 0.7 ? -2.4 : -0.8;
            rig.leftArm.rotation.x = -0.4;
            rig.leftArm.rotation.z = 0;
            rig.rightArm.rotation.z = 0;
          } else {
            rig.leftArm.rotation.x = -legSwing * 0.7;
            rig.rightArm.rotation.x = legSwing * 0.7;
            rig.leftArm.rotation.z = 0.08;
            rig.rightArm.rotation.z = -0.08;
          }
        }
      }
    }

    // Push throttled boss HUD update (~10 Hz)
    b.lastHudPush += dt;
    if (b.lastHudPush >= 0.1) {
      b.lastHudPush = 0;
      onBossHud({
        name: 'COLOSSUS',
        hp: Math.round(b.hp),
        maxHp: b.maxHp,
        enraged: b.enraged,
        state: b.state,
        warningText: b.warningText,
        alive: b.state !== 'DEAD',
      });
    }
  });

  return (
    <group>
      <ColossusModel
        enraged={visualState.enraged}
        hitFlash={visualState.hitFlash}
        onBindRig={(refs) => {
          rigRef.current = refs;
        }}
      />
      <instancedMesh
        ref={orbMeshRef}
        args={[orbGeo, orbMat, MAX_ORBS]}
        frustumCulled={false}
      />
    </group>
  );
}
