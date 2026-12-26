import { useGameStore } from '../../store/useGameStore';
import { getActiveMapColliders } from '../player/PlayerCollision';
import { ISLAND_WORLD_BOUNDARY_RADIUS } from './regionConfig';

/**
 * Optional wireframe debug overlay displaying collision-ready volumes for
 * the currently active map's buildings, towers, landmarks, and outer boundary.
 */
export function CollisionBounds() {
  const showColliders = useGameStore((s) => s.settings.showColliders);
  if (!showColliders) return null;

  const colliders = getActiveMapColliders();

  return (
    <group name="collision-boundaries">
      {/* Island playable perimeter ring */}
      <mesh position={[0, 4.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[ISLAND_WORLD_BOUNDARY_RADIUS, 0.35, 8, 64]} />
        <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.45} />
      </mesh>

      {colliders.map((col) => (
        <mesh key={col.id} position={col.position}>
          {col.shape === 'box' ? (
            <boxGeometry args={col.size} />
          ) : (
            <cylinderGeometry args={[col.size[0], col.size[0], col.size[1], 12]} />
          )}
          <meshBasicMaterial color="#ff47a3" wireframe transparent opacity={0.55} />
        </mesh>
      ))}
    </group>
  );
}
