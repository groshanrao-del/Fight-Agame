import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { combatEvents } from '../combat/CombatEvents';
import { targetRegistry, type TargetHitVolume } from '../combat/HitDetection';
import { combatVfx } from '../effects/CombatEffects';
import { soundFx } from '../effects/SoundEffects';
import { EnemyAIController } from './EnemyAIController';
import { EnemyModel, type EnemyRigRefs } from './EnemyModel';
import {
  MAX_ACTIVE_ENEMIES,
  type EnemyHudStatus,
  type EnemySpawnSpec,
  type SharedPlayerPose,
} from './EnemyTypes';

interface EnemiesLayerProps {
  spawns: EnemySpawnSpec[];
  playerPosRef: MutableRefObject<SharedPlayerPose>;
  paused: boolean;
  onProgress?: (remaining: number, total: number, killsDelta: number, scoreDelta: number) => void;
}

const _vStart = new THREE.Vector3();
const _vEnd = new THREE.Vector3();

function SingleEnemyVisual({
  controller,
  rigMapRef,
}: {
  controller: EnemyAIController;
  rigMapRef: MutableRefObject<Map<string, EnemyRigRefs>>;
}) {
  const recoilRef = useRef(0);
  const flashRef = useRef(0);
  const [hud, setHud] = useState<EnemyHudStatus>({
    id: controller.id,
    hp: controller.hp,
    maxHp: controller.maxHp,
    aiState: controller.state,
    hitFlash: false,
  });

  // Poll lightweight UI diff every 100ms only when HP/state/flash changes
  useEffect(() => {
    const timer = window.setInterval(() => {
      const nextFlash = controller.hitFlashTimer > 0;
      setHud((prev) => {
        if (
          prev.hp === controller.hp &&
          prev.aiState === controller.state &&
          prev.hitFlash === nextFlash
        ) {
          return prev;
        }
        return {
          id: controller.id,
          hp: controller.hp,
          maxHp: controller.maxHp,
          aiState: controller.state,
          hitFlash: nextFlash,
        };
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [controller]);

  return (
    <EnemyModel
      archetype={controller.spec.archetype}
      hp={hud.hp}
      maxHp={hud.maxHp}
      aiState={hud.aiState}
      hitFlash={hud.hitFlash}
      recoilRef={recoilRef}
      flashRef={flashRef}
      onBindRig={(refs) => {
        rigMapRef.current.set(controller.id, { ...refs, recoilRef, flashRef });
      }}
    />
  );
}

/**
 * Manages up to MAX_ACTIVE_ENEMIES (10) intelligent moving enemies per level.
 * Registers each enemy directly into `targetRegistry` so all existing weapons
 * (AR, SMG, Shotgun, Sniper, Pistol, Melee) hit/headshot them seamlessly.
 */
export function EnemiesLayer({
  spawns,
  playerPosRef,
  paused,
  onProgress,
}: EnemiesLayerProps) {
  const rigMapRef = useRef(new Map<string, EnemyRigRefs>());
  const controllersRef = useRef<EnemyAIController[]>([]);
  const [controllers, setControllers] = useState<EnemyAIController[]>([]);

  // Strictly enforce MAX_ACTIVE_ENEMIES cap
  useEffect(() => {
    const capped = spawns.slice(0, MAX_ACTIVE_ENEMIES);
    const list = capped.map((s) => new EnemyAIController(s));
    controllersRef.current = list;
    rigMapRef.current.clear();
    setControllers(list);

    const unsubs: Array<() => void> = [];
    const volumes = new Map<string, TargetHitVolume>();

    for (const ctrl of list) {
      const vol: TargetHitVolume = {
        id: ctrl.id,
        label: ctrl.cfg.label,
        position: [ctrl.x, ctrl.y, ctrl.z],
        bodyCenterY: ctrl.cfg.bodyHeight * 0.5,
        bodyRadius: ctrl.cfg.bodyRadius,
        bodyHeight: ctrl.cfg.bodyHeight,
        headCenterY: ctrl.cfg.headCenterY,
        headRadius: ctrl.cfg.headRadius,
        alive: true,
      };
      volumes.set(ctrl.id, vol);

      const unsub = targetRegistry.register(vol, (damage, _zone, point) => {
        const p = playerPosRef.current;
        const died = ctrl.applyDamage(damage, p.x, p.z);
        combatVfx.addDamageNumber(point.x, point.y, point.z, damage, _zone === 'head', died);
        if (died) {
          vol.alive = false;
          const remaining = list.filter((e) => e.isAlive()).length;
          onProgress?.(remaining, list.length, 1, ctrl.cfg.scoreValue);
        }
        return died;
      });
      unsubs.push(unsub);
    }

    onProgress?.(list.length, list.length, 0, 0);

    return () => {
      unsubs.forEach((u) => u());
    };
    // Re-init only when spawns array reference changes (new level / restart)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spawns]);

  useFrame((_, delta) => {
    if (paused) return;
    const dt = Math.min(delta, 0.05);
    const list = controllersRef.current;
    const player = playerPosRef.current;

    for (let i = 0; i < list.length; i++) {
      const ctrl = list[i];
      const shot = ctrl.update(dt, player, list);

      // Keep hit volume synced with live moving enemy position
      for (const vol of targetRegistry.getAll()) {
        if (vol.id === ctrl.id) {
          vol.position[0] = ctrl.x;
          vol.position[1] = ctrl.y;
          vol.position[2] = ctrl.z;
          vol.alive = ctrl.isAlive();
          break;
        }
      }

      if (shot) {
        if (!shot.isMelee) {
          _vStart.set(shot.origin[0], shot.origin[1], shot.origin[2]);
          _vEnd.set(shot.end[0], shot.end[1], shot.end[2]);
          combatVfx.addTracer(_vStart, _vEnd, '#ff6b6b');
          soundFx.playShot(ctrl.cfg.weaponId);
        }
        if (shot.hitPlayer && player.alive) {
          combatEvents.emit({
            type: 'CAMPAIGN_PLAYER_DAMAGE',
            amount: shot.damage,
            sourceLabel: ctrl.cfg.label,
            sourcePos: [ctrl.x, ctrl.z],
            shake: shot.isMelee ? 0.35 : 0.14,
          });
        }
      }

      // Drive skeletal rig joints smoothly
      const rig = rigMapRef.current.get(ctrl.id);
      if (!rig || !rig.root) continue;

      rig.recoilRef.current = ctrl.recoilPulse;
      rig.flashRef.current = ctrl.muzzlePulse > 0.2 ? 1 : 0;

      rig.root.position.set(ctrl.x, ctrl.y, ctrl.z);
      rig.root.rotation.y = ctrl.yaw;

      if (ctrl.state === 'DEAD') {
        const collapse = Math.min(1, ctrl.deathTimer * 2.4);
        rig.root.rotation.x = -collapse * (Math.PI * 0.48);
        rig.root.position.y = ctrl.y + 0.18 * (1 - collapse) - 0.1 * collapse;
        // Fade/sink slightly after 4.5s
        rig.root.visible = ctrl.deathTimer < 6.5;
        continue;
      }

      rig.root.rotation.x = 0;
      rig.root.visible = true;

      const moving = ctrl.speed > 0.3;
      const swing = moving ? Math.sin(ctrl.walkPhase) * Math.min(0.85, ctrl.speed * 0.16) : 0;
      const bob = moving ? Math.abs(Math.sin(ctrl.walkPhase)) * 0.06 : Math.sin(ctrl.stateTime * 2.4) * 0.02;
      const crouchDrop = ctrl.state === 'TAKE_COVER' ? -0.26 : 0;

      if (rig.hips) rig.hips.position.y = 0.88 + bob + crouchDrop;
      if (rig.leftLeg) rig.leftLeg.rotation.x = swing;
      if (rig.rightLeg) rig.rightLeg.rotation.x = -swing;
      if (rig.torso) {
        rig.torso.rotation.x =
          ctrl.state === 'TAKE_COVER'
            ? 0.25
            : ctrl.state === 'CHASE'
              ? 0.14
              : 0;
      }

      const aiming = ctrl.state === 'ATTACK' || ctrl.state === 'DETECT';
      if (rig.rightArm) {
        rig.rightArm.rotation.x = aiming
          ? -Math.PI * 0.48 - ctrl.recoilPulse * 0.24
          : -swing * 0.6 - 0.18;
      }
      if (rig.leftArm) {
        rig.leftArm.rotation.x = aiming ? -Math.PI * 0.32 : swing * 0.65;
      }
      if (rig.head) {
        rig.head.rotation.y =
          ctrl.state === 'SEARCH' ? Math.sin(ctrl.stateTime * 3.1) * 0.55 : 0;
      }
    }
  });

  return (
    <group name="campaign-enemies-layer">
      {controllers.map((ctrl) => (
        <SingleEnemyVisual key={ctrl.id} controller={ctrl} rigMapRef={rigMapRef} />
      ))}
    </group>
  );
}
