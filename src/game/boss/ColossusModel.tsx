import type * as THREE from 'three';

export interface ColossusRigRefs {
  root: THREE.Group | null;
  hips: THREE.Group | null;
  torso: THREE.Group | null;
  head: THREE.Group | null;
  jaw: THREE.Group | null;
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  leftLeg: THREE.Group | null;
  rightLeg: THREE.Group | null;
  smashRing: THREE.Mesh | null;
  chargeLane: THREE.Mesh | null;
  swingArc: THREE.Mesh | null;
}

interface ColossusModelProps {
  enraged: boolean;
  hitFlash: boolean;
  onBindRig: (refs: ColossusRigRefs) => void;
}

/**
 * Original Giant Humanoid Boss: COLOSSUS (~7.8m tall, ~3.7x human player height).
 * Massive muscular obsidian-armor silhouette, spiked pauldrons, curved horned face,
 * animated roaring jaw, glowing chest reactor core, oversized gauntlets, and built-in
 * ground telegraph meshes for Ground Smash, Arm Swing, and Charging Attack.
 */
export function ColossusModel({ enraged, hitFlash, onBindRig }: ColossusModelProps) {
  const refs: ColossusRigRefs = {
    root: null,
    hips: null,
    torso: null,
    head: null,
    jaw: null,
    leftArm: null,
    rightArm: null,
    leftLeg: null,
    rightLeg: null,
    smashRing: null,
    chargeLane: null,
    swingArc: null,
  };
  const bind = () => onBindRig(refs);

  const armorBase = hitFlash ? '#ffd6de' : enraged ? '#2e1624' : '#23283d';
  const armorPlate = hitFlash ? '#ffffff' : enraged ? '#4f1b2d' : '#394366';
  const skinCol = hitFlash ? '#ffb3c1' : enraged ? '#5c2630' : '#4a4e69';
  const glowColor = enraged ? '#ff2a4b' : '#ff7b29';
  const accentGlow = enraged ? '#ff7043' : '#2be6ff';

  return (
    <group
      ref={(el) => {
        refs.root = el;
        bind();
      }}
      name="boss-colossus"
    >
      {/* Ground Telegraph Meshes (toggled & scaled by ColossusController) */}
      <mesh
        ref={(el) => {
          refs.smashRing = el;
          bind();
        }}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.12, 0]}
        visible={false}
      >
        <ringGeometry args={[0.2, 1.0, 36]} />
        <meshBasicMaterial color="#ff4726" transparent opacity={0.62} />
      </mesh>

      <mesh
        ref={(el) => {
          refs.chargeLane = el;
          bind();
        }}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.13, 12]}
        visible={false}
      >
        <planeGeometry args={[5.4, 24]} />
        <meshBasicMaterial color="#ff3d47" transparent opacity={0.42} />
      </mesh>

      <mesh
        ref={(el) => {
          refs.swingArc = el;
          bind();
        }}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.14, 3.2]}
        visible={false}
      >
        <circleGeometry args={[7.8, 24, Math.PI * 0.18, Math.PI * 0.64]} />
        <meshBasicMaterial color="#ff922b" transparent opacity={0.48} />
      </mesh>

      {/* Boss Hips (~2.9m off floor) */}
      <group
        ref={(el) => {
          refs.hips = el;
          bind();
        }}
        position={[0, 2.95, 0]}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.9, 0.95, 1.7]} />
          <meshStandardMaterial color={armorBase} flatShading roughness={0.45} metalness={0.35} />
        </mesh>
        {/* Armored belt buckle glowing core */}
        <mesh position={[0, 0.05, 0.88]}>
          <boxGeometry args={[0.8, 0.55, 0.16]} />
          <meshBasicMaterial color={glowColor} />
        </mesh>

        {/* Massive Left Leg */}
        <group
          ref={(el) => {
            refs.leftLeg = el;
            bind();
          }}
          position={[-0.92, -0.25, 0]}
        >
          <mesh position={[0, -1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 2.15, 1.1]} />
            <meshStandardMaterial color={skinCol} flatShading roughness={0.62} />
          </mesh>
          <mesh position={[0, -1.05, 0.56]} castShadow>
            <boxGeometry args={[0.78, 0.95, 0.25]} />
            <meshStandardMaterial color={armorPlate} flatShading roughness={0.4} metalness={0.4} />
          </mesh>
          {/* Armored Stomp Foot */}
          <mesh position={[0, -2.4, 0.24]} castShadow receiveShadow>
            <boxGeometry args={[1.28, 0.62, 1.75]} />
            <meshStandardMaterial color={armorBase} flatShading roughness={0.48} metalness={0.35} />
          </mesh>
        </group>

        {/* Massive Right Leg */}
        <group
          ref={(el) => {
            refs.rightLeg = el;
            bind();
          }}
          position={[0.92, -0.25, 0]}
        >
          <mesh position={[0, -1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 2.15, 1.1]} />
            <meshStandardMaterial color={skinCol} flatShading roughness={0.62} />
          </mesh>
          <mesh position={[0, -1.05, 0.56]} castShadow>
            <boxGeometry args={[0.78, 0.95, 0.25]} />
            <meshStandardMaterial color={armorPlate} flatShading roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0, -2.4, 0.24]} castShadow receiveShadow>
            <boxGeometry args={[1.28, 0.62, 1.75]} />
            <meshStandardMaterial color={armorBase} flatShading roughness={0.48} metalness={0.35} />
          </mesh>
        </group>

        {/* Massive Muscular Armored Torso */}
        <group
          ref={(el) => {
            refs.torso = el;
            bind();
          }}
          position={[0, 0.45, 0]}
        >
          <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.9, 2.65, 2.15]} />
            <meshStandardMaterial color={armorBase} flatShading roughness={0.42} metalness={0.38} />
          </mesh>
          {/* Chest armored pectoral plates */}
          <mesh position={[-1.02, 1.92, 1.1]} castShadow>
            <boxGeometry args={[1.62, 1.15, 0.35]} />
            <meshStandardMaterial color={armorPlate} flatShading roughness={0.35} metalness={0.45} />
          </mesh>
          <mesh position={[1.02, 1.92, 1.1]} castShadow>
            <boxGeometry args={[1.62, 1.15, 0.35]} />
            <meshStandardMaterial color={armorPlate} flatShading roughness={0.35} metalness={0.45} />
          </mesh>
          {/* Glowing Reactor Heart Core */}
          <mesh position={[0, 1.85, 1.24]}>
            <octahedronGeometry args={[0.62, 0]} />
            <meshBasicMaterial color={glowColor} />
          </mesh>
          <mesh position={[0, 1.85, 1.18]}>
            <torusGeometry args={[0.72, 0.1, 6, 18]} />
            <meshBasicMaterial color={accentGlow} />
          </mesh>

          {/* Back Spine Fins / Vents */}
          <mesh position={[0, 2.1, -1.28]} rotation={[-0.25, 0, 0]} castShadow>
            <coneGeometry args={[0.65, 1.45, 5]} />
            <meshStandardMaterial color={armorPlate} flatShading roughness={0.38} />
          </mesh>
          <mesh position={[-1.1, 1.65, -1.18]} rotation={[-0.35, 0, 0.25]} castShadow>
            <coneGeometry args={[0.42, 1.1, 5]} />
            <meshBasicMaterial color={glowColor} />
          </mesh>
          <mesh position={[1.1, 1.65, -1.18]} rotation={[-0.35, 0, -0.25]} castShadow>
            <coneGeometry args={[0.42, 1.1, 5]} />
            <meshBasicMaterial color={glowColor} />
          </mesh>

          {/* Towering Spiked Shoulder Pauldrons */}
          <group position={[-2.45, 2.38, 0]}>
            <mesh castShadow>
              <dodecahedronGeometry args={[1.08, 0]} />
              <meshStandardMaterial color={armorPlate} flatShading roughness={0.36} metalness={0.42} />
            </mesh>
            <mesh position={[-0.45, 1.0, 0]} rotation={[0, 0, 0.48]} castShadow>
              <coneGeometry args={[0.32, 1.15, 5]} />
              <meshBasicMaterial color={glowColor} />
            </mesh>
          </group>
          <group position={[2.45, 2.38, 0]}>
            <mesh castShadow>
              <dodecahedronGeometry args={[1.08, 0]} />
              <meshStandardMaterial color={armorPlate} flatShading roughness={0.36} metalness={0.42} />
            </mesh>
            <mesh position={[0.45, 1.0, 0]} rotation={[0, 0, -0.48]} castShadow>
              <coneGeometry args={[0.32, 1.15, 5]} />
              <meshBasicMaterial color={glowColor} />
            </mesh>
          </group>

          {/* Left Arm + Giant Gauntlet */}
          <group
            ref={(el) => {
              refs.leftArm = el;
              bind();
            }}
            position={[-2.62, 2.0, 0]}
          >
            <mesh position={[0, -1.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.96, 2.35, 1.02]} />
              <meshStandardMaterial color={skinCol} flatShading roughness={0.58} />
            </mesh>
            <mesh position={[0, -2.55, 0.16]} castShadow receiveShadow>
              <boxGeometry args={[1.38, 1.28, 1.38]} />
              <meshStandardMaterial color={armorPlate} flatShading roughness={0.32} metalness={0.45} />
            </mesh>
            <mesh position={[0, -2.55, 0.87]}>
              <boxGeometry args={[0.95, 0.3, 0.14]} />
              <meshBasicMaterial color={glowColor} />
            </mesh>
          </group>

          {/* Right Arm + Giant Gauntlet */}
          <group
            ref={(el) => {
              refs.rightArm = el;
              bind();
            }}
            position={[2.62, 2.0, 0]}
          >
            <mesh position={[0, -1.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.96, 2.35, 1.02]} />
              <meshStandardMaterial color={skinCol} flatShading roughness={0.58} />
            </mesh>
            <mesh position={[0, -2.55, 0.16]} castShadow receiveShadow>
              <boxGeometry args={[1.38, 1.28, 1.38]} />
              <meshStandardMaterial color={armorPlate} flatShading roughness={0.32} metalness={0.45} />
            </mesh>
            <mesh position={[0, -2.55, 0.87]}>
              <boxGeometry args={[0.95, 0.3, 0.14]} />
              <meshBasicMaterial color={glowColor} />
            </mesh>
          </group>

          {/* Horned Monster Head & Articulated Roaring Jaw */}
          <group
            ref={(el) => {
              refs.head = el;
              bind();
            }}
            position={[0, 3.05, 0.12]}
          >
            <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.65, 1.38, 1.52]} />
              <meshStandardMaterial color={armorBase} flatShading roughness={0.4} metalness={0.35} />
            </mesh>
            {/* Fierce Angled Brow Ridge */}
            <mesh position={[0, 0.96, 0.72]} rotation={[0.18, 0, 0]} castShadow>
              <boxGeometry args={[1.76, 0.34, 0.38]} />
              <meshStandardMaterial color={armorPlate} flatShading roughness={0.36} />
            </mesh>
            {/* Glowing Eyes */}
            <mesh position={[-0.42, 0.72, 0.78]}>
              <boxGeometry args={[0.38, 0.18, 0.08]} />
              <meshBasicMaterial color={glowColor} />
            </mesh>
            <mesh position={[0.42, 0.72, 0.78]}>
              <boxGeometry args={[0.38, 0.18, 0.08]} />
              <meshBasicMaterial color={glowColor} />
            </mesh>
            {/* Curved Monster Horns */}
            <mesh position={[-0.96, 1.48, 0.05]} rotation={[0.25, 0, 0.6]} castShadow>
              <coneGeometry args={[0.28, 1.45, 5]} />
              <meshStandardMaterial color={enraged ? '#ff4d6d' : '#c9d6df'} flatShading roughness={0.35} />
            </mesh>
            <mesh position={[0.96, 1.48, 0.05]} rotation={[0.25, 0, -0.6]} castShadow>
              <coneGeometry args={[0.28, 1.45, 5]} />
              <meshStandardMaterial color={enraged ? '#ff4d6d' : '#c9d6df'} flatShading roughness={0.35} />
            </mesh>

            {/* Articulated Lower Jaw */}
            <group
              ref={(el) => {
                refs.jaw = el;
                bind();
              }}
              position={[0, 0.18, 0.16]}
            >
              <mesh position={[0, -0.1, 0.44]} castShadow>
                <boxGeometry args={[1.3, 0.38, 0.85]} />
                <meshStandardMaterial color={armorPlate} flatShading roughness={0.42} />
              </mesh>
              <mesh position={[0, 0.14, 0.56]}>
                <boxGeometry args={[0.96, 0.18, 0.2]} />
                <meshBasicMaterial color={glowColor} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
