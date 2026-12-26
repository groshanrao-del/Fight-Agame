import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { MapId } from './mapConfig';
import { getMapTerrainHeight } from './mapTerrain';

interface ProceduralTerrainMeshProps {
  mapId: MapId;
  size?: number;
  segments?: number;
  colorFn: (x: number, y: number, z: number, out: THREE.Color) => void;
  roughness?: number;
  metalness?: number;
}

/**
 * Reusable vertex-colored low-poly terrain builder with explicit GPU disposal
 * when switching away from a map.
 */
export function ProceduralTerrainMesh({
  mapId,
  size = 166,
  segments = 92,
  colorFn,
  roughness = 0.9,
  metalness = 0.04,
}: ProceduralTerrainMeshProps) {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getMapTerrainHeight(mapId, x, z);
      pos.setY(i, y);

      colorFn(x, y, z, tmpColor);
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapId, size, segments]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial
        vertexColors
        flatShading
        roughness={roughness}
        metalness={metalness}
      />
    </mesh>
  );
}
