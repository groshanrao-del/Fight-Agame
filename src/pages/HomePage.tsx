import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LoadingScreen } from '../components/LoadingScreen';
import { MainMenuOverlay } from '../components/MainMenuOverlay';
import { IslandCameraRig } from '../game/camera/IslandCameraRig';
import { IslandEnvironment } from '../game/environment/IslandEnvironment';
import { HOME_ISLAND_CAMERA } from '../game/environment/regionConfig';
import { useQualitySettings } from '../hooks/useQualitySettings';

export function HomePage() {
  const { dpr, shadows, antialias } = useQualitySettings();

  return (
    <section className="screen screen--full" aria-label="Main Menu">
      <div className="canvas-layer">
        <ErrorBoundary fallbackTitle="Island Backdrop Error">
          <Suspense fallback={<LoadingScreen label="RENDERING ISLAND" />}>
            <Canvas
              shadows={shadows}
              dpr={dpr}
              camera={{
                fov: 45,
                near: 0.5,
                far: 600,
                position: HOME_ISLAND_CAMERA.position,
              }}
              gl={{
                antialias,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.08,
              }}
            >
              <IslandEnvironment showMarkers={false} />
              <IslandCameraRig mode="home" />
            </Canvas>
          </Suspense>
        </ErrorBoundary>
      </div>

      {/* Subtle left-side scrim so title text reads clearly while right island stays bright */}
      <div className="home-scrim" aria-hidden="true" />
      <MainMenuOverlay />
    </section>
  );
}
