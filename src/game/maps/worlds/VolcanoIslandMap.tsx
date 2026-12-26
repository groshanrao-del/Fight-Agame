import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTerrainMesh } from '../ProceduralTerrainMesh';
import { MAP_DEFINITION_MAP } from '../mapConfig';

const EMBER_COUNT = 120;

/**
 * Map 5: VOLCANO ISLAND (Level 5)
 * Towering smoking caldera peak, glowing lava pools (REAL environmental hazard
 * zones synchronized with server damage!), basalt bunkers, ash clouds, and embers.
 */
export function VolcanoIslandMap() {
  const embersRef = useRef<THREE.InstancedMesh>(null);
  const lavaPulseRef = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const emberGeo = useMemo(() => new THREE.OctahedronGeometry(0.24, 0), []);
  const hazards = MAP_DEFINITION_MAP['volcano-island'].hazardZones;

  const embers = useMemo(
    () =>
      Array.from({ length: EMBER_COUNT }, () => ({
        angle: Math.random() * Math.PI * 2,
        r: 4 + Math.random() * 52,
        y: 1 + Math.random() * 24,
        speed: 1.5 + Math.random() * 3.0,
      })),
    []
  );

  useEffect(() => {
    return () => {
      emberGeo.dispose();
    };
  }, [emberGeo]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    if (lavaPulseRef.current) {
      lavaPulseRef.current.children.forEach((child, idx) => {
        const s = 1 + Math.sin(t * 2.5 + idx) * 0.025;
        child.scale.set(s, 1, s);
      });
    }
    if (embersRef.current) {
      for (let i = 0; i < EMBER_COUNT; i++) {
        const e = embers[i];
        e.y += e.speed * dt;
        if (e.y > 26) e.y = 2.0;
        dummy.position.set(
          Math.cos(e.angle + t * 0.04) * e.r,
          e.y,
          Math.sin(e.angle + t * 0.04) * e.r
        );
        dummy.rotation.set(t + i, t * 0.6, 0);
        dummy.scale.setScalar(Math.max(0.3, 1 - e.y / 30));
        dummy.updateMatrix();
        embersRef.current.setMatrixAt(i, dummy.matrix);
      }
      embersRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="map-volcano-island">
      <color attach="background" args={['#2b121c']} />
      <fog attach="fog" args={['#4c1e1a', 26, 118]} />

      <hemisphereLight args={['#ff9e6b', '#2b0f14', 0.95]} />
      <directionalLight
        position={[28, 44, 24]}
        intensity={1.75}
        color="#ffc299"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />
      <pointLight position={[0, 22, -4]} intensity={55} distance={48} color="#ff5226" />

      {/* Dark heated sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]} receiveShadow>
        <planeGeometry args={[420, 420]} />
        <meshStandardMaterial color="#1f1721" roughness={0.35} metalness={0.22} />
      </mesh>

      <ProceduralTerrainMesh
        mapId="volcano-island"
        colorFn={(_x, y, _z, out) => {
          if (y > 16.5) out.set('#ff6b2b');
          else if (y > 9.5) out.set('#2c242e');
          else if (y > 4.2) out.set('#3d3238');
          else out.set('#241c24');
        }}
        roughness={0.92}
      />

      {/* Glowing Molten Caldera Core */}
      <mesh position={[0, 17.5, -4]}>
        <cylinderGeometry args={[6.4, 5.2, 2.2, 16]} />
        <meshBasicMaterial color="#ff4a1c" />
      </mesh>
      {/* Rising Volcanic Smoke Plume */}
      <mesh position={[0, 27, -4]}>
        <dodecahedronGeometry args={[6.5, 0]} />
        <meshStandardMaterial color="#2b2126" transparent opacity={0.62} flatShading />
      </mesh>
      <mesh position={[3.5, 34, -2]}>
        <dodecahedronGeometry args={[8.5, 0]} />
        <meshStandardMaterial color="#241c20" transparent opacity={0.48} flatShading />
      </mesh>

      {/* Dangerous Molten Lava Hazard Pools (matches hazardZones exactly!) */}
      <group ref={lavaPulseRef}>
        {hazards.map((hz) => (
          <mesh
            key={hz.id}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[hz.x, hz.id === 'lava-crater' ? 18.2 : 4.28, hz.z]}
          >
            <circleGeometry args={[hz.radius, 24]} />
            <meshBasicMaterial color="#ff4a1c" transparent opacity={0.92} />
          </mesh>
        ))}
      </group>

      {/* Basalt Strongholds & Research Station */}
      {[
        { pos: [-30, 7.2, 18] as [number, number, number], size: [8.8, 5.8, 7.6] as [number, number, number], col: '#2f2733' },
        { pos: [30, 7.2, 16] as [number, number, number], size: [9.0, 6.2, 7.8] as [number, number, number], col: '#28222e' },
        { pos: [28, 10.5, -24] as [number, number, number], size: [5.0, 11.2, 5.0] as [number, number, number], col: '#221b26' },
        { pos: [-28, 7.6, -24] as [number, number, number], size: [8.4, 5.6, 8.0] as [number, number, number], col: '#332933' },
        { pos: [0, 6.8, 28] as [number, number, number], size: [10.0, 5.2, 6.6] as [number, number, number], col: '#3d3942' },
      ].map((b, i) => (
        <group key={i} position={b.pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color={b.col} flatShading roughness={0.78} />
          </mesh>
          <mesh position={[0, b.size[1] * 0.5 + 0.3, 0]}>
            <boxGeometry args={[b.size[0] + 0.4, 0.5, b.size[2] + 0.4]} />
            <meshStandardMaterial color="#1a151c" flatShading />
          </mesh>
          {/* Warning heat vents */}
          <mesh position={[0, 0.4, b.size[2] * 0.52]}>
            <boxGeometry args={[b.size[0] * 0.55, 0.35, 0.14]} />
            <meshBasicMaterial color="#ff622e" />
          </mesh>
        </group>
      ))}

      {/* Rising Volcanic Embers */}
      <instancedMesh ref={embersRef} args={[emberGeo, undefined, EMBER_COUNT]} frustumCulled={false}>
        <meshBasicMaterial color="#ff9040" />
      </instancedMesh>
    </group>
  );
}

export default VolcanoIslandMap;
