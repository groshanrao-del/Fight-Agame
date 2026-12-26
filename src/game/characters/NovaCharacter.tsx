import type { CharacterRigRefs } from '../animations/AnimationController';
import { PALETTE } from '../materials/palette';
import { CharacterModelBase, type CharacterComponentProps } from './CharacterModelBase';
import { HumanFace } from './HumanFaceFeatures';

/**
 * CHARACTER 1 (Female): NOVA — Balanced Fighter (Assault Rifle Pro)
 * Slim athletic silhouette, warm fair skin, cyan-white cropped tactical jacket,
 * dark teal combat pants, glowing belt/wing fins, and high dark-chestnut ponytail.
 */
export function NovaCharacter({
  isSelected = false,
  showGroundRing = true,
  rigRef,
  rightHandSlot,
}: CharacterComponentProps) {
  const cyan = PALETTE.novaPrimary;
  const white = PALETTE.novaSecondary;
  const navy = '#163147';
  const skin = '#f2c7a5';
  const hair = '#3d2822';
  const glow = PALETTE.novaGlow;

  const bind = (key: keyof CharacterRigRefs) => (node: any) => {
    if (rigRef) rigRef.current[key] = node;
  };

  return (
    <CharacterModelBase characterId="nova" accentColor={glow} isSelected={isSelected} showGroundRing={showGroundRing}>
      <group ref={bind('hips')} position={[0, 1.02, 0]}>
        {[-0.145, 0.145].map((lx, idx) => (
          <group key={idx} ref={bind(idx === 0 ? 'leftLeg' : 'rightLeg')} position={[lx, 0, 0]}>
            {/* Slimmer female athletic leg */}
            <mesh position={[0, -0.18, 0]} castShadow>
              <cylinderGeometry args={[0.115, 0.095, 0.44, 7]} />
              <meshStandardMaterial color={navy} flatShading roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.38, 0.08]}>
              <boxGeometry args={[0.13, 0.14, 0.08]} />
              <meshStandardMaterial color={cyan} flatShading roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.58, 0]} castShadow>
              <cylinderGeometry args={[0.085, 0.09, 0.48, 7]} />
              <meshStandardMaterial color="#1a2634" flatShading roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.8, 0]}>
              <torusGeometry args={[0.092, 0.02, 6, 12]} />
              <meshStandardMaterial color={glow} emissive={cyan} emissiveIntensity={1.4} />
            </mesh>
            <mesh position={[0, -0.92, 0.06]} castShadow receiveShadow>
              <boxGeometry args={[0.19, 0.2, 0.35]} />
              <meshStandardMaterial color={white} flatShading roughness={0.38} />
            </mesh>
          </group>
        ))}

        {/* Tapered waist & tactical belt */}
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.27, 0.22, 8]} />
          <meshStandardMaterial color={navy} flatShading roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.06, 0.24]}>
          <boxGeometry args={[0.16, 0.07, 0.05]} />
          <meshStandardMaterial color={glow} emissive={cyan} emissiveIntensity={1.3} />
        </mesh>

        <group ref={bind('torso')} position={[0, 0.12, 0]}>
          {/* Fitted cyan-white tactical jacket */}
          <mesh position={[0, 0.29, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.29, 0.21, 0.56, 8]} />
            <meshStandardMaterial color={white} flatShading roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.32, 0.14]} castShadow>
            <boxGeometry args={[0.36, 0.34, 0.16]} />
            <meshStandardMaterial color={cyan} flatShading roughness={0.34} />
          </mesh>
          {/* Neck */}
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.095, 0.11, 0.14, 7]} />
            <meshStandardMaterial color={skin} flatShading roughness={0.72} />
          </mesh>

          {/* Compact fin pack accent */}
          <group ref={bind('accent')} position={[0, 0.36, -0.22]}>
            <mesh castShadow>
              <boxGeometry args={[0.28, 0.3, 0.14]} />
              <meshStandardMaterial color={white} flatShading />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * 0.2, 0.06, -0.05]} rotation={[0.18, side * -0.32, side * -0.52]} castShadow>
                <boxGeometry args={[0.12, 0.52, 0.05]} />
                <meshStandardMaterial color={cyan} flatShading />
              </mesh>
            ))}
          </group>

          {[-1, 1].map((side) => (
            <group key={side} ref={bind(side === -1 ? 'leftArm' : 'rightArm')} position={[side * 0.35, 0.45, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.12, 8, 6]} />
                <meshStandardMaterial color={cyan} flatShading />
              </mesh>
              <mesh position={[0, -0.22, 0]} castShadow>
                <cylinderGeometry args={[0.072, 0.062, 0.38, 6]} />
                <meshStandardMaterial color={skin} flatShading roughness={0.72} />
              </mesh>
              <mesh position={[0, -0.42, 0.02]} castShadow>
                <cylinderGeometry args={[0.072, 0.066, 0.18, 6]} />
                <meshStandardMaterial color={white} flatShading />
              </mesh>
              {side === 1 && rightHandSlot && (
                <group position={[0.03, -0.46, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                  {rightHandSlot}
                </group>
              )}
            </group>
          ))}

          {/* Head + Human Face + High Ponytail */}
          <group ref={bind('head')} position={[0, 0.85, 0]}>
            <HumanFace
              skinColor={skin}
              eyeColor="#0a8fb8"
              browColor={hair}
              headWidth={0.42}
              headHeight={0.44}
              headDepth={0.4}
            />
            {/* Hair cap & bangs */}
            <mesh position={[0, 0.14, -0.02]} castShadow>
              <sphereGeometry args={[0.255, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshStandardMaterial color={hair} flatShading roughness={0.85} />
            </mesh>
            <mesh position={[-0.1, 0.14, 0.19]} rotation={[0.2, 0, -0.35]}>
              <boxGeometry args={[0.18, 0.11, 0.06]} />
              <meshStandardMaterial color={hair} flatShading />
            </mesh>
            {/* Cyan hair band */}
            <mesh position={[0, 0.19, -0.24]} rotation={[Math.PI / 2.2, 0, 0]}>
              <torusGeometry args={[0.075, 0.024, 6, 10]} />
              <meshStandardMaterial color={cyan} emissive={cyan} emissiveIntensity={0.6} />
            </mesh>
            {/* Sweeping high ponytail */}
            <mesh position={[0, 0.06, -0.34]} rotation={[-0.42, 0, 0]} castShadow>
              <coneGeometry args={[0.11, 0.44, 6]} />
              <meshStandardMaterial color={hair} flatShading roughness={0.85} />
            </mesh>
          </group>
        </group>
      </group>
    </CharacterModelBase>
  );
}
