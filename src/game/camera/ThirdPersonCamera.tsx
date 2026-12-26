import { type MutableRefObject, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { resolveCameraClip } from '../player/PlayerCollision';
import type { PlayerSimulationState } from '../player/PlayerPhysics';
import { CAMERA_CONFIG } from './CameraSettings';

interface ThirdPersonCameraProps {
  playerStateRef: MutableRefObject<PlayerSimulationState>;
  cameraShakeRef?: MutableRefObject<number>;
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
}: ThirdPersonCameraProps) {
  const { camera } = useThree();
  const smoothPosRef = useRef(new THREE.Vector3());
  const smoothTargetRef = useRef(new THREE.Vector3());
  const initializedRef = useRef(false);
  const currentShoulderRef = useRef<number>(CAMERA_CONFIG.shoulderOffsetX);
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
    const settings = useGameStore.getState().settings;

    // Smooth camera stance height drops for crouch / slide
    const targetDrop =
      ps.slideTimer > 0
        ? CAMERA_CONFIG.slideHeightDrop
        : ps.crouching
          ? CAMERA_CONFIG.crouchHeightDrop
          : 0;
    currentHeightDropRef.current +=
      (targetDrop - currentHeightDropRef.current) * (1 - Math.exp(-10 * dt));

    const targetShoulder = ps.isAiming
      ? CAMERA_CONFIG.aimShoulderOffsetX
      : CAMERA_CONFIG.shoulderOffsetX;
    currentShoulderRef.current +=
      (targetShoulder - currentShoulderRef.current) * (1 - Math.exp(-10 * dt));

    const yaw = ps.cameraYaw;
    const pitch = ps.cameraPitch;
    const baseDist = ps.cameraDistance;
    const effectiveDist = ps.isAiming
      ? Math.max(CAMERA_CONFIG.minDistance * 0.72, baseDist * CAMERA_CONFIG.aimDistanceFactor)
      : baseDist;

    const pivotHeight =
      settings.cameraHeight -
      currentHeightDropRef.current +
      (ps.isAiming ? CAMERA_CONFIG.aimHeightOffset : 0);

    // Camera basis vectors from yaw
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);

    // Pivot sits above & slightly right of the player for clear sightlines
    _pivot.set(
      ps.x + rightX * currentShoulderRef.current,
      ps.y + pivotHeight,
      ps.z + rightZ * currentShoulderRef.current
    );

    // Desired spherical camera offset behind pivot
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);
    _desiredPos.set(
      _pivot.x - forwardX * cosPitch * effectiveDist,
      _pivot.y + sinPitch * effectiveDist,
      _pivot.z - forwardZ * cosPitch * effectiveDist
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

    if (!initializedRef.current) {
      smoothPosRef.current.copy(_clippedPos);
      smoothTargetRef.current.copy(_lookTarget);
      initializedRef.current = true;
    } else {
      const followRate = settings.cameraDamping ? CAMERA_CONFIG.followLerpRate : 45;
      const alpha = 1 - Math.exp(-followRate * dt);
      smoothPosRef.current.lerp(_clippedPos, alpha);
      smoothTargetRef.current.lerp(_lookTarget, alpha);
    }

    camera.position.copy(smoothPosRef.current);
    if (cameraShakeRef && cameraShakeRef.current > 0.005) {
      const s = cameraShakeRef.current;
      camera.position.x += (Math.random() - 0.5) * s * 1.1;
      camera.position.y += (Math.random() - 0.5) * s * 0.9;
      camera.position.z += (Math.random() - 0.5) * s * 1.1;
      cameraShakeRef.current = Math.max(0, s - dt * 2.8);
    }
    camera.lookAt(smoothTargetRef.current);

    // Sync Web Audio 3D listener orientation for spatial gunfire / explosion SFX
    audioEngine.updateListener(
      { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      { x: forwardX, y: -sinPitch, z: forwardZ }
    );

    // Subtle dynamic FOV feedback for sprint, slide, aim, sniper scope zoom,
    // plus responsive portrait widening so horizontal sightlines stay clear on phones
    if (camera instanceof THREE.PerspectiveCamera) {
      const aimOverride = useGameStore.getState().combatSnapshot.aimFovOverride;
      const baseTargetFov = ps.isAiming
        ? (aimOverride ?? CAMERA_CONFIG.aimFov)
        : ps.slideTimer > 0
          ? CAMERA_CONFIG.slideFov
          : ps.movementMode === 'SPRINT'
            ? CAMERA_CONFIG.sprintFov
            : CAMERA_CONFIG.baseFov;
      const portraitBoost =
        camera.aspect < 1 && !ps.isAiming
          ? Math.min(22, (1 - camera.aspect) * 34)
          : 0;
      const targetFov = baseTargetFov + portraitBoost;
      const nextFov = camera.fov + (targetFov - camera.fov) * (1 - Math.exp(-9.5 * dt));
      if (Math.abs(nextFov - camera.fov) > 0.02) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
