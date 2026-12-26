import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { PALETTE } from '../materials/palette';
import { seededRandom } from './terrainMath';

interface CloudData {
  position: [number, number, number];
  scale: number;
  speed: number;
  puffs: Array<[number, number, number, number]>;
}

/**
 * Bright stylized blue sky gradient dome + softly drifting low-poly clouds.
 */
export function SkyAndClouds() {
  const showClouds = useGameStore((s) => s.settings.showClouds);
  const cloudsRef = useRef<THREE.Group>(null);

  const skyShader = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(PALETTE.skyTop) },
        midColor: { value: new THREE.Color(PALETTE.skyMid) },
        horizonColor: { value: new THREE.Color(PALETTE.skyHorizon) },
        sunDir: { value: new THREE.Vector3(72, 92, 58).normalize() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPosition;
        void main() {
          vec3 dir = normalize(vWorldPosition);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
          col = mix(col, topColor, smoothstep(0.24, 0.85, h));

          // Soft stylized sun glow disc
          float sunDot = max(dot(dir, sunDir), 0.0);
          col += vec3(1.0, 0.96, 0.84) * pow(sunDot, 28.0) * 0.42;
          col += vec3(1.0, 0.98, 0.9) * smoothstep(0.9965, 0.9985, sunDot) * 0.7;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  const clouds = useMemo<CloudData[]>(() => {
    const rand = seededRandom(4242);
    const list: CloudData[] = [];
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + rand() * 0.3;
      const dist = 58 + rand() * 115;
      const y = 34 + rand() * 26;
      const puffs: Array<[number, number, number, number]> = [
        [0, 0, 0, 3.8 + rand() * 1.6],
        [3.6, -0.5, rand() * 1.2 - 0.6, 2.8 + rand() * 1.2],
        [-3.5, -0.6, rand() * 1.2 - 0.6, 2.7 + rand() * 1.2],
        [1.5, 1.2, 0.5, 2.6 + rand() * 1.0],
        [-1.8, 0.9, -0.6, 2.2 + rand() * 0.9],
      ];
      list.push({
        position: [Math.cos(angle) * dist, y, Math.sin(angle) * dist],
        scale: 0.95 + rand() * 0.85,
        speed: 0.55 + rand() * 0.8,
        puffs,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    return () => {
      skyShader.dispose();
    };
  }, [skyShader]);

  useFrame((_, delta) => {
    if (!cloudsRef.current || !showClouds) return;
    const clampedDelta = Math.min(delta, 0.05);
    cloudsRef.current.children.forEach((group, idx) => {
      const speed = clouds[idx]?.speed ?? 0.6;
      group.position.x += speed * clampedDelta;
      if (group.position.x > 180) {
        group.position.x = -180;
      }
    });
  });

  return (
    <group name="sky-and-clouds">
      <mesh material={skyShader} frustumCulled={false}>
        <sphereGeometry args={[380, 32, 20]} />
      </mesh>

      {showClouds && (
        <group ref={cloudsRef} name="cloud-layer">
          {clouds.map((cloud, i) => (
            <group key={i} position={cloud.position} scale={cloud.scale}>
              {cloud.puffs.map((puff, j) => (
                <mesh
                  key={j}
                  position={[puff[0], puff[1], puff[2]]}
                  scale={[1.25, 0.62, 0.95]}
                >
                  <dodecahedronGeometry args={[puff[3], 0]} />
                  <meshStandardMaterial
                    color={j === 0 || j === 3 ? PALETTE.cloudLight : PALETTE.cloudShadow}
                    flatShading
                    roughness={1}
                    metalness={0}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
