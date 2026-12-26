import { type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { WeaponId } from '../types';
import { WEAPON_CONFIGS } from './WeaponConfig';

interface WeaponModelProps {
  weaponId: WeaponId;
  recoilRef?: MutableRefObject<number>;
  flashRef?: MutableRefObject<number>;
  muzzleWorldPosRef?: MutableRefObject<THREE.Vector3>;
}

/**
 * Original cartoon-style low-poly placeholder weapon models.
 * Designed to be replaced with Blender-exported GLB weapon assets in future phases.
 */
export function WeaponModel({
  weaponId,
  recoilRef,
  flashRef,
  muzzleWorldPosRef,
}: WeaponModelProps) {
  const groupRef = useRef<THREE.Group>(null);
  const muzzleRef = useRef<THREE.Object3D>(null);
  const flashMeshRef = useRef<THREE.Mesh>(null);
  const def = WEAPON_CONFIGS[weaponId];

  useFrame(() => {
    const kick = recoilRef?.current ?? 0;
    const flash = flashRef?.current ?? 0;

    if (groupRef.current) {
      if (weaponId === 'melee') {
        groupRef.current.position.z = 0.08 + kick * 0.16;
        groupRef.current.rotation.x = -0.35 + kick * 0.9;
      } else {
        groupRef.current.position.z = 0.06 - kick * 0.14;
        groupRef.current.rotation.x = kick * 0.16;
      }
    }

    if (flashMeshRef.current) {
      flashMeshRef.current.visible = flash > 0 && weaponId !== 'melee';
      if (flashMeshRef.current.visible) {
        const s = 0.8 + Math.random() * 0.55;
        flashMeshRef.current.scale.set(s, s, s * 1.35);
        flashMeshRef.current.rotation.z = Math.random() * Math.PI;
      }
    }

    if (muzzleRef.current && muzzleWorldPosRef) {
      muzzleRef.current.getWorldPosition(muzzleWorldPosRef.current);
    }
  });

  if (weaponId === 'sniper-rifle') {
    return (
      <group ref={groupRef} name="weapon-placeholder-sniper">
        {/* Receiver & Stock */}
        <mesh position={[0, 0, -0.05]} castShadow>
          <boxGeometry args={[0.13, 0.16, 0.78]} />
          <meshStandardMaterial color={def.color} flatShading roughness={0.45} metalness={0.35} />
        </mesh>
        {/* Long Barrel */}
        <mesh position={[0, 0.03, 0.62]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.045, 0.78, 6]} />
          <meshStandardMaterial color="#1f2833" flatShading roughness={0.35} metalness={0.5} />
        </mesh>
        {/* Scope */}
        <mesh position={[0, 0.14, 0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.048, 0.048, 0.36, 8]} />
          <meshStandardMaterial color="#18212b" flatShading roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.14, 0.24]}>
          <sphereGeometry args={[0.038, 6, 6]} />
          <meshStandardMaterial color={def.accentColor} emissive={def.accentColor} emissiveIntensity={1.6} />
        </mesh>
        {/* Accent stripe */}
        <mesh position={[0, 0.03, 0.18]}>
          <boxGeometry args={[0.14, 0.05, 0.24]} />
          <meshStandardMaterial color={def.accentColor} emissive={def.accentColor} emissiveIntensity={0.6} />
        </mesh>
        {/* Muzzle flash tip */}
        <object3D ref={muzzleRef} position={[0, 0.03, 1.04]} />
        <mesh ref={flashMeshRef} position={[0, 0.03, 1.1]} visible={false}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshBasicMaterial color="#ffe066" />
        </mesh>
      </group>
    );
  }

  if (weaponId === 'smg') {
    return (
      <group ref={groupRef} name="weapon-placeholder-smg">
        <mesh position={[0, 0.01, 0.08]} castShadow>
          <boxGeometry args={[0.12, 0.14, 0.46]} />
          <meshStandardMaterial color={def.color} flatShading roughness={0.44} metalness={0.35} />
        </mesh>
        <mesh position={[0, -0.14, 0.12]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.075, 0.24, 0.08]} />
          <meshStandardMaterial color="#182028" flatShading />
        </mesh>
        <mesh position={[0, 0.02, 0.36]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.042, 0.18, 6]} />
          <meshStandardMaterial color="#1b242c" flatShading />
        </mesh>
        <mesh position={[0, 0.09, 0.12]}>
          <boxGeometry args={[0.09, 0.038, 0.26]} />
          <meshStandardMaterial color={def.accentColor} emissive={def.accentColor} emissiveIntensity={1.1} />
        </mesh>
        <object3D ref={muzzleRef} position={[0, 0.02, 0.48]} />
        <mesh ref={flashMeshRef} position={[0, 0.02, 0.54]} visible={false}>
          <octahedronGeometry args={[0.15, 0]} />
          <meshBasicMaterial color="#9effdf" />
        </mesh>
      </group>
    );
  }

  if (weaponId === 'shotgun') {
    return (
      <group ref={groupRef} name="weapon-placeholder-shotgun">
        <mesh position={[0, 0, 0.06]} castShadow>
          <boxGeometry args={[0.16, 0.18, 0.62]} />
          <meshStandardMaterial color={def.color} flatShading roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Pump grip */}
        <mesh position={[0, -0.09, 0.36]} castShadow>
          <boxGeometry args={[0.13, 0.09, 0.24]} />
          <meshStandardMaterial color="#2b211e" flatShading />
        </mesh>
        {/* Twin wide barrel */}
        <mesh position={[0, 0.04, 0.52]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.062, 0.42, 8]} />
          <meshStandardMaterial color="#1d242b" flatShading metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.09, 0.16]}>
          <boxGeometry args={[0.11, 0.04, 0.28]} />
          <meshStandardMaterial color={def.accentColor} emissive={def.accentColor} emissiveIntensity={1.0} />
        </mesh>
        <object3D ref={muzzleRef} position={[0, 0.04, 0.76]} />
        <mesh ref={flashMeshRef} position={[0, 0.04, 0.84]} visible={false}>
          <octahedronGeometry args={[0.28, 0]} />
          <meshBasicMaterial color="#ffaa4d" />
        </mesh>
      </group>
    );
  }

  if (weaponId === 'pistol') {
    return (
      <group ref={groupRef} name="weapon-placeholder-pistol">
        <mesh position={[0, 0.02, 0.12]} castShadow>
          <boxGeometry args={[0.1, 0.13, 0.38]} />
          <meshStandardMaterial color={def.color} flatShading roughness={0.42} metalness={0.38} />
        </mesh>
        <mesh position={[0, -0.09, 0.0]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.085, 0.18, 0.11]} />
          <meshStandardMaterial color="#1f2933" flatShading />
        </mesh>
        <mesh position={[0, 0.06, 0.22]}>
          <boxGeometry args={[0.11, 0.03, 0.14]} />
          <meshStandardMaterial color={def.accentColor} emissive={def.accentColor} emissiveIntensity={0.9} />
        </mesh>
        <object3D ref={muzzleRef} position={[0, 0.03, 0.34]} />
        <mesh ref={flashMeshRef} position={[0, 0.03, 0.4]} visible={false}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshBasicMaterial color="#fff3a0" />
        </mesh>
      </group>
    );
  }

  if (weaponId === 'melee') {
    return (
      <group ref={groupRef} name="weapon-placeholder-melee" rotation={[0.25, 0, 0]}>
        {/* Handle */}
        <mesh position={[0, 0, -0.04]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.055, 0.28, 6]} />
          <meshStandardMaterial color="#1e2a38" flatShading roughness={0.5} />
        </mesh>
        {/* Crossguard */}
        <mesh position={[0, 0, 0.12]} castShadow>
          <boxGeometry args={[0.22, 0.06, 0.06]} />
          <meshStandardMaterial color="#3c5064" flatShading />
        </mesh>
        {/* Glowing Ion Blade */}
        <mesh position={[0, 0, 0.48]} castShadow>
          <boxGeometry args={[0.045, 0.12, 0.72]} />
          <meshStandardMaterial
            color="#a6f9ff"
            emissive={def.accentColor}
            emissiveIntensity={1.6}
            roughness={0.18}
          />
        </mesh>
        <object3D ref={muzzleRef} position={[0, 0, 0.84]} />
        <mesh ref={flashMeshRef} visible={false} />
      </group>
    );
  }

  // Default: Assault Rifle (APEX-R1)
  return (
    <group ref={groupRef} name="weapon-placeholder-rifle">
      <mesh position={[0, 0, 0.08]} castShadow>
        <boxGeometry args={[0.13, 0.16, 0.64]} />
        <meshStandardMaterial color={def.color} flatShading roughness={0.44} metalness={0.35} />
      </mesh>
      {/* Magazine */}
      <mesh position={[0, -0.14, 0.16]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.08, 0.22, 0.1]} />
        <meshStandardMaterial color="#1d2630" flatShading />
      </mesh>
      {/* Barrel */}
      <mesh position={[0, 0.02, 0.52]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.042, 0.34, 6]} />
        <meshStandardMaterial color="#182028" flatShading metalness={0.45} />
      </mesh>
      {/* Cyan tactical accent rail */}
      <mesh position={[0, 0.1, 0.12]}>
        <boxGeometry args={[0.09, 0.045, 0.36]} />
        <meshStandardMaterial color={def.accentColor} emissive={def.accentColor} emissiveIntensity={1.0} />
      </mesh>
      <object3D ref={muzzleRef} position={[0, 0.02, 0.72]} />
      <mesh ref={flashMeshRef} position={[0, 0.02, 0.78]} visible={false}>
        <octahedronGeometry args={[0.19, 0]} />
        <meshBasicMaterial color="#ffe066" />
      </mesh>
    </group>
  );
}
