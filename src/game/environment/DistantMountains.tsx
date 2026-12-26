import { useMemo } from 'react';
import { PALETTE } from '../materials/palette';
import { seededRandom } from './terrainMath';

interface PeakConfig {
  x: number;
  z: number;
  radius: number;
  height: number;
  rotation: number;
  tint: string;
}

/**
 * Distant misty low-poly mountain ring framing the horizon, echoing the
 * crisp alpine backdrop from the artistic reference.
 */
export function DistantMountains() {
  const peaks = useMemo<PeakConfig[]>(() => {
    const rand = seededRandom(9901);
    const list: PeakConfig[] = [];
    const count = 22;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.14;
      const dist = 195 + rand() * 55;
      const radius = 24 + rand() * 24;
      const height = 28 + rand() * 44;
      list.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        radius,
        height,
        rotation: rand() * Math.PI,
        tint: i % 2 === 0 ? PALETTE.mountainFarA : PALETTE.mountainFarB,
      });
    }
    return list;
  }, []);

  return (
    <group name="distant-mountains">
      {peaks.map((peak, idx) => (
        <group
          key={idx}
          position={[peak.x, peak.height * 0.44 - 6, peak.z]}
          rotation={[0, peak.rotation, 0]}
        >
          <mesh>
            <coneGeometry args={[peak.radius, peak.height, 6]} />
            <meshStandardMaterial
              color={peak.tint}
              flatShading
              roughness={0.95}
              metalness={0}
            />
          </mesh>
          <mesh position={[0, peak.height * 0.3, 0]}>
            <coneGeometry args={[peak.radius * 0.4, peak.height * 0.42, 6]} />
            <meshStandardMaterial
              color="#eff8fc"
              flatShading
              roughness={0.95}
              metalness={0}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
