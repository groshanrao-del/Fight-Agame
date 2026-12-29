import { type MutableRefObject, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { useMultiplayerStore } from '../../multiplayer/useMultiplayerStore';
import { audioEngine } from '../audio/AudioEngine';
import { resolveCameraClip } from '../player/PlayerCollision';
import type { PlayerSimulationState } from '../player/PlayerPhysics';
import {
  SNIPER_ZOOM_LEVELS,
  WEAPON_CONFIGS,
  getScopeFovForZoom,
} from '../weapons/WeaponConfig';
import { CAMERA_CONFIG } from './CameraSettings';

interface ThirdPersonCameraProps {
  playerStateRef: MutableRefObject<PlayerSimulationState>;
  cameraShakeRef?: MutableRefObject<number>;
  isMultiplayer?: boolean;
}

const _pivot = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _clippedPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

/**
 * Polished over-the-shoulder Third-Person Shooter camera rig.
 * - Follows `playerStateRef` smoothly via exponential damping (no React state per frame).
 * - Supports sensitivity, distance, height, and Y-invert settings from Zustand/localStorage.
 * - Prevents clipping through terrain hills and static building colliders.
 * - Dynamically shifts FOV & shoulder offset when aiming, sprinting, or sliding.
 */
export function ThirdPersonCamera({
  playerStateRef,
  cameraShakeRef,
  isMultiplayer = false,
}: ThirdPersonCameraProps) {
  const { camera } = useThree();
  const smoothPosRef = useRef(new THREE.Vector3());
  const smoothTargetRef = useRef(new THREE.Vector3());
  const initializedRef = useRef(false);
  const currentShoulderRef = useRef<number>(CAMERA_CONFIG.shoulderOffsetX);
  const currentDistRef = useRef<number>(CAMERA_CONFIG.defaultDistance);
  const currentHeightOffsetRef = useRef(0);
  const currentHeightDropRef = useRef(0);

  // Sync distance reset when user adjusts Settings -> Camera Distance slider
  const settingDistance = useGameStore((s) => s.settings.cameraDistance);
  useEffect(() => {
    playerStateRef.current.cameraDistance = THREE.MathUtils.clamp(
      settingDistance,
      CAMERA_CONFIG.minDistance,
      CAMERA_CONFIG.maxDistance
    );
  }, [settingDistance, playerStateRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const ps = playerStateRef.current;
    const gameState = useGameStore.getState();
    const settings = gameState.settings;

    // Resolve equipped weapon identically across Solo, Campaign & Multiplayer
    const activeWeaponId = isMultiplayer
      ? (() => {
          const mp = useMultiplayerStore.getState();
          return mp.players.find((p) => p.sessionId === mp.mySessionId)?.activeWeaponId ?? null;
        })()
      : gameState.combatSnapshot.slots[gameState.combatSnapshot.activeSlot]?.weaponId ?? null;
    const activeWeapon = activeWeaponId ? WEAPON_CONFIGS[activeWeaponId] : null;
    const canAim = Boolean(ps.isAiming && activeWeapon && activeWeapon.sightType !== 'none');
    const isFirstPersonScope = Boolean(canAim && activeWeapon?.aimFirstPerson);

    // Smooth camera stance height drops for crouch / slide
    const targetDrop =
      ps.slideTimer > 0
        ? CAMERA_CONFIG.slideHeightDrop
        : ps.crouching
          ? CAMERA_CONFIG.crouchHeightDrop
          : 0;
    currentHeightDropRef.current +=
      (targetDrop - currentHeightDropRef.current) * (1 - Math.exp(-10 * dt));

    const targetShoulder = isFirstPersonScope
      ? 0
      : canAim && activeWeapon
        ? activeWeapon.adsShoulderOffsetX
        : CAMERA_CONFIG.shoulderOffsetX;
    currentShoulderRef.current +=
      (targetShoulder - currentShoulderRef.current) * (1 - Math.exp(-13 * dt));

    const targetHeightOffset = canAim && activeWeapon ? activeWeapon.adsHeightOffset : 0;
    currentHeightOffsetRef.current +=
      (targetHeightOffset - currentHeightOffsetRef.current) * (1 - Math.exp(-12 * dt));

    const yaw = ps.cameraYaw;
    const pitch = ps.cameraPitch;
    const baseDist = ps.cameraDistance;
    const targetDist = isFirstPersonScope
      ? 0.05
      : canAim && activeWeapon
        ? Math.max(CAMERA_CONFIG.minDistance * 0.65, baseDist * activeWeapon.adsDistanceFactor)
        : baseDist;
    currentDistRef.current +=
      (targetDist - currentDistRef.current) * (1 - Math.exp(isFirstPersonScope ? -18 * dt : -12 * dt));

    const pivotHeight = isFirstPersonScope
      ? (ps.crouching ? 1.25 : 1.72)
      : settings.cameraHeight - currentHeightDropRef.current + currentHeightOffsetRef.current;

    // Camera basis vectors from yaw
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);

    // Pivot sits above & slightly right of the player (or centered eye-level when scoped in sniper)
    _pivot.set(
      ps.x + rightX * currentShoulderRef.current,
      ps.y + pivotHeight,
      ps.z + rightZ * currentShoulderRef.current
    );

    if (isFirstPersonScope) {
      // Slightly ahead of head center so scope aligns cleanly with shot ray
      _desiredPos.set(_pivot.x + forwardX * 0.35, _pivot.y, _pivot.z + forwardZ * 0.35);
      _clippedPos.copy(_desiredPos);
      _lookTarget.set(
        _desiredPos.x + forwardX * cosPitch * 12,
        _desiredPos.y - sinPitch * 12,
        _desiredPos.z + forwardZ * cosPitch * 12
      );
    } else {
      // Desired spherical camera offset behind pivot
      _desiredPos.set(
        _pivot.x - forwardX * cosPitch * currentDistRef.current,
        _pivot.y + sinPitch * currentDistRef.current,
        _pivot.z - forwardZ * cosPitch * currentDistRef.current
      );

      // Anti-clipping check against terrain & buildings
      resolveCameraClip(
        _pivot,
        _desiredPos,
        _clippedPos,
        CAMERA_CONFIG.terrainClearance,
        CAMERA_CONFIG.colliderPadding
      );

      // Look slightly ahead of pivot so player stands neatly in lower-left third
      _lookTarget.set(
        _pivot.x + forwardX * 4.5,
        _pivot.y - sinPitch * 1.4,
        _pivot.z + forwardZ * 4.5
      );
    }

    if (!initializedRef.current) {
      smoothPosRef.current.copy(_clippedPos);
      smoothTargetRef.current.copy(_lookTarget);
      initializedRef.current = true;
    } else {
      const followRate = isFirstPersonScope
        ? 30
        : settings.cameraDamping
          ? CAMERA_CONFIG.followLerpRate
          : 45;
      const alpha = 1 - Math.exp(-followRate * dt);
      smoothPosRef.current.lerp(_clippedPos, alpha);
      smoothTargetRef.current.lerp(_lookTarget, alpha);
    }

    camera.position.copy(smoothPosRef.current);
    if (cameraShakeRef && cameraShakeRef.current > 0.005) {
      const s = cameraShakeRef.current * (isFirstPersonScope ? 0.35 : 1);
      camera.position.x += (Math.random() - 0.5) * s * 1.1;
      camera.position.y += (Math.random() - 0.5) * s * 0.9;
      camera.position.z += (Math.random() - 0.5) * s * 1.1;
      cameraShakeRef.current = Math.max(0, cameraShakeRef.current - dt * 2.8);
    }
    camera.lookAt(smoothTargetRef.current);

    // Sync Web Audio 3D listener orientation for spatial gunfire / explosion SFX
    audioEngine.updateListener(
      { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      { x: forwardX, y: -sinPitch, z: forwardZ }
    );

    // Dynamic weapon-specific optical FOV (supports 2x/4x/6x/8x sniper zoom & portrait widening)
    if (camera instanceof THREE.PerspectiveCamera) {
      const baseTargetFov = canAim && activeWeapon
        ? getScopeFovForZoom(
            activeWeapon,
            Math.max(0, Math.min(SNIPER_ZOOM_LEVELS.length - 1, gameState.sniperZoomIndex))
          )
        : ps.slideTimer > 0
          ? CAMERA_CONFIG.slideFov
          : ps.movementMode === 'SPRINT'
            ? CAMERA_CONFIG.sprintFov
            : CAMERA_CONFIG.baseFov;
      const portraitBoost =
        camera.aspect < 1 && !canAim
          ? Math.min(22, (1 - camera.aspect) * 34)
          : 0;
      const targetFov = baseTargetFov + portraitBoost;
      const fovLerpRate = isFirstPersonScope ? 14 : 10;
      const nextFov = camera.fov + (targetFov - camera.fov) * (1 - Math.exp(-fovLerpRate * dt));
      if (Math.abs(nextFov - camera.fov) > 0.02) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
