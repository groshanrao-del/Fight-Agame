import { IslandEnvironment } from '../../environment/IslandEnvironment';

interface GreenValleyMapProps {
  showMarkers?: boolean;
}

/**
 * Map 1: GREEN VALLEY (Level 1)
 * Reuses the rich Phase 1 multi-region island and adds a stylized wooden
 * valley footbridge spanning the south meadow trail.
 */
export function GreenValleyMap({ showMarkers = false }: GreenValleyMapProps) {
  return (
    <group name="map-green-valley">
      <IslandEnvironment showMarkers={showMarkers} />

      {/* Valley wooden footbridge landmark (matches mapTerrain support at x in [-2.4,2.4], z in [29.5,37.5]) */}
      <group position={[0, 4.92, 33.5]}>
        <mesh position={[0, 0, 0]} receiveShadow castShadow>
          <boxGeometry args={[4.8, 0.28, 8.2]} />
          <meshStandardMaterial color="#8f5c38" flatShading roughness={0.85} />
        </mesh>
        {/* Rail posts */}
        {[-3.4, -1.1, 1.1, 3.4].map((pz) => (
          <group key={pz}>
            <mesh position={[-2.2, 0.58, pz]} castShadow>
              <boxGeometry args={[0.24, 1.05, 0.24]} />
              <meshStandardMaterial color="#684023" flatShading />
            </mesh>
            <mesh position={[2.2, 0.58, pz]} castShadow>
              <boxGeometry args={[0.24, 1.05, 0.24]} />
              <meshStandardMaterial color="#684023" flatShading />
            </mesh>
          </group>
        ))}
        <mesh position={[-2.2, 0.95, 0]} castShadow>
          <boxGeometry args={[0.18, 0.16, 7.6]} />
          <meshStandardMaterial color="#754a2a" flatShading />
        </mesh>
        <mesh position={[2.2, 0.95, 0]} castShadow>
          <boxGeometry args={[0.18, 0.16, 7.6]} />
          <meshStandardMaterial color="#754a2a" flatShading />
        </mesh>
        {/* Shallow decorative stream underneath */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]}>
          <planeGeometry args={[12.5, 4.2]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.78} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

export default GreenValleyMap;
