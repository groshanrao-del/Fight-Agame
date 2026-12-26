import { useGameStore } from '../../store/useGameStore';
import { PALETTE } from '../materials/palette';

interface SceneLightingProps {
  mode?: 'island' | 'character';
}

/**
 * Stylized sunlit cartoon lighting rig.
 * - Bright sky/ground hemisphere bounce keeps shadow sides rich and colorful.
 * - Warm golden-white directional sun casts crisp low-poly shadows.
 * - Cool sky rim light carves out silhouettes without muddy dark patches.
 */
export function SceneLighting({ mode = 'island' }: SceneLightingProps) {
  const showShadows = useGameStore((s) => s.settings.showShadows);
  const quality = useGameStore((s) => s.settings.quality);

  const shadowMapSize = quality === 'high' ? 2048 : 1024;

  if (mode === 'character') {
    return (
      <>
        <ambientLight intensity={0.45} color="#dceeff" />
        <hemisphereLight args={['#a9dcff', '#1c2940', 1.15]} />
        <directionalLight
          position={[5, 8, 6]}
          intensity={2.2}
          color="#fff4e0"
          castShadow={showShadows}
          shadow-mapSize={[shadowMapSize, shadowMapSize]}
          shadow-camera-near={1}
          shadow-camera-far={24}
          shadow-camera-left={-4.5}
          shadow-camera-right={4.5}
          shadow-camera-top={5.5}
          shadow-camera-bottom={-1.5}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
        />
        <directionalLight position={[-6, 4.5, -5]} intensity={1.15} color="#7be5ff" />
        <pointLight position={[0, 1.5, 4.2]} intensity={0.6} color="#9ae6ff" distance={10} />
      </>
    );
  }

  return (
    <>
      <color attach="background" args={[PALETTE.skyMid]} />
      <fog attach="fog" args={[PALETTE.fogColor, 145, 360]} />

      <ambientLight intensity={0.34} color="#e8f5ff" />
      <hemisphereLight args={['#9bd6ff', '#4b7a52', 1.05]} />

      {/* Warm primary sun */}
      <directionalLight
        position={[72, 92, 58]}
        intensity={2.35}
        color="#fff2d1"
        castShadow={showShadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-near={20}
        shadow-camera-far={270}
        shadow-camera-left={-82}
        shadow-camera-right={82}
        shadow-camera-top={82}
        shadow-camera-bottom={-82}
        shadow-bias={-0.0005}
        shadow-normalBias={0.05}
      />

      {/* Cool sky rim fill for low-poly facet readability */}
      <directionalLight position={[-68, 42, -55]} intensity={0.72} color="#8fd0ff" />
    </>
  );
}
