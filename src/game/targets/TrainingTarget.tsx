import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { combatEvents } from '../combat/CombatEvents';
import type { HitZone } from '../combat/DamageSystem';
import { targetRegistry } from '../combat/HitDetection';
import { combatVfx } from '../effects/CombatEffects';
import { getTerrainHeight } from '../environment/terrainMath';

export interface TrainingTargetSpec {
  id: string;
  label: string;
  x: number;
  z: number;
  maxHealth?: number;
  respawnDelay?: number;
  facingYaw?: number;
}

const DEFAULT_RANGE_TARGETS: TrainingTargetSpec[] = [
  // Green Valley Combat Training Range (directly ahead of spawn at [0, 26] facing North -Z)
  { id: 'gv-target-1', label: 'ALPHA', x: -5.2, z: 12.5, maxHealth: 100, respawnDelay: 5.0, facingYaw: 0 },
  { id: 'gv-target-2', label: 'BRAVO', x: -0.4, z: 10.5, maxHealth: 100, respawnDelay: 5.0, facingYaw: 0 },
  { id: 'gv-target-3', label: 'CHARLIE', x: 4.8, z: 12.8, maxHealth: 120, respawnDelay: 5.0, facingYaw: -0.18 },
  { id: 'gv-target-4', label: 'LONGSHOT', x: 2.2, z: 2.5, maxHealth: 150, respawnDelay: 6.0, facingYaw: 0 },
  // Military Base courtyard targets
  { id: 'mb-target-1', label: 'BASE-A', x: 31, z: -20, maxHealth: 120, respawnDelay: 5.5, facingYaw: 0.4 },
  { id: 'mb-target-2', label: 'BASE-B', x: 41, z: -20, maxHealth: 120, respawnDelay: 5.5, facingYaw: -0.4 },
];

function SingleTrainingTarget({ spec }: { spec: TrainingTargetSpec }) {
  const maxHealth = spec.maxHealth ?? 100;
  const respawnDelay = spec.respawnDelay ?? 5.0;
  const baseY = useMemo(() => getTerrainHeight(spec.x, spec.z), [spec.x, spec.z]);

  const groupRef = useRef<THREE.Group>(null);
  const bodyMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const healthRef = useRef(maxHealth);
  const aliveRef = useRef(true);
  const hitFlashRef = useRef(0);
  const wobbleRef = useRef(0);
  const respawnTimerRef = useRef(0);

  const [uiHealth, setUiHealth] = useState(maxHealth);
  const [uiAlive, setUiAlive] = useState(true);

  useEffect(() => {
    const unregister = targetRegistry.register(
      {
        id: spec.id,
        label: spec.label,
        position: [spec.x, baseY, spec.z],
        bodyCenterY: 1.25,
        bodyRadius: 0.68,
        bodyHeight: 1.45,
        headCenterY: 2.25,
        headRadius: 0.44,
        alive: true,
      },
      (damage: number, zone: HitZone, point: THREE.Vector3) => {
        if (!aliveRef.current) return false;
        const critical = zone === 'head';
        healthRef.current = Math.max(0, healthRef.current - damage);
        hitFlashRef.current = 0.16;
        wobbleRef.current = critical ? 0.55 : 0.34;
        const destroyed = healthRef.current <= 0;

        combatVfx.addDamageNumber(
          point.x,
          point.y + 0.35,
          point.z,
          damage,
          critical,
          destroyed
        );

        setUiHealth(healthRef.current);

        if (destroyed) {
          aliveRef.current = false;
          respawnTimerRef.current = respawnDelay;
          targetRegistry.setAlive(spec.id, false);
          setUiAlive(false);
        }
        return destroyed;
      }
    );

    return unregister;
  }, [spec, baseY, respawnDelay]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (!aliveRef.current) {
      respawnTimerRef.current -= dt;
      if (respawnTimerRef.current <= 0) {
        healthRef.current = maxHealth;
        aliveRef.current = true;
        wobbleRef.current = -0.25;
        targetRegistry.setAlive(spec.id, true);
        setUiHealth(maxHealth);
        setUiAlive(true);
        combatEvents.emit({ type: 'TARGET_RESPAWNED', targetId: spec.id });
      }
    }

    if (hitFlashRef.current > 0) {
      hitFlashRef.current = Math.max(0, hitFlashRef.current - dt);
    }

    if (wobbleRef.current !== 0) {
      wobbleRef.current *= Math.exp(-9 * dt);
      if (Math.abs(wobbleRef.current) < 0.005) wobbleRef.current = 0;
    }

    if (groupRef.current) {
      groupRef.current.rotation.x = -wobbleRef.current;
    }

    if (bodyMatRef.current) {
      if (hitFlashRef.current > 0) {
        bodyMatRef.current.emissive.set('#ff4d4f');
        bodyMatRef.current.emissiveIntensity = 1.6;
      } else {
        bodyMatRef.current.emissive.set('#000000');
        bodyMatRef.current.emissiveIntensity = 0;
      }
    }
  });

  const hpPct = Math.round((uiHealth / maxHealth) * 100);

  return (
    <group position={[spec.x, baseY, spec.z]} rotation={[0, spec.facingYaw ?? 0, 0]} name={`training-target-${spec.id}`}>
      {/* Ground target pedestal */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.92, 1.05, 0.28, 10]} />
        <meshStandardMaterial color="#3c4c5e" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.62, 0.82, 18]} />
        <meshBasicMaterial color={uiAlive ? '#ffae3d' : '#586c82'} />
      </mesh>

      {uiAlive && (
        <group ref={groupRef} position={[0, 0.26, 0]}>
          {/* Wooden post */}
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.16, 0.72, 6]} />
            <meshStandardMaterial color="#7a5538" flatShading />
          </mesh>

          {/* Body target torso */}
          <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.18, 1.32, 0.34]} />
            <meshStandardMaterial ref={bodyMatRef} color="#f5e6c8" flatShading roughness={0.8} />
          </mesh>
          {/* Bullseye concentric rings on chest */}
          <mesh position={[0, 1.02, 0.18]}>
            <circleGeometry args={[0.42, 16]} />
            <meshStandardMaterial color="#e85d4a" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.02, 0.19]}>
            <circleGeometry args={[0.25, 16]} />
            <meshStandardMaterial color="#fff8e8" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.02, 0.2]}>
            <circleGeometry args={[0.12, 12]} />
            <meshStandardMaterial color="#e85d4a" roughness={0.7} />
          </mesh>

          {/* Head bullseye zone (2x headshot multiplier zone on training targets!) */}
          <mesh position={[0, 1.98, 0]} castShadow>
            <sphereGeometry args={[0.42, 12, 10]} />
            <meshStandardMaterial color="#f5e6c8" flatShading roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.98, 0.39]}>
            <circleGeometry args={[0.22, 12]} />
            <meshStandardMaterial color="#ffbe3b" emissive="#e88a1e" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 1.98, 0.41]}>
            <circleGeometry args={[0.09, 10]} />
            <meshStandardMaterial color="#d92b3a" />
          </mesh>

          {/* Mini overhead HP bar when damaged */}
          {uiHealth < maxHealth && (
            <Html position={[0, 2.75, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
              <div className="target-hp-pill">
                <div className="target-hp-pill__label">{spec.label} · {uiHealth}</div>
                <div className="target-hp-pill__bar">
                  <div className="target-hp-pill__fill" style={{ width: `${hpPct}%` }} />
                </div>
              </div>
            </Html>
          )}
        </group>
      )}

      {!uiAlive && (
        <Html position={[0, 1.3, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div className="target-respawn-tag">RESPAWNING...</div>
        </Html>
      )}
    </group>
  );
}

/**
 * Local combat training targets placed in Green Valley (right ahead of player spawn)
 * and inside the Military Base courtyard.
 */
export function TrainingTargetsGroup() {
  return (
    <group name="training-targets-group">
      {DEFAULT_RANGE_TARGETS.map((spec) => (
        <SingleTrainingTarget key={spec.id} spec={spec} />
      ))}
    </group>
  );
}
