import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { PALETTE } from '../materials/palette';
import {
  LAKE_CENTER,
  LAKE_RADIUS,
  TERRAIN_SEGMENTS,
  TERRAIN_SIZE,
  WATER_LEVEL,
  getBiomeWeights,
  getTerrainHeight,
} from './terrainMath';

/**
 * Vertex-colored faceted low-poly island terrain mesh.
 * Converts to non-indexed geometry so every triangle displays crisp stylized
 * flat shading with smooth biome blending across all five regions.
 */
export function IslandTerrain() {
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(
      TERRAIN_SIZE,
      TERRAIN_SIZE,
      TERRAIN_SEGMENTS,
      TERRAIN_SEGMENTS
    );
    plane.rotateX(-Math.PI / 2);

    const pos = plane.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTerrainHeight(x, z));
    }
    pos.needsUpdate = true;

    // Convert to non-indexed triangles for crisp per-face low-poly color & shading
    const geo = plane.toNonIndexed();
    plane.dispose();
    geo.computeVertexNormals();

    const gPos = geo.attributes.position as THREE.BufferAttribute;
    const gNorm = geo.attributes.normal as THREE.BufferAttribute;
    const colors = new Float32Array(gPos.count * 3);

    const col = new THREE.Color();
    const sandLight = new THREE.Color(PALETTE.sandLight);
    const sandWarm = new THREE.Color(PALETTE.sandWarm);
    const grassBright = new THREE.Color(PALETTE.grassBright);
    const grassLush = new THREE.Color(PALETTE.grassLush);
    const grassHigh = new THREE.Color(PALETTE.grassHigh);
    const desertSand = new THREE.Color(PALETTE.desertSand);
    const desertMesa = new THREE.Color(PALETTE.desertMesa);
    const forestFloor = new THREE.Color(PALETTE.forestFloor);
    const forestMoss = new THREE.Color(PALETTE.forestMoss);
    const militaryGravel = new THREE.Color(PALETTE.militaryGravel);
    const militaryConcrete = new THREE.Color(PALETTE.militaryConcrete);
    const cliffLight = new THREE.Color(PALETTE.cliffLight);
    const cliffDark = new THREE.Color(PALETTE.cliffDark);
    const cliffWarm = new THREE.Color(PALETTE.cliffWarm);
    const peakSnow = new THREE.Color(PALETTE.peakSnow);
    const seaBed = new THREE.Color('#2d8c9c');
    const lakeBankSand = new THREE.Color('#d4c398');

    for (let i = 0; i < gPos.count; i += 3) {
      // Sample face centroid for clean solid-colored low-poly triangles
      const cx = (gPos.getX(i) + gPos.getX(i + 1) + gPos.getX(i + 2)) / 3;
      const cy = (gPos.getY(i) + gPos.getY(i + 1) + gPos.getY(i + 2)) / 3;
      const cz = (gPos.getZ(i) + gPos.getZ(i + 1) + gPos.getZ(i + 2)) / 3;
      const ny = (gNorm.getY(i) + gNorm.getY(i + 1) + gNorm.getY(i + 2)) / 3;

      const w = getBiomeWeights(cx, cz);
      const faceHash = Math.abs(Math.sin(cx * 12.9898 + cz * 78.233)) % 1;
      const lakeDist = Math.hypot(cx - LAKE_CENTER.x, cz - LAKE_CENTER.z);

      if (cy < WATER_LEVEL - 0.6) {
        col.copy(seaBed).lerp(sandWarm, Math.min(1, (cy + 5.5) / 5.5) * 0.45);
      } else if (cy < WATER_LEVEL + 1.15 && ny > 0.55) {
        col.copy(faceHash > 0.45 ? sandLight : sandWarm);
      } else if (lakeDist < LAKE_RADIUS + 2.3 && cy < 2.65) {
        col.copy(faceHash > 0.5 ? sandLight : lakeBankSand);
      } else if (ny < 0.72) {
        // Steep rocky cliffs around island edges and central spire
        if (w.desertTown > 0.35) {
          col.copy(cliffWarm).lerp(desertMesa, 0.35);
        } else {
          col.copy(ny < 0.5 ? cliffDark : cliffLight);
        }
      } else {
        // Base lush grass with subtle per-triangle variation
        col.copy(faceHash > 0.6 ? grassHigh : faceHash > 0.25 ? grassBright : grassLush);

        // Blend Desert Town
        if (w.desertTown > 0.05) {
          const dCol = faceHash > 0.55 ? desertSand : desertMesa;
          col.lerp(dCol, Math.min(1, w.desertTown * 1.15));
        }

        // Blend Dark Forest
        if (w.darkForest > 0.05) {
          const fCol = faceHash > 0.5 ? forestFloor : forestMoss;
          col.lerp(fCol, Math.min(1, w.darkForest * 1.05));
        }

        // Blend Military Base
        if (w.militaryBase > 0.05) {
          const mCol = faceHash > 0.45 ? militaryGravel : militaryConcrete;
          col.lerp(mCol, Math.min(1, w.militaryBase * 1.08));
        }

        // Central Peak alpine rock & crisp snowy tip
        if (cy > 14.5) {
          col.lerp(cliffLight, Math.min(1, (cy - 14.5) / 5.5));
        }
        if (cy > 20.5) {
          col.lerp(peakSnow, Math.min(1, (cy - 20.5) / 3.8));
        }
      }

      // Apply subtle height jitter brightness for handcrafted cartoon vibrancy
      const shade = 0.96 + faceHash * 0.08;
      col.multiplyScalar(shade);

      for (let v = 0; v < 3; v++) {
        colors[(i + v) * 3] = col.r;
        colors[(i + v) * 3 + 1] = col.g;
        colors[(i + v) * 3 + 2] = col.b;
      }
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh
      name="island-terrain"
      geometry={geometry}
      receiveShadow
      castShadow
    >
      <meshStandardMaterial
        vertexColors
        flatShading
        roughness={0.92}
        metalness={0.02}
      />
    </mesh>
  );
}
