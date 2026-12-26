import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTerrainMesh } from '../ProceduralTerrainMesh';
import { getMapTerrainHeight } from '../mapTerrain';

const SNOW_COUNT = 220;
const PINE_COUNT = 44;

/**
 * Map 4: FROZEN FORTRESS (Level 4)
 * Snow-blanketed terrain, fortified military citadel & hangars, frozen ice lake,
 * jagged northern snow mountains, snow-dusted pines, and falling blizzard snow.
 */
export function FrozenFortressMap() {
  const snowRef = useRef<THREE.InstancedMesh>(null);
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const pinesRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const flakeGeo = useMemo(() => new THREE.OctahedronGeometry(0.18, 0), []);
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.24, 0.34, 2.4, 6), []);
  const pineGeo = useMemo(() => new THREE.ConeGeometry(1.9, 5.0, 6), []);

  const flakes = useMemo(
    () =>
      Array.from({ length: SNOW_COUNT }, () => ({
        x: (Math.random() - 0.5) * 124,
        y: Math.random() * 28,
        z: (Math.random() - 0.5) * 124,
        vy: 3.4 + Math.random() * 3.8,
        vx: 2.2 + Math.random() * 2.5,
      })),
    []
  );

  const pineSpots = useMemo(() => {
    const out: Array<[number, number, number]> = [];
    for (let i = 0; i < PINE_COUNT; i++) {
      const a = (i / PINE_COUNT) * Math.PI * 2;
      const r = 34 + (i % 3) * 7;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.hypot(x + 18, z - 4) < 14 || z < -28) continue;
      out.push([x, getMapTerrainHeight('frozen-fortress', x, z), z]);
    }
    return out;
  }, []);

  useEffect(() => {
    pineSpots.forEach(([x, y, z], i) => {
      dummy.position.set(x, y + 1.1, z);
      dummy.rotation.set(0, i, 0);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      trunksRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 4.1, z);
      dummy.updateMatrix();
      pinesRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunksRef.current) trunksRef.current.instanceMatrix.needsUpdate = true;
    if (pinesRef.current) pinesRef.current.instanceMatrix.needsUpdate = true;

    return () => {
      flakeGeo.dispose();
      trunkGeo.dispose();
      pineGeo.dispose();
    };
  }, [pineSpots, dummy, flakeGeo, trunkGeo, pineGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!snowRef.current) return;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const f = flakes[i];
      f.y -= f.vy * dt;
      f.x += f.vx * dt;
      if (f.y < 1.5) f.y = 26;
      if (f.x > 64) f.x = -64;
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(f.y * 0.4, f.x * 0.3, 0);
      dummy.scale.setScalar(0.85);
      dummy.updateMatrix();
      snowRef.current.setMatrixAt(i, dummy.matrix);
    }
    snowRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="map-frozen-fortress">
      <color attach="background" args={['#9ec8e8']} />
      <fog attach="fog" args={['#c4e2f7', 26, 118]} />

      <hemisphereLight args={['#eef8ff', '#5d7c99', 1.2]} />
      <directionalLight
        position={[32, 48, 30]}
        intensity={1.9}
        color="#f5fbff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />

      {/* Frozen sea surrounding map */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]} receiveShadow>
        <planeGeometry args={[420, 420]} />
        <meshStandardMaterial color="#3c6e91" roughness={0.28} metalness={0.18} />
      </mesh>

      <ProceduralTerrainMesh
        mapId="frozen-fortress"
        colorFn={(x, y, z, out) => {
          if (Math.hypot(x + 18, z - 4) < 11.5) out.set('#93dbff');
          else if (y > 10.5) out.set('#8ca6bd');
          else if (y > 5.0) out.set('#ebf5ff');
          else out.set('#c9dff0');
        }}
        roughness={0.82}
      />

      {/* Frozen Ice Lake Surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-18, 3.48, 4]} receiveShadow>
        <circleGeometry args={[12.0, 28]} />
        <meshStandardMaterial color="#a5e6ff" roughness={0.12} metalness={0.28} />
      </mesh>

      {/* Military Fortress Buildings */}
      {[
        { pos: [0, 8.8, -22] as [number, number, number], size: [18.0, 8.2, 11.0] as [number, number, number], col: '#5a6a7d', roof: '#e2f0fc' },
        { pos: [30, 8.0, -8] as [number, number, number], size: [12.0, 6.8, 9.6] as [number, number, number], col: '#4f5e70', roof: '#d6e9f7' },
        { pos: [-30, 7.6, -16] as [number, number, number], size: [10.0, 5.8, 9.0] as [number, number, number], col: '#526275', roof: '#dcecf7' },
        { pos: [-20, 11.0, -32] as [number, number, number], size: [4.2, 12.0, 4.2] as [number, number, number], col: '#3e4e61', roof: '#7ad8ff' },
        { pos: [20, 11.0, -32] as [number, number, number], size: [4.2, 12.0, 4.2] as [number, number, number], col: '#3e4e61', roof: '#7ad8ff' },
        { pos: [28, 6.5, 22] as [number, number, number], size: [8.4, 5.2, 7.2] as [number, number, number], col: '#5b6c80', roof: '#e8f5ff' },
        { pos: [-14, 6.5, 32] as [number, number, number], size: [8.0, 4.4, 3.2] as [number, number, number], col: '#465669', roof: '#d4e8f7' },
        { pos: [14, 6.5, 32] as [number, number, number], size: [8.0, 4.4, 3.2] as [number, number, number], col: '#465669', roof: '#d4e8f7' },
      ].map((b, i) => (
        <group key={i} position={b.pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color={b.col} flatShading roughness={0.58} metalness={0.18} />
          </mesh>
          <mesh position={[0, b.size[1] * 0.5 + 0.35, 0]} castShadow>
            <boxGeometry args={[b.size[0] + 0.5, 0.7, b.size[2] + 0.5]} />
            <meshStandardMaterial color={b.roof} flatShading roughness={0.7} />
          </mesh>
          {/* Ice beacon accent strip */}
          <mesh position={[0, b.size[1] * 0.25, b.size[2] * 0.51]}>
            <boxGeometry args={[b.size[0] * 0.55, 0.35, 0.12]} />
            <meshBasicMaterial color="#7ef0ff" />
          </mesh>
        </group>
      ))}

      {/* Snow-Dusted Pines */}
      <instancedMesh ref={trunksRef} args={[trunkGeo, undefined, pineSpots.length]} castShadow>
        <meshStandardMaterial color="#4a382c" flatShading />
      </instancedMesh>
      <instancedMesh ref={pinesRef} args={[pineGeo, undefined, pineSpots.length]} castShadow>
        <meshStandardMaterial color="#b9d6e0" flatShading roughness={0.78} />
      </instancedMesh>

      {/* Falling Snowstorm Blizzard */}
      <instancedMesh ref={snowRef} args={[flakeGeo, undefined, SNOW_COUNT]} frustumCulled={false}>
        <meshBasicMaterial color="#ffffff" transparent opacity={0.82} />
      </instancedMesh>
    </group>
  );
}

export default FrozenFortressMap;
