import type { CharacterRigRefs } from '../animations/AnimationController';
import { PALETTE } from '../materials/palette';
import { CharacterModelBase, type CharacterComponentProps } from './CharacterModelBase';
import { HumanFace } from './HumanFaceFeatures';

/**
 * CHARACTER 2 (Female): SHADOW — Sniper Specialist (STRATOS-S9)
 * Tall sleek marksman silhouette, pale olive skin, asymmetric plum-black bob haircut,
 * glowing violet sniper targeting monocle, long tactical half-cloak & scarf.
 */
export function ShadowCharacter({
  isSelected = false,
  showGroundRing = true,
  rigRef,
  rightHandSlot,
}: CharacterComponentProps) {
  const obsidian = PALETTE.shadowPrimary;
  const plum = '#2f2447';
  const violet = PALETTE.shadowSecondary;
  const glow = PALETTE.shadowGlow;
  const skin = '#e8c4b0';
  const hair = '#1c152b';

  const bind = (key: keyof CharacterRigRefs) => (node: any) => {
    if (rigRef) rigRef.current[key] = node;
  };

  return (
    <CharacterModelBase characterId="shadow" accentColor={glow} isSelected={isSelected} showGroundRing={showGroundRing}>
      <group ref={bind('hips')} position={[0, 1.02, 0]}>
        {[-0.145, 0.145].map((lx, idx) => (
          <group key={idx} ref={bind(idx === 0 ? 'leftLeg' : 'rightLeg')} position={[lx, 0, 0]}>
            <mesh position={[0, -0.18, 0]} castShadow>
              <cylinderGeometry args={[0.11, 0.095, 0.44, 7]} />
              <meshStandardMaterial color={obsidian} flatShading roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.39, 0.09]}>
              <octahedronGeometry args={[0.075, 0]} />
              <meshStandardMaterial color={violet} flatShading />
            </mesh>
            <mesh position={[0, -0.58, 0]} castShadow>
              <cylinderGeometry args={[0.088, 0.092, 0.48, 7]} />
              <meshStandardMaterial color={plum} flatShading roughness={0.55} />
            </mesh>
            <mesh position={[0, -0.9, 0.06]} castShadow receiveShadow>
              <boxGeometry args={[0.19, 0.22, 0.36]} />
              <meshStandardMaterial color={obsidian} flatShading roughness={0.55} />
            </mesh>
          </group>
        ))}

        {/* Tactical Belt & Sidearm Holster */}
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.23, 0.26, 0.22, 8]} />
          <meshStandardMaterial color={obsidian} flatShading />
        </mesh>

        <group ref={bind('torso')} position={[0, 0.12, 0]}>
          {/* Fitted Sniper Coat Torso */}
          <mesh position={[0, 0.29, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.2, 0.58, 7]} />
            <meshStandardMaterial color={plum} flatShading roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.33, 0.16]}>
            <boxGeometry args={[0.3, 0.32, 0.14]} />
            <meshStandardMaterial color={obsidian} flatShading />
          </mesh>
          {/* High violet half-scarf */}
          <mesh position={[0, 0.56, 0.02]} castShadow>
            <torusGeometry args={[0.18, 0.065, 6, 12]} />
            <meshStandardMaterial color={violet} flatShading roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.09, 0.105, 0.14, 7]} />
            <meshStandardMaterial color={skin} flatShading />
          </mesh>

          {/* Split sniper cloak tails */}
          <group ref={bind('accent')} position={[0, 0.45, -0.2]}>
            <mesh position={[-0.12, -0.35, -0.05]} rotation={[0.24, 0, 0.12]} castShadow>
              <boxGeometry args={[0.2, 0.88, 0.05]} />
              <meshStandardMaterial color={violet} flatShading roughness={0.8} />
            </mesh>
            <mesh position={[0.14, -0.4, -0.07]} rotation={[0.28, 0, -0.1]} castShadow>
              <boxGeometry args={[0.18, 0.72, 0.05]} />
              <meshStandardMaterial color={obsidian} flatShading roughness={0.8} />
            </mesh>
          </group>

          {[-1, 1].map((side) => (
            <group key={side} ref={bind(side === -1 ? 'leftArm' : 'rightArm')} position={[side * 0.34, 0.45, 0]}>
              <mesh castShadow>
                <dodecahedronGeometry args={[0.13, 0]} />
                <meshStandardMaterial color={obsidian} flatShading />
              </mesh>
              <mesh position={[0, -0.24, 0]} castShadow>
                <cylinderGeometry args={[0.07, 0.06, 0.42, 6]} />
                <meshStandardMaterial color={plum} flatShading />
              </mesh>
              <mesh position={[0, -0.44, 0.03]} castShadow>
                <boxGeometry args={[0.13, 0.18, 0.15]} />
                <meshStandardMaterial color={obsidian} flatShading />
              </mesh>
              {side === 1 && rightHandSlot && (
                <group position={[0.03, -0.47, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                  {rightHandSlot}
                </group>
              )}
            </group>
          ))}

          {/* Head + Human Face + Asymmetric Bob + Glowing Violet Monocle */}
          <group ref={bind('head')} position={[0, 0.85, 0]}>
            <HumanFace
              skinColor={skin}
              eyeColor="#7c4dff"
              browColor={hair}
              lipColor="#a8557c"
              hasMonocle
              monocleColor={glow}
              headWidth={0.4}
              headHeight={0.44}
              headDepth={0.4}
            />
            {/* Sleek asymmetric bob haircut */}
            <mesh position={[0, 0.12, -0.04]} castShadow>
              <sphereGeometry args={[0.255, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.68]} />
              <meshStandardMaterial color={hair} flatShading roughness={0.78} />
            </mesh>
            {/* Longer left bob lock framing face */}
            <mesh position={[-0.21, -0.02, 0.04]} rotation={[0.06, 0, 0.14]} castShadow>
              <boxGeometry args={[0.1, 0.36, 0.24]} />
              <meshStandardMaterial color={hair} flatShading />
            </mesh>
            {/* Violet hair streak highlight */}
            <mesh position={[-0.17, 0.06, 0.18]} rotation={[0.15, 0, 0.2]}>
              <boxGeometry args={[0.055, 0.22, 0.05]} />
              <meshStandardMaterial color={glow} emissive={violet} emissiveIntensity={0.85} />
            </mesh>
            <mesh position={[0.2, 0.02, -0.04]} rotation={[0, 0, -0.1]}>
              <boxGeometry args={[0.09, 0.24, 0.22]} />
              <meshStandardMaterial color={hair} flatShading />
            </mesh>
          </group>
        </group>
      </group>
    </CharacterModelBase>
  );
}
