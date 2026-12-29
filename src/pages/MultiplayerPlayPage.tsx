import { Suspense, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LoadingScreen } from '../components/LoadingScreen';
import { ThirdPersonCamera } from '../game/camera/ThirdPersonCamera';
import { CombatEffectsLayer } from '../game/effects/CombatEffects';
import { MapEnvironmentLoader } from '../game/maps/MapEnvironmentLoader';
import { createInitialPlayerState } from '../game/player/PlayerPhysics';
import { useQualitySettings } from '../hooks/useQualitySettings';
import { AirdropCrate } from '../multiplayer/AirdropCrate';
import { multiplayerClient } from '../multiplayer/ColyseusClient';
import { MultiplayerHUD } from '../multiplayer/MultiplayerHUD';
import { MultiplayerPlayerController } from '../multiplayer/MultiplayerPlayerController';
import { MultiplayerSupplyLayer } from '../multiplayer/MultiplayerSupplyLayer';
import { RemotePlayersLayer } from '../multiplayer/RemotePlayersLayer';
import { SafeZoneRing } from '../multiplayer/SafeZoneRing';
import { VehiclesLayer } from '../multiplayer/VehicleMesh';
import { useMultiplayerStore } from '../multiplayer/useMultiplayerStore';
import { useGameStore } from '../store/useGameStore';
import { useMapStore } from '../store/useMapStore';

/**
 * Live authoritative Colyseus multiplayer Battle Royale match viewport.
 * Loads ONLY the server-synchronized `mp.mapId` lazily so every player in
 * the room plays on the exact same map.
 */
export function MultiplayerPlayPage() {
  const { dpr, shadows, antialias } = useQualitySettings();
  const setScreen = useGameStore((s) => s.setScreen);
  const mapId = useMultiplayerStore((s) => s.mapId);
  const mapName = useMultiplayerStore((s) => s.mapName);
  const loadingMapId = useMapStore((s) => s.loadingMapId);
  const loadingProgress = useMapStore((s) => s.loadingProgress);
  const playerStateRef = useRef(createInitialPlayerState('green-valley'));

  const handleLeave = async () => {
    await multiplayerClient.leaveRoom();
    setScreen('home');
  };

  return (
    <section className="screen screen--full" aria-label="Multiplayer Match">
      <div className="canvas-layer">
        <ErrorBoundary fallbackTitle="Multiplayer Viewport Error">
          <Suspense fallback={<LoadingScreen label="SYNCING ISLAND" />}>
            <Canvas
              shadows={shadows}
              dpr={dpr}
              camera={{ fov: 52, near: 0.25, far: 600, position: [0, 14, 42] }}
              gl={{
                antialias,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.08,
              }}
            >
              <MapEnvironmentLoader mapId={mapId} showMarkers={false} />
              <SafeZoneRing />
              <AirdropCrate />
              <VehiclesLayer />
              <MultiplayerSupplyLayer />
              <CombatEffectsLayer />
              <RemotePlayersLayer />
              <MultiplayerPlayerController playerStateRef={playerStateRef} />
              <ThirdPersonCamera playerStateRef={playerStateRef} isMultiplayer={true} />
            </Canvas>
          </Suspense>
        </ErrorBoundary>
      </div>

      <MultiplayerHUD onLeaveToMenu={handleLeave} />

      {loadingMapId && (
        <div className="map-loading-bar-wrap" role="status" aria-live="polite">
          <span>LOADING {mapName} · {loadingProgress}%</span>
          <div className="map-loading-track">
            <div className="map-loading-fill" style={{ width: `${loadingProgress}%` }} />
          </div>
        </div>
      )}
    </section>
  );
}
