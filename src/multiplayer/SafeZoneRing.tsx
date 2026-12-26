import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMultiplayerStore } from './useMultiplayerStore';

/**
 * 3D Server-Synchronized Shrinking Safe Zone visualization.
 * Renders the towering translucent storm wall around the current safe zone
 * plus the bright white target ring for the next zone.
 */
export function SafeZoneRing() {
  const wallRef = useRef<THREE.Mesh>(null);
  const safeZone = useMultiplayerStore((s) => s.safeZone);

  useFrame(({ clock }) => {
    if (wallRef.current) {
      const mat = wallRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.16 + Math.sin(clock.getElapsedTime() * 2.2) * 0.04;
    }
  });

  return (
    <group name="safe-zone-system">
      {/* Current Shrinking Storm Barrier Wall */}
      <mesh
        ref={wallRef}
        position={[safeZone.centerX, 18, safeZone.centerZ]}
      >
        <cylinderGeometry args={[safeZone.radius, safeZone.radius, 52, 48, 1, true]} />
        <meshBasicMaterial
          color={safeZone.shrinking ? '#ff3f7f' : '#26d6ff'}
          side={THREE.DoubleSide}
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>

      {/* Current Zone Crisp Perimeter Halo */}
      <mesh
        position={[safeZone.centerX, 7.2, safeZone.centerZ]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[safeZone.radius, 0.35, 6, 64]} />
        <meshBasicMaterial color={safeZone.shrinking ? '#ff5c93' : '#3ee6ff'} />
      </mesh>

      {/* Next Safe Zone Indicator Ring */}
      {safeZone.nextRadius < safeZone.radius && (
        <mesh
          position={[safeZone.nextCenterX, 6.8, safeZone.nextCenterZ]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[safeZone.nextRadius, 0.22, 6, 48]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.78} />
        </mesh>
      )}
    </group>
  );
}
