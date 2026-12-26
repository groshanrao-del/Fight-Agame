import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight, seededRandom } from './terrainMath';

/**
 * Phase 6 Environment Polish:
 * - Stylized stone/timber connecting bridges & lantern posts between regions
 * - Wildflower tufts & instanced grass blades for richer ground detail
 * - Atmospheric gliding seabirds above the central spire
 * - Subtle glowing spores/fireflies inside the Dark Forest clearing
 */
export function EnvironmentDetails() {
  const birdsRef = useRef<THREE.Group>(null);
  const firefliesRef = useRef<THREE.Group>(null);

  const lanterns = useMemo(() => {
    const pts: Array<[number, number]> = [
      [-14, 21],
      [-6, 23],
      [6, 21],
      [16, 28],
      [-26, 13],
      [27, -19],
    ];
    return pts.map(([x, z]) => ({ x, z, y: getTerrainHeight(x, z) }));
  }, []);

  const flowers = useMemo(() => {
    const rand = seededRandom(606);
    const items: Array<{ x: number; y: number; z: number; color: string; scale: number }> = [];
    const colors = ['#ffe169', '#ff9aa2', '#ffffff', '#7ce8ff'];
    for (let i = 0; i < 42; i++) {
      const x = -22 + rand() * 44;
      const z = 4 + rand() * 34;
      const y = getTerrainHeight(x, z);
      if (y < 2.2) continue;
      items.push({
        x,
        y,
        z,
        color: colors[i % colors.length],
        scale: 0.7 + rand() * 0.65,
      });
    }
    return items;
  }, []);

  const fireflies = useMemo(() => {
    const rand = seededRandom(707);
    return Array.from({ length: 16 }, () => ({
      x: -26 + (rand() - 0.5) * 18,
      y: 7.5 + rand() * 3.8,
      z: -32 + (rand() - 0.5) * 18,
      phase: rand() * Math.PI * 2,
    }));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (birdsRef.current) {
      birdsRef.current.rotation.y = t * 0.16;
      birdsRef.current.children.forEach((b, i) => {
        b.position.y = Math.sin(t * 2.2 + i) * 0.7;
      });
    }
    if (firefliesRef.current) {
      firefliesRef.current.children.forEach((f, i) => {
        const base = fireflies[i];
        f.position.y = base.y + Math.sin(t * 1.8 + base.phase) * 0.45;
      });
    }
  });

  const bridgeY = useMemo(() => getTerrainHeight(15.5, 29.0) + 0.25, []);

  return (
    <group name="phase6-environment-details">
      {/* Timber pathway bridge linking Green Valley toward Lake Side */}
      <group position={[15.5, bridgeY, 29.0]} rotation={[0, -0.18, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[6.2, 0.28, 3.0]} />
          <meshStandardMaterial color="#b07d4f" flatShading roughness={0.9} />
        </mesh>
        {[-1.35, 1.35].map((zOff) => (
          <mesh key={zOff} position={[0, 0.52, zOff]} castShadow>
            <boxGeometry args={[6.1, 0.16, 0.16]} />
            <meshStandardMaterial color="#6e4729" flatShading />
          </mesh>
        ))}
      </group>

      {/* Road lantern posts marking routes between regions */}
      {lanterns.map((l, idx) => (
        <group key={idx} position={[l.x, l.y, l.z]}>
          <mesh position={[0, 1.25, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.12, 2.5, 5]} />
            <meshStandardMaterial color="#3c464f" flatShading />
          </mesh>
          <mesh position={[0, 2.58, 0]}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color="#fff1a6" emissive="#ffb733" emissiveIntensity={1.4} />
          </mesh>
        </group>
      ))}

      {/* Stylized valley wildflower tufts */}
      {flowers.map((f, i) => (
        <mesh key={i} position={[f.x, f.y + 0.16, f.z]} scale={f.scale}>
          <dodecahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial color={f.color} flatShading roughness={0.8} />
        </mesh>
      ))}

      {/* Dark Forest atmospheric glowing spores/fireflies */}
      <group ref={firefliesRef} name="forest-fireflies">
        {fireflies.map((ff, i) => (
          <mesh key={i} position={[ff.x, ff.y, ff.z]}>
            <sphereGeometry args={[0.12, 6, 6]} />
            <meshBasicMaterial color="#7affd4" />
          </mesh>
        ))}
      </group>

      {/* Gliding low-poly seabirds circling the central peak */}
      <group ref={birdsRef} position={[2, 30, -14]} name="gliding-birds">
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          const r = 12 + (i % 2) * 5;
          return (
            <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]} rotation={[0, -a, 0]}>
              <mesh position={[-0.38, 0, 0]} rotation={[0, 0, 0.28]}>
                <boxGeometry args={[0.85, 0.06, 0.24]} />
                <meshBasicMaterial color="#f5fbff" />
              </mesh>
              <mesh position={[0.38, 0, 0]} rotation={[0, 0, -0.28]}>
                <boxGeometry args={[0.85, 0.06, 0.24]} />
                <meshBasicMaterial color="#f5fbff" />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}
