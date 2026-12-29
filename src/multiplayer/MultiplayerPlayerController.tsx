import { type MutableRefObject, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AnimationController,
  type CharacterRigRefs,
} from '../game/animations/AnimationController';
import { AnimationStateMachine } from '../game/animations/AnimationStateMachine';
import { CAMERA_CONFIG } from '../game/camera/CameraSettings';
import { CharacterRenderer } from '../game/characters/CharacterRegistry';
import { InputManager, virtualTouchInput } from '../game/input/InputManager';
import { getSupportGroundHeight } from '../game/player/PlayerCollision';
import { stepPlayerMovement } from '../game/player/PlayerMovement';
import type { PlayerSimulationState } from '../game/player/PlayerPhysics';
import {
  SNIPER_ZOOM_LEVELS,
  WEAPON_CONFIGS,
  getZoomSensitivityFactor,
} from '../game/weapons/WeaponConfig';
import { WeaponModel } from '../game/weapons/WeaponModel';
import { useGameStore } from '../store/useGameStore';
import { localAuthoritativePlayer, multiplayerClient } from './ColyseusClient';
import { useMultiplayerStore } from './useMultiplayerStore';

const _aimDir = new THREE.Vector3();

interface MultiplayerPlayerControllerProps {
  playerStateRef: MutableRefObject<PlayerSimulationState>;
}

/**
 * Local player bridge for authoritative Colyseus multiplayer matches.
 * - Sends directional INPUT intents & action requests (never claims hits/damage/position!).
 * - Smoothly reconciles local visual position to server-authoritative coordinates.
 * - Disables movement & combat immediately when eliminated or outside active match phases.
 */
export function MultiplayerPlayerController({
  playerStateRef,
}: MultiplayerPlayerControllerProps) {
  const { gl, camera } = useThree();
  const paused = useGameStore((s) => s.paused);
  const mySessionId = useMultiplayerStore((s) => s.mySessionId);
  const phase = useMultiplayerStore((s) => s.phase);
  const players = useMultiplayerStore((s) => s.players);
  const myPlayer = players.find((p) => p.sessionId === mySessionId) ?? null;

  const groupRef = useRef<THREE.Group>(null);
  const shadowDiscRef = useRef<THREE.Mesh>(null);
  const rigRef = useRef<CharacterRigRefs>({
    hips: null,
    torso: null,
    head: null,
    leftArm: null,
    rightArm: null,
    leftLeg: null,
    rightLeg: null,
    accent: null,
  });

  const inputRef = useRef<InputManager | null>(null);
  const fsmRef = useRef(new AnimationStateMachine());
  const animCtrlRef = useRef(new AnimationController(myPlayer?.characterId ?? 'shadow'));
  const sendAccumRef = useRef(0);
  const localFireCdRef = useRef(0);
  const recoilRef = useRef(0);
  const flashRef = useRef(0);
  const muzzleRef = useRef(new THREE.Vector3());
  const initializedSpawnRef = useRef(false);

  const activeCharId = myPlayer?.characterId ?? 'shadow';
  const activeWeaponId = myPlayer?.activeWeaponId ?? 'assault-rifle';
  const isAlive = myPlayer?.alive ?? true;

  useEffect(() => {
    animCtrlRef.current.setCharacter(activeCharId);
    const ctrl = animCtrlRef.current;
    return () => {
      ctrl.disposeMixer();
    };
  }, [activeCharId]);

  // Snap to authoritative spawn point when entering match start
  useEffect(() => {
    if (phase === 'starting' || phase === 'active') {
      if (localAuthoritativePlayer && !initializedSpawnRef.current) {
        const ps = playerStateRef.current;
        ps.x = localAuthoritativePlayer.x;
        ps.y = localAuthoritativePlayer.y;
        ps.z = localAuthoritativePlayer.z;
        ps.yaw = localAuthoritativePlayer.yaw;
        ps.vx = 0;
        ps.vy = 0;
        ps.vz = 0;
        initializedSpawnRef.current = true;
      }
    } else if (phase === 'waiting' || phase === 'countdown') {
      initializedSpawnRef.current = false;
    }
  }, [phase, playerStateRef]);

  useEffect(() => {
    const canvas = gl.domElement;
    const manager = new InputManager(canvas, {
      onPauseToggle: () => {
        const store = useGameStore.getState();
        if (store.settingsOpen) {
          store.setSettingsOpen(false);
          return;
        }
        const nextPaused = !store.paused;
        store.setPaused(nextPaused);
        if (nextPaused) manager.releasePointerLock();
      },
      onPointerLockChange: (locked) => {
        const store = useGameStore.getState();
        store.setHudSnapshot({ ...store.hudSnapshot, pointerLocked: locked });
      },
    });
    inputRef.current = manager;
    return () => {
      manager.dispose();
      inputRef.current = null;
    };
  }, [gl]);

  useEffect(() => {
    if (paused || !isAlive) {
      inputRef.current?.releasePointerLock();
      inputRef.current?.clearTransient();
    }
  }, [paused, isAlive]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const ps = playerStateRef.current;
    const manager = inputRef.current;
    if (!manager) return;

    const input = manager.consumeSnapshot();
    const store = useGameStore.getState();
    const mpState = useMultiplayerStore.getState();
    const canPlay =
      (mpState.phase === 'active' || mpState.phase === 'shrinking') &&
      (localAuthoritativePlayer?.alive ?? true) &&
      !store.paused &&
      !store.settingsOpen;

    localFireCdRef.current = Math.max(0, localFireCdRef.current - dt);
    recoilRef.current = Math.max(0, recoilRef.current - dt * 8.5);
    flashRef.current = Math.max(0, flashRef.current - dt * 16);

    if (canPlay) {
      const settings = store.settings;
      const invSign = settings.invertY ? -1 : 1;
      const currentWep = WEAPON_CONFIGS[activeWeaponId];
      const canAimCurrent = Boolean(currentWep && currentWep.sightType !== 'none');
      const isAimingNow = canAimCurrent && input.aimHeld;
      const isSniperScopedNow = Boolean(isAimingNow && currentWep?.scopeZoomLevels);

      if (input.zoomCyclePressed && currentWep?.scopeZoomLevels) {
        store.cycleSniperZoom(1);
      }

      if (input.pointerDeltaX !== 0 || input.pointerDeltaY !== 0) {
        const zoomLevel =
          isSniperScopedNow && currentWep?.scopeZoomLevels
            ? SNIPER_ZOOM_LEVELS[
                Math.max(0, Math.min(SNIPER_ZOOM_LEVELS.length - 1, store.sniperZoomIndex))
              ]
            : null;
        const sensMul = isAimingNow && currentWep
          ? settings.adsSensitivity *
            currentWep.adsSensitivityScale *
            getZoomSensitivityFactor(zoomLevel)
          : settings.mouseSensitivity;
        ps.cameraYaw -= input.pointerDeltaX * CAMERA_CONFIG.yawRateBase * sensMul;
        ps.cameraPitch = THREE.MathUtils.clamp(
          ps.cameraPitch +
            input.pointerDeltaY * CAMERA_CONFIG.pitchRateBase * sensMul * invSign,
          CAMERA_CONFIG.minPitch,
          CAMERA_CONFIG.maxPitch
        );
      }

      if (input.wheelDelta !== 0) {
        if (isSniperScopedNow) {
          store.cycleSniperZoom(input.wheelDelta < 0 ? 1 : -1);
        } else {
          ps.cameraDistance = THREE.MathUtils.clamp(
            ps.cameraDistance + input.wheelDelta * CAMERA_CONFIG.zoomStep,
            CAMERA_CONFIG.minDistance,
            CAMERA_CONFIG.maxDistance
          );
        }
      }

      // Reconcile smoothly with server-authoritative position
      const auth = localAuthoritativePlayer;

      // When seated inside a vehicle, follow authoritative vehicle occupant coordinates smoothly
      const moveRes = auth?.vehicleId
        ? (() => {
            ps.x += (auth.x - ps.x) * (1 - Math.exp(-16 * dt));
            ps.y += (auth.y - ps.y) * (1 - Math.exp(-16 * dt));
            ps.z += (auth.z - ps.z) * (1 - Math.exp(-16 * dt));
            ps.yaw = auth.yaw;
            return {
              speed: 0,
              speedRatio: 0,
              isBackward: false,
              strafeSign: 0,
              movementMode: 'CROUCH' as const,
            };
          })()
        : stepPlayerMovement(
            ps,
            WEAPON_CONFIGS[activeWeaponId]?.sightType === 'none'
              ? { ...input, aimHeld: false }
              : input,
            activeCharId,
            dt
          );

      if (auth) {
        const dx = auth.x - ps.x;
        const dz = auth.z - ps.z;
        const err = Math.hypot(dx, dz);
        if (err > 4.5) {
          // Large correction snap (e.g. spawn / lag spike)
          ps.x = auth.x;
          ps.y = auth.y;
          ps.z = auth.z;
        } else if (err > 0.35) {
          ps.x += dx * (1 - Math.exp(-8 * dt));
          ps.z += dz * (1 - Math.exp(-8 * dt));
        }
      }

      // Combat action requests -> authoritative server validates every action!
      if (input.slotRequest) {
        multiplayerClient.send('switch_slot', { slot: input.slotRequest });
      }
      if (input.reloadPressed) {
        multiplayerClient.send('reload');
      }
      if (input.dodgePressed) {
        multiplayerClient.send('dodge', {
          dirX: -Math.sin(ps.cameraYaw),
          dirZ: -Math.cos(ps.cameraYaw),
        });
      }
      if (input.healPressed && auth) {
        if (auth.health < auth.maxHealth && auth.health <= 50 && auth.medkits > 0) {
          multiplayerClient.send('use_heal', { item: 'medkit' });
        } else if (auth.health < auth.maxHealth && auth.bandages > 0) {
          multiplayerClient.send('use_heal', { item: 'bandage' });
        } else if (auth.armor < auth.maxArmor && auth.armorPlates > 0) {
          multiplayerClient.send('use_heal', { item: 'armorPlate' });
        }
      }

      // Interact key (F/E): claim landed Airdrop OR enter/exit nearby Vehicle
      if (input.interactPressed) {
        if (mpState.airdrop?.active && mpState.airdrop.landed && Math.hypot(ps.x - mpState.airdrop.x, ps.z - mpState.airdrop.z) < 3.8) {
          multiplayerClient.send('claim_airdrop');
        } else {
          multiplayerClient.send('vehicle_toggle');
        }
      }

      // Auto-request nearby supply pickup (server validates distance!)
      const supplies = mpState.supplies;
      for (let i = 0; i < supplies.length; i++) {
        const item = supplies[i];
        if (!item.collected && Math.hypot(ps.x - item.x, ps.z - item.z) < 1.8) {
          multiplayerClient.send('pickup_supply', { supplyId: item.id });
        }
      }

      // Fire weapon request (server validates ammo, fire rate, raycast, hit, damage)
      const wepSpec = WEAPON_CONFIGS[activeWeaponId];
      let shotAnim: 'SHOOT' | 'MELEE_ATTACK' | null = null;
      const fireAttempt =
        wepSpec?.type === 'auto' ? input.fireDown : input.firePressed;
      const fireAllowed =
        input.pointerLocked ||
        input.aimHeld ||
        input.firePressed ||
        virtualTouchInput.fireDown;

      if (
        wepSpec &&
        fireAllowed &&
        fireAttempt &&
        localFireCdRef.current <= 0 &&
        !(auth?.isReloading)
      ) {
        camera.getWorldDirection(_aimDir).normalize();
        multiplayerClient.send('fire', {
          dx: _aimDir.x,
          dy: _aimDir.y,
          dz: _aimDir.z,
        });
        localFireCdRef.current = 1 / wepSpec.fireRate;
        recoilRef.current = 1.0;
        if (wepSpec.type !== 'melee') {
          flashRef.current = 1.0;
          ps.cameraPitch = THREE.MathUtils.clamp(
            ps.cameraPitch + wepSpec.recoilPitch * 0.75,
            CAMERA_CONFIG.minPitch,
            CAMERA_CONFIG.maxPitch
          );
        }
        shotAnim = wepSpec.type === 'melee' ? 'MELEE_ATTACK' : 'SHOOT';
      }

      // Animation state machine
      const nextAnim = fsmRef.current.update({
        movementMode: moveRes.movementMode,
        grounded: ps.grounded,
        isAiming: ps.isAiming,
        shootTriggered: shotAnim === 'SHOOT',
        emoteRequested: shotAnim === 'MELEE_ATTACK' ? 'MELEE_ATTACK' : input.pendingEmote,
        dt,
      });
      ps.animationState = nextAnim;

      // Throttle input packets to 20 Hz matching server simulation rate
      sendAccumRef.current += dt;
      if (sendAccumRef.current >= 0.05) {
        sendAccumRef.current = 0;
        multiplayerClient.send('input', {
          moveX: input.moveX,
          moveZ: input.moveZ,
          cameraYaw: ps.cameraYaw,
          pitch: ps.cameraPitch,
          sprint: input.sprint,
          crouch: input.crouch,
          jump: input.jumpPressed || input.jumpHeld,
          isAiming: ps.isAiming,
          movementMode: moveRes.movementMode,
          animState: nextAnim,
        });
      }

      animCtrlRef.current.update(rigRef.current, {
        state: nextAnim,
        stateTime: fsmRef.current.stateTime,
        dt,
        speedRatio: moveRes.speedRatio,
        turnVelocity: ps.turnVelocity,
        landImpact: Math.min(1.15, ps.landImpactSpeed / 16),
        strafeSign: moveRes.strafeSign,
        isBackward: moveRes.isBackward,
      });
    } else {
      // Eliminated or match ended -> lock pose cleanly
      const freezePose = !isAlive ? 'KNOCKDOWN' : mpState.phase === 'ended' && mpState.winnerSessionId === mpState.mySessionId ? 'VICTORY' : 'IDLE';
      animCtrlRef.current.update(rigRef.current, {
        state: freezePose,
        stateTime: 0.5,
        dt,
        speedRatio: 0,
        turnVelocity: 0,
        landImpact: 0,
        strafeSign: 0,
        isBackward: false,
      });
    }

    if (groupRef.current) {
      const hideScoped = Boolean(
        ps.isAiming &&
          WEAPON_CONFIGS[activeWeaponId]?.aimFirstPerson &&
          isAlive &&
          !store.paused &&
          !store.inventoryOpen
      );
      groupRef.current.visible = !hideScoped;
      groupRef.current.position.set(ps.x, ps.y, ps.z);
      groupRef.current.rotation.y = ps.yaw;
    }

    if (shadowDiscRef.current) {
      const groundY = getSupportGroundHeight(ps.x, ps.z);
      shadowDiscRef.current.position.set(ps.x, groundY + 0.05, ps.z);
    }
  });

  return (
    <group name="mp-local-player">
      <group ref={groupRef}>
        <CharacterRenderer
          key={activeCharId}
          characterId={activeCharId}
          showGroundRing={false}
          rigRef={rigRef}
          rightHandSlot={
            isAlive ? (
              <WeaponModel
                weaponId={activeWeaponId}
                recoilRef={recoilRef}
                flashRef={flashRef}
                muzzleWorldPosRef={muzzleRef}
              />
            ) : undefined
          }
        />
      </group>
      <mesh ref={shadowDiscRef} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.62, 18]} />
        <meshBasicMaterial color="#0b1a26" transparent opacity={0.34} depthWrite={false} />
      </mesh>
    </group>
  );
}
