import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CharacterSelectOverlay } from '../components/CharacterSelectOverlay';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LoadingScreen } from '../components/LoadingScreen';
import { CharacterPreviewCamera } from '../game/camera/CharacterPreviewCamera';
import { CharacterStage } from '../game/characters/CharacterStage';
import { useQualitySettings } from '../hooks/useQualitySettings';

export function CharacterSelectPage() {
  const { dpr, shadows, antialias } = useQualitySettings();

  return (
    <section className="screen screen--full screen--dark" aria-label="Character Selection">
      <div className="canvas-layer">
        <ErrorBoundary fallbackTitle="Character Preview Error">
          <Suspense fallback={<LoadingScreen label="LOADING HERO PREVIEW" />}>
            <Canvas
              shadows={shadows}
              dpr={dpr}
              camera={{
                fov: 38,
                near: 0.1,
                far: 60,
                position: [0.35, 1.85, 5.2],
              }}
              gl={{
                antialias,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.12,
              }}
            >
              <CharacterStage />
              <CharacterPreviewCamera />
            </Canvas>
          </Suspense>
        </ErrorBoundary>
      </div>

      <div className="char-bg-glow" aria-hidden="true" />
      <CharacterSelectOverlay />
    </section>
  );
}
