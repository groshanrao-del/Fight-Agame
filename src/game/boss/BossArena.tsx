import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ArenaCollisionOverride } from '../player/PlayerCollision';

export const BOSS_ARENA_RADIUS = 38;

export const BOSS_ARENA_PILLARS: ArenaCollisionOverride['pillars'] = Array.from(
  { length: 6 },
  (_, idx) => {
    const angle = (idx / 6) * Math.PI * 2 + Math.PI / 6;
    return {
      id: `arena-pillar-${idx}`,
      x: Math.cos(angle) * 20,
      z: Math.sin(angle) * 20,
      radius: 1.9,
      height: 8.4,
    };
  }
);

export const BOSS_ARENA_COLLISION: ArenaCollisionOverride = {
  radius: BOSS_ARENA_RADIUS,
  floorY: 0,
  pillars: BOSS_ARENA_PILLARS,
};

const EMBER_COUNT = 55;

/**
 * Dedicated Level 5 Volcanic Basalt Colosseum Arena for Giant Boss COLOSSUS.
 * Isolated from the main island with 6 cover pillars, glowing energy rim,
 * dramatic lighting, and floating embers.
 */
export function BossArena() {
  const embersRef = useRef<THREE.InstancedMesh>(null);
  const rimRingRef = useRef<THREE.Mesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const emberSeeds = useMemo(
    () =>
      Array.from({ length: EMBER_COUNT }, () => ({
        angle: Math.random() * Math.PI * 2,
        r: 10 + Math.random() * 28,
        y: Math.random() * 14,
        speed: 0.9 + Math.random() * 1.9,
        scale: 0.1 + Math.random() * 0.18,
      })),
    []
  );
  const emberGeo = useMemo(() => new THREE.OctahedronGeometry(1, 0), []);

  useEffect(() => {
    return () => {
      emberGeo.dispose();
    };
  }, [emberGeo]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (rimRingRef.current) {
      const mat = rimRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.65 + Math.sin(t * 2.8) * 0.18;
    }
    if (embersRef.current) {
      for (let i = 0; i < EMBER_COUNT; i++) {
        const s = emberSeeds[i];
        s.y += s.speed * Math.min(delta, 0.05);
        if (s.y > 16) s.y = 0.3;
        dummy.position.set(
          Math.cos(s.angle + t * 0.05) * s.r,
          s.y,
          Math.sin(s.angle + t * 0.05) * s.r
        );
        dummy.rotation.set(t + i, t * 0.8, 0);
        dummy.scale.setScalar(s.scale * (1 - s.y / 19));
        dummy.updateMatrix();
        embersRef.current.setMatrixAt(i, dummy.matrix);
      }
      embersRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="colossus-boss-arena">
      <color attach="background" args={['#140f24']} />
      <fog attach="fog" args={['#1b122b', 42, 130]} />

      {/* Dramatic moody boss arena lighting */}
      <hemisphereLight args={['#8e78c9', '#3d1c1e', 0.85]} />
      <directionalLight
        position={[24, 38, 22]}
        intensity={1.6}
        color="#ffd2a6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-44}
        shadow-camera-right={44}
        shadow-camera-top={44}
        shadow-camera-bottom={-44}
      />
      <directionalLight position={[-28, 18, -26]} intensity={0.85} color="#3ee3ff" />
      <pointLight position={[0, 4, 0]} intensity={32} distance={38} color="#ff5d3a" />

      {/* Main arena floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[BOSS_ARENA_RADIUS + 1.2, 48]} />
        <meshStandardMaterial color="#272436" flatShading roughness={0.86} metalness={0.14} />
      </mesh>

      {/* Painted center combat sigil rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[7.4, 8.1, 48]} />
        <meshBasicMaterial color="#ff5d3a" transparent opacity={0.45} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[19.5, 20.1, 48]} />
        <meshBasicMaterial color="#2be6ff" transparent opacity={0.32} />
      </mesh>

      {/* Molten / plasma outer moat */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]}>
        <ringGeometry args={[BOSS_ARENA_RADIUS + 1.0, BOSS_ARENA_RADIUS + 34, 48]} />
        <meshBasicMaterial color="#ff4726" transparent opacity={0.88} />
      </mesh>

      {/* Glowing perimeter barrier rim */}
      <mesh ref={rimRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
        <ringGeometry args={[BOSS_ARENA_RADIUS - 0.7, BOSS_ARENA_RADIUS + 0.5, 48]} />
        <meshBasicMaterial color="#ff7a45" transparent opacity={0.75} />
      </mesh>

      {/* Low arena curb wall blocks */}
      {Array.from({ length: 16 }, (_, idx) => {
        const a = (idx / 16) * Math.PI * 2;
        const rx = Math.cos(a) * (BOSS_ARENA_RADIUS + 1.0);
        const rz = Math.sin(a) * (BOSS_ARENA_RADIUS + 1.0);
        return (
          <mesh
            key={`curb-${idx}`}
            position={[rx, 1.35, rz]}
            rotation={[0, -a, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[2.2, 2.7, 9.2]} />
            <meshStandardMaterial color="#1d1a2c" flatShading roughness={0.82} />
          </mesh>
        );
      })}

      {/* 6 Cover Pillars (matching BOSS_ARENA_PILLARS colliders) */}
      {BOSS_ARENA_PILLARS.map((p, idx) => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <mesh position={[0, p.height * 0.5, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[p.radius * 0.88, p.radius, p.height, 8]} />
            <meshStandardMaterial color="#342f48" flatShading roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.35, 0]} receiveShadow>
            <cylinderGeometry args={[p.radius * 1.12, p.radius * 1.18, 0.7, 8]} />
            <meshStandardMaterial color="#252136" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, p.height + 0.25, 0]}>
            <cylinderGeometry args={[p.radius * 1.06, p.radius * 0.9, 0.6, 8]} />
            <meshStandardMaterial color="#201b2f" flatShading roughness={0.72} />
          </mesh>
          {/* Glowing torch/rune brazier band */}
          <mesh position={[0, 4.4, 0]}>
            <cylinderGeometry args={[p.radius * 0.94, p.radius * 0.94, 0.28, 8]} />
            <meshBasicMaterial color={idx % 2 === 0 ? '#ff6f3c' : '#2be6ff'} />
          </mesh>
        </group>
      ))}

      {/* Distant jagged volcanic monolith peaks for dramatic silhouette */}
      {Array.from({ length: 10 }, (_, idx) => {
        const a = (idx / 10) * Math.PI * 2 + 0.2;
        const r = 64 + (idx % 3) * 10;
        const h = 24 + (idx % 4) * 9;
        return (
          <mesh
            key={`peak-${idx}`}
            position={[Math.cos(a) * r, h * 0.35 - 4, Math.sin(a) * r]}
            rotation={[0, a, 0]}
          >
            <coneGeometry args={[12 + (idx % 2) * 5, h, 5]} />
            <meshStandardMaterial color="#1a1326" flatShading roughness={0.95} />
          </mesh>
        );
      })}

      {/* Floating ambient embers */}
      <instancedMesh ref={embersRef} args={[emberGeo, undefined, EMBER_COUNT]} frustumCulled={false}>
        <meshBasicMaterial color="#ff924c" />
      </instancedMesh>
    </group>
  );
}
