import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMultiplayerStore } from './useMultiplayerStore';

/**
 * Stylized 3D Airdrop Crate (Phase 5):
 * Parachute descent, glowing cyan/gold smoke beacon plume, and radar visibility.
 */
export function AirdropCrate() {
  const airdrop = useMultiplayerStore((s) => s.airdrop);
  const smokeRef = useRef<THREE.Mesh>(null);
  const chuteRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (smokeRef.current) {
      smokeRef.current.scale.set(1 + Math.sin(t * 2.5) * 0.14, 1, 1 + Math.cos(t * 2.5) * 0.14);
      smokeRef.current.rotation.y = t * 0.5;
    }
    if (chuteRef.current) {
      chuteRef.current.rotation.z = Math.sin(t * 2.2) * 0.08;
    }
  });

  if (!airdrop || !airdrop.active) return null;

  return (
    <group position={[airdrop.x, airdrop.y, airdrop.z]} name="airdrop-crate">
      {/* Heavy armored supply crate */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 1.38, 1.45]} />
        <meshStandardMaterial color="#d94f3d" flatShading roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[1.52, 0.24, 1.52]} />
        <meshStandardMaterial color="#2b3d54" flatShading />
      </mesh>
      <mesh position={[0, 1.44, 0]}>
        <boxGeometry args={[0.4, 0.12, 0.4]} />
        <meshStandardMaterial color="#ffd859" emissive="#ffaa2b" emissiveIntensity={1.6} />
      </mesh>

      {/* Parachute while descending */}
      {!airdrop.landed && (
        <group ref={chuteRef} position={[0, 2.2, 0]}>
          <mesh position={[0, 2.1, 0]} castShadow>
            <sphereGeometry args={[2.2, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            <meshStandardMaterial color="#f5fbff" flatShading side={THREE.DoubleSide} />
          </mesh>
          {[[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]].map(([sx, sz], i) => (
            <mesh key={i} position={[sx * 0.55, 1.0, sz * 0.55]}>
              <cylinderGeometry args={[0.02, 0.02, 2.4, 4]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          ))}
        </group>
      )}

      {/* Tall translucent smoke beacon pillar when landed */}
      {airdrop.landed && (
        <mesh ref={smokeRef} position={[0, 10.5, 0]}>
          <cylinderGeometry args={[0.65, 0.25, 20, 8]} />
          <meshBasicMaterial color="#ffbe4a" transparent opacity={0.34} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
