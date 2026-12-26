import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../../materials/palette';
import {
  InstancedPineForest,
  InstancedRocks,
  InstancedRoundTrees,
  type InstanceTransform,
} from '../InstancedFoliage';
import { getTerrainHeight, isInsideLake, seededRandom } from '../terrainMath';

/**
 * REGION A: GREEN VALLEY
 * Lush grassy hills, winding stone/dirt trail, cozy valley cottage, spinning
 * cartoon windmill, wooden fences, instanced pines & broadleaf trees, and boulders.
 */
export function GreenValley() {
  const windmillBladesRef = useRef<THREE.Group>(null);

  const cottagePos = useMemo(() => ({ x: -8, z: 17, y: getTerrainHeight(-8, 17) }), []);
  const windmillPos = useMemo(() => ({ x: 10, z: 13, y: getTerrainHeight(10, 13) }), []);

  const pathSteps = useMemo(() => {
    const pts: Array<[number, number, number, number]> = [
      [-18, 22, 1.6, 0.2],
      [-14, 21, 1.5, 0.1],
      [-10, 20, 1.7, -0.1],
      [-5, 21, 1.6, 0.2],
      [0, 22, 1.7, 0.0],
      [5, 20, 1.55, -0.35],
      [9, 17, 1.6, -0.5],
      [4, 26, 1.5, 0.45],
      [8, 30, 1.45, 0.3],
      [14, 32, 1.5, 0.1],
      [-2, 13, 1.4, 0.1],
      [1, 8, 1.35, -0.2],
    ];
    return pts.map(([x, z, r, rot]) => ({
      x,
      z,
      y: getTerrainHeight(x, z) + 0.08,
      r,
      rot,
    }));
  }, []);

  const { pines, roundTrees, rocks } = useMemo(() => {
    const rand = seededRandom(101);
    const pineList: InstanceTransform[] = [];
    const roundList: InstanceTransform[] = [];
    const rockList: InstanceTransform[] = [];

    for (let i = 0; i < 42; i++) {
      const x = -22 + rand() * 44;
      const z = 4 + rand() * 38;
      const y = getTerrainHeight(x, z);
      if (y < 2.1 || isInsideLake(x, z, 4.5)) continue;
      if (Math.hypot(x - -8, z - 17) < 7.5) continue;
      if (Math.hypot(x - 10, z - 13) < 6.5) continue;
      if (Math.hypot(x - 0, z - 22) < 5.2) continue;

      if (i % 3 === 0) {
        roundList.push({ x, y, z, scale: 0.78 + rand() * 0.48, rotY: rand() * Math.PI * 2 });
      } else {
        pineList.push({ x, y, z, scale: 0.72 + rand() * 0.55, rotY: rand() * Math.PI * 2 });
      }
    }

    for (let i = 0; i < 18; i++) {
      const x = -22 + rand() * 44;
      const z = 3 + rand() * 38;
      const y = getTerrainHeight(x, z);
      if (y < 2.0 || isInsideLake(x, z, 3.5)) continue;
      if (Math.hypot(x - -8, z - 17) < 6) continue;
      if (Math.hypot(x - 10, z - 13) < 5.5) continue;
      rockList.push({
        x,
        y,
        z,
        scale: 0.65 + rand() * 1.15,
        rotY: rand() * Math.PI,
      });
    }

    // Extra iconic hillside pines leading up the central ridge
    for (let i = 0; i < 20; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 12 + rand() * 12;
      const x = 2 + Math.cos(angle) * dist;
      const z = -14 + Math.sin(angle) * dist;
      const y = getTerrainHeight(x, z);
      if (y < 4.5 || y > 13.5) continue;
      if (x > 20 && z < -8) continue; // Keep Military Base clear
      if (x < -12 && z < -18) continue; // Avoid overlapping Dark Forest core
      pineList.push({ x, y, z, scale: 0.75 + rand() * 0.48, rotY: rand() * Math.PI * 2 });
    }

    return { pines: pineList, roundTrees: roundList, rocks: rockList };
  }, []);

  useFrame((_, delta) => {
    if (windmillBladesRef.current) {
      windmillBladesRef.current.rotation.z -= delta * 0.65;
    }
  });

  return (
    <group name="region-green-valley">
      {/* Winding dirt & stepping-stone path */}
      <group name="valley-pathway">
        {pathSteps.map((step, i) => (
          <mesh
            key={i}
            position={[step.x, step.y, step.z]}
            rotation={[0, step.rot, 0]}
            receiveShadow
          >
            <cylinderGeometry args={[step.r, step.r * 1.08, 0.22, 7]} />
            <meshStandardMaterial color="#d4be90" flatShading roughness={0.95} />
          </mesh>
        ))}
      </group>

      {/* Cozy Valley Cottage */}
      <group position={[cottagePos.x, cottagePos.y - 0.15, cottagePos.z]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.2, 3.6, 5.0]} />
          <meshStandardMaterial color={PALETTE.valleyWall} flatShading roughness={0.88} />
        </mesh>
        {/* Pitched terracotta roof */}
        <mesh position={[0, 4.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
          <coneGeometry args={[5.1, 2.5, 4]} />
          <meshStandardMaterial color={PALETTE.valleyRoofRed} flatShading roughness={0.8} />
        </mesh>
        {/* Chimney */}
        <mesh position={[1.5, 4.8, -1.0]} castShadow>
          <boxGeometry args={[0.9, 1.8, 0.9]} />
          <meshStandardMaterial color="#a65f4e" flatShading roughness={0.9} />
        </mesh>
        {/* Door */}
        <mesh position={[0, 1.0, 2.54]}>
          <boxGeometry args={[1.3, 2.0, 0.16]} />
          <meshStandardMaterial color={PALETTE.woodMid} flatShading roughness={0.9} />
        </mesh>
        {/* Windows */}
        {[-1.85, 1.85].map((wx) => (
          <mesh key={wx} position={[wx, 2.0, 2.54]}>
            <boxGeometry args={[1.05, 0.95, 0.14]} />
            <meshStandardMaterial color="#87d8ff" emissive="#2a8bbf" emissiveIntensity={0.25} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {/* Hillside Stylized Windmill */}
      <group position={[windmillPos.x, windmillPos.y - 0.2, windmillPos.z]} rotation={[0, -0.45, 0]}>
        {/* Tapered tower */}
        <mesh position={[0, 3.8, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.35, 2.35, 7.6, 7]} />
          <meshStandardMaterial color="#f0e6d2" flatShading roughness={0.86} />
        </mesh>
        {/* Timber trim band */}
        <mesh position={[0, 2.2, 0]} castShadow>
          <cylinderGeometry args={[2.05, 2.15, 0.45, 7]} />
          <meshStandardMaterial color={PALETTE.woodDark} flatShading roughness={0.9} />
        </mesh>
        {/* Conical wooden cap */}
        <mesh position={[0, 8.65, 0]} castShadow>
          <coneGeometry args={[1.75, 2.2, 7]} />
          <meshStandardMaterial color={PALETTE.valleyRoofRed} flatShading roughness={0.8} />
        </mesh>
        {/* Door */}
        <mesh position={[0, 0.95, 2.15]}>
          <boxGeometry args={[1.1, 1.9, 0.25]} />
          <meshStandardMaterial color={PALETTE.woodMid} flatShading roughness={0.9} />
        </mesh>
        {/* Spinning sails */}
        <group ref={windmillBladesRef} position={[0, 6.95, 1.65]}>
          {[0, 1, 2, 3].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
              <mesh position={[0, 2.2, 0]} castShadow>
                <boxGeometry args={[0.18, 4.4, 0.14]} />
                <meshStandardMaterial color={PALETTE.woodDark} flatShading />
              </mesh>
              <mesh position={[0.42, 2.6, 0.04]} castShadow>
                <boxGeometry args={[0.72, 2.9, 0.06]} />
                <meshStandardMaterial color="#fff8eb" flatShading roughness={0.9} />
              </mesh>
            </group>
          ))}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.45, 6]} />
            <meshStandardMaterial color={PALETTE.woodDark} flatShading />
          </mesh>
        </group>
      </group>

      {/* Low-poly wooden fence line */}
      <group name="valley-fence">
        {[-15, -13, -11, -3, -1, 1].map((fx, idx) => {
          const fz = 22.8;
          const fy = getTerrainHeight(fx, fz);
          return (
            <group key={idx} position={[fx, fy, fz]}>
              <mesh position={[0, 0.55, 0]} castShadow>
                <boxGeometry args={[0.24, 1.15, 0.24]} />
                <meshStandardMaterial color={PALETTE.woodLight} flatShading />
              </mesh>
              {idx !== 2 && idx !== 5 && (
                <mesh position={[1.0, 0.72, 0]} castShadow>
                  <boxGeometry args={[2.0, 0.18, 0.14]} />
                  <meshStandardMaterial color={PALETTE.woodLight} flatShading />
                </mesh>
              )}
            </group>
          );
        })}
      </group>

      <InstancedPineForest
        name="green-valley-pines"
        instances={pines}
        trunkColor={PALETTE.trunk}
        foliageColorA={PALETTE.pineBright}
        foliageColorB={PALETTE.pineMid}
      />
      <InstancedRoundTrees
        name="green-valley-round-trees"
        instances={roundTrees}
        trunkColor={PALETTE.trunk}
        crownColorA={PALETTE.leafWarm}
        crownColorB={PALETTE.leafGolden}
      />
      <InstancedRocks
        name="green-valley-rocks"
        instances={rocks}
        colorA={PALETTE.stoneLight}
        colorB={PALETTE.stoneDark}
      />
    </group>
  );
}
