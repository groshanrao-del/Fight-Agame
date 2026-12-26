import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getMapSupportGroundHeight } from '../game/maps/mapTerrain';
import { CONSUMABLE_CONFIGS } from '../game/items/HealingItems';
import { WEAPON_CONFIGS } from '../game/weapons/WeaponConfig';
import type { ConsumableType, WeaponId } from '../game/types';
import type { SyncedSupplyItem } from './NetworkTypes';
import { useMultiplayerStore } from './useMultiplayerStore';

function SyncedSupplyMesh({ item }: { item: SyncedSupplyItem }) {
  const spinRef = useRef<THREE.Group>(null);
  const mapId = useMultiplayerStore((s) => s.mapId);
  const y = useMemo(() => getMapSupportGroundHeight(mapId, item.x, item.z), [mapId, item.x, item.z]);

  let color = '#36d1ff';
  if (item.category === 'ammo') {
    color = item.itemKey === 'light' ? '#69e8a8' : item.itemKey === 'heavy' ? '#ffae3d' : '#43ccff';
  } else if (item.category === 'consumable') {
    color = CONSUMABLE_CONFIGS[item.itemKey as ConsumableType]?.accentColor ?? '#41d194';
  } else if (item.category === 'weapon') {
    color = WEAPON_CONFIGS[item.itemKey as WeaponId]?.accentColor ?? '#ffae3d';
  } else if (item.category === 'container') {
    color = item.rarity === 'epic' ? '#b86dff' : '#ffbe3d';
  }

  useFrame(({ clock }) => {
    if (spinRef.current) {
      const t = clock.getElapsedTime();
      spinRef.current.rotation.y = t * 1.5;
      spinRef.current.position.y = 0.72 + Math.sin(t * 2.6 + item.x) * 0.12;
    }
  });

  if (item.collected) return null;

  return (
    <group position={[item.x, y, item.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.56, 0.74, 20]} />
        <meshBasicMaterial color={color} transparent opacity={0.8} />
      </mesh>
      <group ref={spinRef} position={[0, 0.72, 0]}>
        {item.category === 'weapon' ? (
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.22, 1.35]} />
            <meshStandardMaterial color="#2f3d4d" flatShading />
          </mesh>
        ) : item.category === 'consumable' && item.itemKey === 'medkit' ? (
          <mesh castShadow>
            <boxGeometry args={[0.66, 0.46, 0.48]} />
            <meshStandardMaterial color="#f5f9fc" flatShading />
          </mesh>
        ) : item.category === 'consumable' && item.itemKey === 'armorPlate' ? (
          <mesh castShadow>
            <octahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} flatShading />
          </mesh>
        ) : (
          <mesh castShadow>
            <boxGeometry args={[0.64, 0.4, 0.46]} />
            <meshStandardMaterial color={color} flatShading />
          </mesh>
        )}
      </group>
    </group>
  );
}

export function MultiplayerSupplyLayer() {
  const supplies = useMultiplayerStore((s) => s.supplies);
  return (
    <group name="multiplayer-supplies">
      {supplies.map((s) => (
        <SyncedSupplyMesh key={s.id} item={s} />
      ))}
    </group>
  );
}
