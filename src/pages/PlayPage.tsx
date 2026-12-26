import { Suspense, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LoadingScreen } from '../components/LoadingScreen';
import { ThirdPersonCamera } from '../game/camera/ThirdPersonCamera';
import { CombatEffectsLayer } from '../game/effects/CombatEffects';
import { IslandEnvironment } from '../game/environment/IslandEnvironment';
import { GameHUD } from '../game/hud/GameHUD';
import { PlayerController } from '../game/player/PlayerController';
import { createInitialPlayerState } from '../game/player/PlayerPhysics';
import { TrainingTargetsGroup } from '../game/targets/TrainingTarget';
import { useQualitySettings } from '../hooks/useQualitySettings';
import { useGameStore } from '../store/useGameStore';

/**
 * Phase 2 Playable Third-Person Island Sandbox.
 * Combines the full Phase 1 cartoon island environment with live player physics,
 * collision detection, third-person camera, articulated character animation, and HUD.
 */
export function PlayPage() {
  const { dpr, shadows, antialias } = useQualitySettings();
  const spawnRegionId = useGameStore((s) => s.spawnRegionId);
  const playerStateRef = useRef(createInitialPlayerState(spawnRegionId));

  return (
    <section className="screen screen--full" aria-label="Playable Island">
      <div className="canvas-layer">
        <ErrorBoundary fallbackTitle="Gameplay Viewport Error">
          <Suspense fallback={<LoadingScreen label="DEPLOYING TO ISLAND" />}>
            <Canvas
              shadows={shadows}
              dpr={dpr}
              camera={{
                fov: 52,
                near: 0.25,
                far: 600,
                position: [0, 12, 34],
              }}
              gl={{
                antialias,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.08,
              }}
            >
              <IslandEnvironment showMarkers={false} />
              <TrainingTargetsGroup />
              <CombatEffectsLayer />
              <PlayerController playerStateRef={playerStateRef} />
              <ThirdPersonCamera playerStateRef={playerStateRef} />
            </Canvas>
          </Suspense>
        </ErrorBoundary>
      </div>

      <GameHUD />
    </section>
  );
}
