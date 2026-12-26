import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../../materials/palette';
import {
  InstancedPineForest,
  InstancedRocks,
  type InstanceTransform,
} from '../InstancedFoliage';
import { getTerrainHeight, seededRandom } from '../terrainMath';

/**
 * REGION C: DARK FOREST
 * Dense stylized deep-emerald evergreens, mossy cover rocks, fallen logs,
 * and an atmospheric open shrine clearing with glowing cyan rune crystals.
 */
export function DarkForest() {
  const crystalRef = useRef<THREE.Mesh>(null);
  const shrineX = -26;
  const shrineZ = -32;
  const shrineY = getTerrainHeight(shrineX, shrineZ);

  const { pines, rocks, logs } = useMemo(() => {
    const rand = seededRandom(303);
    const pineList: InstanceTransform[] = [];
    const rockList: InstanceTransform[] = [];
    const logList: Array<{ x: number; y: number; z: number; rotY: number }> = [];

    // Dense ring of dark pines surrounding the small open shrine clearing
    for (let i = 0; i < 88; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 7.8 + Math.sqrt(rand()) * 20;
      const x = shrineX + Math.cos(angle) * dist;
      const z = shrineZ + Math.sin(angle) * dist;
      const y = getTerrainHeight(x, z);
      if (y < 2.2) continue;
      // Keep central peak ridge & Desert Town clear
      if (Math.hypot(x - 2, z + 14) < 12) continue;
      if (z > -7) continue;

      pineList.push({
        x,
        y,
        z,
        scale: 0.8 + rand() * 0.65,
        scaleY: 0.95 + rand() * 0.72,
        rotY: rand() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 24; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 6.2 + rand() * 19;
      const x = shrineX + Math.cos(angle) * dist;
      const z = shrineZ + Math.sin(angle) * dist;
      const y = getTerrainHeight(x, z);
      if (y < 2.0 || z > -8) continue;
      rockList.push({
        x,
        y,
        z,
        scale: 0.85 + rand() * 1.45,
        rotY: rand() * Math.PI,
      });
    }

    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + 0.4;
      const dist = 9.5 + rand() * 6;
      const x = shrineX + Math.cos(angle) * dist;
      const z = shrineZ + Math.sin(angle) * dist;
      logList.push({ x, y: getTerrainHeight(x, z) + 0.25, z, rotY: rand() * Math.PI });
    }

    return { pines: pineList, rocks: rockList, logs: logList };
  }, []);

  useFrame(({ clock }) => {
    if (crystalRef.current) {
      const t = clock.getElapsedTime();
      crystalRef.current.position.y = 2.65 + Math.sin(t * 2.1) * 0.22;
      crystalRef.current.rotation.y = t * 0.9;
    }
  });

  return (
    <group name="region-dark-forest">
      {/* Open shrine clearing with standing stones */}
      <group position={[shrineX, shrineY - 0.1, shrineZ]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]} receiveShadow>
          <circleGeometry args={[6.0, 12]} />
          <meshStandardMaterial color="#445c50" flatShading roughness={0.96} />
        </mesh>
        {/* Central altar pedestal */}
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.35, 1.8, 1.3, 6]} />
          <meshStandardMaterial color="#586970" flatShading roughness={0.9} />
        </mesh>
        {/* Floating glowing forest crystal */}
        <mesh ref={crystalRef} position={[0, 2.65, 0]} castShadow>
          <octahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial
            color="#80ffdf"
            emissive="#19d4a5"
            emissiveIntensity={1.25}
            roughness={0.2}
          />
        </mesh>
        {/* Standing rune pillars */}
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 4.5, 0, Math.sin(a) * 4.5]} rotation={[0, -a, 0]}>
              <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.9, 3.0, 0.65]} />
                <meshStandardMaterial color="#4f5f66" flatShading roughness={0.92} />
              </mesh>
              <mesh position={[0, 1.7, 0.34]}>
                <boxGeometry args={[0.18, 1.2, 0.08]} />
                <meshStandardMaterial color="#4cf0cb" emissive="#1ed6ab" emissiveIntensity={0.95} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Fallen logs for natural cover */}
      <group name="fallen-logs">
        {logs.map((log, i) => (
          <mesh
            key={i}
            position={[log.x, log.y, log.z]}
            rotation={[0, log.rotY, Math.PI / 2]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.35, 0.42, 3.4, 6]} />
            <meshStandardMaterial color={PALETTE.trunkDark} flatShading roughness={0.96} />
          </mesh>
        ))}
      </group>

      <InstancedPineForest
        name="dark-forest-pines"
        instances={pines}
        trunkColor={PALETTE.trunkDark}
        foliageColorA={PALETTE.forestPineA}
        foliageColorB={PALETTE.forestPineB}
      />
      <InstancedRocks
        name="dark-forest-rocks"
        instances={rocks}
        colorA="#495a58"
        colorB="#39474a"
      />
    </group>
  );
}
