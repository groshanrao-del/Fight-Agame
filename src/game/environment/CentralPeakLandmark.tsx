import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './terrainMath';

/**
 * Iconic central peak spire landmark (inspired by the artistic reference),
 * crowned with a stylized rotating wind-turbine beacon visible from anywhere on the island.
 */
export function CentralPeakLandmark() {
  const rotorRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const x = 2;
  const z = -14;
  const y = getTerrainHeight(x, z);

  useFrame(({ clock }, delta) => {
    if (rotorRef.current) {
      rotorRef.current.rotation.z -= delta * 1.45;
    }
    if (beaconRef.current) {
      const mat = beaconRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.1 + Math.sin(clock.getElapsedTime() * 3.2) * 0.5;
    }
  });

  return (
    <group name="central-peak-landmark" position={[x, y - 0.5, z]}>
      {/* Stone base plinth */}
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.6, 2.2, 1.8, 7]} />
        <meshStandardMaterial color="#87959e" flatShading roughness={0.9} />
      </mesh>
      {/* Turbine mast */}
      <mesh position={[0, 4.1, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.36, 6.2, 6]} />
        <meshStandardMaterial color="#eef6fb" flatShading roughness={0.5} />
      </mesh>
      {/* Nacelle */}
      <mesh position={[0, 7.1, 0.2]} castShadow>
        <boxGeometry args={[0.7, 0.65, 1.35]} />
        <meshStandardMaterial color="#f5fbff" flatShading roughness={0.4} />
      </mesh>
      {/* Glowing cyan beacon */}
      <mesh ref={beaconRef} position={[0, 7.72, -0.05]}>
        <octahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial color="#70f3ff" emissive="#2ae0ff" emissiveIntensity={1.2} />
      </mesh>
      {/* Rotating blades */}
      <group ref={rotorRef} position={[0, 7.1, 0.92]}>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
            <mesh position={[0, 1.9, 0]} castShadow>
              <boxGeometry args={[0.28, 3.6, 0.08]} />
              <meshStandardMaterial color="#ffffff" flatShading roughness={0.45} />
            </mesh>
          </group>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.32, 0.55, 6]} />
          <meshStandardMaterial color="#35d4ff" flatShading roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}
