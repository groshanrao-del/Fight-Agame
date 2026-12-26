import { Html } from '@react-three/drei';
import { useMultiplayerStore } from './useMultiplayerStore';

/**
 * Stylized low-poly cartoon Island Buggy vehicles (Phase 5).
 * Syncs position, steering yaw, health bar, occupancy, and destroyed state from Colyseus.
 */
export function VehiclesLayer() {
  const vehicles = useMultiplayerStore((s) => s.vehicles);

  return (
    <group name="vehicles-layer">
      {vehicles.map((v) => {
        const hpPct = Math.max(0, Math.min(100, (v.health / v.maxHealth) * 100));
        return (
          <group
            key={v.id}
            position={[v.x, v.y, v.z]}
            rotation={[0, v.yaw, 0]}
            name={`vehicle-${v.id}`}
          >
            {/* Chassis body */}
            <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.1, 0.65, 3.6]} />
              <meshStandardMaterial
                color={v.destroyed ? '#33363b' : v.id === 'buggy-gv' ? '#24a8db' : '#e88b3a'}
                flatShading
                roughness={0.5}
              />
            </mesh>
            {/* Roll cage / cab roof */}
            <mesh position={[0, 1.48, 0.15]} castShadow>
              <boxGeometry args={[1.75, 0.16, 1.85]} />
              <meshStandardMaterial color={v.destroyed ? '#25282c' : '#1b2c3f'} flatShading />
            </mesh>
            {[[-0.82, -0.7], [0.82, -0.7], [-0.82, 0.95], [0.82, 0.95]].map(([px, pz], i) => (
              <mesh key={i} position={[px, 1.15, pz]} castShadow>
                <boxGeometry args={[0.14, 0.72, 0.14]} />
                <meshStandardMaterial color="#1f2d3a" flatShading />
              </mesh>
            ))}
            {/* Headlights */}
            {!v.destroyed &&
              [-0.68, 0.68].map((lx) => (
                <mesh key={lx} position={[lx, 0.82, -1.82]}>
                  <boxGeometry args={[0.38, 0.18, 0.08]} />
                  <meshStandardMaterial color="#fff7cc" emissive="#ffd966" emissiveIntensity={1.6} />
                </mesh>
              ))}
            {/* 4 Chunky Cartoon Wheels */}
            {[[-1.12, -1.15], [1.12, -1.15], [-1.12, 1.15], [1.12, 1.15]].map(([wx, wz], i) => (
              <mesh key={i} position={[wx, 0.48, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.48, 0.48, 0.42, 10]} />
                <meshStandardMaterial color="#1d2228" flatShading roughness={0.9} />
              </mesh>
            ))}

            {/* Floating vehicle label & HP bar */}
            <Html position={[0, 2.25, 0]} center zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
              <div className="remote-plate">
                <div className="remote-plate__name">
                  {v.destroyed ? `${v.name} (WRECK)` : v.name}
                </div>
                {!v.destroyed && (
                  <div className="remote-bar remote-bar--armor">
                    <div style={{ width: `${hpPct}%` }} />
                  </div>
                )}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
