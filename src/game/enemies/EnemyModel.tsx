import type { MutableRefObject } from 'react';
import { Html } from '@react-three/drei';
import { WeaponModel } from '../weapons/WeaponModel';
import { ENEMY_ARCHETYPES, type EnemyAIState, type EnemyArchetype } from './EnemyTypes';

export interface EnemyRigRefs {
  root: THREE.Group | null;
  hips: THREE.Group | null;
  torso: THREE.Group | null;
  head: THREE.Group | null;
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  leftLeg: THREE.Group | null;
  rightLeg: THREE.Group | null;
  recoilRef: MutableRefObject<number>;
  flashRef: MutableRefObject<number>;
}

import type * as THREE from 'three';

interface EnemyModelProps {
  archetype: EnemyArchetype;
  hp: number;
  maxHp: number;
  aiState: EnemyAIState;
  hitFlash: boolean;
  onBindRig: (refs: Omit<EnemyRigRefs, 'recoilRef' | 'flashRef'>) => void;
  recoilRef: MutableRefObject<number>;
  flashRef: MutableRefObject<number>;
}

const STATE_BADGE_MAP: Partial<Record<EnemyAIState, { text: string; color: string }>> = {
  DETECT: { text: '!', color: '#ffd43b' },
  CHASE: { text: 'HUNT', color: '#ff922b' },
  ATTACK: { text: 'COMBAT', color: '#ff4d5a' },
  TAKE_COVER: { text: 'COVER', color: '#4dabf7' },
  SEARCH: { text: '?', color: '#fcc419' },
};

/**
 * Distinct stylized low-poly humanoid models for all 4 enemy archetypes:
 * - SCOUT: agile bandana runner w/ twin shoulder straps & SMG
 * - SOLDIER: olive tactical trooper w/ combat helmet & Assault Rifle
 * - MARKSMAN: hooded desert-crimson sniper w/ glowing optic & Sniper Rifle
 * - ENFORCER: bulky armored juggernaut w/ massive pauldrons & Shotgun
 */
export function EnemyModel({
  archetype,
  hp,
  maxHp,
  aiState,
  hitFlash,
  onBindRig,
  recoilRef,
  flashRef,
}: EnemyModelProps) {
  const cfg = ENEMY_ARCHETYPES[archetype];
  const refsHolder: Omit<EnemyRigRefs, 'recoilRef' | 'flashRef'> = {
    root: null,
    hips: null,
    torso: null,
    head: null,
    leftArm: null,
    rightArm: null,
    leftLeg: null,
    rightLeg: null,
  };

  const emitBind = () => onBindRig(refsHolder);
  const armorCol = hitFlash ? '#ffccd5' : cfg.primaryColor;
  const trimCol = hitFlash ? '#ffffff' : cfg.secondaryColor;
  const hpPct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
  const badge = STATE_BADGE_MAP[aiState];
  const isHeavy = archetype === 'heavy';
  const isScout = archetype === 'scout';
  const isSniper = archetype === 'sniper';

  const torsoW = isHeavy ? 0.88 : isScout ? 0.56 : 0.66;
  const torsoD = isHeavy ? 0.52 : 0.36;
  const legSpread = isHeavy ? 0.24 : 0.17;

  return (
    <group
      ref={(el) => {
        refsHolder.root = el;
        emitBind();
      }}
      scale={cfg.scale}
    >
      {/* Overhead HP bar + AI state tag (hidden when dead) */}
      {aiState !== 'DEAD' && (
        <Html
          position={[0, 2.52, 0]}
          center
          distanceFactor={20}
          zIndexRange={[8, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="enemy-overhead">
            <div className="enemy-overhead__top">
              <span className="enemy-overhead__type">{cfg.label}</span>
              {badge && (
                <span className="enemy-overhead__state" style={{ color: badge.color }}>
                  {badge.text}
                </span>
              )}
            </div>
            <div className="enemy-hp-bar">
              <div
                className="enemy-hp-bar__fill"
                style={{
                  width: `${hpPct}%`,
                  background:
                    hpPct > 55
                      ? '#ff5e57'
                      : hpPct > 25
                        ? '#ff9f43'
                        : '#ff2e63',
                }}
              />
            </div>
          </div>
        </Html>
      )}

      {/* Hips */}
      <group
        ref={(el) => {
          refsHolder.hips = el;
          emitBind();
        }}
        position={[0, 0.88, 0]}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[torsoW * 0.86, 0.22, torsoD * 0.92]} />
          <meshStandardMaterial color={trimCol} flatShading roughness={0.65} />
        </mesh>

        {/* Left Leg */}
        <group
          ref={(el) => {
            refsHolder.leftLeg = el;
            emitBind();
          }}
          position={[-legSpread, -0.04, 0]}
        >
          <mesh position={[0, -0.35, 0]} castShadow receiveShadow>
            <boxGeometry args={[isHeavy ? 0.27 : 0.19, 0.68, isHeavy ? 0.27 : 0.2]} />
            <meshStandardMaterial color={armorCol} flatShading roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.74, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[isHeavy ? 0.3 : 0.22, 0.2, 0.34]} />
            <meshStandardMaterial color="#181c22" flatShading roughness={0.8} />
          </mesh>
        </group>

        {/* Right Leg */}
        <group
          ref={(el) => {
            refsHolder.rightLeg = el;
            emitBind();
          }}
          position={[legSpread, -0.04, 0]}
        >
          <mesh position={[0, -0.35, 0]} castShadow receiveShadow>
            <boxGeometry args={[isHeavy ? 0.27 : 0.19, 0.68, isHeavy ? 0.27 : 0.2]} />
            <meshStandardMaterial color={armorCol} flatShading roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.74, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[isHeavy ? 0.3 : 0.22, 0.2, 0.34]} />
            <meshStandardMaterial color="#181c22" flatShading roughness={0.8} />
          </mesh>
        </group>

        {/* Torso */}
        <group
          ref={(el) => {
            refsHolder.torso = el;
            emitBind();
          }}
          position={[0, 0.1, 0]}
        >
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[torsoW, 0.68, torsoD]} />
            <meshStandardMaterial color={armorCol} flatShading roughness={0.55} />
          </mesh>

          {/* Tactical vest / armor plate / scarf accent */}
          <mesh position={[0, 0.38, torsoD * 0.51]} castShadow>
            <boxGeometry args={[torsoW * 0.72, 0.38, 0.06]} />
            <meshStandardMaterial color={trimCol} flatShading roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.56, torsoD * 0.54]}>
            <boxGeometry args={[0.18, 0.06, 0.04]} />
            <meshBasicMaterial color={cfg.accentColor} />
          </mesh>

          {/* Archetype silhouette signatures */}
          {isHeavy && (
            <>
              <mesh position={[-0.56, 0.54, 0]} castShadow>
                <boxGeometry args={[0.3, 0.28, 0.44]} />
                <meshStandardMaterial color={trimCol} flatShading roughness={0.4} metalness={0.3} />
              </mesh>
              <mesh position={[0.56, 0.54, 0]} castShadow>
                <boxGeometry args={[0.3, 0.28, 0.44]} />
                <meshStandardMaterial color={trimCol} flatShading roughness={0.4} metalness={0.3} />
              </mesh>
              <mesh position={[0, 0.44, -0.32]} castShadow>
                <boxGeometry args={[0.58, 0.48, 0.2]} />
                <meshStandardMaterial color="#1f2530" flatShading roughness={0.5} />
              </mesh>
            </>
          )}
          {isSniper && (
            <mesh position={[0, 0.16, -0.22]} rotation={[0.16, 0, 0]} castShadow>
              <boxGeometry args={[0.64, 0.76, 0.08]} />
              <meshStandardMaterial color="#421d24" flatShading roughness={0.85} />
            </mesh>
          )}
          {isScout && (
            <mesh position={[0, 0.62, -0.2]} castShadow>
              <boxGeometry args={[0.36, 0.36, 0.16]} />
              <meshStandardMaterial color={cfg.secondaryColor} flatShading roughness={0.6} />
            </mesh>
          )}

          {/* Left Arm */}
          <group
            ref={(el) => {
              refsHolder.leftArm = el;
              emitBind();
            }}
            position={[-(torsoW * 0.5 + (isHeavy ? 0.14 : 0.11)), 0.56, 0]}
          >
            <mesh position={[0, -0.28, 0]} castShadow receiveShadow>
              <boxGeometry args={[isHeavy ? 0.22 : 0.16, 0.58, isHeavy ? 0.22 : 0.17]} />
              <meshStandardMaterial color={armorCol} flatShading roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.58, 0]}>
              <sphereGeometry args={[isHeavy ? 0.11 : 0.08, 6, 5]} />
              <meshStandardMaterial color={cfg.skinColor} flatShading />
            </mesh>
          </group>

          {/* Right Arm + Equipped Enemy Weapon */}
          <group
            ref={(el) => {
              refsHolder.rightArm = el;
              emitBind();
            }}
            position={[torsoW * 0.5 + (isHeavy ? 0.14 : 0.11), 0.56, 0]}
          >
            <mesh position={[0, -0.28, 0]} castShadow receiveShadow>
              <boxGeometry args={[isHeavy ? 0.22 : 0.16, 0.58, isHeavy ? 0.22 : 0.17]} />
              <meshStandardMaterial color={armorCol} flatShading roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.58, 0]}>
              <sphereGeometry args={[isHeavy ? 0.11 : 0.08, 6, 5]} />
              <meshStandardMaterial color={cfg.skinColor} flatShading />
            </mesh>
            <group position={[0, -0.56, 0.08]} rotation={[Math.PI / 2, 0, 0]} scale={0.9}>
              <WeaponModel
                weaponId={cfg.weaponId}
                recoilRef={recoilRef}
                flashRef={flashRef}
              />
            </group>
          </group>

          {/* Head */}
          <group
            ref={(el) => {
              refsHolder.head = el;
              emitBind();
            }}
            position={[0, 0.72, 0]}
          >
            <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.42, 0.4]} />
              <meshStandardMaterial color={cfg.skinColor} flatShading roughness={0.72} />
            </mesh>
            {/* Glowing visor / goggles / tactical eyes */}
            <mesh position={[0, 0.24, 0.205]}>
              <boxGeometry args={[0.32, 0.1, 0.03]} />
              <meshBasicMaterial color={cfg.accentColor} />
            </mesh>
            {/* Headgear differentiating each archetype */}
            {archetype === 'soldier' && (
              <mesh position={[0, 0.36, -0.02]} castShadow>
                <boxGeometry args={[0.48, 0.22, 0.46]} />
                <meshStandardMaterial color="#2f3b2c" flatShading roughness={0.6} />
              </mesh>
            )}
            {archetype === 'scout' && (
              <>
                <mesh position={[0, 0.34, 0]}>
                  <boxGeometry args={[0.45, 0.1, 0.43]} />
                  <meshStandardMaterial color={cfg.secondaryColor} flatShading />
                </mesh>
                <mesh position={[0, 0.33, -0.3]} rotation={[0.5, 0, 0]}>
                  <boxGeometry args={[0.14, 0.05, 0.32]} />
                  <meshStandardMaterial color={cfg.secondaryColor} flatShading />
                </mesh>
              </>
            )}
            {archetype === 'sniper' && (
              <mesh position={[0, 0.29, -0.05]} castShadow>
                <coneGeometry args={[0.36, 0.48, 5]} />
                <meshStandardMaterial color="#421d24" flatShading roughness={0.85} />
              </mesh>
            )}
            {archetype === 'heavy' && (
              <mesh position={[0, 0.27, 0]} castShadow>
                <boxGeometry args={[0.5, 0.48, 0.48]} />
                <meshStandardMaterial color="#1f2530" flatShading roughness={0.38} metalness={0.4} />
              </mesh>
            )}
          </group>
        </group>
      </group>
    </group>
  );
}
