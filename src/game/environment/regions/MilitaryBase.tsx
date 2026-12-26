import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../../materials/palette';
import { getTerrainHeight } from '../terrainMath';

function Watchtower({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Four structural legs */}
      {[
        [-1.35, -1.35],
        [1.35, -1.35],
        [-1.35, 1.35],
        [1.35, 1.35],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 3.8, lz]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 7.6, 0.38]} />
          <meshStandardMaterial color={PALETTE.militarySlate} flatShading roughness={0.8} />
        </mesh>
      ))}
      {/* Cross bracing */}
      <mesh position={[0, 3.6, 1.35]} rotation={[0, 0, 0.55]} castShadow>
        <boxGeometry args={[3.4, 0.2, 0.2]} />
        <meshStandardMaterial color="#3c464f" flatShading />
      </mesh>
      <mesh position={[0, 3.6, -1.35]} rotation={[0, 0, -0.55]} castShadow>
        <boxGeometry args={[3.4, 0.2, 0.2]} />
        <meshStandardMaterial color="#3c464f" flatShading />
      </mesh>
      {/* Deck platform */}
      <mesh position={[0, 7.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 0.45, 4.2]} />
        <meshStandardMaterial color={PALETTE.militaryOlive} flatShading roughness={0.85} />
      </mesh>
      {/* Guard railings */}
      {[
        [0, 8.2, 1.95, 4.1, 0.9, 0.22],
        [0, 8.2, -1.95, 4.1, 0.9, 0.22],
        [1.95, 8.2, 0, 0.22, 0.9, 4.1],
        [-1.95, 8.2, 0, 0.22, 0.9, 4.1],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={PALETTE.militarySlate} flatShading />
        </mesh>
      ))}
      {/* Canopy pillars & roof */}
      {[
        [-1.7, -1.7],
        [1.7, -1.7],
        [-1.7, 1.7],
        [1.7, 1.7],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 9.5, pz]} castShadow>
          <boxGeometry args={[0.25, 2.5, 0.25]} />
          <meshStandardMaterial color="#2f373f" flatShading />
        </mesh>
      ))}
      <mesh position={[0, 10.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.8, 0.42, 4.8]} />
        <meshStandardMaterial color={PALETTE.militaryRoof} flatShading roughness={0.78} />
      </mesh>
      {/* Hazard amber beacon */}
      <mesh position={[0, 11.4, 0]}>
        <sphereGeometry args={[0.28, 8, 8]} />
        <meshStandardMaterial color="#ffc14d" emissive="#ff9f1a" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

/**
 * REGION D: MILITARY BASE
 * Tactical plateau with arched hangar, barracks, dual watchtowers, spinning
 * radar array, helipad, shipping containers, barricades, and open combat yard.
 */
export function MilitaryBase() {
  const radarRef = useRef<THREE.Group>(null);
  const baseY = useMemo(() => getTerrainHeight(36, -22), []);

  useFrame((_, delta) => {
    if (radarRef.current) {
      radarRef.current.rotation.y += delta * 0.9;
    }
  });

  return (
    <group name="region-military-base">
      {/* Concrete tactical apron / open combat area */}
      <mesh position={[36, baseY + 0.08, -22]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 28]} />
        <meshStandardMaterial color="#969ea3" flatShading roughness={0.94} />
      </mesh>

      {/* Painted Helipad */}
      <group position={[36, baseY + 0.14, -22]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[5.4, 24]} />
          <meshStandardMaterial color="#58636d" roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[4.5, 4.95, 24]} />
          <meshStandardMaterial color={PALETTE.militaryAccent} roughness={0.6} />
        </mesh>
        {/* Painted H */}
        <mesh position={[-1.4, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.75, 4.2]} />
          <meshStandardMaterial color="#f5fbff" roughness={0.7} />
        </mesh>
        <mesh position={[1.4, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.75, 4.2]} />
          <meshStandardMaterial color="#f5fbff" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.9, 0.72]} />
          <meshStandardMaterial color="#f5fbff" roughness={0.7} />
        </mesh>
      </group>

      {/* Main Arched Hangar */}
      <group position={[31, baseY - 0.1, -29]}>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[12.8, 4.4, 8.6]} />
          <meshStandardMaterial color={PALETTE.militarySlate} flatShading roughness={0.78} />
        </mesh>
        <mesh position={[0, 4.4, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[4.3, 4.3, 13.0, 10, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color={PALETTE.militaryOlive} flatShading roughness={0.82} />
        </mesh>
        {/* Open bay front frame */}
        <mesh position={[0, 1.85, 4.36]}>
          <boxGeometry args={[8.4, 3.7, 0.16]} />
          <meshStandardMaterial color="#252c33" roughness={0.9} />
        </mesh>
        {/* Hazard stripe bar */}
        <mesh position={[0, 3.9, 4.38]}>
          <boxGeometry args={[8.8, 0.42, 0.18]} />
          <meshStandardMaterial color={PALETTE.militaryAccent} flatShading roughness={0.6} />
        </mesh>
      </group>

      {/* Barracks building */}
      <group position={[45, baseY - 0.1, -24]}>
        <mesh position={[0, 2.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.8, 4.2, 10.6]} />
          <meshStandardMaterial color={PALETTE.militaryOlive} flatShading roughness={0.84} />
        </mesh>
        <mesh position={[0, 4.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[8.3, 0.55, 11.1]} />
          <meshStandardMaterial color={PALETTE.militaryRoof} flatShading roughness={0.8} />
        </mesh>
        {[-2.8, 0, 2.8].map((wz) => (
          <mesh key={wz} position={[-3.95, 2.4, wz]}>
            <boxGeometry args={[0.14, 1.0, 1.5]} />
            <meshStandardMaterial color="#75d3f5" emissive="#1c6882" emissiveIntensity={0.25} />
          </mesh>
        ))}
        {/* Roof Radar Dish */}
        <group position={[0, 4.7, -2.5]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.42, 1.7, 6]} />
            <meshStandardMaterial color="#cfd8de" flatShading />
          </mesh>
          <group ref={radarRef} position={[0, 1.9, 0]}>
            <mesh rotation={[0.5, 0, 0]} castShadow>
              <cylinderGeometry args={[1.6, 0.35, 0.55, 8]} />
              <meshStandardMaterial color="#e8f1f5" flatShading roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.5, 0.65]}>
              <cylinderGeometry args={[0.08, 0.08, 1.0, 5]} />
              <meshStandardMaterial color={PALETTE.militaryAccent} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Dual Watchtowers */}
      <Watchtower position={[23, baseY - 0.1, -14]} />
      <Watchtower position={[47, baseY - 0.1, -12]} />

      {/* Shipping Containers / Storage Structures */}
      <group position={[35, baseY, -11]}>
        <mesh position={[-2.2, 1.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 2.5, 2.2]} />
          <meshStandardMaterial color="#c95e3a" flatShading roughness={0.78} />
        </mesh>
        <mesh position={[2.6, 1.25, 0.2]} rotation={[0, -0.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 2.5, 2.2]} />
          <meshStandardMaterial color="#3b759e" flatShading roughness={0.78} />
        </mesh>
        <mesh position={[-2.2, 3.6, 0.05]} rotation={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.2, 2.2, 2.1]} />
          <meshStandardMaterial color={PALETTE.militaryAccent} flatShading roughness={0.78} />
        </mesh>
      </group>

      {/* Sandbag/Concrete cover barricades in open yard */}
      {[
        [27, -21, 0.3],
        [32, -16, -0.2],
        [40, -17, 0.15],
      ].map(([bx, bz, rot], i) => (
        <mesh key={i} position={[bx, baseY + 0.6, bz]} rotation={[0, rot, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 1.2, 0.75]} />
          <meshStandardMaterial color="#b09e7d" flatShading roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
