import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface TracerEntry {
  id: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: string;
  life: number;
  maxLife: number;
}

export interface ImpactEntry {
  id: number;
  position: THREE.Vector3;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface FloatingDamageEntry {
  id: number;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
}

/** Shared imperative VFX bus updated by PlayerController & TrainingTargets. */
class CombatVfxStore {
  public tracers: TracerEntry[] = [];
  public impacts: ImpactEntry[] = [];
  public damages: FloatingDamageEntry[] = [];
  private nextId = 1;
  private damageListeners = new Set<() => void>();

  public addTracer(start: THREE.Vector3, end: THREE.Vector3, color = '#ffe58f'): void {
    this.tracers.push({
      id: this.nextId++,
      start: start.clone(),
      end: end.clone(),
      color,
      life: 0.085,
      maxLife: 0.085,
    });
    if (this.tracers.length > 18) this.tracers.shift();
  }

  public addImpact(position: THREE.Vector3, isTarget: boolean, isCritical = false): void {
    this.impacts.push({
      id: this.nextId++,
      position: position.clone(),
      color: isCritical ? '#ffdf4d' : isTarget ? '#ff624a' : '#d6f0ff',
      scale: isCritical ? 1.55 : isTarget ? 1.2 : 0.85,
      life: 0.24,
      maxLife: 0.24,
    });
    if (this.impacts.length > 22) this.impacts.shift();
  }

  public addDamageNumber(x: number, y: number, z: number, amount: number, critical = false, destroyed = false): void {
    this.damages.push({
      id: this.nextId++,
      x: x + (Math.random() - 0.5) * 0.4,
      y: y + 0.3,
      z: z + (Math.random() - 0.5) * 0.4,
      text: destroyed ? `-${amount}!` : critical ? `CRIT -${amount}` : `-${amount}`,
      color: destroyed ? '#ff5964' : critical ? '#ffd84d' : '#ffffff',
      life: 0.85,
    });
    if (this.damages.length > 12) this.damages.shift();
    this.damageListeners.forEach((fn) => fn());
  }

  public onDamageChange(fn: () => void): () => void {
    this.damageListeners.add(fn);
    return () => {
      this.damageListeners.delete(fn);
    };
  }

  public reset(): void {
    this.tracers = [];
    this.impacts = [];
    this.damages = [];
    this.damageListeners.forEach((fn) => fn());
  }
}

export const combatVfx = new CombatVfxStore();

const MAX_TRACERS = 18;
const MAX_IMPACTS = 22;
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/**
 * Pooled renderer for bullet tracers, spark impacts, and floating damage indicators.
 * Zero per-frame React re-renders for tracers/impacts.
 */
export function CombatEffectsLayer() {
  const tracerMeshRef = useRef<THREE.InstancedMesh>(null);
  const impactMeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const [damageItems, setDamageItems] = useState<FloatingDamageEntry[]>([]);

  const tracerGeo = useMemo(() => new THREE.CylinderGeometry(0.032, 0.032, 1, 5), []);
  const impactGeo = useMemo(() => new THREE.OctahedronGeometry(0.24, 0), []);

  useEffect(() => {
    const unsub = combatVfx.onDamageChange(() => {
      setDamageItems([...combatVfx.damages]);
    });
    return () => {
      unsub();
      tracerGeo.dispose();
      impactGeo.dispose();
      combatVfx.reset();
    };
  }, [tracerGeo, impactGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Update & render tracers
    if (tracerMeshRef.current) {
      for (let i = combatVfx.tracers.length - 1; i >= 0; i--) {
        combatVfx.tracers[i].life -= dt;
        if (combatVfx.tracers[i].life <= 0) combatVfx.tracers.splice(i, 1);
      }

      for (let i = 0; i < MAX_TRACERS; i++) {
        const t = combatVfx.tracers[i];
        if (t) {
          _dir.subVectors(t.end, t.start);
          const len = Math.max(0.05, _dir.length());
          _mid.copy(t.start).addScaledVector(_dir, 0.5);
          _dir.multiplyScalar(1 / len);
          _quat.setFromUnitVectors(_up, _dir);

          const fade = Math.max(0.05, t.life / t.maxLife);
          dummy.position.copy(_mid);
          dummy.quaternion.copy(_quat);
          dummy.scale.set(fade, len, fade);
          dummy.updateMatrix();
          tracerMeshRef.current.setMatrixAt(i, dummy.matrix);
          color.set(t.color);
          tracerMeshRef.current.setColorAt(i, color);
        } else {
          dummy.position.set(0, -200, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          tracerMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      tracerMeshRef.current.instanceMatrix.needsUpdate = true;
      if (tracerMeshRef.current.instanceColor) tracerMeshRef.current.instanceColor.needsUpdate = true;
    }

    // Update & render spark impacts
    if (impactMeshRef.current) {
      for (let i = combatVfx.impacts.length - 1; i >= 0; i--) {
        combatVfx.impacts[i].life -= dt;
        if (combatVfx.impacts[i].life <= 0) combatVfx.impacts.splice(i, 1);
      }

      for (let i = 0; i < MAX_IMPACTS; i++) {
        const imp = combatVfx.impacts[i];
        if (imp) {
          const ratio = Math.max(0, imp.life / imp.maxLife);
          const s = imp.scale * (0.45 + (1 - ratio) * 1.15) * ratio;
          dummy.position.copy(imp.position);
          dummy.rotation.set(ratio * 4, ratio * 6, 0);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          impactMeshRef.current.setMatrixAt(i, dummy.matrix);
          color.set(imp.color);
          impactMeshRef.current.setColorAt(i, color);
        } else {
          dummy.position.set(0, -200, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          impactMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      impactMeshRef.current.instanceMatrix.needsUpdate = true;
      if (impactMeshRef.current.instanceColor) impactMeshRef.current.instanceColor.needsUpdate = true;
    }

    // Tick floating damage numbers cleanly
    if (combatVfx.damages.length > 0) {
      let changed = false;
      for (let i = combatVfx.damages.length - 1; i >= 0; i--) {
        const d = combatVfx.damages[i];
        d.life -= dt;
        d.y += dt * 1.45;
        if (d.life <= 0) {
          combatVfx.damages.splice(i, 1);
          changed = true;
        }
      }
      if (changed) {
        setDamageItems([...combatVfx.damages]);
      }
    }
  });

  return (
    <group name="combat-effects-layer">
      <instancedMesh ref={tracerMeshRef} args={[tracerGeo, undefined, MAX_TRACERS]} frustumCulled={false}>
        <meshBasicMaterial color="#fff3b0" transparent opacity={0.85} />
      </instancedMesh>

      <instancedMesh ref={impactMeshRef} args={[impactGeo, undefined, MAX_IMPACTS]} frustumCulled={false}>
        <meshBasicMaterial color="#ffffff" transparent opacity={0.92} />
      </instancedMesh>

      {damageItems.map((item) => (
        <Html
          key={item.id}
          position={[item.x, item.y, item.z]}
          center
          zIndexRange={[15, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="floating-dmg" style={{ color: item.color }}>
            {item.text}
          </div>
        </Html>
      ))}
    </group>
  );
}
