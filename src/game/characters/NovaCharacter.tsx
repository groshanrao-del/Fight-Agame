import type { CharacterRigRefs } from '../animations/AnimationController';
import { PALETTE } from '../materials/palette';
import { CharacterModelBase, type CharacterComponentProps } from './CharacterModelBase';

/**
 * CHARACTER 4: NOVA (Articulated Procedural Rig -> public/models/characters/nova.glb)
 * Agile futuristic scout in crisp white & vibrant cyan armor, sleek aerodynamic
 * helmet visor, tapered limbs, and floating winged fin thrusters.
 */
export function NovaCharacter({
  isSelected = false,
  showGroundRing = true,
  rigRef,
  rightHandSlot,
}: CharacterComponentProps) {
  const cyan = PALETTE.novaPrimary;
  const white = PALETTE.novaSecondary;
  const dark = '#122836';
  const glow = PALETTE.novaGlow;

  const bind = (key: keyof CharacterRigRefs) => (node: any) => {
    if (rigRef) {
      rigRef.current[key] = node;
    }
  };

  return (
    <CharacterModelBase
      characterId="nova"
      accentColor={glow}
      isSelected={isSelected}
      showGroundRing={showGroundRing}
    >
      <group ref={bind('hips')} position={[0, 1.02, 0]}>
        {/* Left Leg Pivot */}
        <group ref={bind('leftLeg')} position={[-0.17, 0, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <cylinderGeometry args={[0.125, 0.105, 0.44, 6]} />
            <meshStandardMaterial color={white} flatShading roughness={0.36} />
          </mesh>
          <mesh position={[0, -0.36, 0.08]}>
            <boxGeometry args={[0.13, 0.16, 0.09]} />
            <meshStandardMaterial color={cyan} flatShading roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.54, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.105, 0.54, 6]} />
            <meshStandardMaterial color={dark} flatShading roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.78, 0]}>
            <torusGeometry args={[0.1, 0.025, 6, 12]} />
            <meshStandardMaterial color={glow} emissive={cyan} emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0, -0.91, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.21, 0.22, 0.38]} />
            <meshStandardMaterial color={white} flatShading roughness={0.38} />
          </mesh>
        </group>

        {/* Right Leg Pivot */}
        <group ref={bind('rightLeg')} position={[0.17, 0, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <cylinderGeometry args={[0.125, 0.105, 0.44, 6]} />
            <meshStandardMaterial color={white} flatShading roughness={0.36} />
          </mesh>
          <mesh position={[0, -0.36, 0.08]}>
            <boxGeometry args={[0.13, 0.16, 0.09]} />
            <meshStandardMaterial color={cyan} flatShading roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.54, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.105, 0.54, 6]} />
            <meshStandardMaterial color={dark} flatShading roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.78, 0]}>
            <torusGeometry args={[0.1, 0.025, 6, 12]} />
            <meshStandardMaterial color={glow} emissive={cyan} emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0, -0.91, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.21, 0.22, 0.38]} />
            <meshStandardMaterial color={white} flatShading roughness={0.38} />
          </mesh>
        </group>

        {/* Aero Belt */}
        <mesh position={[0, 0.02, 0]} castShadow>
          <boxGeometry args={[0.56, 0.18, 0.32]} />
          <meshStandardMaterial color={dark} flatShading roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.03, 0.18]}>
          <boxGeometry args={[0.2, 0.08, 0.05]} />
          <meshStandardMaterial color={glow} emissive={cyan} emissiveIntensity={1.5} />
        </mesh>

        {/* Upper Torso Pivot */}
        <group ref={bind('torso')} position={[0, 0.08, 0]}>
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.35, 0.23, 0.64, 6]} />
            <meshStandardMaterial color={white} flatShading roughness={0.32} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0.35, 0.2]} castShadow>
            <boxGeometry args={[0.38, 0.34, 0.12]} />
            <meshStandardMaterial color={cyan} flatShading roughness={0.3} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.36, 0.28]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial color="#e0ffff" emissive={glow} emissiveIntensity={2.0} />
          </mesh>

          {/* Winged Fin Thruster Pack Accent */}
          <group ref={bind('accent')} position={[0, 0.4, -0.24]}>
            <mesh castShadow>
              <boxGeometry args={[0.32, 0.34, 0.16]} />
              <meshStandardMaterial color={white} flatShading roughness={0.32} />
            </mesh>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.22, 0.08, -0.06]} rotation={[0.2, side * -0.35, side * -0.58]}>
                <mesh castShadow>
                  <boxGeometry args={[0.14, 0.62, 0.06]} />
                  <meshStandardMaterial color={cyan} flatShading roughness={0.28} />
                </mesh>
                <mesh position={[0, 0.02, -0.04]}>
                  <boxGeometry args={[0.05, 0.5, 0.03]} />
                  <meshStandardMaterial color="#e8ffff" emissive={glow} emissiveIntensity={1.9} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Left Arm Pivot */}
          <group ref={bind('leftArm')} position={[-0.41, 0.44, 0]}>
            <mesh rotation={[0, 0, -0.25]} castShadow>
              <coneGeometry args={[0.17, 0.26, 6]} />
              <meshStandardMaterial color={white} flatShading roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.25, 0.01]} castShadow>
              <cylinderGeometry args={[0.08, 0.07, 0.44, 6]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.42} />
            </mesh>
            <mesh position={[0, -0.49, 0.04]} castShadow>
              <cylinderGeometry args={[0.09, 0.075, 0.24, 6]} />
              <meshStandardMaterial color={cyan} flatShading roughness={0.32} />
            </mesh>
          </group>

          {/* Right Arm Pivot */}
          <group ref={bind('rightArm')} position={[0.41, 0.44, 0]}>
            <mesh rotation={[0, 0, 0.25]} castShadow>
              <coneGeometry args={[0.17, 0.26, 6]} />
              <meshStandardMaterial color={white} flatShading roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.25, 0.01]} castShadow>
              <cylinderGeometry args={[0.08, 0.07, 0.44, 6]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.42} />
            </mesh>
            <mesh position={[0, -0.49, 0.04]} castShadow>
              <cylinderGeometry args={[0.09, 0.075, 0.24, 6]} />
              <meshStandardMaterial color={cyan} flatShading roughness={0.32} />
            </mesh>
            {rightHandSlot && (
              <group position={[0.04, -0.52, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
                {rightHandSlot}
              </group>
            )}
          </group>

          {/* Aerodynamic Visor Helmet Pivot */}
          <group ref={bind('head')} position={[0, 0.83, 0]}>
            <mesh castShadow>
              <icosahedronGeometry args={[0.29, 0]} />
              <meshStandardMaterial color={white} flatShading roughness={0.28} metalness={0.14} />
            </mesh>
            <mesh position={[0, 0.02, 0.16]} scale={[1.05, 0.55, 0.72]}>
              <sphereGeometry args={[0.24, 12, 8]} />
              <meshStandardMaterial
                color={glow}
                emissive={cyan}
                emissiveIntensity={1.15}
                roughness={0.12}
                metalness={0.4}
              />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * 0.29, 0.08, -0.08]}
                rotation={[-0.45, 0, side * -0.25]}
                castShadow
              >
                <boxGeometry args={[0.06, 0.26, 0.12]} />
                <meshStandardMaterial color={cyan} flatShading roughness={0.3} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </CharacterModelBase>
  );
}
