import type { CharacterRigRefs } from '../animations/AnimationController';
import { CharacterModelBase, type CharacterComponentProps } from './CharacterModelBase';
import { HumanFace } from './HumanFaceFeatures';

/**
 * CHARACTER 5 (Male): GHOST — Agile Fighter (New!)
 * Lean athletic male recon specialist with tousled silver-slate hair, tactical
 * half-face mask, teal-charcoal layered vest, utility harness & agile boots.
 */
export function GhostCharacter({
  isSelected = false,
  showGroundRing = true,
  rigRef,
  rightHandSlot,
}: CharacterComponentProps) {
  const teal = '#2ec4b6';
  const slate = '#23313f';
  const silver = '#cad5e0';
  const dark = '#16202a';
  const glow = '#80ffec';
  const skin = '#e6c0a2';
  const hair = '#7b8b99';

  const bind = (key: keyof CharacterRigRefs) => (node: any) => {
    if (rigRef) rigRef.current[key] = node;
  };

  return (
    <CharacterModelBase characterId="ghost" accentColor={glow} isSelected={isSelected} showGroundRing={showGroundRing}>
      <group ref={bind('hips')} position={[0, 1.02, 0]}>
        {[-0.175, 0.175].map((lx, idx) => (
          <group key={idx} ref={bind(idx === 0 ? 'leftLeg' : 'rightLeg')} position={[lx, 0, 0]}>
            <mesh position={[0, -0.18, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.115, 0.44, 7]} />
              <meshStandardMaterial color={slate} flatShading roughness={0.62} />
            </mesh>
            {/* Thigh strap */}
            <mesh position={[0, -0.22, 0]}>
              <cylinderGeometry args={[0.132, 0.128, 0.06, 7]} />
              <meshStandardMaterial color={teal} flatShading />
            </mesh>
            <mesh position={[0, -0.58, 0]} castShadow>
              <cylinderGeometry args={[0.105, 0.108, 0.48, 7]} />
              <meshStandardMaterial color={dark} flatShading />
            </mesh>
            <mesh position={[0, -0.89, 0.06]} castShadow receiveShadow>
              <boxGeometry args={[0.23, 0.23, 0.4]} />
              <meshStandardMaterial color={dark} flatShading />
            </mesh>
          </group>
        ))}

        {/* Tactical Recon Belt */}
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[0.6, 0.2, 0.36]} />
          <meshStandardMaterial color={dark} flatShading />
        </mesh>
        <mesh position={[0, 0.04, 0.19]}>
          <boxGeometry args={[0.18, 0.09, 0.05]} />
          <meshStandardMaterial color={glow} emissive={teal} emissiveIntensity={1.2} />
        </mesh>

        <group ref={bind('torso')} position={[0, 0.12, 0]}>
          {/* Lean athletic male torso */}
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.36, 0.26, 0.64, 7]} />
            <meshStandardMaterial color={slate} flatShading roughness={0.5} />
          </mesh>
          {/* Cross-chest recon harness */}
          <mesh position={[0, 0.36, 0.2]}>
            <boxGeometry args={[0.42, 0.36, 0.14]} />
            <meshStandardMaterial color={silver} flatShading roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.36, 0.28]}>
            <boxGeometry args={[0.16, 0.1, 0.04]} />
            <meshStandardMaterial color={teal} emissive={teal} emissiveIntensity={0.9} />
          </mesh>
          <mesh position={[0, 0.67, 0]}>
            <cylinderGeometry args={[0.115, 0.135, 0.14, 7]} />
            <meshStandardMaterial color={skin} flatShading />
          </mesh>

          {/* Dual recon quiver / utility pack accent */}
          <group ref={bind('accent')} position={[0, 0.38, -0.24]}>
            <mesh castShadow>
              <boxGeometry args={[0.36, 0.44, 0.16]} />
              <meshStandardMaterial color={dark} flatShading />
            </mesh>
            <mesh position={[0, 0.04, -0.1]}>
              <boxGeometry args={[0.12, 0.32, 0.04]} />
              <meshStandardMaterial color={teal} emissive={glow} emissiveIntensity={0.9} />
            </mesh>
          </group>

          {[-1, 1].map((side) => (
            <group key={side} ref={bind(side === -1 ? 'leftArm' : 'rightArm')} position={[side * 0.42, 0.45, 0]}>
              <mesh castShadow>
                <dodecahedronGeometry args={[0.16, 0]} />
                <meshStandardMaterial color={silver} flatShading />
              </mesh>
              <mesh position={[0, -0.24, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.08, 0.42, 6]} />
                <meshStandardMaterial color={slate} flatShading />
              </mesh>
              <mesh position={[0, -0.46, 0.04]} castShadow>
                <boxGeometry args={[0.17, 0.22, 0.2]} />
                <meshStandardMaterial color={dark} flatShading />
              </mesh>
              {side === 1 && rightHandSlot && (
                <group position={[0.04, -0.5, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
                  {rightHandSlot}
                </group>
              )}
            </group>
          ))}

          {/* Male Head + Tactical Lower Mask + Tousled Silver Hair */}
          <group ref={bind('head')} position={[0, 0.89, 0]}>
            <HumanFace
              skinColor={skin}
              eyeColor="#1ba39c"
              browColor="#3d4954"
              hasMask
              maskColor={dark}
              maskAccent={glow}
              headWidth={0.44}
              headHeight={0.44}
              headDepth={0.42}
            />
            {/* Tousled wind-swept silver-slate hair */}
            <mesh position={[0, 0.17, -0.02]} castShadow>
              <dodecahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial color={hair} flatShading roughness={0.8} />
            </mesh>
            {[
              [-0.14, 0.26, 0.1, 0.4, -0.2],
              [0.04, 0.28, 0.12, 0.35, 0.15],
              [0.18, 0.24, 0.02, 0.15, 0.4],
              [-0.18, 0.2, -0.14, -0.5, -0.25],
            ].map(([hx, hy, hz, rx, rz], i) => (
              <mesh key={i} position={[hx, hy, hz]} rotation={[rx, 0, rz]} castShadow>
                <coneGeometry args={[0.095, 0.22, 5]} />
                <meshStandardMaterial color={i % 2 === 0 ? silver : hair} flatShading />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </CharacterModelBase>
  );
}
