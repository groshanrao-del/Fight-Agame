import { OrbitControls } from '@react-three/drei';
import { useGameStore } from '../../store/useGameStore';

/**
 * Orbit camera tailored for inspecting the selected 3D character preview.
 */
export function CharacterPreviewCamera() {
  const autoRotate = useGameStore((s) => s.settings.autoRotatePreview);
  const damping = useGameStore((s) => s.settings.cameraDamping);

  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      enableDamping={damping}
      dampingFactor={0.08}
      autoRotate={autoRotate}
      autoRotateSpeed={1.25}
      minDistance={3.2}
      maxDistance={8.5}
      minPolarAngle={Math.PI / 6}
      maxPolarAngle={Math.PI / 2 + 0.08}
      target={[0, 1.12, 0]}
    />
  );
}
