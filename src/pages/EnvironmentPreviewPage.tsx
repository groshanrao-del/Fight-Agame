import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { EnvironmentHud } from '../components/EnvironmentHud';
import { LoadingScreen } from '../components/LoadingScreen';
import { IslandCameraRig } from '../game/camera/IslandCameraRig';
import { IslandEnvironment } from '../game/environment/IslandEnvironment';
import { DEFAULT_ISLAND_CAMERA } from '../game/environment/regionConfig';
import { useQualitySettings } from '../hooks/useQualitySettings';

export function EnvironmentPreviewPage() {
  const { dpr, shadows, antialias } = useQualitySettings();

  return (
    <section className="screen screen--full" aria-label="3D Island Explorer">
      <div className="canvas-layer">
        <ErrorBoundary fallbackTitle="Environment Explorer Error">
          <Suspense fallback={<LoadingScreen label="BUILDING ISLAND REGIONS" />}>
            <Canvas
              shadows={shadows}
              dpr={dpr}
              camera={{
                fov: 46,
                near: 0.5,
                far: 600,
                position: DEFAULT_ISLAND_CAMERA.position,
              }}
              gl={{
                antialias,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.08,
              }}
            >
              <IslandEnvironment showMarkers />
              <IslandCameraRig mode="explore" />
            </Canvas>
          </Suspense>
        </ErrorBoundary>
      </div>

      <EnvironmentHud />
    </section>
  );
}
