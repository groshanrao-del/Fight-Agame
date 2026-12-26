import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export interface InstanceTransform {
  x: number;
  y: number;
  z: number;
  scale?: number;
  scaleY?: number;
  rotY?: number;
  color?: string;
}

interface InstancedPineForestProps {
  instances: InstanceTransform[];
  trunkColor: string;
  foliageColorA: string;
  foliageColorB: string;
  name?: string;
}

/**
 * High-performance instanced stylized tiered pine trees (single draw call per layer).
 * Supports per-region palette variation and laptop-friendly frame rates.
 */
export function InstancedPineForest({
  instances,
  trunkColor,
  foliageColorA,
  foliageColorB,
  name = 'instanced-pines',
}: InstancedPineForestProps) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const tier1Ref = useRef<THREE.InstancedMesh>(null);
  const tier2Ref = useRef<THREE.InstancedMesh>(null);
  const tier3Ref = useRef<THREE.InstancedMesh>(null);

  const geometries = useMemo(() => {
    const trunk = new THREE.CylinderGeometry(0.18, 0.3, 1.8, 6);
    const tier1 = new THREE.ConeGeometry(1.65, 2.5, 6);
    const tier2 = new THREE.ConeGeometry(1.28, 2.25, 6);
    const tier3 = new THREE.ConeGeometry(0.86, 1.85, 6);
    return { trunk, tier1, tier2, tier3 };
  }, []);

  useEffect(() => {
    return () => {
      geometries.trunk.dispose();
      geometries.tier1.dispose();
      geometries.tier2.dispose();
      geometries.tier3.dispose();
    };
  }, [geometries]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const colA = new THREE.Color(foliageColorA);
    const colB = new THREE.Color(foliageColorB);

    instances.forEach((inst, i) => {
      const s = inst.scale ?? 1;
      const sy = inst.scaleY ?? s;
      const rotY = inst.rotY ?? 0;

      // Trunk
      dummy.position.set(inst.x, inst.y + 0.7 * sy, inst.z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(s, sy, s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      // Lower cone
      dummy.position.set(inst.x, inst.y + 2.25 * sy, inst.z);
      dummy.updateMatrix();
      tier1Ref.current?.setMatrixAt(i, dummy.matrix);

      // Mid cone
      dummy.position.set(inst.x, inst.y + 3.65 * sy, inst.z);
      dummy.rotation.set(0, rotY + 0.5, 0);
      dummy.updateMatrix();
      tier2Ref.current?.setMatrixAt(i, dummy.matrix);

      // Top cone
      dummy.position.set(inst.x, inst.y + 4.85 * sy, inst.z);
      dummy.rotation.set(0, rotY + 1.0, 0);
      dummy.updateMatrix();
      tier3Ref.current?.setMatrixAt(i, dummy.matrix);

      color.copy(i % 2 === 0 ? colA : colB);
      if (inst.color) {
        color.set(inst.color);
      }
      tier1Ref.current?.setColorAt(i, color);
      tier2Ref.current?.setColorAt(i, color.clone().offsetHSL(0.01, 0.02, 0.04));
      tier3Ref.current?.setColorAt(i, color.clone().offsetHSL(0.015, 0.03, 0.07));
    });

    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (tier1Ref.current) {
      tier1Ref.current.instanceMatrix.needsUpdate = true;
      if (tier1Ref.current.instanceColor) tier1Ref.current.instanceColor.needsUpdate = true;
    }
    if (tier2Ref.current) {
      tier2Ref.current.instanceMatrix.needsUpdate = true;
      if (tier2Ref.current.instanceColor) tier2Ref.current.instanceColor.needsUpdate = true;
    }
    if (tier3Ref.current) {
      tier3Ref.current.instanceMatrix.needsUpdate = true;
      if (tier3Ref.current.instanceColor) tier3Ref.current.instanceColor.needsUpdate = true;
    }
  }, [instances, foliageColorA, foliageColorB]);

  if (instances.length === 0) return null;

  return (
    <group name={name}>
      <instancedMesh
        ref={trunkRef}
        args={[geometries.trunk, undefined, instances.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={trunkColor} flatShading roughness={0.95} />
      </instancedMesh>
      <instancedMesh
        ref={tier1Ref}
        args={[geometries.tier1, undefined, instances.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial flatShading roughness={0.86} />
      </instancedMesh>
      <instancedMesh
        ref={tier2Ref}
        args={[geometries.tier2, undefined, instances.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial flatShading roughness={0.84} />
      </instancedMesh>
      <instancedMesh
        ref={tier3Ref}
        args={[geometries.tier3, undefined, instances.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial flatShading roughness={0.82} />
      </instancedMesh>
    </group>
  );
}

interface InstancedRocksProps {
  instances: InstanceTransform[];
  colorA: string;
  colorB: string;
  name?: string;
}

/** High-performance instanced stylized low-poly boulders. */
export function InstancedRocks({
  instances,
  colorA,
  colorB,
  name = 'instanced-rocks',
}: InstancedRocksProps) {
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const colA = new THREE.Color(colorA);
    const colB = new THREE.Color(colorB);

    instances.forEach((inst, i) => {
      const s = inst.scale ?? 1;
      const sy = inst.scaleY ?? s * 0.72;
      dummy.position.set(inst.x, inst.y + sy * 0.3, inst.z);
      dummy.rotation.set(i * 0.37, inst.rotY ?? 0, i * 0.21);
      dummy.scale.set(s * 1.15, sy, s);
      dummy.updateMatrix();
      rockRef.current?.setMatrixAt(i, dummy.matrix);
      rockRef.current?.setColorAt(i, inst.color ? new THREE.Color(inst.color) : i % 2 === 0 ? colA : colB);
    });

    if (rockRef.current) {
      rockRef.current.instanceMatrix.needsUpdate = true;
      if (rockRef.current.instanceColor) rockRef.current.instanceColor.needsUpdate = true;
    }
  }, [instances, colorA, colorB]);

  if (instances.length === 0) return null;

  return (
    <instancedMesh
      ref={rockRef}
      name={name}
      args={[geo, undefined, instances.length]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial flatShading roughness={0.94} />
    </instancedMesh>
  );
}

interface InstancedRoundTreesProps {
  instances: InstanceTransform[];
  trunkColor: string;
  crownColorA: string;
  crownColorB: string;
  name?: string;
}

/** Instanced stylized broadleaf/lollipop cartoon trees for valley & lakeside variety. */
export function InstancedRoundTrees({
  instances,
  trunkColor,
  crownColorA,
  crownColorB,
  name = 'instanced-round-trees',
}: InstancedRoundTreesProps) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);
  const crownTopRef = useRef<THREE.InstancedMesh>(null);

  const geos = useMemo(() => ({
    trunk: new THREE.CylinderGeometry(0.18, 0.32, 2.2, 6),
    crown: new THREE.IcosahedronGeometry(1.55, 0),
    crownTop: new THREE.IcosahedronGeometry(1.05, 0),
  }), []);

  useEffect(() => {
    return () => {
      geos.trunk.dispose();
      geos.crown.dispose();
      geos.crownTop.dispose();
    };
  }, [geos]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const colA = new THREE.Color(crownColorA);
    const colB = new THREE.Color(crownColorB);

    instances.forEach((inst, i) => {
      const s = inst.scale ?? 1;
      const sy = inst.scaleY ?? s;
      const rotY = inst.rotY ?? 0;

      dummy.position.set(inst.x, inst.y + 0.9 * sy, inst.z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(s, sy, s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(inst.x, inst.y + 2.65 * sy, inst.z);
      dummy.scale.set(s * 1.1, sy * 0.92, s * 1.05);
      dummy.updateMatrix();
      crownRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(inst.x + 0.45 * s, inst.y + 3.45 * sy, inst.z - 0.25 * s);
      dummy.scale.set(s, sy, s);
      dummy.updateMatrix();
      crownTopRef.current?.setMatrixAt(i, dummy.matrix);

      const base = inst.color ? new THREE.Color(inst.color) : i % 2 === 0 ? colA : colB;
      crownRef.current?.setColorAt(i, base);
      crownTopRef.current?.setColorAt(i, base.clone().offsetHSL(0.02, 0.04, 0.06));
    });

    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) {
      crownRef.current.instanceMatrix.needsUpdate = true;
      if (crownRef.current.instanceColor) crownRef.current.instanceColor.needsUpdate = true;
    }
    if (crownTopRef.current) {
      crownTopRef.current.instanceMatrix.needsUpdate = true;
      if (crownTopRef.current.instanceColor) crownTopRef.current.instanceColor.needsUpdate = true;
    }
  }, [instances, crownColorA, crownColorB]);

  if (instances.length === 0) return null;

  return (
    <group name={name}>
      <instancedMesh ref={trunkRef} args={[geos.trunk, undefined, instances.length]} castShadow receiveShadow>
        <meshStandardMaterial color={trunkColor} flatShading roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[geos.crown, undefined, instances.length]} castShadow receiveShadow>
        <meshStandardMaterial flatShading roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={crownTopRef} args={[geos.crownTop, undefined, instances.length]} castShadow receiveShadow>
        <meshStandardMaterial flatShading roughness={0.83} />
      </instancedMesh>
    </group>
  );
}
