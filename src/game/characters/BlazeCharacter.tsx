import type { CharacterRigRefs } from '../animations/AnimationController';
import { PALETTE } from '../materials/palette';
import { CharacterModelBase, type CharacterComponentProps } from './CharacterModelBase';
import { HumanFace } from './HumanFaceFeatures';

/**
 * CHARACTER 3 (Female): BLAZE — Fast Combat Specialist (VIPER-S4 SMG)
 * Energetic sprinter build, warm bronze skin, cropped orange-crimson bomber jacket,
 * sporty leggings, compact jetpack vents, and twin fiery hair buns with bangs.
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
  const skin = '#d99e78';
  const hair = '#7d201c';
  const dark = '#2a1d1b';

  const bind = (key: keyof CharacterRigRefs) => (node: any) => {
    if (rigRef) rigRef.current[key] = node;
  };

  return (
    <CharacterModelBase characterId="blaze" accentColor={orange} isSelected={isSelected} showGroundRing={showGroundRing}>
      <group ref={bind('hips')} position={[0, 1.02, 0]}>
        {[-0.155, 0.155].map((lx, idx) => (
          <group key={idx} ref={bind(idx === 0 ? 'leftLeg' : 'rightLeg')} position={[lx, 0, 0]}>
            <mesh position={[0, -0.18, 0]} castShadow>
              <cylinderGeometry args={[0.125, 0.105, 0.44, 7]} />
              <meshStandardMaterial color={dark} flatShading roughness={0.72} />
            </mesh>
            <mesh position={[0, -0.38, 0.09]}>
              <boxGeometry args={[0.15, 0.12, 0.08]} />
              <meshStandardMaterial color={orange} flatShading />
            </mesh>
            <mesh position={[0, -0.58, 0]} castShadow>
              <cylinderGeometry args={[0.095, 0.098, 0.46, 7]} />
              <meshStandardMaterial color="#3b2623" flatShading />
            </mesh>
            {/* High-speed runner sneakers */}
            <mesh position={[0, -0.88, 0.07]} castShadow receiveShadow>
              <boxGeometry args={[0.21, 0.22, 0.39]} />
              <meshStandardMaterial color={red} flatShading />
            </mesh>
            <mesh position={[0, -0.96, 0.08]}>
              <boxGeometry args={[0.22, 0.06, 0.4]} />
              <meshStandardMaterial color="#fff3df" flatShading />
            </mesh>
          </group>
        ))}

        {/* Sport utility shorts/belt */}
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[0.52, 0.2, 0.32]} />
          <meshStandardMaterial color={red} flatShading />
        </mesh>

        <group ref={bind('torso')} position={[0, 0.12, 0]}>
          {/* Cropped bomber jacket */}
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.31, 0.22, 0.56, 7]} />
            <meshStandardMaterial color={orange} flatShading roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.33, 0.16]}>
            <boxGeometry args={[0.18, 0.4, 0.14]} />
            <meshStandardMaterial color={dark} flatShading />
          </mesh>
          <mesh position={[0, 0.36, 0.24]}>
            <dodecahedronGeometry args={[0.08, 0]} />
            <meshStandardMaterial color="#fff3b0" emissive={gold} emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.095, 0.11, 0.14, 7]} />
            <meshStandardMaterial color={skin} flatShading />
          </mesh>

          {/* Compact jetpack boost vents */}
          <group ref={bind('accent')} position={[0, 0.34, -0.22]}>
            <mesh castShadow>
              <boxGeometry args={[0.34, 0.34, 0.15]} />
              <meshStandardMaterial color={dark} flatShading />
            </mesh>
            {[-0.1, 0.1].map((px) => (
              <mesh key={px} position={[px, -0.14, -0.06]}>
                <cylinderGeometry args={[0.05, 0.06, 0.14, 6]} />
                <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={1.2} />
              </mesh>
            ))}
          </group>

          {[-1, 1].map((side) => (
            <group key={side} ref={bind(side === -1 ? 'leftArm' : 'rightArm')} position={[side * 0.37, 0.45, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.2, 0.18, 0.22]} />
                <meshStandardMaterial color={red} flatShading />
              </mesh>
              <mesh position={[0, -0.22, 0]} castShadow>
                <cylinderGeometry args={[0.075, 0.065, 0.38, 6]} />
                <meshStandardMaterial color={skin} flatShading />
              </mesh>
              {/* Fingerless impact glove */}
              <mesh position={[0, -0.43, 0.04]} castShadow>
                <boxGeometry args={[0.16, 0.2, 0.18]} />
                <meshStandardMaterial color={orange} flatShading />
              </mesh>
              {side === 1 && rightHandSlot && (
                <group position={[0.03, -0.47, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
                  {rightHandSlot}
                </group>
              )}
            </group>
          ))}

          {/* Head + Human Face + Fiery Twin Hair Buns */}
          <group ref={bind('head')} position={[0, 0.85, 0]}>
            <HumanFace
              skinColor={skin}
              eyeColor="#c95a1e"
              browColor={hair}
              lipColor="#bf524c"
              headWidth={0.42}
              headHeight={0.43}
              headDepth={0.4}
            />
            {/* Hair base */}
            <mesh position={[0, 0.13, -0.02]} castShadow>
              <sphereGeometry args={[0.255, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color={hair} flatShading />
            </mesh>
            {/* Fiery twin hair buns */}
            {[-0.22, 0.22].map((bx) => (
              <mesh key={bx} position={[bx, 0.26, -0.08]} castShadow>
                <dodecahedronGeometry args={[0.13, 0]} />
                <meshStandardMaterial color={bx < 0 ? orange : red} flatShading />
              </mesh>
            ))}
            {/* Headband */}
            <mesh position={[0, 0.14, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.23, 0.025, 5, 16]} />
              <meshStandardMaterial color={gold} emissive={orange} emissiveIntensity={0.7} />
            </mesh>
          </group>
        </group>
      </group>
    </CharacterModelBase>
  );
}
