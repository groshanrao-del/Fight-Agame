import { type MutableRefObject, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { CharacterRigRefs } from '../animations/AnimationController';

export interface CharacterComponentProps {
  isSelected?: boolean;
  showGroundRing?: boolean;
  rigRef?: MutableRefObject<CharacterRigRefs>;
  rightHandSlot?: ReactNode;
}

interface CharacterModelBaseProps {
  characterId: string;
  accentColor: string;
  isSelected?: boolean;
  showGroundRing?: boolean;
  children: ReactNode;
}

/**
 * Shared cartoon proportion wrapper for all four articulated character models.
 * Coordinate frame: feet at Y = 0, height ~2.1 units, facing +Z.
 * When `showGroundRing` is true (character select / preview), displays a pulsing selection ring.
 * Joint animation is driven externally via `rigRef` + `AnimationController`.
 */
export function CharacterModelBase({
  characterId,
  accentColor,
  isSelected = false,
  showGroundRing = true,
  children,
}: CharacterModelBaseProps) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (ringRef.current) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 3.0) * 0.035;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group name={`character-placeholder-${characterId}`}>
      {children}

      {showGroundRing && (
        <mesh
          ref={ringRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
        >
          <ringGeometry args={[0.78, isSelected ? 0.96 : 0.88, 36]} />
          <meshBasicMaterial
            color={accentColor}
            transparent
            opacity={isSelected ? 0.95 : 0.55}
          />
        </mesh>
      )}
    </group>
  );
}
