import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTerrainMesh } from '../ProceduralTerrainMesh';
import { getMapTerrainHeight } from '../mapTerrain';

const DUST_COUNT = 160;
const CACTUS_COUNT = 34;

/**
 * Map 2: DESERT STORM (Level 2)
 * Sweeping wind-carved sand dunes, adobe town, abandoned depot, rocky mesas,
 * central sandstone spire, oasis pool, cacti, and swirling sandstorm haze.
 */
export function DesertStormMap() {
  const dustRef = useRef<THREE.InstancedMesh>(null);
  const cactiRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const dustGeo = useMemo(() => new THREE.OctahedronGeometry(0.45, 0), []);
  const cactusGeo = useMemo(() => new THREE.CylinderGeometry(0.28, 0.36, 2.8, 6), []);

  const dustSeeds = useMemo(
    () =>
      Array.from({ length: DUST_COUNT }, () => ({
        x: (Math.random() - 0.5) * 120,
        y: 2 + Math.random() * 14,
        z: (Math.random() - 0.5) * 120,
        speed: 8 + Math.random() * 9,
        scale: 0.4 + Math.random() * 0.9,
      })),
    []
  );

  const cactusSpots = useMemo(() => {
    const spots: Array<[number, number, number]> = [];
    for (let i = 0; i < CACTUS_COUNT; i++) {
      const a = (i / CACTUS_COUNT) * Math.PI * 2 * 2.3;
      const r = 16 + ((i * 19) % 38);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.hypot(x + 26, z - 16) < 12 || Math.hypot(x - 26, z - 18) < 12) continue;
      spots.push([x, getMapTerrainHeight('desert-storm', x, z), z]);
    }
    return spots;
  }, []);

  useEffect(() => {
    if (cactiRef.current) {
      cactusSpots.forEach(([x, y, z], i) => {
        dummy.position.set(x, y + 1.35, z);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.scale.setScalar(0.85 + (i % 3) * 0.25);
        dummy.updateMatrix();
        cactiRef.current!.setMatrixAt(i, dummy.matrix);
      });
      cactiRef.current.instanceMatrix.needsUpdate = true;
    }
    return () => {
      dustGeo.dispose();
      cactusGeo.dispose();
    };
  }, [cactusSpots, dummy, dustGeo, cactusGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!dustRef.current) return;
    for (let i = 0; i < DUST_COUNT; i++) {
      const p = dustSeeds[i];
      p.x += p.speed * dt;
      p.z += p.speed * 0.35 * dt;
      if (p.x > 64) p.x = -64;
      if (p.z > 64) p.z = -64;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.x * 0.08, p.z * 0.08, 0);
      dummy.scale.set(p.scale * 2.2, p.scale * 0.55, p.scale * 0.7);
      dummy.updateMatrix();
      dustRef.current.setMatrixAt(i, dummy.matrix);
    }
    dustRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="map-desert-storm">
      <color attach="background" args={['#c88d48']} />
      <fog attach="fog" args={['#dfb06c', 30, 118]} />

      <hemisphereLight args={['#ffe1a6', '#7d4a22', 1.15]} />
      <directionalLight
        position={[38, 46, 26]}
        intensity={2.1}
        color="#ffd28a"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />

      {/* Surrounding desert haze ocean bed */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]} receiveShadow>
        <planeGeometry args={[420, 420]} />
        <meshStandardMaterial color="#b07538" roughness={1} />
      </mesh>

      <ProceduralTerrainMesh
        mapId="desert-storm"
        colorFn={(x, y, z, out) => {
          if (y < 2.2) out.set('#965c2e');
          else if (Math.hypot(x, z) < 9.5) out.set('#c4a969');
          else if (y > 9.5) out.set('#8f4c2c');
          else if (y > 5.8) out.set('#d9934c');
          else out.set('#e8ba72');
        }}
      />

      {/* Central Oasis Water Pool */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 3.05, 0]} receiveShadow>
        <circleGeometry args={[6.8, 24]} />
        <meshStandardMaterial color="#27a8b8" roughness={0.18} metalness={0.12} transparent opacity={0.9} />
      </mesh>

      {/* Sandstone Mesas (match ds-monolith-1 / ds-monolith-2) */}
      <mesh position={[-42, 11.0, -34]} castShadow receiveShadow>
        <cylinderGeometry args={[7.2, 10.0, 18.0, 7]} />
        <meshStandardMaterial color="#a65b32" flatShading roughness={0.9} />
      </mesh>
      <mesh position={[42, 11.0, -34]} castShadow receiveShadow>
        <cylinderGeometry args={[7.5, 10.4, 18.5, 7]} />
        <meshStandardMaterial color="#9c512c" flatShading roughness={0.9} />
      </mesh>

      {/* Central Sandstone Spire */}
      <mesh position={[0, 8.2, -14]} castShadow receiveShadow>
        <cylinderGeometry args={[1.6, 3.8, 10.2, 6]} />
        <meshStandardMaterial color="#ba6f3e" flatShading roughness={0.86} />
      </mesh>

      {/* Desert Town Adobe Houses */}
      {[
        { pos: [-26, 6.2, 16] as [number, number, number], size: [8.4, 5.8, 7.2] as [number, number, number], col: '#e3b278', roof: '#c45b33' },
        { pos: [-20, 6.0, 26] as [number, number, number], size: [6.8, 4.8, 6.2] as [number, number, number], col: '#d99a5e', roof: '#2d7c8a' },
        { pos: [-36, 6.2, 6] as [number, number, number], size: [7.6, 5.2, 6.5] as [number, number, number], col: '#ebd0a2', roof: '#b54c2e' },
        { pos: [26, 6.4, 18] as [number, number, number], size: [10.0, 5.6, 7.4] as [number, number, number], col: '#b5a28c', roof: '#786858' },
        { pos: [34, 6.0, 6] as [number, number, number], size: [6.6, 4.6, 6.6] as [number, number, number], col: '#a89681', roof: '#5e5144' },
        { pos: [22, 6.6, -24] as [number, number, number], size: [8.2, 5.6, 7.6] as [number, number, number], col: '#c7a47b', roof: '#8f6342' },
        { pos: [-24, 6.8, -22] as [number, number, number], size: [8.6, 5.8, 7.0] as [number, number, number], col: '#b88f67', roof: '#754e32' },
      ].map((b, i) => (
        <group key={i} position={b.pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color={b.col} flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, b.size[1] * 0.5 + 0.35, 0]} castShadow>
            <boxGeometry args={[b.size[0] + 0.6, 0.7, b.size[2] + 0.6]} />
            <meshStandardMaterial color={b.roof} flatShading roughness={0.8} />
          </mesh>
          {/* Doorway accent */}
          <mesh position={[0, -b.size[1] * 0.25, b.size[2] * 0.51]}>
            <boxGeometry args={[1.6, 2.5, 0.14]} />
            <meshStandardMaterial color="#422a1b" flatShading />
          </mesh>
        </group>
      ))}

      {/* Instanced Desert Cacti */}
      <instancedMesh ref={cactiRef} args={[cactusGeo, undefined, cactusSpots.length]} castShadow>
        <meshStandardMaterial color="#3c8a47" flatShading roughness={0.8} />
      </instancedMesh>

      {/* Swirling Sandstorm Dust Particles */}
      <instancedMesh ref={dustRef} args={[dustGeo, undefined, DUST_COUNT]} frustumCulled={false}>
        <meshBasicMaterial color="#f5d491" transparent opacity={0.28} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

export default DesertStormMap;
