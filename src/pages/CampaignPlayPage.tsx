import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CampaignHUD } from '../components/CampaignHUD';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LoadingScreen } from '../components/LoadingScreen';
import { BOSS_ARENA_COLLISION, BossArena } from '../game/boss/BossArena';
import { ColossusController } from '../game/boss/ColossusController';
import { ThirdPersonCamera } from '../game/camera/ThirdPersonCamera';
import { CHARACTER_MAP } from '../game/characters/characterData';
import { CombatEffectsLayer } from '../game/effects/CombatEffects';
import { EnemiesLayer } from '../game/enemies/EnemiesLayer';
import type { SharedPlayerPose } from '../game/enemies/EnemyTypes';
import { IslandEnvironment } from '../game/environment/IslandEnvironment';
import type { WorldSupplyPickup } from '../game/items/AmmoPickup';
import { LEVEL_MAP } from '../game/levels/levelConfig';
import { setActiveArenaOverride } from '../game/player/PlayerCollision';
import { PlayerController } from '../game/player/PlayerController';
import { createInitialPlayerState } from '../game/player/PlayerPhysics';
import { useQualitySettings } from '../hooks/useQualitySettings';
import { useCampaignStore } from '../store/useCampaignStore';
import { useGameStore } from '../store/useGameStore';

function buildLevelSupplies(levelId: number, spawn: [number, number]): WorldSupplyPickup[] {
  const [sx, sz] = spawn;
  if (levelId === 5) {
    // Ring of healing/ammo crates inside the volcanic Boss Arena
    return [
      { id: 'ba-med-1', x: 0, z: 27, kind: { category: 'consumable', itemType: 'medkit', amount: 1 }, collected: false, respawnTimer: 0 },
      { id: 'ba-arm-1', x: -16, z: 12, kind: { category: 'consumable', itemType: 'armorPlate', amount: 1 }, collected: false, respawnTimer: 0 },
      { id: 'ba-med-2', x: 16, z: 12, kind: { category: 'consumable', itemType: 'medkit', amount: 1 }, collected: false, respawnTimer: 0 },
      { id: 'ba-ammo-1', x: -14, z: -14, kind: { category: 'ammo', ammoType: 'medium', amount: 45 }, collected: false, respawnTimer: 0 },
      { id: 'ba-ammo-2', x: 14, z: -14, kind: { category: 'ammo', ammoType: 'heavy', amount: 12 }, collected: false, respawnTimer: 0 },
      { id: 'ba-ammo-3', x: 0, z: -26, kind: { category: 'ammo', ammoType: 'light', amount: 30 }, collected: false, respawnTimer: 0 },
    ];
  }
  return [
    { id: `l${levelId}-med-1`, x: sx + 3.2, z: sz - 2.4, kind: { category: 'consumable', itemType: 'medkit', amount: 1 }, collected: false, respawnTimer: 0 },
    { id: `l${levelId}-arm-1`, x: sx - 3.2, z: sz - 2.2, kind: { category: 'consumable', itemType: 'armorPlate', amount: 1 }, collected: false, respawnTimer: 0 },
    { id: `l${levelId}-ammo-m`, x: sx + 1.5, z: sz - 4.0, kind: { category: 'ammo', ammoType: 'medium', amount: 45 }, collected: false, respawnTimer: 0 },
    { id: `l${levelId}-ammo-h`, x: sx - 1.5, z: sz - 4.0, kind: { category: 'ammo', ammoType: 'heavy', amount: 10 }, collected: false, respawnTimer: 0 },
  ];
}

/**
 * Playable Campaign Level Runner (Levels 1–4 Island AI Squads + Level 5 Giant Boss Arena).
 * Reuses PlayerController, ThirdPersonCamera, CombatEffectsLayer, and weapon systems cleanly.
 */
export function CampaignPlayPage() {
  const { dpr, shadows, antialias } = useQualitySettings();
  const setScreen = useGameStore((s) => s.setScreen);
  const selectedCharacterId = useGameStore((s) => s.selectedCharacterId);
  const character = CHARACTER_MAP[selectedCharacterId];

  const activeLevelId = useCampaignStore((s) => s.activeLevelId);
  const runNonce = useCampaignStore((s) => s.runNonce);
  const status = useCampaignStore((s) => s.status);
  const setStatus = useCampaignStore((s) => s.setStatus);
  const startLevel = useCampaignStore((s) => s.startLevel);
  const restartLevel = useCampaignStore((s) => s.restartLevel);
  const updateEnemyProgress = useCampaignStore((s) => s.updateEnemyProgress);
  const setBossState = useCampaignStore((s) => s.setBossState);
  const completeActiveLevel = useCampaignStore((s) => s.completeActiveLevel);

  const level = LEVEL_MAP[activeLevelId];
  const playerStateRef = useRef(createInitialPlayerState('green-valley'));
  const cameraShakeRef = useRef(0);
  const sharedPlayerPosRef = useRef<SharedPlayerPose>({
    x: level.playerSpawn[0],
    y: 0,
    z: level.playerSpawn[1],
    yaw: Math.PI,
    crouching: false,
    alive: true,
  });

  // Toggle isolated Boss Arena flat floor + pillar colliders on Level 5
  useEffect(() => {
    setActiveArenaOverride(level.isBossLevel ? BOSS_ARENA_COLLISION : null);
    return () => {
      setActiveArenaOverride(null);
    };
  }, [level.isBossLevel]);

  // Bridge ESC pause toggle from InputManager into Campaign status cleanly
  const gamePaused = useGameStore((s) => s.paused);
  useEffect(() => {
    useGameStore.getState().setPaused(false);
    return () => {
      useGameStore.getState().setPaused(false);
    };
  }, [level.id, runNonce]);

  useEffect(() => {
    if (!gamePaused) return;
    useGameStore.getState().setPaused(false);
    const cur = useCampaignStore.getState().status;
    if (cur === 'playing') setStatus('paused');
    else if (cur === 'paused') setStatus('playing');
  }, [gamePaused, setStatus]);

  const supplies = useMemo(
    () => buildLevelSupplies(level.id, level.playerSpawn),
    [level.id, level.playerSpawn]
  );

  // Fresh array ref on restart so EnemiesLayer cleanly respawns enemies
  const enemiesForRun = useMemo(
    () => level.enemies.map((e) => ({ ...e, id: `${e.id}-r${runNonce}` })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [level.id, runNonce]
  );

  const isPaused = status !== 'playing';

  return (
    <section className="screen screen--full" aria-label={`Campaign Level ${level.id}: ${level.title}`}>
      <div className="canvas-layer">
        <ErrorBoundary fallbackTitle="Campaign Viewport Error">
          <Suspense fallback={<LoadingScreen label={`DEPLOYING TO ${level.title}`} />}>
            <Canvas
              shadows={shadows}
              dpr={dpr}
              camera={{
                fov: 54,
                near: 0.25,
                far: 600,
                position: [level.playerSpawn[0], 10, level.playerSpawn[1] + 10],
              }}
              gl={{
                antialias,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.08,
              }}
            >
              {level.isBossLevel ? (
                <>
                  <BossArena />
                  <ColossusController
                    key={`boss-${runNonce}`}
                    playerPosRef={sharedPlayerPosRef}
                    cameraShakeRef={cameraShakeRef}
                    paused={isPaused}
                    maxHp={level.bossMaxHp ?? 2200}
                    onBossHud={(u) => setBossState(u)}
                    onBossDefeated={() => completeActiveLevel(true)}
                  />
                </>
              ) : (
                <>
                  <IslandEnvironment showMarkers={false} />
                  <EnemiesLayer
                    key={`enemies-${level.id}-${runNonce}`}
                    spawns={enemiesForRun}
                    playerPosRef={sharedPlayerPosRef}
                    paused={isPaused}
                    onProgress={updateEnemyProgress}
                  />
                </>
              )}

              <CombatEffectsLayer />
              <PlayerController
                playerStateRef={playerStateRef}
                initialWeaponId={character.startingWeaponId}
                customSpawn={level.playerSpawn}
                campaignRunNonce={runNonce}
                sharedPlayerPosRef={sharedPlayerPosRef}
                externalPaused={isPaused}
                disableDefaultPickups={true}
                customSupplies={supplies}
                cameraShakeRef={cameraShakeRef}
                onPlayerDefeated={() => setStatus('gameover')}
              />
              <ThirdPersonCamera
                playerStateRef={playerStateRef}
                cameraShakeRef={cameraShakeRef}
              />
            </Canvas>
          </Suspense>
        </ErrorBoundary>
      </div>

      <CampaignHUD
        onRestart={restartLevel}
        onExitLevels={() => {
          setActiveArenaOverride(null);
          setScreen('levels');
        }}
        onNextLevel={() => {
          const nextId = Math.min(5, level.id + 1) as 1 | 2 | 3 | 4 | 5;
          startLevel(nextId);
        }}
      />
    </section>
  );
}
