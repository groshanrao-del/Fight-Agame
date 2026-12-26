import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSupportGroundHeight } from '../player/PlayerCollision';
import type { AmmoType, ConsumableType } from '../types';
import { CONSUMABLE_CONFIGS } from './HealingItems';

export type WorldItemKind =
  | { category: 'ammo'; ammoType: Exclude<AmmoType, 'none'>; amount: number }
  | { category: 'consumable'; itemType: ConsumableType; amount: number };

export interface WorldSupplyPickup {
  id: string;
  x: number;
  z: number;
  kind: WorldItemKind;
  collected: boolean;
  respawnTimer: number;
}

const AMMO_COLORS: Record<Exclude<AmmoType, 'none'>, string> = {
  light: '#69e8a8',
  medium: '#43ccff',
  heavy: '#ffae3d',
};

function SingleSupplyPickup({ item }: { item: WorldSupplyPickup }) {
  const floatRef = useRef<THREE.Group>(null);
  const y = useMemo(() => getSupportGroundHeight(item.x, item.z), [item.x, item.z]);

  const color =
    item.kind.category === 'ammo'
      ? AMMO_COLORS[item.kind.ammoType]
      : CONSUMABLE_CONFIGS[item.kind.itemType].accentColor;

  useFrame(({ clock }) => {
    if (floatRef.current) {
      const t = clock.getElapsedTime();
      floatRef.current.rotation.y = t * 1.65;
      floatRef.current.position.y = 0.65 + Math.sin(t * 2.8 + item.x) * 0.12;
    }
  });

  if (item.collected) return null;

  return (
    <group position={[item.x, y, item.z]} name={`supply-pickup-${item.id}`}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.52, 0.68, 18]} />
        <meshBasicMaterial color={color} transparent opacity={0.75} />
      </mesh>

      <group ref={floatRef} position={[0, 0.65, 0]}>
        {item.kind.category === 'ammo' ? (
          <>
            <mesh castShadow>
              <boxGeometry args={[0.68, 0.44, 0.46]} />
              <meshStandardMaterial color="#2a3947" flatShading roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.24, 0]}>
              <boxGeometry args={[0.56, 0.08, 0.34]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.1} />
            </mesh>
          </>
        ) : item.kind.itemType === 'medkit' ? (
          <>
            <mesh castShadow>
              <boxGeometry args={[0.66, 0.46, 0.48]} />
              <meshStandardMaterial color="#f5f9fc" flatShading roughness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.25]}>
              <boxGeometry args={[0.3, 0.1, 0.04]} />
              <meshStandardMaterial color="#e84855" emissive="#e84855" emissiveIntensity={0.8} />
            </mesh>
            <mesh position={[0, 0, 0.25]}>
              <boxGeometry args={[0.1, 0.3, 0.04]} />
              <meshStandardMaterial color="#e84855" emissive="#e84855" emissiveIntensity={0.8} />
            </mesh>
          </>
        ) : item.kind.itemType === 'bandage' ? (
          <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.56, 10]} />
            <meshStandardMaterial color="#41d194" flatShading roughness={0.55} />
          </mesh>
        ) : (
          <mesh castShadow>
            <octahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial color="#36d1ff" emissive="#22b8e8" emissiveIntensity={0.95} flatShading />
          </mesh>
        )}
      </group>
    </group>
  );
}

export function SupplyPickupsLayer({ items }: { items: WorldSupplyPickup[] }) {
  return (
    <group name="supply-pickups-layer">
      {items.map((item) => (
        <SingleSupplyPickup key={item.id} item={item} />
      ))}
    </group>
  );
}
