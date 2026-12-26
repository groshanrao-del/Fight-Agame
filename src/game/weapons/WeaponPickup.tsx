import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSupportGroundHeight } from '../player/PlayerCollision';
import type { WeaponId } from '../types';
import { WEAPON_CONFIGS } from './WeaponConfig';

export interface WorldWeaponDrop {
  id: string;
  weaponId: WeaponId;
  x: number;
  z: number;
  dropGrace: number; // Prevents instant re-pickup after pressing G
}

interface WeaponPickupsLayerProps {
  drops: WorldWeaponDrop[];
}

function SingleWeaponPickup({ drop }: { drop: WorldWeaponDrop }) {
  const spinRef = useRef<THREE.Group>(null);
  const y = useMemo(() => getSupportGroundHeight(drop.x, drop.z), [drop.x, drop.z]);
  const def = WEAPON_CONFIGS[drop.weaponId];

  useFrame(({ clock }) => {
    if (spinRef.current) {
      const t = clock.getElapsedTime();
      spinRef.current.rotation.y = t * 1.4;
      spinRef.current.position.y = 0.95 + Math.sin(t * 2.6) * 0.14;
    }
  });

  return (
    <group position={[drop.x, y, drop.z]} name={`weapon-pickup-${drop.id}`}>
      {/* Glowing ground beacon ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.72, 0.92, 24]} />
        <meshBasicMaterial color={def.accentColor} transparent opacity={0.78} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <circleGeometry args={[0.72, 24]} />
        <meshBasicMaterial color={def.accentColor} transparent opacity={0.14} />
      </mesh>

      {/* Stylized rotating weapon icon mesh */}
      <group ref={spinRef} position={[0, 0.95, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.22, drop.weaponId === 'sniper-rifle' ? 1.45 : drop.weaponId === 'pistol' ? 0.65 : 1.1]} />
          <meshStandardMaterial color={def.color} flatShading roughness={0.4} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.14, 0.08, 0.42]} />
          <meshStandardMaterial color={def.accentColor} emissive={def.accentColor} emissiveIntensity={1.5} />
        </mesh>
      </group>
    </group>
  );
}

export function WeaponPickupsLayer({ drops }: WeaponPickupsLayerProps) {
  return (
    <group name="weapon-pickups-layer">
      {drops.map((drop) => (
        <SingleWeaponPickup key={drop.id} drop={drop} />
      ))}
    </group>
  );
}
