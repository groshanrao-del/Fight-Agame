import { Suspense, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LoadingScreen } from '../components/LoadingScreen';
import { ThirdPersonCamera } from '../game/camera/ThirdPersonCamera';
import { CombatEffectsLayer } from '../game/effects/CombatEffects';
import { MapEnvironmentLoader } from '../game/maps/MapEnvironmentLoader';
import { MAP_DEFINITION_MAP, isMapUnlocked } from '../game/maps/mapConfig';
import { GameHUD } from '../game/hud/GameHUD';
import { PlayerController } from '../game/player/PlayerController';
import { createInitialPlayerState } from '../game/player/PlayerPhysics';
import { TrainingTargetsGroup } from '../game/targets/TrainingTarget';
import { useQualitySettings } from '../hooks/useQualitySettings';
import { useSessionStore } from '../store/useSessionStore';
import { useGameStore } from '../store/useGameStore';
import { useMapStore } from '../store/useMapStore';

/**
 * Playable Third-Person Island Sandbox & Training Range.
 * Loads only the player's currently selected unlocked map lazily.
 */
export function PlayPage() {
  const { dpr, shadows, antialias } = useQualitySettings();
  const spawnRegionId = useGameStore((s) => s.spawnRegionId);
  const selectedMapId = useMapStore((s) => s.selectedMapId);
  const loadingMapId = useMapStore((s) => s.loadingMapId);
  const loadingProgress = useMapStore((s) => s.loadingProgress);
  const profile = useSessionStore((s) => s.profile);
  const activeMapId = isMapUnlocked(selectedMapId, profile?.level ?? 1)
    ? selectedMapId
    : 'green-valley';
  const mapDef = MAP_DEFINITION_MAP[activeMapId];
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
              <MapEnvironmentLoader mapId={activeMapId} showMarkers={false} />
              {activeMapId === 'green-valley' && <TrainingTargetsGroup />}
              <CombatEffectsLayer />
              <PlayerController
                playerStateRef={playerStateRef}
                customSpawn={
                  activeMapId === 'green-valley'
                    ? undefined
                    : [mapDef.spawnPoints[0].x, mapDef.spawnPoints[0].z]
                }
                campaignRunNonce={activeMapId === 'green-valley' ? undefined : 1}
              />
              <ThirdPersonCamera playerStateRef={playerStateRef} />
            </Canvas>
          </Suspense>
        </ErrorBoundary>
      </div>

      <GameHUD />

      {loadingMapId && (
        <div className="map-loading-bar-wrap" role="status" aria-live="polite">
          <span>LOADING {mapDef.name} · {loadingProgress}%</span>
          <div className="map-loading-track">
            <div className="map-loading-fill" style={{ width: `${loadingProgress}%` }} />
          </div>
        </div>
      )}
    </section>
  );
}
