import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTerrainMesh } from '../ProceduralTerrainMesh';
import { getMapTerrainHeight } from '../mapTerrain';

const TREE_COUNT = 120;
const FIREFLY_COUNT = 75;

/**
 * Map 3: DARK FOREST (Level 3)
 * Dense dark evergreens, thick twilight fog, abandoned chapel/cabins/sawmill,
 * glowing lanterns marking hidden dirt paths, and drifting forest fireflies.
 */
export function DarkForestMap() {
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const crownsRef = useRef<THREE.InstancedMesh>(null);
  const fireflyRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.28, 0.42, 3.2, 6), []);
  const crownGeo = useMemo(() => new THREE.ConeGeometry(2.35, 6.2, 6), []);
  const flyGeo = useMemo(() => new THREE.OctahedronGeometry(0.16, 0), []);

  const treeSpots = useMemo(() => {
    const spots: Array<{ x: number; y: number; z: number; s: number }> = [];
    for (let i = 0; i < TREE_COUNT; i++) {
      const a = (i * 2.39996) % (Math.PI * 2);
      const r = 10 + Math.sqrt((i + 1) / TREE_COUNT) * 48;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      // Keep dirt trails & building footprints clear
      if (Math.abs(x - Math.sin(z * 0.07) * 5) < 5.5 || Math.abs(z - Math.cos(x * 0.07) * 5) < 5.5) continue;
      if (Math.hypot(x, z + 16) < 10) continue;
      if (Math.hypot(x + 28, z - 16) < 9 || Math.hypot(x - 28, z - 12) < 9) continue;
      spots.push({
        x,
        y: getMapTerrainHeight('dark-forest', x, z),
        z,
        s: 0.8 + (i % 4) * 0.24,
      });
    }
    return spots;
  }, []);

  const flySeeds = useMemo(
    () =>
      Array.from({ length: FIREFLY_COUNT }, () => ({
        x: (Math.random() - 0.5) * 90,
        y: 5.5 + Math.random() * 6.5,
        z: (Math.random() - 0.5) * 90,
        phase: Math.random() * Math.PI * 2,
      })),
    []
  );

  useEffect(() => {
    treeSpots.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 1.5 * t.s, t.z);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      trunksRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 5.2 * t.s, t.z);
      dummy.scale.setScalar(t.s * 1.05);
      dummy.updateMatrix();
      crownsRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunksRef.current) trunksRef.current.instanceMatrix.needsUpdate = true;
    if (crownsRef.current) crownsRef.current.instanceMatrix.needsUpdate = true;

    return () => {
      trunkGeo.dispose();
      crownGeo.dispose();
      flyGeo.dispose();
    };
  }, [treeSpots, dummy, trunkGeo, crownGeo, flyGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!fireflyRef.current) return;
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      const f = flySeeds[i];
      dummy.position.set(
        f.x + Math.sin(t * 0.8 + f.phase) * 1.4,
        f.y + Math.cos(t * 1.1 + f.phase) * 0.65,
        f.z + Math.cos(t * 0.7 + f.phase) * 1.4
      );
      dummy.scale.setScalar(0.6 + Math.sin(t * 3 + f.phase) * 0.45);
      dummy.updateMatrix();
      fireflyRef.current.setMatrixAt(i, dummy.matrix);
    }
    fireflyRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="map-dark-forest">
      <color attach="background" args={['#10212b']} />
      <fog attach="fog" args={['#1f3b3b', 18, 92]} />

      <hemisphereLight args={['#6fa3a3', '#15241e', 0.92]} />
      <directionalLight
        position={[-26, 38, 22]}
        intensity={1.15}
        color="#9fd4cf"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]} receiveShadow>
        <planeGeometry args={[420, 420]} />
        <meshStandardMaterial color="#0e2226" roughness={0.92} />
      </mesh>

      <ProceduralTerrainMesh
        mapId="dark-forest"
        colorFn={(x, y, z, out) => {
          const onPath =
            Math.abs(x - Math.sin(z * 0.07) * 5) < 3.6 ||
            Math.abs(z - Math.cos(x * 0.07) * 5) < 3.6;
          if (onPath) out.set('#473b2f');
          else if (y > 8.2) out.set('#223b2c');
          else if (y > 5.0) out.set('#1b3b2a');
          else out.set('#152621');
        }}
      />

      {/* Abandoned Buildings & Structures */}
      {[
        { pos: [0, 7.2, -16] as [number, number, number], size: [9.0, 6.4, 11.0] as [number, number, number], col: '#3a4245', roof: '#21292b' },
        { pos: [-28, 6.5, 16] as [number, number, number], size: [7.4, 5.2, 6.6] as [number, number, number], col: '#4a3d33', roof: '#29221d' },
        { pos: [28, 6.8, 12] as [number, number, number], size: [10.0, 5.8, 7.8] as [number, number, number], col: '#473c31', roof: '#2e2720' },
        { pos: [24, 9.2, -28] as [number, number, number], size: [4.8, 10.0, 4.8] as [number, number, number], col: '#3d4042', roof: '#202426' },
        { pos: [-14, 6.2, 28] as [number, number, number], size: [6.5, 4.8, 6.0] as [number, number, number], col: '#4d4137', roof: '#29241e' },
        { pos: [14, 6.2, 26] as [number, number, number], size: [6.0, 4.6, 5.6] as [number, number, number], col: '#453b34', roof: '#26211c' },
      ].map((b, i) => (
        <group key={i} position={b.pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color={b.col} flatShading roughness={0.9} />
          </mesh>
          <mesh position={[0, b.size[1] * 0.5 + 0.5, 0]} castShadow>
            <boxGeometry args={[b.size[0] + 0.8, 1.0, b.size[2] + 0.8]} />
            <meshStandardMaterial color={b.roof} flatShading roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Standing Stones Ring */}
      <group position={[-26, 7.0, -24]}>
        {[0, 1, 2, 3, 4].map((idx) => {
          const a = (idx / 5) * Math.PI * 2;
          return (
            <mesh key={idx} position={[Math.cos(a) * 3.8, 1.6, Math.sin(a) * 3.8]} rotation={[0, -a, 0.08]} castShadow>
              <boxGeometry args={[1.1, 4.2, 1.0]} />
              <meshStandardMaterial color="#4b5954" flatShading roughness={0.9} />
            </mesh>
          );
        })}
      </group>

      {/* Glowing Pathway Lantern Posts */}
      {[-22, -8, 8, 22].map((pz) => (
        <group key={`lan-${pz}`} position={[Math.sin(pz * 0.07) * 5 + 3.2, getMapTerrainHeight('dark-forest', Math.sin(pz * 0.07) * 5 + 3.2, pz), pz]}>
          <mesh position={[0, 1.4, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 2.8, 5]} />
            <meshStandardMaterial color="#2b2620" flatShading />
          </mesh>
          <mesh position={[0, 2.85, 0]}>
            <octahedronGeometry args={[0.28, 0]} />
            <meshBasicMaterial color="#9effb3" />
          </mesh>
        </group>
      ))}

      {/* Dense Evergreen Forest */}
      <instancedMesh ref={trunksRef} args={[trunkGeo, undefined, treeSpots.length]} castShadow>
        <meshStandardMaterial color="#3b2c22" flatShading roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crownsRef} args={[crownGeo, undefined, treeSpots.length]} castShadow>
        <meshStandardMaterial color="#184735" flatShading roughness={0.85} />
      </instancedMesh>

      {/* Drifting Forest Fireflies */}
      <instancedMesh ref={fireflyRef} args={[flyGeo, undefined, FIREFLY_COUNT]} frustumCulled={false}>
        <meshBasicMaterial color="#a8ffbe" />
      </instancedMesh>
    </group>
  );
}

export default DarkForestMap;
