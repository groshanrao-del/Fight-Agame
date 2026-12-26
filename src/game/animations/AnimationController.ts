import * as THREE from 'three';
import type { AnimationState, CharacterId } from '../types';
import {
  CHARACTER_ANIMATION_PROFILES,
  type CharacterAnimationProfile,
} from './CharacterAnimationConfig';

/**
 * Standard hierarchical joint refs exposed by every stylized character model.
 * Keeps procedural animations silky-smooth at 60 FPS with zero React re-renders.
 */
export interface CharacterRigRefs {
  hips: THREE.Group | null;
  torso: THREE.Group | null;
  head: THREE.Group | null;
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  leftLeg: THREE.Group | null;
  rightLeg: THREE.Group | null;
  accent?: THREE.Group | null; // Scarf, thruster fins, boost pack, reactor crest
}

interface PoseTarget {
  hipsY: number;
  hipsRotX: number;
  hipsRotY: number;
  hipsRotZ: number;
  torsoRotX: number;
  torsoRotY: number;
  torsoRotZ: number;
  headRotX: number;
  headRotY: number;
  lArmX: number;
  lArmZ: number;
  rArmX: number;
  rArmZ: number;
  lLegX: number;
  lLegZ: number;
  rLegX: number;
  rLegZ: number;
  accentX: number;
  accentZ: number;
}

function createNeutralPose(): PoseTarget {
  return {
    hipsY: 1.02,
    hipsRotX: 0,
    hipsRotY: 0,
    hipsRotZ: 0,
    torsoRotX: 0,
    torsoRotY: 0,
    torsoRotZ: 0,
    headRotX: 0,
    headRotY: 0,
    lArmX: 0,
    lArmZ: 0.14,
    rArmX: 0,
    rArmZ: -0.14,
    lLegX: 0,
    lLegZ: 0,
    rLegX: 0,
    rLegZ: 0,
    accentX: 0,
    accentZ: 0,
  };
}

function damp(current: number, target: number, stiffness: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-stiffness * dt));
}

export interface AnimationUpdateInput {
  state: AnimationState;
  stateTime: number;
  dt: number;
  speedRatio: number; // 0..1 relative to sprint speed
  turnVelocity: number; // rad/s
  landImpact: number; // 0..1
  strafeSign: number; // -1 left, +1 right
  isBackward: boolean;
}

/**
 * Unified AnimationController supporting:
 * 1) `THREE.AnimationMixer` cross-fading when rigged Blender `.glb` clips are attached.
 * 2) Distinct, character-specific procedural hierarchical joint animation for all
 *    19 states on the Phase 1/2 stylized placeholder rigs.
 */
export class AnimationController {
  private characterId: CharacterId;
  private profile: CharacterAnimationProfile;
  private phase = 0;
  private elapsed = 0;
  private pose: PoseTarget = createNeutralPose();

  // Optional future GLB mixer support
  private mixer: THREE.AnimationMixer | null = null;
  private actions = new Map<string, THREE.AnimationAction>();
  private activeClipName: string | null = null;

  constructor(characterId: CharacterId) {
    this.characterId = characterId;
    this.profile = CHARACTER_ANIMATION_PROFILES[characterId];
  }

  public setCharacter(characterId: CharacterId): void {
    this.characterId = characterId;
    this.profile = CHARACTER_ANIMATION_PROFILES[characterId];
  }

  /**
   * Hooks up a rigged GLB `THREE.AnimationMixer` when Phase 3+ Blender assets load.
   */
  public attachMixer(
    mixer: THREE.AnimationMixer,
    clips: THREE.AnimationClip[]
  ): void {
    this.disposeMixer();
    this.mixer = mixer;
    clips.forEach((clip) => {
      const action = mixer.clipAction(clip);
      this.actions.set(clip.name, action);
    });
  }

  public disposeMixer(): void {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }
    this.actions.clear();
    this.activeClipName = null;
  }

  private playClipIfAvailable(state: AnimationState): boolean {
    if (!this.mixer || this.actions.size === 0) return false;
    const clipNameMap: Record<AnimationState, string> = {
      IDLE: 'Idle',
      WALK: 'Walk',
      RUN: 'Run',
      SPRINT: 'Sprint',
      JUMP: 'Jump',
      FALL: 'Fall',
      LAND: 'Land',
      CROUCH: 'Crouch',
      CROUCH_WALK: 'CrouchWalk',
      SLIDE: 'Slide',
      DODGE: 'Dodge',
      AIM: 'Aim_Placeholder',
      SHOOT: 'Shoot_Placeholder',
      RELOAD: 'Reload_Placeholder',
      WEAPON_SWITCH: 'WeaponSwitch_Placeholder',
      MELEE_ATTACK: 'MeleeAttack_Placeholder',
      HIT: 'Hit_Placeholder',
      KNOCKDOWN: 'Knockdown_Placeholder',
      VICTORY: 'Victory',
      GREET: 'Greet',
      DANCE: 'Dance',
    };
    const nextName = clipNameMap[state];
    const nextAction = this.actions.get(nextName);
    if (!nextAction) return false;

    if (this.activeClipName !== nextName) {
      const prevAction = this.activeClipName ? this.actions.get(this.activeClipName) : null;
      if (prevAction) prevAction.fadeOut(0.18);
      nextAction.reset().fadeIn(0.18).play();
      this.activeClipName = nextName;
    }
    return true;
  }

  public update(rig: CharacterRigRefs, input: AnimationUpdateInput): void {
    const dt = Math.min(input.dt, 0.05);
    this.elapsed += dt;

    // Prefer rigged GLB AnimationMixer when clips exist
    if (this.mixer) {
      this.mixer.update(dt);
      if (this.playClipIfAvailable(input.state)) {
        return;
      }
    }

    const p = this.profile;
    const t = this.elapsed;
    const st = input.stateTime;
    const target = createNeutralPose();
    const id = this.characterId;

    // Advance stride phase at character-specific frequency
    const freq =
      input.state === 'SPRINT'
        ? p.sprintCycleFreq
        : input.state === 'RUN'
          ? p.runCycleFreq
          : input.state === 'CROUCH_WALK'
            ? p.walkCycleFreq * 0.85
            : p.walkCycleFreq;
    this.phase += dt * freq * (input.isBackward ? -0.85 : 1);
    const s = Math.sin(this.phase);
    const c = Math.cos(this.phase);
    const bank = THREE.MathUtils.clamp(input.turnVelocity * p.turnBankFactor, -0.35, 0.35);

    switch (input.state) {
      case 'IDLE': {
        const breath = Math.sin(t * p.idleBreathFreq);
        const shift = Math.sin(t * p.idleBreathFreq * 0.45);
        const look = Math.sin(t * 0.9) * Math.sin(t * 0.37) * p.idleLookAmp;
        target.hipsY = 1.02 + breath * p.idleBreathAmp;
        target.hipsRotY = shift * p.idleStanceShift;
        target.torsoRotX = p.idleTorsoPitch + breath * 0.03;
        target.torsoRotZ = shift * 0.035;
        target.headRotY = look;
        target.headRotX = -p.idleTorsoPitch * 0.55 + Math.cos(t * p.idleBreathFreq) * 0.03;
        target.lArmZ = p.idleArmFlare + breath * 0.04;
        target.rArmZ = -p.idleArmFlare - breath * 0.04;
        target.lArmX = id === 'blaze' ? -0.18 + breath * 0.08 : id === 'shadow' ? 0.14 : 0.04;
        target.rArmX = id === 'blaze' ? -0.18 - breath * 0.08 : id === 'shadow' ? -0.12 : 0.04;
        // Subtle distinct stance foot stagger
        if (id === 'shadow' || id === 'blaze') {
          target.lLegX = -0.09;
          target.rLegX = 0.09;
        }
        if (id === 'titan') {
          target.lLegZ = -0.06;
          target.rLegZ = 0.06;
        }
        if (id === 'nova') {
          target.hipsY += Math.abs(Math.sin(t * 2.2)) * 0.03;
          target.accentX = 0.06 + Math.sin(t * 3.0) * 0.06;
        }
        target.accentX += breath * 0.06;
        break;
      }

      case 'WALK': {
        const amp = 0.56;
        target.hipsY = 1.02 + Math.abs(c) * p.runBounceAmp * 0.55;
        target.hipsRotZ = s * p.runShoulderSway * 0.45;
        target.torsoRotX = p.runTorsoLean * 0.45;
        target.torsoRotY = -s * 0.14;
        target.torsoRotZ = bank * 0.4;
        target.headRotX = -p.runTorsoLean * 0.25;
        target.lLegX = s * amp;
        target.rLegX = -s * amp;
        target.lArmX = -s * 0.45 * p.runArmPump;
        target.rArmX = s * 0.45 * p.runArmPump;
        target.lArmZ = p.idleArmFlare * 0.8;
        target.rArmZ = -p.idleArmFlare * 0.8;
        target.accentX = 0.12 + Math.abs(s) * 0.1;
        break;
      }

      case 'RUN':
      case 'SPRINT': {
        const isSprint = input.state === 'SPRINT';
        const mult = isSprint ? 1.24 : 1.0;
        const lean = isSprint ? p.sprintTorsoLean : p.runTorsoLean;
        const sweep = p.runArmSweepBack * (isSprint ? 1.22 : 0.9);
        const legAmp = p.runLegSwing * mult;

        target.hipsY = 1.0 + Math.abs(c) * p.runBounceAmp * mult - lean * 0.14;
        target.hipsRotZ = s * p.runShoulderSway * (id === 'titan' ? 1.25 : 0.7);
        target.torsoRotX = lean;
        target.torsoRotY = -s * (id === 'blaze' ? 0.28 : id === 'titan' ? 0.24 : 0.18);
        target.torsoRotZ = bank;
        target.headRotX = -lean * 0.65;
        target.headRotY = s * 0.06;

        target.lLegX = s * legAmp;
        target.rLegX = -s * legAmp;

        // Distinct per-character arm style:
        // Shadow & Nova sweep arms aerodynamically back; Blaze pumps aggressively; Titan stomps wide
        const swing = s * 0.72 * p.runArmPump * mult;
        target.lArmX = sweep - swing * (1 - p.runArmSweepBack * 0.68);
        target.rArmX = sweep + swing * (1 - p.runArmSweepBack * 0.68);
        target.lArmZ = p.idleArmFlare + (isSprint ? 0.14 : 0.04);
        target.rArmZ = -p.idleArmFlare - (isSprint ? 0.14 : 0.04);

        target.accentX = 0.28 + lean * 0.8 + Math.abs(c) * 0.16;
        target.accentZ = bank * 0.7;
        break;
      }

      case 'JUMP': {
        target.hipsY = 1.08;
        target.torsoRotX = p.jumpTorsoTilt;
        target.torsoRotY = Math.sin(st * 4.5) * p.jumpTwist;
        target.headRotX = -0.15;
        target.lArmX = -p.jumpArmRaise;
        target.rArmX = id === 'blaze' ? -p.jumpArmRaise * 0.65 : -p.jumpArmRaise * 0.9;
        target.lArmZ = 0.42;
        target.rArmZ = -0.42;
        target.lLegX = -p.jumpKneeTuck;
        target.rLegX = p.jumpKneeTuck * 0.42;
        target.accentX = 0.55;
        break;
      }

      case 'FALL': {
        const flutter = Math.sin(t * 14) * 0.08;
        target.hipsY = 1.04;
        target.torsoRotX = 0.12 + flutter;
        target.lArmX = -1.15 + flutter;
        target.rArmX = -1.05 - flutter;
        target.lArmZ = 0.62;
        target.rArmZ = -0.62;
        target.lLegX = -0.35 + flutter;
        target.rLegX = 0.28 - flutter;
        target.accentX = -0.35 + flutter * 2;
        break;
      }

      case 'LAND': {
        const impactScale = THREE.MathUtils.clamp(input.landImpact, 0.45, 1.15);
        target.hipsY = 1.02 - p.landSquashDepth * impactScale;
        target.torsoRotX = p.landTorsoForward * impactScale;
        target.headRotX = -p.landTorsoForward * 0.5;
        target.lLegX = -0.58 * impactScale;
        target.rLegX = 0.42 * impactScale;
        target.lArmX = id === 'blaze' ? 0.55 : -0.45;
        target.rArmX = id === 'blaze' ? -0.95 : -0.45; // Blaze superhero fist drop
        target.lArmZ = 0.55;
        target.rArmZ = -0.55;
        target.accentX = 0.35;
        break;
      }

      case 'CROUCH': {
        const breath = Math.sin(t * p.idleBreathFreq * 0.9) * 0.02;
        target.hipsY = 1.02 - p.crouchDrop + breath;
        target.torsoRotX = p.crouchTorsoLean;
        target.headRotX = -p.crouchTorsoLean * 0.68;
        target.lLegX = -0.52;
        target.rLegX = 0.48;
        target.lArmX = -0.35;
        target.rArmX = -0.35;
        target.lArmZ = p.idleArmFlare * 0.9;
        target.rArmZ = -p.idleArmFlare * 0.9;
        target.accentX = 0.28;
        break;
      }

      case 'CROUCH_WALK': {
        target.hipsY = 1.02 - p.crouchDrop + Math.abs(c) * 0.04;
        target.torsoRotX = p.crouchTorsoLean + 0.06;
        target.torsoRotY = -s * 0.16;
        target.headRotX = -p.crouchTorsoLean * 0.72;
        target.lLegX = s * 0.55 - 0.18;
        target.rLegX = -s * 0.55 - 0.18;
        target.lArmX = -s * 0.32 - 0.2;
        target.rArmX = s * 0.32 - 0.2;
        target.lArmZ = 0.28;
        target.rArmZ = -0.28;
        target.accentX = 0.36;
        break;
      }

      case 'SLIDE': {
        target.hipsY = 1.02 - p.slideDrop;
        target.hipsRotX = p.slideTorsoLeanBack;
        target.torsoRotX = 0.15;
        target.headRotX = -p.slideTorsoLeanBack * 0.7;
        target.lLegX = -1.15; // Extended front leg
        target.rLegX = -0.35; // Tucked trail leg
        target.lArmX = 0.75;
        target.rArmX = -0.6;
        target.lArmZ = 0.52;
        target.rArmZ = -0.52;
        target.accentX = 0.65;
        break;
      }

      case 'DODGE': {
        // Quick evasive spin/roll flavored per character
        const spin = Math.min(1, st / p.dodgeDuration) * Math.PI * 2;
        target.hipsY = 0.96 - Math.sin((st / p.dodgeDuration) * Math.PI) * 0.22;
        target.torsoRotX = 0.38;
        target.hipsRotY = id === 'titan' ? 0 : spin;
        target.hipsRotZ = id === 'titan' ? Math.sin(spin) * 0.28 : 0;
        target.lArmX = 0.65;
        target.rArmX = 0.65;
        target.lLegX = -0.5;
        target.rLegX = 0.45;
        target.accentX = 0.85;
        break;
      }

      case 'AIM': {
        target.hipsY = 0.98;
        target.torsoRotX = 0.12;
        target.torsoRotY = -0.28;
        target.headRotY = 0.26;
        target.rArmX = -1.48;
        target.lArmX = -1.25;
        target.lArmZ = -0.32;
        target.rArmZ = 0.08;
        target.lLegX = -0.14;
        target.rLegX = 0.14;
        break;
      }

      case 'SHOOT': {
        const recoil = Math.sin(Math.min(1, st / 0.22) * Math.PI);
        target.hipsY = 0.98;
        target.torsoRotX = 0.12 - recoil * 0.22;
        target.torsoRotY = -0.28;
        target.headRotY = 0.26;
        target.rArmX = -1.48 - recoil * 0.32;
        target.lArmX = -1.25 - recoil * 0.22;
        target.lArmZ = -0.32;
        target.accentX = -recoil * 0.2;
        break;
      }

      case 'RELOAD': {
        const w = Math.sin(st * 11);
        target.torsoRotX = 0.24;
        target.headRotX = 0.28;
        target.rArmX = -1.05 + w * 0.16;
        target.lArmX = -1.15 - w * 0.24;
        target.lArmZ = -0.45;
        target.rArmZ = 0.3;
        break;
      }

      case 'WEAPON_SWITCH': {
        const dip = Math.sin(Math.min(1, st / 0.34) * Math.PI);
        target.torsoRotX = 0.14 * dip;
        target.torsoRotY = -0.18 * dip;
        target.rArmX = -0.45 + dip * 0.85;
        target.lArmX = -0.5 + dip * 0.45;
        target.rArmZ = -0.25;
        break;
      }

      case 'MELEE_ATTACK': {
        const pSlash = Math.min(1, st / 0.38);
        const swing = Math.sin(pSlash * Math.PI);
        target.hipsY = 0.98;
        target.torsoRotY = -0.55 + pSlash * 1.35;
        target.torsoRotX = 0.28 * swing;
        target.rArmX = -1.45 - 0.55 * swing;
        target.rArmZ = -0.85 + pSlash * 1.65;
        target.lArmX = 0.35;
        target.lLegX = -0.26 * swing;
        target.rLegX = 0.22 * swing;
        target.accentX = 0.4 * swing;
        break;
      }

      case 'HIT': {
        const flinch = Math.sin(Math.min(1, st / 0.42) * Math.PI);
        target.hipsY = 0.96;
        target.torsoRotX = -0.42 * flinch;
        target.torsoRotZ = 0.26 * flinch;
        target.headRotX = -0.35 * flinch;
        target.lArmX = -0.8 * flinch;
        target.rArmX = -0.5 * flinch;
        target.lArmZ = 0.5;
        target.rArmZ = -0.5;
        break;
      }

      case 'KNOCKDOWN': {
        target.hipsY = 0.38;
        target.hipsRotX = -1.28;
        target.torsoRotX = 0.2;
        target.headRotX = 0.35;
        target.lArmX = -0.6;
        target.rArmX = 0.4;
        target.lArmZ = 0.72;
        target.rArmZ = -0.65;
        target.lLegX = 0.22;
        target.rLegX = -0.15;
        break;
      }

      case 'VICTORY': {
        if (id === 'shadow') {
          // Quiet confident folded-arm stealth nod
          target.hipsY = 1.02 + Math.sin(st * 2.5) * 0.03;
          target.torsoRotX = 0.18;
          target.headRotX = 0.18;
          target.lArmX = -1.05;
          target.rArmX = -1.05;
          target.lArmZ = -0.52;
          target.rArmZ = 0.52;
          target.accentX = 0.4;
        } else if (id === 'blaze') {
          // Explosive double-fist jump celebration
          const bounce = Math.abs(Math.sin(st * 6.5));
          target.hipsY = 1.02 + bounce * 0.26;
          target.torsoRotX = -0.16;
          target.lArmX = -2.45;
          target.rArmX = -2.45;
          target.lArmZ = 0.42;
          target.rArmZ = -0.42;
          target.lLegX = -bounce * 0.35;
          target.rLegX = bounce * 0.35;
        } else if (id === 'titan') {
          // Heavy colossus chest pound + sky raise
          const beat = Math.sin(st * 8);
          target.hipsY = 0.99;
          target.torsoRotX = -0.12;
          target.rArmX = -2.6;
          target.rArmZ = -0.22;
          target.lArmX = -1.25 + beat * 0.28;
          target.lArmZ = -0.45;
          target.lLegZ = -0.1;
          target.rLegZ = 0.1;
        } else {
          // Nova playful spin salute
          const twirl = Math.sin(st * 4.5);
          target.hipsY = 1.06 + Math.abs(twirl) * 0.14;
          target.torsoRotY = st * 4.2;
          target.rArmX = -2.5;
          target.lArmX = -0.6;
          target.lArmZ = 0.65;
          target.rArmZ = -0.48;
          target.lLegX = -0.25;
          target.rLegX = 0.25;
          target.accentX = 0.45;
        }
        break;
      }

      case 'GREET': {
        const wave = Math.sin(st * 11) * 0.42;
        target.hipsY = 1.02 + Math.sin(st * 3) * 0.03;
        target.torsoRotZ = -0.08;
        target.headRotY = 0.12;
        target.rArmX = -2.35;
        target.rArmZ = -0.5 + wave;
        target.lArmZ = 0.24;
        break;
      }

      case 'DANCE': {
        const groove = Math.sin(st * 9.0);
        const hop = Math.abs(Math.cos(st * 9.0));
        target.hipsY = 0.98 + hop * 0.12;
        target.hipsRotY = groove * 0.35;
        target.torsoRotZ = -groove * 0.22;
        target.headRotY = -groove * 0.24;
        target.lArmX = -1.3 + groove * 0.9;
        target.rArmX = -1.3 - groove * 0.9;
        target.lArmZ = 0.45;
        target.rArmZ = -0.45;
        target.lLegX = groove * 0.32;
        target.rLegX = -groove * 0.32;
        target.accentZ = groove * 0.3;
        break;
      }
    }

    // Smoothly damp every joint using character weight stiffness (zero snapping!)
    const k = p.blendStiffness;
    this.pose.hipsY = damp(this.pose.hipsY, target.hipsY, k, dt);
    this.pose.hipsRotX = damp(this.pose.hipsRotX, target.hipsRotX, k, dt);
    this.pose.hipsRotY = damp(this.pose.hipsRotY, target.hipsRotY, k, dt);
    this.pose.hipsRotZ = damp(this.pose.hipsRotZ, target.hipsRotZ, k, dt);
    this.pose.torsoRotX = damp(this.pose.torsoRotX, target.torsoRotX, k, dt);
    this.pose.torsoRotY = damp(this.pose.torsoRotY, target.torsoRotY, k, dt);
    this.pose.torsoRotZ = damp(this.pose.torsoRotZ, target.torsoRotZ, k, dt);
    this.pose.headRotX = damp(this.pose.headRotX, target.headRotX, k, dt);
    this.pose.headRotY = damp(this.pose.headRotY, target.headRotY, k, dt);
    this.pose.lArmX = damp(this.pose.lArmX, target.lArmX, k, dt);
    this.pose.lArmZ = damp(this.pose.lArmZ, target.lArmZ, k, dt);
    this.pose.rArmX = damp(this.pose.rArmX, target.rArmX, k, dt);
    this.pose.rArmZ = damp(this.pose.rArmZ, target.rArmZ, k, dt);
    this.pose.lLegX = damp(this.pose.lLegX, target.lLegX, k, dt);
    this.pose.lLegZ = damp(this.pose.lLegZ, target.lLegZ, k, dt);
    this.pose.rLegX = damp(this.pose.rLegX, target.rLegX, k, dt);
    this.pose.rLegZ = damp(this.pose.rLegZ, target.rLegZ, k, dt);
    this.pose.accentX = damp(this.pose.accentX, target.accentX, k * 0.8, dt);
    this.pose.accentZ = damp(this.pose.accentZ, target.accentZ, k * 0.8, dt);

    // Apply pose directly to Three.js bone groups (zero allocations)
    if (rig.hips) {
      rig.hips.position.y = this.pose.hipsY;
      rig.hips.rotation.set(this.pose.hipsRotX, this.pose.hipsRotY, this.pose.hipsRotZ);
    }
    if (rig.torso) {
      rig.torso.rotation.set(this.pose.torsoRotX, this.pose.torsoRotY, this.pose.torsoRotZ);
    }
    if (rig.head) {
      rig.head.rotation.set(this.pose.headRotX, this.pose.headRotY, 0);
    }
    if (rig.leftArm) {
      rig.leftArm.rotation.set(this.pose.lArmX, 0, this.pose.lArmZ);
    }
    if (rig.rightArm) {
      rig.rightArm.rotation.set(this.pose.rArmX, 0, this.pose.rArmZ);
    }
    if (rig.leftLeg) {
      rig.leftLeg.rotation.set(this.pose.lLegX, 0, this.pose.lLegZ);
    }
    if (rig.rightLeg) {
      rig.rightLeg.rotation.set(this.pose.rLegX, 0, this.pose.rLegZ);
    }
    if (rig.accent) {
      rig.accent.rotation.set(this.pose.accentX, 0, this.pose.accentZ);
    }
  }
}
