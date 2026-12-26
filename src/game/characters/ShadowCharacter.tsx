import type { CharacterRigRefs } from '../animations/AnimationController';
import { PALETTE } from '../materials/palette';
import { CharacterModelBase, type CharacterComponentProps } from './CharacterModelBase';

/**
 * CHARACTER 1: SHADOW (Articulated Procedural Rig -> public/models/characters/shadow.glb)
 * Stealthy purple & matte obsidian-black futuristic operative with tactical hood,
 * glowing violet dual-visor, scarf tails, and twin back stealth pods.
 */
export function ShadowCharacter({
  isSelected = false,
  showGroundRing = true,
  rigRef,
  rightHandSlot,
}: CharacterComponentProps) {
  const dark = PALETTE.shadowPrimary;
  const suit = '#26213b';
  const purple = PALETTE.shadowSecondary;
  const glow = PALETTE.shadowGlow;

  const bind = (key: keyof CharacterRigRefs) => (node: any) => {
    if (rigRef) {
      rigRef.current[key] = node;
    }
  };

  return (
    <CharacterModelBase
      characterId="shadow"
      accentColor={glow}
      isSelected={isSelected}
      showGroundRing={showGroundRing}
    >
      {/* Root Hip Pivot at Y = 1.02 */}
      <group ref={bind('hips')} position={[0, 1.02, 0]}>
        {/* Left Leg Pivot */}
        <group ref={bind('leftLeg')} position={[-0.19, -0.02, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.12, 0.44, 6]} />
            <meshStandardMaterial color={dark} flatShading roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.38, 0.11]} castShadow>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial color={purple} flatShading roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0, -0.56, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.12, 0.5, 6]} />
            <meshStandardMaterial color={suit} flatShading roughness={0.58} />
          </mesh>
          <mesh position={[0, -0.78, 0.08]}>
            <boxGeometry args={[0.26, 0.05, 0.34]} />
            <meshStandardMaterial color={purple} emissive={purple} emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, -0.88, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.24, 0.38]} />
            <meshStandardMaterial color={dark} flatShading roughness={0.62} />
          </mesh>
        </group>

        {/* Right Leg Pivot */}
        <group ref={bind('rightLeg')} position={[0.19, -0.02, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.12, 0.44, 6]} />
            <meshStandardMaterial color={dark} flatShading roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.38, 0.11]} castShadow>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial color={purple} flatShading roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0, -0.56, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.12, 0.5, 6]} />
            <meshStandardMaterial color={suit} flatShading roughness={0.58} />
          </mesh>
          <mesh position={[0, -0.78, 0.08]}>
            <boxGeometry args={[0.26, 0.05, 0.34]} />
            <meshStandardMaterial color={purple} emissive={purple} emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, -0.88, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.24, 0.38]} />
            <meshStandardMaterial color={dark} flatShading roughness={0.62} />
          </mesh>
        </group>

        {/* Belt / Tactical Pelvis */}
        <mesh position={[0, -0.02, 0]} castShadow>
          <boxGeometry args={[0.62, 0.22, 0.36]} />
          <meshStandardMaterial color={dark} flatShading roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.01, 0.19]}>
          <boxGeometry args={[0.22, 0.1, 0.06]} />
          <meshStandardMaterial color={glow} emissive={purple} emissiveIntensity={1.1} />
        </mesh>

        {/* Upper Torso Pivot */}
        <group ref={bind('torso')} position={[0, 0.05, 0]}>
          <mesh position={[0, 0.31, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.38, 0.27, 0.66, 6]} />
            <meshStandardMaterial color={suit} flatShading roughness={0.52} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0.37, 0.22]} castShadow>
            <boxGeometry args={[0.46, 0.34, 0.14]} />
            <meshStandardMaterial color={dark} flatShading roughness={0.45} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.38, 0.3]}>
            <octahedronGeometry args={[0.08, 0]} />
            <meshStandardMaterial color={glow} emissive={purple} emissiveIntensity={1.8} />
          </mesh>

          {/* Tactical Scarf */}
          <mesh position={[0, 0.59, 0.03]} castShadow>
            <torusGeometry args={[0.25, 0.09, 6, 12]} />
            <meshStandardMaterial color={purple} flatShading roughness={0.75} />
          </mesh>

          {/* Secondary Accent Pivot: Flowing Split Cape Tails & Stealth Pods */}
          <group ref={bind('accent')} position={[0, 0.52, -0.22]}>
            <mesh position={[-0.14, -0.34, -0.06]} rotation={[0.26, 0, 0.12]} castShadow>
              <boxGeometry args={[0.24, 0.85, 0.06]} />
              <meshStandardMaterial color={purple} flatShading roughness={0.8} />
            </mesh>
            <mesh position={[0.15, -0.41, -0.08]} rotation={[0.3, 0, -0.1]} castShadow>
              <boxGeometry args={[0.2, 0.72, 0.06]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.8} />
            </mesh>
            {[-0.16, 0.16].map((px, i) => (
              <mesh key={i} position={[px, -0.12, -0.02]} rotation={[0.12, 0, i === 0 ? 0.12 : -0.12]} castShadow>
                <cylinderGeometry args={[0.06, 0.1, 0.42, 6]} />
                <meshStandardMaterial color={dark} flatShading roughness={0.4} metalness={0.4} />
              </mesh>
            ))}
          </group>

          {/* Left Arm Pivot */}
          <group ref={bind('leftArm')} position={[-0.44, 0.45, 0]}>
            <mesh castShadow>
              <dodecahedronGeometry args={[0.19, 0]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.48} metalness={0.28} />
            </mesh>
            <mesh position={[-0.02, 0.05, 0]}>
              <boxGeometry args={[0.24, 0.06, 0.26]} />
              <meshStandardMaterial color={purple} emissive={purple} emissiveIntensity={0.4} />
            </mesh>
            <mesh position={[0, -0.26, 0.02]} castShadow>
              <cylinderGeometry args={[0.095, 0.085, 0.46, 6]} />
              <meshStandardMaterial color={suit} flatShading roughness={0.58} />
            </mesh>
            <mesh position={[0, -0.5, 0.06]} castShadow>
              <boxGeometry args={[0.17, 0.22, 0.2]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.45} metalness={0.35} />
            </mesh>
          </group>

          {/* Right Arm Pivot */}
          <group ref={bind('rightArm')} position={[0.44, 0.45, 0]}>
            <mesh castShadow>
              <dodecahedronGeometry args={[0.19, 0]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.48} metalness={0.28} />
            </mesh>
            <mesh position={[0.02, 0.05, 0]}>
              <boxGeometry args={[0.24, 0.06, 0.26]} />
              <meshStandardMaterial color={purple} emissive={purple} emissiveIntensity={0.4} />
            </mesh>
            <mesh position={[0, -0.26, 0.02]} castShadow>
              <cylinderGeometry args={[0.095, 0.085, 0.46, 6]} />
              <meshStandardMaterial color={suit} flatShading roughness={0.58} />
            </mesh>
            <mesh position={[0, -0.5, 0.06]} castShadow>
              <boxGeometry args={[0.17, 0.22, 0.2]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.45} metalness={0.35} />
            </mesh>
            {rightHandSlot && (
              <group position={[0.04, -0.52, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
                {rightHandSlot}
              </group>
            )}
          </group>

          {/* Hooded Head Pivot */}
          <group ref={bind('head')} position={[0, 0.85, 0]}>
            <mesh position={[0, 0.04, -0.02]} castShadow>
              <dodecahedronGeometry args={[0.32, 0]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.62} />
            </mesh>
            <mesh position={[0, 0.27, -0.12]} rotation={[-0.45, 0, 0]} castShadow>
              <coneGeometry args={[0.22, 0.3, 5]} />
              <meshStandardMaterial color={purple} flatShading roughness={0.68} />
            </mesh>
            <mesh position={[0, -0.01, 0.14]}>
              <boxGeometry args={[0.34, 0.26, 0.2]} />
              <meshStandardMaterial color="#100f1a" roughness={0.35} />
            </mesh>
            <mesh position={[-0.09, 0.03, 0.25]} rotation={[0, 0, -0.15]}>
              <boxGeometry args={[0.12, 0.055, 0.04]} />
              <meshStandardMaterial color="#f0d6ff" emissive={glow} emissiveIntensity={2.2} />
            </mesh>
            <mesh position={[0.09, 0.03, 0.25]} rotation={[0, 0, 0.15]}>
              <boxGeometry args={[0.12, 0.055, 0.04]} />
              <meshStandardMaterial color="#f0d6ff" emissive={glow} emissiveIntensity={2.2} />
            </mesh>
          </group>
        </group>
      </group>
    </CharacterModelBase>
  );
}
