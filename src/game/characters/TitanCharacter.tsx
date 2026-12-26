import type { CharacterRigRefs } from '../animations/AnimationController';
import { PALETTE } from '../materials/palette';
import { CharacterModelBase, type CharacterComponentProps } from './CharacterModelBase';

/**
 * CHARACTER 3: TITAN (Articulated Procedural Rig -> public/models/characters/titan.glb)
 * Heavy armored vanguard in bold cobalt blue & gunmetal-grey plating with
 * oversized hexagonal pauldrons, sturdy helmet crest, and reactor backpack.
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

  const bind = (key: keyof CharacterRigRefs) => (node: any) => {
    if (rigRef) {
      rigRef.current[key] = node;
    }
  };

  return (
    <CharacterModelBase
      characterId="titan"
      accentColor={glow}
      isSelected={isSelected}
      showGroundRing={showGroundRing}
    >
      <group ref={bind('hips')} position={[0, 1.02, 0]}>
        {/* Left Heavy Leg */}
        <group ref={bind('leftLeg')} position={[-0.25, 0, 0]}>
          <mesh position={[0, -0.12, 0]} castShadow>
            <boxGeometry args={[0.3, 0.38, 0.3]} />
            <meshStandardMaterial color={grey} flatShading roughness={0.48} metalness={0.32} />
          </mesh>
          <mesh position={[0, -0.3, 0.18]} castShadow>
            <boxGeometry args={[0.28, 0.18, 0.12]} />
            <meshStandardMaterial color={grey} flatShading roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0, -0.5, 0]} castShadow>
            <boxGeometry args={[0.32, 0.48, 0.34]} />
            <meshStandardMaterial color={blue} flatShading roughness={0.42} metalness={0.3} />
          </mesh>
          <mesh position={[0, -0.86, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.32, 0.46]} />
            <meshStandardMaterial color={darkGrey} flatShading roughness={0.5} metalness={0.35} />
          </mesh>
        </group>

        {/* Right Heavy Leg */}
        <group ref={bind('rightLeg')} position={[0.25, 0, 0]}>
          <mesh position={[0, -0.12, 0]} castShadow>
            <boxGeometry args={[0.3, 0.38, 0.3]} />
            <meshStandardMaterial color={grey} flatShading roughness={0.48} metalness={0.32} />
          </mesh>
          <mesh position={[0, -0.3, 0.18]} castShadow>
            <boxGeometry args={[0.28, 0.18, 0.12]} />
            <meshStandardMaterial color={grey} flatShading roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0, -0.5, 0]} castShadow>
            <boxGeometry args={[0.32, 0.48, 0.34]} />
            <meshStandardMaterial color={blue} flatShading roughness={0.42} metalness={0.3} />
          </mesh>
          <mesh position={[0, -0.86, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.32, 0.46]} />
            <meshStandardMaterial color={darkGrey} flatShading roughness={0.5} metalness={0.35} />
          </mesh>
        </group>

        {/* Reinforced Waist Guard */}
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[0.84, 0.24, 0.5]} />
          <meshStandardMaterial color={darkGrey} flatShading roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.04, 0.27]}>
          <boxGeometry args={[0.34, 0.14, 0.08]} />
          <meshStandardMaterial color={blue} flatShading roughness={0.4} />
        </mesh>

        {/* Upper Torso Pivot */}
        <group ref={bind('torso')} position={[0, 0.12, 0]}>
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.68, 0.56]} />
            <meshStandardMaterial color={blue} flatShading roughness={0.38} metalness={0.32} />
          </mesh>
          <mesh position={[0, 0.4, 0.28]} castShadow>
            <boxGeometry args={[0.68, 0.42, 0.16]} />
            <meshStandardMaterial color={grey} flatShading roughness={0.4} metalness={0.38} />
          </mesh>
          <mesh position={[0, 0.4, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.08, 6]} />
            <meshStandardMaterial color="#d9fbff" emissive={glow} emissiveIntensity={2.0} />
          </mesh>

          {/* Heavy Reactor Power Pack */}
          <group ref={bind('accent')} position={[0, 0.38, -0.4]}>
            <mesh castShadow>
              <boxGeometry args={[0.68, 0.66, 0.3]} />
              <meshStandardMaterial color={darkGrey} flatShading roughness={0.48} metalness={0.36} />
            </mesh>
            <mesh position={[0, 0.04, -0.17]}>
              <boxGeometry args={[0.34, 0.36, 0.08]} />
              <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={1.4} />
            </mesh>
          </group>

          {/* Left Arm Pivot */}
          <group ref={bind('leftArm')} position={[-0.62, 0.44, 0]}>
            <mesh rotation={[0, 0, -0.28]} castShadow>
              <cylinderGeometry args={[0.3, 0.34, 0.42, 6]} />
              <meshStandardMaterial color={blue} flatShading roughness={0.38} metalness={0.35} />
            </mesh>
            <mesh position={[-0.18, 0.04, 0]}>
              <boxGeometry args={[0.08, 0.22, 0.26]} />
              <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={0.8} />
            </mesh>
            <mesh position={[0, -0.32, 0]} castShadow>
              <boxGeometry args={[0.26, 0.36, 0.26]} />
              <meshStandardMaterial color={darkGrey} flatShading roughness={0.5} metalness={0.3} />
            </mesh>
            <mesh position={[0, -0.58, 0.06]} castShadow>
              <boxGeometry args={[0.32, 0.36, 0.36]} />
              <meshStandardMaterial color={grey} flatShading roughness={0.4} metalness={0.38} />
            </mesh>
          </group>

          {/* Right Arm Pivot */}
          <group ref={bind('rightArm')} position={[0.62, 0.44, 0]}>
            <mesh rotation={[0, 0, 0.28]} castShadow>
              <cylinderGeometry args={[0.3, 0.34, 0.42, 6]} />
              <meshStandardMaterial color={blue} flatShading roughness={0.38} metalness={0.35} />
            </mesh>
            <mesh position={[0.18, 0.04, 0]}>
              <boxGeometry args={[0.08, 0.22, 0.26]} />
              <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={0.8} />
            </mesh>
            <mesh position={[0, -0.32, 0]} castShadow>
              <boxGeometry args={[0.26, 0.36, 0.26]} />
              <meshStandardMaterial color={darkGrey} flatShading roughness={0.5} metalness={0.3} />
            </mesh>
            <mesh position={[0, -0.58, 0.06]} castShadow>
              <boxGeometry args={[0.32, 0.36, 0.36]} />
              <meshStandardMaterial color={grey} flatShading roughness={0.4} metalness={0.38} />
            </mesh>
            {rightHandSlot && (
              <group position={[0.06, -0.6, 0.26]} rotation={[Math.PI / 2, 0, 0]}>
                {rightHandSlot}
              </group>
            )}
          </group>

          {/* Heavy Armored Helmet Pivot */}
          <group ref={bind('head')} position={[0, 0.88, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.48, 0.42, 0.46]} />
              <meshStandardMaterial color={blue} flatShading roughness={0.38} metalness={0.35} />
            </mesh>
            <mesh position={[0, 0.26, -0.02]} castShadow>
              <boxGeometry args={[0.12, 0.16, 0.44]} />
              <meshStandardMaterial color={grey} flatShading roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.03, 0.24]}>
              <boxGeometry args={[0.38, 0.11, 0.06]} />
              <meshStandardMaterial color="#ccf8ff" emissive={glow} emissiveIntensity={2.0} />
            </mesh>
            <mesh position={[0, -0.12, 0.23]}>
              <boxGeometry args={[0.34, 0.12, 0.08]} />
              <meshStandardMaterial color={darkGrey} flatShading roughness={0.42} />
            </mesh>
          </group>
        </group>
      </group>
    </CharacterModelBase>
  );
}
