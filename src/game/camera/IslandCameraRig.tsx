import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import {
  DEFAULT_ISLAND_CAMERA,
  HOME_ISLAND_CAMERA,
  REGION_MAP,
} from '../environment/regionConfig';

interface IslandCameraRigProps {
  mode: 'home' | 'explore';
}

/**
 * Smooth orbit camera controller for both the Main Menu island showcase
 * and the interactive Environment Explorer screen.
 */
export function IslandCameraRig({ mode }: IslandCameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const activeRegionId = useGameStore((s) => s.activeRegionId);
  const cameraResetNonce = useGameStore((s) => s.cameraResetNonce);
  const enableDamping = useGameStore((s) => s.settings.cameraDamping);

  const transitionGoal = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(...DEFAULT_ISLAND_CAMERA.position),
    target: new THREE.Vector3(...DEFAULT_ISLAND_CAMERA.target),
    active: false,
  });

  // Trigger smooth camera fly-to when user clicks a region or resets
  useEffect(() => {
    if (mode !== 'explore') return;
    if (activeRegionId) {
      const region = REGION_MAP[activeRegionId];
      transitionGoal.current.pos.set(...region.cameraPosition);
      transitionGoal.current.target.set(...region.cameraTarget);
      transitionGoal.current.active = true;
    } else {
      transitionGoal.current.pos.set(...DEFAULT_ISLAND_CAMERA.position);
      transitionGoal.current.target.set(...DEFAULT_ISLAND_CAMERA.target);
      transitionGoal.current.active = true;
    }
  }, [activeRegionId, cameraResetNonce, mode]);

  // Cancel scripted fly-to the instant user grabs the camera
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const cancel = () => {
      transitionGoal.current.active = false;
    };
    controls.addEventListener('start', cancel);
    return () => {
      controls.removeEventListener('start', cancel);
    };
  }, []);

  useEffect(() => {
    if (mode === 'home') {
      camera.position.set(...HOME_ISLAND_CAMERA.position);
      controlsRef.current?.target.set(...HOME_ISLAND_CAMERA.target);
      controlsRef.current?.update();
    }
  }, [camera, mode]);

  useFrame((_, delta) => {
    if (mode !== 'explore' || !transitionGoal.current.active || !controlsRef.current) return;
    const alpha = 1 - Math.exp(-Math.min(delta, 0.05) * 4.2);
    camera.position.lerp(transitionGoal.current.pos, alpha);
    controlsRef.current.target.lerp(transitionGoal.current.target, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(transitionGoal.current.pos) < 0.25 &&
      controlsRef.current.target.distanceTo(transitionGoal.current.target) < 0.2
    ) {
      transitionGoal.current.active = false;
    }
  });

  if (mode === 'home') {
    return (
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={false}
        enableRotate={false}
        autoRotate
        autoRotateSpeed={0.38}
        target={HOME_ISLAND_CAMERA.target}
      />
    );
  }

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={enableDamping}
      dampingFactor={0.07}
      minDistance={22}
      maxDistance={175}
      maxPolarAngle={Math.PI / 2 - 0.06}
      minPolarAngle={0.18}
      target={DEFAULT_ISLAND_CAMERA.target}
    />
  );
}
