import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../../materials/palette';
import {
  InstancedRocks,
  InstancedRoundTrees,
  type InstanceTransform,
} from '../InstancedFoliage';
import {
  LAKE_CENTER,
  LAKE_LEVEL,
  LAKE_RADIUS,
  getTerrainHeight,
  seededRandom,
} from '../terrainMath';

/**
 * REGION E: LAKE SIDE
 * Clear blue inland lake, sandy shoreline, wooden pier extending over water,
 * colorful boathouse, cozy cabin, bobbing rowboat, reeds, lanterns & trees.
 */
export function LakeSide() {
  const boatRef = useRef<THREE.Group>(null);
  const boathouseY = useMemo(() => getTerrainHeight(40, 22), []);
  const cabinY = useMemo(() => getTerrainHeight(21, 36), []);

  const { trees, rocks, reeds } = useMemo(() => {
    const rand = seededRandom(505);
    const treeList: InstanceTransform[] = [];
    const rockList: InstanceTransform[] = [];
    const reedList: Array<{ x: number; y: number; z: number; h: number }> = [];

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + (rand() - 0.5) * 0.25;
      const dist = LAKE_RADIUS + 4.8 + rand() * 5.2;
      const x = LAKE_CENTER.x + Math.cos(a) * dist;
      const z = LAKE_CENTER.z + Math.sin(a) * dist;
      const y = getTerrainHeight(x, z);
      if (y < 1.8) continue;
      if (Math.hypot(x - 40, z - 22) < 6.2) continue;
      if (Math.hypot(x - 21, z - 36) < 5.6) continue;
      treeList.push({ x, y, z, scale: 0.72 + rand() * 0.42, rotY: rand() * Math.PI * 2 });
    }

    for (let i = 0; i < 16; i++) {
      const a = rand() * Math.PI * 2;
      const dist = LAKE_RADIUS + 0.5 + rand() * 3.8;
      const x = LAKE_CENTER.x + Math.cos(a) * dist;
      const z = LAKE_CENTER.z + Math.sin(a) * dist;
      const y = getTerrainHeight(x, z);
      if (y < 1.1) continue;
      rockList.push({ x, y, z, scale: 0.45 + rand() * 0.75, rotY: rand() * Math.PI });
    }

    for (let i = 0; i < 28; i++) {
      const a = rand() * Math.PI * 2;
      const dist = LAKE_RADIUS - 1.1 + rand() * 1.9;
      const x = LAKE_CENTER.x + Math.cos(a) * dist;
      const z = LAKE_CENTER.z + Math.sin(a) * dist;
      reedList.push({ x, y: LAKE_LEVEL - 0.1, z, h: 1.0 + rand() * 0.9 });
    }

    return { trees: treeList, rocks: rockList, reeds: reedList };
  }, []);

  useFrame(({ clock }) => {
    if (boatRef.current) {
      const t = clock.getElapsedTime();
      boatRef.current.position.y = LAKE_LEVEL + 0.16 + Math.sin(t * 1.8) * 0.09;
      boatRef.current.rotation.z = Math.sin(t * 1.2) * 0.05;
      boatRef.current.rotation.x = Math.cos(t * 1.5) * 0.03;
    }
  });

  return (
    <group name="region-lake-side">
      {/* Wooden Pier extending from shoreline into the lake */}
      <group position={[19.8, LAKE_LEVEL + 0.55, 29]} rotation={[0, 0, 0]}>
        {/* Deck planks */}
        <mesh position={[3.6, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.5, 0.28, 2.8]} />
          <meshStandardMaterial color={PALETTE.woodLight} flatShading roughness={0.9} />
        </mesh>
        {/* Support pilings */}
        {[0, 3.2, 6.4, 8.5].map((px) => (
          <group key={px}>
            <mesh position={[px, -0.95, 1.1]} castShadow>
              <cylinderGeometry args={[0.18, 0.22, 2.2, 6]} />
              <meshStandardMaterial color={PALETTE.woodDark} flatShading />
            </mesh>
            <mesh position={[px, -0.95, -1.1]} castShadow>
              <cylinderGeometry args={[0.18, 0.22, 2.2, 6]} />
              <meshStandardMaterial color={PALETTE.woodDark} flatShading />
            </mesh>
          </group>
        ))}
        {/* Pier warm lantern post */}
        <group position={[8.3, 0.15, 1.1]}>
          <mesh position={[0, 1.1, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.11, 2.2, 6]} />
            <meshStandardMaterial color={PALETTE.woodDark} flatShading />
          </mesh>
          <mesh position={[0, 2.25, 0]}>
            <octahedronGeometry args={[0.3, 0]} />
            <meshStandardMaterial color="#ffe48f" emissive="#ffb733" emissiveIntensity={1.5} />
          </mesh>
        </group>
      </group>

      {/* Bobbing Cartoon Rowboat */}
      <group ref={boatRef} position={[34, LAKE_LEVEL + 0.16, 30.8]} rotation={[0, 0.55, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.55, 3.8]} />
          <meshStandardMaterial color={PALETTE.boatHull} flatShading roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <boxGeometry args={[1.45, 0.2, 3.1]} />
          <meshStandardMaterial color={PALETTE.boatTrim} flatShading roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.35, -0.3]}>
          <boxGeometry args={[1.55, 0.12, 0.48]} />
          <meshStandardMaterial color={PALETTE.woodMid} flatShading />
        </mesh>
      </group>

      {/* Colorful Lakeside Boathouse */}
      <group position={[40, Math.max(boathouseY, 1.9) - 0.2, 22]} rotation={[0, -0.7, 0]}>
        <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.0, 3.3, 5.0]} />
          <meshStandardMaterial color="#3ea1c9" flatShading roughness={0.82} />
        </mesh>
        <mesh position={[0, 4.05, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
          <coneGeometry args={[4.85, 2.0, 4]} />
          <meshStandardMaterial color="#e86f51" flatShading roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.15, 2.55]}>
          <boxGeometry args={[2.2, 2.2, 0.16]} />
          <meshStandardMaterial color={PALETTE.boatTrim} flatShading />
        </mesh>
      </group>

      {/* Cozy Lakeside Cabin */}
      <group position={[21, Math.max(cabinY, 2.1) - 0.15, 36]} rotation={[0, 0.65, 0]}>
        <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 3.2, 4.6]} />
          <meshStandardMaterial color={PALETTE.woodLight} flatShading roughness={0.88} />
        </mesh>
        <mesh position={[0, 3.9, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
          <coneGeometry args={[4.4, 1.9, 4]} />
          <meshStandardMaterial color="#2e6f7e" flatShading roughness={0.82} />
        </mesh>
        <mesh position={[0, 1.5, 2.34]}>
          <boxGeometry args={[1.4, 1.0, 0.14]} />
          <meshStandardMaterial color="#ffe499" emissive="#f0a835" emissiveIntensity={0.45} />
        </mesh>
      </group>

      {/* Shoreline Reeds */}
      <group name="lake-reeds">
        {reeds.map((r, i) => (
          <mesh key={i} position={[r.x, r.y + r.h * 0.4, r.z]} castShadow>
            <cylinderGeometry args={[0.04, 0.08, r.h, 5]} />
            <meshStandardMaterial color={PALETTE.reed} flatShading roughness={0.95} />
          </mesh>
        ))}
      </group>

      <InstancedRoundTrees
        name="lake-side-trees"
        instances={trees}
        trunkColor={PALETTE.trunk}
        crownColorA="#6cc462"
        crownColorB="#88d15c"
      />
      <InstancedRocks
        name="lake-side-rocks"
        instances={rocks}
        colorA="#95a1a6"
        colorB="#b0babd"
      />
    </group>
  );
}
