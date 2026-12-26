import { useMemo } from 'react';
import { PALETTE } from '../../materials/palette';
import { InstancedRocks, type InstanceTransform } from '../InstancedFoliage';
import { getTerrainHeight, seededRandom } from '../terrainMath';

interface HouseSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotY: number;
  color: string;
  awningColor: string;
  hasSecondFloor?: boolean;
}

const HOUSES: HouseSpec[] = [
  { x: -47, z: 5, w: 6.4, h: 4.0, d: 5.2, rotY: 0.15, color: PALETTE.desertHouses[0], awningColor: '#f8e6c8' },
  { x: -36, z: 2, w: 5.8, h: 4.8, d: 5.4, rotY: -0.2, color: PALETTE.desertHouses[1], awningColor: '#38a3a5', hasSecondFloor: true },
  { x: -48, z: 18, w: 6.2, h: 3.8, d: 5.6, rotY: 0.08, color: PALETTE.desertHouses[2], awningColor: '#f4a261' },
  { x: -35, z: 21, w: 6.6, h: 4.2, d: 5.2, rotY: -0.1, color: PALETTE.desertHouses[3], awningColor: '#e76f51', hasSecondFloor: true },
  { x: -53, z: 11, w: 5.2, h: 3.6, d: 4.8, rotY: 0.35, color: PALETTE.desertHouses[4], awningColor: '#2a9d8f' },
  { x: -29, z: 16, w: 4.6, h: 3.5, d: 4.4, rotY: -0.45, color: PALETTE.desertHouses[5], awningColor: '#f6d55c' },
];

/**
 * REGION B: DESERT TOWN
 * Colorful stylized adobe houses, sandy crossroad, market awnings, water tower,
 * wooden crates, warm boulders, and saguaro cacti.
 */
export function DesertTown() {
  const { cacti, rocks } = useMemo(() => {
    const rand = seededRandom(202);
    const cactusList: Array<{ x: number; y: number; z: number; scale: number; rotY: number }> = [];
    const rockList: InstanceTransform[] = [];

    for (let i = 0; i < 22; i++) {
      const x = -58 + rand() * 34;
      const z = -6 + rand() * 36;
      const y = getTerrainHeight(x, z);
      if (y < 2.2) continue;
      // Keep main road and houses clear
      if (Math.abs(z - 12) < 4.5 && x > -54 && x < -26) continue;
      if (HOUSES.some((h) => Math.hypot(x - h.x, z - h.z) < 6.0)) continue;
      cactusList.push({ x, y, z, scale: 0.75 + rand() * 0.65, rotY: rand() * Math.PI * 2 });
    }

    for (let i = 0; i < 16; i++) {
      const x = -58 + rand() * 34;
      const z = -7 + rand() * 37;
      const y = getTerrainHeight(x, z);
      if (y < 2.0) continue;
      if (HOUSES.some((h) => Math.hypot(x - h.x, z - h.z) < 5.5)) continue;
      rockList.push({
        x,
        y,
        z,
        scale: 0.75 + rand() * 1.4,
        rotY: rand() * Math.PI,
      });
    }

    return { cacti: cactusList, rocks: rockList };
  }, []);

  const roadY = getTerrainHeight(-41, 12) + 0.08;
  const towerY = getTerrainHeight(-29, 10);

  return (
    <group name="region-desert-town">
      {/* Main dusty sand road */}
      <mesh position={[-41, roadY, 12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 5.2]} />
        <meshStandardMaterial color="#e8cfa0" flatShading roughness={0.96} />
      </mesh>
      {/* Cross street */}
      <mesh position={[-41.5, roadY - 0.01, 12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 24]} />
        <meshStandardMaterial color="#e3c591" flatShading roughness={0.96} />
      </mesh>

      {/* Colorful cartoon desert houses */}
      {HOUSES.map((house, idx) => {
        const y = getTerrainHeight(house.x, house.z);
        return (
          <group
            key={idx}
            position={[house.x, y - 0.15, house.z]}
            rotation={[0, house.rotY, 0]}
          >
            {/* Main adobe block */}
            <mesh position={[0, house.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[house.w, house.h, house.d]} />
              <meshStandardMaterial color={house.color} flatShading roughness={0.86} />
            </mesh>
            {/* Flat parapet roof trim */}
            <mesh position={[0, house.h + 0.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[house.w + 0.45, 0.55, house.d + 0.45]} />
              <meshStandardMaterial color={PALETTE.desertTrim} flatShading roughness={0.9} />
            </mesh>
            {/* Optional upper terrace box */}
            {house.hasSecondFloor && (
              <mesh position={[-0.8, house.h + 1.3, -0.5]} castShadow receiveShadow>
                <boxGeometry args={[house.w * 0.52, 1.8, house.d * 0.52]} />
                <meshStandardMaterial color={house.color} flatShading roughness={0.86} />
              </mesh>
            )}
            {/* Wooden door */}
            <mesh position={[0, 1.05, house.d / 2 + 0.06]}>
              <boxGeometry args={[1.25, 2.1, 0.12]} />
              <meshStandardMaterial color={PALETTE.woodDark} flatShading />
            </mesh>
            {/* Stylized windows */}
            {[-1.7, 1.7].map((wx) => (
              <mesh key={wx} position={[wx, 2.2, house.d / 2 + 0.06]}>
                <boxGeometry args={[0.95, 0.9, 0.1]} />
                <meshStandardMaterial color="#3c4c5c" roughness={0.35} />
              </mesh>
            ))}
            {/* Striped market awning */}
            <mesh
              position={[0, 2.5, house.d / 2 + 0.72]}
              rotation={[0.35, 0, 0]}
              castShadow
            >
              <boxGeometry args={[house.w * 0.72, 0.16, 1.55]} />
              <meshStandardMaterial color={house.awningColor} flatShading roughness={0.82} />
            </mesh>
            {/* Side supply crates */}
            <mesh position={[house.w / 2 + 0.65, 0.45, 0.6]} castShadow receiveShadow>
              <boxGeometry args={[0.9, 0.9, 0.9]} />
              <meshStandardMaterial color={PALETTE.woodLight} flatShading />
            </mesh>
          </group>
        );
      })}

      {/* Stylized Desert Water Tower */}
      <group position={[-29, towerY - 0.1, 10]}>
        {[
          [-1.1, -1.1],
          [1.1, -1.1],
          [-1.1, 1.1],
          [1.1, 1.1],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 2.5, lz]} castShadow>
            <boxGeometry args={[0.32, 5.0, 0.32]} />
            <meshStandardMaterial color={PALETTE.woodDark} flatShading />
          </mesh>
        ))}
        <mesh position={[0, 5.0, 0]} castShadow>
          <cylinderGeometry args={[2.1, 2.1, 0.35, 8]} />
          <meshStandardMaterial color={PALETTE.woodMid} flatShading />
        </mesh>
        <mesh position={[0, 6.7, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.95, 1.95, 3.1, 8]} />
          <meshStandardMaterial color="#8fa8b5" flatShading roughness={0.7} />
        </mesh>
        <mesh position={[0, 8.9, 0]} castShadow>
          <coneGeometry args={[2.2, 1.6, 8]} />
          <meshStandardMaterial color="#cf5c42" flatShading roughness={0.8} />
        </mesh>
      </group>

      {/* Saguaro Cacti */}
      <group name="desert-cacti">
        {cacti.map((c, idx) => (
          <group
            key={idx}
            position={[c.x, c.y - 0.1, c.z]}
            scale={c.scale}
            rotation={[0, c.rotY, 0]}
          >
            <mesh position={[0, 1.4, 0]} castShadow>
              <cylinderGeometry args={[0.28, 0.34, 2.8, 6]} />
              <meshStandardMaterial color={PALETTE.cactus} flatShading roughness={0.85} />
            </mesh>
            <mesh position={[0.45, 1.65, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.18, 0.2, 0.65, 5]} />
              <meshStandardMaterial color={PALETTE.cactus} flatShading roughness={0.85} />
            </mesh>
            <mesh position={[0.72, 2.08, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.2, 0.9, 5]} />
              <meshStandardMaterial color={PALETTE.cactus} flatShading roughness={0.85} />
            </mesh>
            <mesh position={[-0.42, 1.25, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.17, 0.19, 0.55, 5]} />
              <meshStandardMaterial color={PALETTE.cactus} flatShading roughness={0.85} />
            </mesh>
            <mesh position={[-0.64, 1.62, 0]} castShadow>
              <cylinderGeometry args={[0.17, 0.19, 0.72, 5]} />
              <meshStandardMaterial color={PALETTE.cactus} flatShading roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      <InstancedRocks
        name="desert-rocks"
        instances={rocks}
        colorA={PALETTE.desertMesa}
        colorB="#b07549"
      />
    </group>
  );
}
