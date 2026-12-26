import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../materials/palette';
import {
  LAKE_CENTER,
  LAKE_LEVEL,
  LAKE_RADIUS,
  WATER_LEVEL,
  getCoastRadius,
  seededRandom,
} from './terrainMath';

/**
 * Stylized low-poly ocean with animated gentle waves, turquoise shallow coastal
 * apron, white animated foam rings, offshore rocky islets, and the elevated
 * inland freshwater lake for Lake Side.
 */
export function WaterAndShore() {
  const oceanRef = useRef<THREE.Mesh>(null);
  const foamGroupRef = useRef<THREE.Group>(null);
  const lakeRef = useRef<THREE.Mesh>(null);

  const shallowGeo = useMemo(() => {
    const segs = 64;
    const shape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const r = getCoastRadius(a) + 7.5;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  const foamGeo = useMemo(() => {
    const segs = 72;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const r = getCoastRadius(a) + 0.9;
      points.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(points, true);
    return new THREE.TubeGeometry(curve, 110, 0.72, 6, true);
  }, []);

  const foamOuterGeo = useMemo(() => {
    const segs = 72;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const r = getCoastRadius(a) + 3.8;
      points.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(points, true);
    return new THREE.TubeGeometry(curve, 110, 0.36, 5, true);
  }, []);

  const seaRocks = useMemo(() => {
    const rand = seededRandom(31415);
    const items: Array<{ pos: [number, number, number]; scale: [number, number, number]; rot: number }> = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + (rand() - 0.5) * 0.16;
      const r = getCoastRadius(a) + 3.5 + rand() * 14;
      items.push({
        pos: [Math.cos(a) * r, WATER_LEVEL - 0.15, Math.sin(a) * r],
        scale: [1.4 + rand() * 2.5, 0.9 + rand() * 2.2, 1.3 + rand() * 2.4],
        rot: rand() * Math.PI,
      });
    }
    return items;
  }, []);

  useEffect(() => {
    return () => {
      shallowGeo.dispose();
      foamGeo.dispose();
      foamOuterGeo.dispose();
    };
  }, [shallowGeo, foamGeo, foamOuterGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (oceanRef.current) {
      oceanRef.current.position.y = WATER_LEVEL - 0.08 + Math.sin(t * 0.9) * 0.06;
    }
    if (foamGroupRef.current) {
      const pulse = 1 + Math.sin(t * 1.35) * 0.008;
      foamGroupRef.current.scale.set(pulse, 1, pulse);
      foamGroupRef.current.position.y = WATER_LEVEL + 0.04 + Math.sin(t * 1.35) * 0.03;
    }
    if (lakeRef.current) {
      lakeRef.current.position.y = LAKE_LEVEL + Math.sin(t * 1.25) * 0.04;
    }
  });

  return (
    <group name="water-and-shore">
      {/* Deep ocean plane */}
      <mesh ref={oceanRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL - 0.08, 0]} receiveShadow>
        <planeGeometry args={[720, 720, 1, 1]} />
        <meshStandardMaterial
          color={PALETTE.oceanMid}
          roughness={0.28}
          metalness={0.12}
          flatShading
        />
      </mesh>

      {/* Turquoise shallow coastal water apron */}
      <mesh geometry={shallowGeo} position={[0, WATER_LEVEL + 0.01, 0]} receiveShadow>
        <meshStandardMaterial
          color={PALETTE.shallowWater}
          transparent
          opacity={0.72}
          roughness={0.22}
          metalness={0.08}
        />
      </mesh>

      {/* Animated coastal white foam rings */}
      <group ref={foamGroupRef} position={[0, WATER_LEVEL + 0.04, 0]}>
        <mesh geometry={foamGeo} scale={[1, 0.25, 1]}>
          <meshStandardMaterial
            color={PALETTE.foam}
            transparent
            opacity={0.82}
            roughness={0.9}
          />
        </mesh>
        <mesh geometry={foamOuterGeo} scale={[1, 0.22, 1]}>
          <meshStandardMaterial
            color={PALETTE.foam}
            transparent
            opacity={0.48}
            roughness={0.9}
          />
        </mesh>
      </group>

      {/* Offshore decorative sea boulders */}
      <group name="sea-stacks">
        {seaRocks.map((rock, idx) => (
          <mesh
            key={idx}
            position={rock.pos}
            scale={rock.scale}
            rotation={[0, rock.rot, 0]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={idx % 3 === 0 ? PALETTE.cliffWarm : PALETTE.cliffLight}
              flatShading
              roughness={0.92}
            />
          </mesh>
        ))}
      </group>

      {/* Inland Lake Side freshwater surface */}
      <mesh
        ref={lakeRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[LAKE_CENTER.x, LAKE_LEVEL, LAKE_CENTER.z]}
        receiveShadow
      >
        <circleGeometry args={[LAKE_RADIUS - 0.15, 28]} />
        <meshStandardMaterial
          color={PALETTE.lakeWater}
          transparent
          opacity={0.9}
          roughness={0.16}
          metalness={0.16}
        />
      </mesh>
      {/* Subtle inland lake shoreline foam ring */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[LAKE_CENTER.x, LAKE_LEVEL + 0.03, LAKE_CENTER.z]}
        scale={[1, 1, 0.2]}
      >
        <torusGeometry args={[LAKE_RADIUS - 0.6, 0.26, 6, 36]} />
        <meshStandardMaterial color={PALETTE.foam} transparent opacity={0.62} roughness={0.9} />
      </mesh>
    </group>
  );
}
