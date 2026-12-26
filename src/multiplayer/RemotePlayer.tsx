import { useEffect, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AnimationController,
  type CharacterRigRefs,
} from '../game/animations/AnimationController';
import { CharacterRenderer } from '../game/characters/CharacterRegistry';
import { WeaponModel } from '../game/weapons/WeaponModel';
import { remotePlayerTargets } from './ColyseusClient';
import type { SyncedPlayerData } from './NetworkTypes';

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = (target - current + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  diff -= Math.PI;
  return current + diff * alpha;
}

/**
 * Smoothly interpolated remote multiplayer character.
 * Reuses the exact articulated Phase 2 character rig + Phase 3 weapon mesh
 * with floating nameplate, health/armor bars, and eliminated knockdown handling.
 */
export function RemotePlayer({ initial }: { initial: SyncedPlayerData }) {
  const groupRef = useRef<THREE.Group>(null);
  const rigRef = useRef<CharacterRigRefs>({
    hips: null,
    torso: null,
    head: null,
    leftArm: null,
    rightArm: null,
    leftLeg: null,
    rightLeg: null,
    accent: null,
  });
  const animCtrlRef = useRef(new AnimationController(initial.characterId));
  const posRef = useRef(new THREE.Vector3(initial.x, initial.y, initial.z));
  const yawRef = useRef(initial.yaw);
  const stateTimeRef = useRef(0);
  const lastAnimRef = useRef(initial.animState);

  useEffect(() => {
    animCtrlRef.current.setCharacter(initial.characterId);
    const ctrl = animCtrlRef.current;
    return () => {
      ctrl.disposeMixer();
    };
  }, [initial.characterId]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = remotePlayerTargets.get(initial.sessionId) ?? initial;

    // Smooth exponential interpolation eliminates tick jitter / teleporting
    const alpha = 1 - Math.exp(-14 * dt);
    posRef.current.x += (target.x - posRef.current.x) * alpha;
    posRef.current.y += (target.y - posRef.current.y) * alpha;
    posRef.current.z += (target.z - posRef.current.z) * alpha;
    yawRef.current = lerpAngle(yawRef.current, target.yaw, alpha);

    if (groupRef.current) {
      groupRef.current.position.copy(posRef.current);
      groupRef.current.rotation.y = yawRef.current;
    }

    const animState = target.alive ? target.animState : 'KNOCKDOWN';
    if (lastAnimRef.current !== animState) {
      lastAnimRef.current = animState;
      stateTimeRef.current = 0;
    } else {
      stateTimeRef.current += dt;
    }

    animCtrlRef.current.update(rigRef.current, {
      state: animState,
      stateTime: stateTimeRef.current,
      dt,
      speedRatio: animState === 'SPRINT' ? 1 : animState === 'RUN' ? 0.72 : 0.35,
      turnVelocity: 0,
      landImpact: 0.75,
      strafeSign: 0,
      isBackward: target.movementMode === 'BACKWARD',
    });
  });

  const hpPct = Math.max(0, Math.min(100, (initial.health / initial.maxHealth) * 100));
  const armorPct = Math.max(0, Math.min(100, (initial.armor / initial.maxArmor) * 100));

  return (
    <group ref={groupRef} position={[initial.x, initial.y, initial.z]} name={`remote-player-${initial.sessionId}`}>
      <CharacterRenderer
        characterId={initial.characterId}
        showGroundRing={initial.alive}
        rigRef={rigRef}
        rightHandSlot={
          initial.alive && initial.activeWeaponId ? (
            <WeaponModel weaponId={initial.activeWeaponId} />
          ) : undefined
        }
      />

      {/* Overhead Name & Live Health/Armor */}
      <Html position={[0, initial.alive ? 2.65 : 1.3, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`remote-plate ${!initial.alive ? 'remote-plate--dead' : ''}`}>
          <div className="remote-plate__name">
            <span className={`conn-dot ${initial.connected ? 'conn-dot--on' : 'conn-dot--off'}`} />
            {initial.name}
          </div>
          {initial.alive ? (
            <>
              <div className="remote-bar remote-bar--armor">
                <div style={{ width: `${armorPct}%` }} />
              </div>
              <div className="remote-bar remote-bar--hp">
                <div style={{ width: `${hpPct}%` }} />
              </div>
            </>
          ) : (
            <span className="remote-dead-tag">ELIMINATED</span>
          )}
        </div>
      </Html>
    </group>
  );
}
