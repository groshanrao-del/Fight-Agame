interface HumanFaceProps {
  skinColor: string;
  eyeColor: string;
  browColor: string;
  lipColor?: string;
  headWidth?: number;
  headHeight?: number;
  headDepth?: number;
  hasMask?: boolean;
  maskColor?: string;
  maskAccent?: string;
  hasMonocle?: boolean;
  monocleColor?: string;
  squareJaw?: boolean;
}

/**
 * Reusable stylized low-poly cartoon human face builder.
 * Gives every character real eyes, brows, nose, mouth/mask, ears & jaw proportions
 * while staying crisp and lightweight for browser WebGL performance.
 */
export function HumanFace({
  skinColor,
  eyeColor,
  browColor,
  lipColor = '#c86f6b',
  headWidth = 0.44,
  headHeight = 0.46,
  headDepth = 0.42,
  hasMask = false,
  maskColor = '#1b2632',
  maskAccent = '#35e6ff',
  hasMonocle = false,
  monocleColor = '#c77dff',
  squareJaw = false,
}: HumanFaceProps) {
  const faceZ = headDepth * 0.5;
  const eyeY = 0.04;
  const eyeX = headWidth * 0.24;

  return (
    <group name="human-face">
      {/* Main sculpted cranium */}
      <mesh castShadow receiveShadow>
        {squareJaw ? (
          <boxGeometry args={[headWidth, headHeight * 0.92, headDepth]} />
        ) : (
          <dodecahedronGeometry args={[headHeight * 0.56, 1]} />
        )}
        <meshStandardMaterial color={skinColor} flatShading roughness={0.72} />
      </mesh>

      {/* Subtle chin/jaw sculpting for distinct male/female profiles */}
      <mesh position={[0, -headHeight * 0.26, faceZ * 0.2]} scale={squareJaw ? [1.05, 0.72, 0.9] : [0.78, 0.68, 0.85]}>
        <boxGeometry args={[headWidth * 0.62, headHeight * 0.34, headDepth * 0.72]} />
        <meshStandardMaterial color={skinColor} flatShading roughness={0.72} />
      </mesh>

      {/* Ears */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (headWidth * 0.54), 0.01, -0.02]}>
          <boxGeometry args={[0.06, 0.12, 0.09]} />
          <meshStandardMaterial color={skinColor} flatShading roughness={0.74} />
        </mesh>
      ))}

      {/* Nose */}
      <mesh position={[0, -0.02, faceZ + 0.025]} rotation={[0.25, 0, 0]}>
        <coneGeometry args={[0.036, 0.09, 4]} />
        <meshStandardMaterial color={skinColor} flatShading roughness={0.7} />
      </mesh>

      {/* Eyes (sclera + colored iris + sparkle highlight) */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * eyeX, eyeY, faceZ + 0.008]}>
          {/* White sclera */}
          <mesh>
            <boxGeometry args={[0.095, 0.072, 0.025]} />
            <meshStandardMaterial color="#f8fbff" roughness={0.35} />
          </mesh>
          {/* Iris / pupil */}
          <mesh position={[0, -0.002, 0.015]}>
            <boxGeometry args={[0.056, 0.056, 0.016]} />
            <meshStandardMaterial color={eyeColor} roughness={0.25} />
          </mesh>
          {/* Highlight glint */}
          <mesh position={[side * 0.014, 0.014, 0.025]}>
            <boxGeometry args={[0.018, 0.018, 0.01]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          {/* Expressive Eyebrow */}
          <mesh
            position={[0, 0.065, 0.012]}
            rotation={[0, 0, side * (squareJaw ? -0.18 : 0.08)]}
          >
            <boxGeometry args={[0.11, 0.024, 0.022]} />
            <meshStandardMaterial color={browColor} flatShading roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Optional Sniper Targeting Monocle */}
      {hasMonocle && (
        <group position={[eyeX, eyeY, faceZ + 0.042]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.064, 0.013, 6, 12]} />
            <meshStandardMaterial color="#2a233d" metalness={0.5} />
          </mesh>
          <mesh>
            <circleGeometry args={[0.052, 10]} />
            <meshBasicMaterial color={monocleColor} transparent opacity={0.58} />
          </mesh>
        </group>
      )}

      {/* Lower Face: Tactical Mask OR Cartoon Mouth */}
      {hasMask ? (
        <group position={[0, -0.1, faceZ * 0.65]}>
          <mesh castShadow>
            <boxGeometry args={[headWidth * 0.78, 0.16, 0.22]} />
            <meshStandardMaterial color={maskColor} flatShading roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.01, 0.115]}>
            <boxGeometry args={[headWidth * 0.52, 0.028, 0.016]} />
            <meshStandardMaterial color={maskAccent} emissive={maskAccent} emissiveIntensity={1.4} />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, -0.11, faceZ + 0.01]}>
          <boxGeometry args={[0.11, 0.026, 0.018]} />
          <meshStandardMaterial color={lipColor} roughness={0.6} />
        </mesh>
      )}
    </group>
  );
}
