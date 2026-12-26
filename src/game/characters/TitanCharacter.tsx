import type { CharacterRigRefs } from '../animations/AnimationController';
import { PALETTE } from '../materials/palette';
import { CharacterModelBase, type CharacterComponentProps } from './CharacterModelBase';
import { HumanFace } from './HumanFaceFeatures';

/**
 * CHARACTER 4 (Male): TITAN — Heavy Combat Specialist (THUNDER-8 Shotgun)
 * Broad muscular male frame, strong square jaw, tanned skin, short dark fade haircut,
 * massive blue & gunmetal exo-armor chestplate and hexagonal pauldrons.
 */
export function TitanCharacter({
  isSelected = false,
  showGroundRing = true,
  rigRef,
  rightHandSlot,
}: CharacterComponentProps) {
  const blue = PALETTE.titanPrimary;
  const grey = PALETTE.titanSecondary;
  const darkGrey = '#38414a';
  const glow = PALETTE.titanGlow;
  const skin = '#c98e68';
  const hair = '#241e1c';

  const bind = (key: keyof CharacterRigRefs) => (node: any) => {
    if (rigRef) rigRef.current[key] = node;
  };

  return (
    <CharacterModelBase characterId="titan" accentColor={glow} isSelected={isSelected} showGroundRing={showGroundRing}>
      <group ref={bind('hips')} position={[0, 1.02, 0]}>
        {[-0.25, 0.25].map((lx, idx) => (
          <group key={idx} ref={bind(idx === 0 ? 'leftLeg' : 'rightLeg')} position={[lx, 0, 0]}>
            <mesh position={[0, -0.14, 0]} castShadow>
              <boxGeometry args={[0.3, 0.38, 0.32]} />
              <meshStandardMaterial color={grey} flatShading roughness={0.45} metalness={0.32} />
            </mesh>
            <mesh position={[0, -0.34, 0.18]} castShadow>
              <boxGeometry args={[0.26, 0.18, 0.1]} />
              <meshStandardMaterial color={blue} flatShading />
            </mesh>
            <mesh position={[0, -0.52, 0]} castShadow>
              <boxGeometry args={[0.31, 0.46, 0.34]} />
              <meshStandardMaterial color={blue} flatShading metalness={0.28} />
            </mesh>
            <mesh position={[0, -0.88, 0.06]} castShadow receiveShadow>
              <boxGeometry args={[0.34, 0.3, 0.46]} />
              <meshStandardMaterial color={darkGrey} flatShading metalness={0.35} />
            </mesh>
          </group>
        ))}

        {/* Heavy Waist Guard */}
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[0.84, 0.24, 0.5]} />
          <meshStandardMaterial color={darkGrey} flatShading metalness={0.35} />
        </mesh>

        <group ref={bind('torso')} position={[0, 0.12, 0]}>
          {/* Massive Armored Male Chest */}
          <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.68, 0.56]} />
            <meshStandardMaterial color={blue} flatShading roughness={0.38} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0.4, 0.28]} castShadow>
            <boxGeometry args={[0.68, 0.42, 0.16]} />
            <meshStandardMaterial color={grey} flatShading metalness={0.38} />
          </mesh>
          <mesh position={[0, 0.4, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.08, 6]} />
            <meshStandardMaterial color="#d9fbff" emissive={glow} emissiveIntensity={1.9} />
          </mesh>
          {/* Thick neck */}
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.15, 0.18, 0.16, 7]} />
            <meshStandardMaterial color={skin} flatShading />
          </mesh>

          <group ref={bind('accent')} position={[0, 0.38, -0.4]}>
            <mesh castShadow>
              <boxGeometry args={[0.68, 0.64, 0.3]} />
              <meshStandardMaterial color={darkGrey} flatShading metalness={0.36} />
            </mesh>
            <mesh position={[0, 0.04, -0.17]}>
              <boxGeometry args={[0.34, 0.36, 0.08]} />
              <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={1.4} />
            </mesh>
          </group>

          {[-1, 1].map((side) => (
            <group key={side} ref={bind(side === -1 ? 'leftArm' : 'rightArm')} position={[side * 0.62, 0.44, 0]}>
              <mesh rotation={[0, 0, side * 0.28]} castShadow>
                <cylinderGeometry args={[0.28, 0.33, 0.4, 6]} />
                <meshStandardMaterial color={blue} flatShading metalness={0.35} />
              </mesh>
              <mesh position={[0, -0.32, 0]} castShadow>
                <boxGeometry args={[0.26, 0.34, 0.26]} />
                <meshStandardMaterial color={darkGrey} flatShading />
              </mesh>
              <mesh position={[0, -0.58, 0.06]} castShadow>
                <boxGeometry args={[0.32, 0.34, 0.36]} />
                <meshStandardMaterial color={grey} flatShading metalness={0.38} />
              </mesh>
              {side === 1 && rightHandSlot && (
                <group position={[0.06, -0.6, 0.26]} rotation={[Math.PI / 2, 0, 0]}>
                  {rightHandSlot}
                </group>
              )}
            </group>
          ))}

          {/* Unmasked Male Human Head with Square Jaw & Dark Fade Haircut */}
          <group ref={bind('head')} position={[0, 0.94, 0]}>
            <HumanFace
              skinColor={skin}
              eyeColor="#2c4a6e"
              browColor={hair}
              lipColor="#9c5e4b"
              squareJaw
              headWidth={0.46}
              headHeight={0.44}
              headDepth={0.44}
            />
            {/* Short buzz/fade crop top */}
            <mesh position={[0, 0.22, -0.02]} castShadow>
              <boxGeometry args={[0.48, 0.14, 0.46]} />
              <meshStandardMaterial color={hair} flatShading roughness={0.9} />
            </mesh>
            {/* Subtle beard stubble */}
            <mesh position={[0, -0.16, 0.16]}>
              <boxGeometry args={[0.38, 0.1, 0.16]} />
              <meshStandardMaterial color={hair} flatShading transparent opacity={0.75} />
            </mesh>
            {/* Tactical comms earpiece */}
            <mesh position={[-0.26, 0.02, 0]}>
              <boxGeometry args={[0.08, 0.14, 0.12]} />
              <meshStandardMaterial color={blue} emissive={glow} emissiveIntensity={0.7} />
            </mesh>
          </group>
        </group>
      </group>
    </CharacterModelBase>
  );
}
