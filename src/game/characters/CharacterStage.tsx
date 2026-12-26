import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import {
  AnimationController,
  type CharacterRigRefs,
} from '../animations/AnimationController';
import { SceneLighting } from '../lighting/SceneLighting';
import { CHARACTER_MAP } from './characterData';
import { CharacterRenderer } from './CharacterRegistry';

/**
 * Futuristic studio pedestal staging the active 3D character preview.
 * Runs the real Phase 2 `AnimationController` so users can inspect every hero's
 * unique Idle, Run, Sprint, Jump, Crouch, Slide, and Victory poses!
 */
export function CharacterStage() {
  const previewCharacterId = useGameStore((s) => s.previewCharacterId);
  const selectedCharacterId = useGameStore((s) => s.selectedCharacterId);
  const previewPose = useGameStore((s) => s.previewPose);
  const accentRingRef = useRef<THREE.Mesh>(null);
  const rigRef = useRef<CharacterRigRefs>({
    hips: null,
    torso: null,
    head: null,
    leftArm: null,
    rightArm: null,
    leftLeg: null,
    rightLeg: null,
    accent: null,
  });
  const animControllerRef = useRef<AnimationController>(
    new AnimationController(previewCharacterId)
  );
  const poseTimeRef = useRef(0);

  const character = CHARACTER_MAP[previewCharacterId];
  const isSelected = previewCharacterId === selectedCharacterId;

  useEffect(() => {
    animControllerRef.current.setCharacter(previewCharacterId);
  }, [previewCharacterId]);

  useEffect(() => {
    poseTimeRef.current = 0;
  }, [previewPose, previewCharacterId]);

  useEffect(() => {
    const ctrl = animControllerRef.current;
    return () => {
      ctrl.disposeMixer();
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    poseTimeRef.current += dt;

    if (accentRingRef.current) {
      accentRingRef.current.rotation.z = clock.getElapsedTime() * 0.45;
    }

    animControllerRef.current.update(rigRef.current, {
      state: previewPose,
      stateTime: poseTimeRef.current,
      dt,
      speedRatio: previewPose === 'SPRINT' ? 1 : previewPose === 'RUN' ? 0.72 : 0.35,
      turnVelocity: 0,
      landImpact: 0.9,
      strafeSign: 0,
      isBackward: false,
    });
  });

  return (
    <group name="character-preview-stage">
      <color attach="background" args={['#081427']} />
      <fog attach="fog" args={['#081427', 9, 22]} />
      <SceneLighting mode="character" />

      {/* Pedestal base (top surface aligns cleanly at Y = 0) */}
      <group position={[0, -0.215, 0]}>
        <mesh position={[0, 0, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[1.45, 1.72, 0.36, 12]} />
          <meshStandardMaterial color="#132540" flatShading roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.19, 0]} receiveShadow>
          <cylinderGeometry args={[1.18, 1.24, 0.05, 12]} />
          <meshStandardMaterial color="#1b3457" flatShading roughness={0.42} metalness={0.35} />
        </mesh>
        <mesh
          ref={accentRingRef}
          position={[0, 0.19, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[1.38, 0.032, 6, 32]} />
          <meshBasicMaterial color={character.glowColor} />
        </mesh>
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.36, 0]} receiveShadow>
        <circleGeometry args={[12, 32]} />
        <meshStandardMaterial color="#0b1a30" roughness={0.85} metalness={0.2} />
      </mesh>

      <mesh position={[0, 1.8, -3.2]}>
        <torusGeometry args={[2.35, 0.035, 6, 48]} />
        <meshBasicMaterial color={character.accentColor} transparent opacity={0.28} />
      </mesh>
      <mesh position={[0, 1.8, -3.4]}>
        <circleGeometry args={[2.25, 36]} />
        <meshBasicMaterial color={character.accentColor} transparent opacity={0.07} />
      </mesh>

      <CharacterRenderer
        key={previewCharacterId}
        characterId={previewCharacterId}
        isSelected={isSelected}
        rigRef={rigRef}
      />
    </group>
  );
}
