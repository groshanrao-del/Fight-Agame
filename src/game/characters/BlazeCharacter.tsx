import type { CharacterRigRefs } from '../animations/AnimationController';
import { PALETTE } from '../materials/palette';
import { CharacterModelBase, type CharacterComponentProps } from './CharacterModelBase';

/**
 * CHARACTER 2: BLAZE (Articulated Procedural Rig -> public/models/characters/blaze.glb)
 * Aggressive athletic striker in vibrant orange & crimson combat wear, swept
 * flame-styled hair/crest, oversized impact gauntlets, and solar chest core.
 */
export function BlazeCharacter({
  isSelected = false,
  showGroundRing = true,
  rigRef,
  rightHandSlot,
}: CharacterComponentProps) {
  const orange = PALETTE.blazePrimary;
  const red = PALETTE.blazeSecondary;
  const gold = PALETTE.blazeGlow;
  const dark = '#2b1e1c';

  const bind = (key: keyof CharacterRigRefs) => (node: any) => {
    if (rigRef) {
      rigRef.current[key] = node;
    }
  };

  return (
    <CharacterModelBase
      characterId="blaze"
      accentColor={orange}
      isSelected={isSelected}
      showGroundRing={showGroundRing}
    >
      <group ref={bind('hips')} position={[0, 1.02, 0]}>
        {/* Left Leg Pivot */}
        <group ref={bind('leftLeg')} position={[-0.2, 0, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.13, 0.44, 6]} />
            <meshStandardMaterial color={red} flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.39, 0.11]} castShadow>
            <boxGeometry args={[0.18, 0.14, 0.1]} />
            <meshStandardMaterial color={orange} flatShading roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.56, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.13, 0.52, 6]} />
            <meshStandardMaterial color={dark} flatShading roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.89, 0.07]} castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.25, 0.42]} />
            <meshStandardMaterial color={red} flatShading roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.97, 0.09]}>
            <boxGeometry args={[0.28, 0.08, 0.44]} />
            <meshStandardMaterial color="#fff3df" flatShading roughness={0.8} />
          </mesh>
        </group>

        {/* Right Leg Pivot */}
        <group ref={bind('rightLeg')} position={[0.2, 0, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.13, 0.44, 6]} />
            <meshStandardMaterial color={red} flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.39, 0.11]} castShadow>
            <boxGeometry args={[0.18, 0.14, 0.1]} />
            <meshStandardMaterial color={orange} flatShading roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.56, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.13, 0.52, 6]} />
            <meshStandardMaterial color={dark} flatShading roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.89, 0.07]} castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.25, 0.42]} />
            <meshStandardMaterial color={red} flatShading roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.97, 0.09]}>
            <boxGeometry args={[0.28, 0.08, 0.44]} />
            <meshStandardMaterial color="#fff3df" flatShading roughness={0.8} />
          </mesh>
        </group>

        {/* Belt */}
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.64, 0.2, 0.38]} />
          <meshStandardMaterial color={dark} flatShading roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.01, 0.2]}>
          <boxGeometry args={[0.22, 0.13, 0.06]} />
          <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={0.9} />
        </mesh>

        {/* Upper Torso Pivot */}
        <group ref={bind('torso')} position={[0, 0.06, 0]}>
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.43, 0.29, 0.68, 6]} />
            <meshStandardMaterial color={orange} flatShading roughness={0.55} />
          </mesh>
          <mesh position={[-0.17, 0.33, 0.23]} castShadow>
            <boxGeometry args={[0.2, 0.56, 0.12]} />
            <meshStandardMaterial color={red} flatShading roughness={0.62} />
          </mesh>
          <mesh position={[0.17, 0.33, 0.23]} castShadow>
            <boxGeometry args={[0.2, 0.56, 0.12]} />
            <meshStandardMaterial color={red} flatShading roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.37, 0.29]}>
            <dodecahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial color="#fff3b0" emissive={gold} emissiveIntensity={1.8} />
          </mesh>
          <mesh position={[0, 0.64, -0.05]} castShadow>
            <cylinderGeometry args={[0.31, 0.34, 0.18, 6]} />
            <meshStandardMaterial color={red} flatShading roughness={0.65} />
          </mesh>

          {/* Compact Boost Pack Accent */}
          <group ref={bind('accent')} position={[0, 0.36, -0.26]}>
            <mesh castShadow>
              <boxGeometry args={[0.42, 0.44, 0.18]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.5} />
            </mesh>
            <mesh position={[-0.12, -0.12, -0.1]}>
              <cylinderGeometry args={[0.06, 0.08, 0.18, 6]} />
              <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={1.1} />
            </mesh>
            <mesh position={[0.12, -0.12, -0.1]}>
              <cylinderGeometry args={[0.06, 0.08, 0.18, 6]} />
              <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={1.1} />
            </mesh>
          </group>

          {/* Left Arm Pivot */}
          <group ref={bind('leftArm')} position={[-0.48, 0.46, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.34, 0.24, 0.36]} />
              <meshStandardMaterial color={red} flatShading roughness={0.48} />
            </mesh>
            <mesh position={[-0.04, 0.1, 0]} rotation={[0, 0, 0.35]}>
              <boxGeometry args={[0.22, 0.08, 0.28]} />
              <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={0.45} />
            </mesh>
            <mesh position={[0, -0.24, 0.02]} castShadow>
              <cylinderGeometry args={[0.11, 0.1, 0.42, 6]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.49, 0.08]} castShadow>
              <boxGeometry args={[0.24, 0.28, 0.28]} />
              <meshStandardMaterial color={orange} flatShading roughness={0.42} metalness={0.22} />
            </mesh>
            <mesh position={[0, -0.48, 0.22]}>
              <boxGeometry args={[0.18, 0.08, 0.06]} />
              <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={1.2} />
            </mesh>
          </group>

          {/* Right Arm Pivot */}
          <group ref={bind('rightArm')} position={[0.48, 0.46, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.34, 0.24, 0.36]} />
              <meshStandardMaterial color={red} flatShading roughness={0.48} />
            </mesh>
            <mesh position={[0.04, 0.1, 0]} rotation={[0, 0, -0.35]}>
              <boxGeometry args={[0.22, 0.08, 0.28]} />
              <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={0.45} />
            </mesh>
            <mesh position={[0, -0.24, 0.02]} castShadow>
              <cylinderGeometry args={[0.11, 0.1, 0.42, 6]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.49, 0.08]} castShadow>
              <boxGeometry args={[0.24, 0.28, 0.28]} />
              <meshStandardMaterial color={orange} flatShading roughness={0.42} metalness={0.22} />
            </mesh>
            <mesh position={[0, -0.48, 0.22]}>
              <boxGeometry args={[0.18, 0.08, 0.06]} />
              <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={1.2} />
            </mesh>
            {rightHandSlot && (
              <group position={[0.04, -0.52, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
                {rightHandSlot}
              </group>
            )}
          </group>

          {/* Head Pivot */}
          <group ref={bind('head')} position={[0, 0.86, 0]}>
            <mesh castShadow>
              <dodecahedronGeometry args={[0.27, 0]} />
              <meshStandardMaterial color="#f5cfa6" flatShading roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.03, 0.22]}>
              <boxGeometry args={[0.38, 0.12, 0.12]} />
              <meshStandardMaterial color={dark} roughness={0.25} metalness={0.6} />
            </mesh>
            <mesh position={[0, 0.03, 0.29]}>
              <boxGeometry args={[0.32, 0.045, 0.04]} />
              <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={1.9} />
            </mesh>
            {[
              [0, 0.28, -0.05, -0.45, 0.17, 0.38, red],
              [-0.14, 0.24, -0.06, -0.5, 0.13, 0.3, orange],
              [0.14, 0.24, -0.06, -0.5, 0.13, 0.3, orange],
              [0, 0.22, -0.18, -0.9, 0.15, 0.34, gold],
            ].map(([x, y, z, rx, r, h, c], idx) => (
              <mesh
                key={idx}
                position={[x as number, y as number, z as number]}
                rotation={[rx as number, 0, 0]}
                castShadow
              >
                <coneGeometry args={[r as number, h as number, 5]} />
                <meshStandardMaterial color={c as string} flatShading roughness={0.6} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </CharacterModelBase>
  );
}
