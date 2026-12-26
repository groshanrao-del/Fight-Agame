import type { CharacterId } from '../types';

/**
 * Distinct locomotion physics + animation posture profile per character.
 * Guarantees Shadow, Blaze, Titan, and Nova do NOT share generic movement
 * or merely speed-scaled animations.
 */
export interface CharacterAnimationProfile {
  // Locomotion tuning (feel & weight)
  walkSpeed: number;
  runSpeed: number;
  sprintSpeed: number;
  crouchSpeed: number;
  accel: number;
  decel: number;
  airControl: number;
  turnSpeed: number;
  jumpVelocity: number;
  slideInitialSpeed: number;
  slideDuration: number;
  slideFriction: number;
  dodgeSpeed: number;
  dodgeDuration: number;

  // Idle signature
  idleBreathFreq: number;
  idleBreathAmp: number;
  idleTorsoPitch: number;
  idleArmFlare: number;
  idleStanceShift: number;
  idleLookAmp: number;

  // Stride & posture signature
  walkCycleFreq: number;
  runCycleFreq: number;
  sprintCycleFreq: number;
  runTorsoLean: number;
  sprintTorsoLean: number;
  runArmSweepBack: number; // Higher = swept ninja/aero arms (Shadow/Nova)
  runArmPump: number; // Higher = punchy boxer pump (Blaze)
  runShoulderSway: number; // Higher = heavy side-to-side lumber (Titan)
  runLegSwing: number;
  runBounceAmp: number;
  turnBankFactor: number;

  // Jump / Fall / Land signature
  jumpTorsoTilt: number;
  jumpArmRaise: number;
  jumpKneeTuck: number;
  jumpTwist: number; // Acrobatic spin/twist cue (Nova)
  landSquashDepth: number;
  landTorsoForward: number;

  // Crouch & Slide signature
  crouchDrop: number;
  crouchTorsoLean: number;
  slideDrop: number;
  slideTorsoLeanBack: number;

  // Blending feel (higher = snappier, lower = heavier inertia)
  blendStiffness: number;
  styleTag: string;
}

export const CHARACTER_ANIMATION_PROFILES: Record<CharacterId, CharacterAnimationProfile> = {
  shadow: {
    walkSpeed: 4.5,
    runSpeed: 7.4,
    sprintSpeed: 10.6,
    crouchSpeed: 3.8,
    accel: 34,
    decel: 28,
    airControl: 0.48,
    turnSpeed: 13.5,
    jumpVelocity: 11.4,
    slideInitialSpeed: 13.2,
    slideDuration: 0.72,
    slideFriction: 9.8,
    dodgeSpeed: 14.5,
    dodgeDuration: 0.36,

    idleBreathFreq: 1.7,
    idleBreathAmp: 0.025,
    idleTorsoPitch: 0.14, // Quiet coiled readiness
    idleArmFlare: 0.22,
    idleStanceShift: 0.04,
    idleLookAmp: 0.28, // Alert scanning

    walkCycleFreq: 7.5,
    runCycleFreq: 11.4,
    sprintCycleFreq: 14.6,
    runTorsoLean: 0.28,
    sprintTorsoLean: 0.46,
    runArmSweepBack: 0.85, // Stealthy swept-back silhouette
    runArmPump: 0.48,
    runShoulderSway: 0.05,
    runLegSwing: 0.96,
    runBounceAmp: 0.06,
    turnBankFactor: 0.38,

    jumpTorsoTilt: 0.22,
    jumpArmRaise: -0.45,
    jumpKneeTuck: 0.85,
    jumpTwist: 0.25,
    landSquashDepth: 0.24,
    landTorsoForward: 0.45,

    crouchDrop: 0.38, // Low stealth stalk
    crouchTorsoLean: 0.46,
    slideDrop: 0.56,
    slideTorsoLeanBack: -0.58,

    blendStiffness: 15,
    styleTag: 'Stealthy & Evasive',
  },

  blaze: {
    walkSpeed: 4.4,
    runSpeed: 7.6,
    sprintSpeed: 10.9,
    crouchSpeed: 3.3,
    accel: 32,
    decel: 25,
    airControl: 0.45,
    turnSpeed: 12.2,
    jumpVelocity: 11.6,
    slideInitialSpeed: 13.8,
    slideDuration: 0.78,
    slideFriction: 9.2,
    dodgeSpeed: 13.6,
    dodgeDuration: 0.38,

    idleBreathFreq: 2.8, // Pumped energetic fighter rhythm
    idleBreathAmp: 0.048,
    idleTorsoPitch: 0.06,
    idleArmFlare: 0.36, // Confident broad arms
    idleStanceShift: 0.08,
    idleLookAmp: 0.16,

    walkCycleFreq: 7.6,
    runCycleFreq: 11.8,
    sprintCycleFreq: 15.0,
    runTorsoLean: 0.24,
    sprintTorsoLean: 0.38,
    runArmSweepBack: 0.12,
    runArmPump: 1.25, // Aggressive full-power boxer pump
    runShoulderSway: 0.12,
    runLegSwing: 1.05,
    runBounceAmp: 0.095,
    turnBankFactor: 0.32,

    jumpTorsoTilt: -0.1, // Explosive chest-out launch
    jumpArmRaise: 1.25,
    jumpKneeTuck: 0.55,
    jumpTwist: 0.08,
    landSquashDepth: 0.32, // Strong hero landing
    landTorsoForward: 0.52,

    crouchDrop: 0.28,
    crouchTorsoLean: 0.28,
    slideDrop: 0.52,
    slideTorsoLeanBack: -0.72,

    blendStiffness: 13.5,
    styleTag: 'Aggressive & Explosive',
  },

  titan: {
    walkSpeed: 3.6,
    runSpeed: 6.1,
    sprintSpeed: 8.6,
    crouchSpeed: 2.7,
    accel: 19, // Weighty inertia
    decel: 16,
    airControl: 0.32,
    turnSpeed: 8.2,
    jumpVelocity: 10.2,
    slideInitialSpeed: 11.4,
    slideDuration: 0.65,
    slideFriction: 11.8,
    dodgeSpeed: 10.2,
    dodgeDuration: 0.44,

    idleBreathFreq: 1.35, // Deep heavy core breathing
    idleBreathAmp: 0.032,
    idleTorsoPitch: 0.02,
    idleArmFlare: 0.46, // Wide armored stance
    idleStanceShift: 0.03,
    idleLookAmp: 0.12,

    walkCycleFreq: 5.4,
    runCycleFreq: 8.4,
    sprintCycleFreq: 10.6,
    runTorsoLean: 0.16,
    sprintTorsoLean: 0.26,
    runArmSweepBack: 0.0,
    runArmPump: 0.68,
    runShoulderSway: 0.24, // Heavy stomping side-to-side roll
    runLegSwing: 0.68,
    runBounceAmp: 0.082,
    turnBankFactor: 0.16,

    jumpTorsoTilt: 0.06,
    jumpArmRaise: 0.42, // Braced armored jump
    jumpKneeTuck: 0.36,
    jumpTwist: 0.0,
    landSquashDepth: 0.38, // Massive weighty landing
    landTorsoForward: 0.38,

    crouchDrop: 0.24,
    crouchTorsoLean: 0.22,
    slideDrop: 0.45,
    slideTorsoLeanBack: -0.45,

    blendStiffness: 7.5, // Slow weighty transitions
    styleTag: 'Heavy & Unstoppable',
  },

  nova: {
    walkSpeed: 4.8,
    runSpeed: 8.0,
    sprintSpeed: 11.5,
    crouchSpeed: 3.9,
    accel: 42, // Crisp agile snap
    decel: 34,
    airControl: 0.6,
    turnSpeed: 16.0,
    jumpVelocity: 12.2,
    slideInitialSpeed: 14.4,
    slideDuration: 0.8,
    slideFriction: 8.4,
    dodgeSpeed: 15.6,
    dodgeDuration: 0.34,

    idleBreathFreq: 2.6,
    idleBreathAmp: 0.052, // Buoyant lively bob
    idleTorsoPitch: 0.04,
    idleArmFlare: 0.3,
    idleStanceShift: 0.09,
    idleLookAmp: 0.24,

    walkCycleFreq: 8.6,
    runCycleFreq: 13.0,
    sprintCycleFreq: 16.2,
    runTorsoLean: 0.32,
    sprintTorsoLean: 0.5,
    runArmSweepBack: 0.55,
    runArmPump: 0.9,
    runShoulderSway: 0.08,
    runLegSwing: 1.15,
    runBounceAmp: 0.11,
    turnBankFactor: 0.52, // Dynamic leaning carves

    jumpTorsoTilt: -0.18,
    jumpArmRaise: 1.1,
    jumpKneeTuck: 1.05, // Acrobatic high knee tuck
    jumpTwist: 0.55,
    landSquashDepth: 0.19, // Light nimble absorb
    landTorsoForward: 0.3,

    crouchDrop: 0.34,
    crouchTorsoLean: 0.36,
    slideDrop: 0.55,
    slideTorsoLeanBack: -0.78,

    blendStiffness: 17.5,
    styleTag: 'Balanced & Fluid',
  },

  ghost: {
    walkSpeed: 4.7,
    runSpeed: 7.9,
    sprintSpeed: 11.4,
    crouchSpeed: 4.0,
    accel: 40,
    decel: 32,
    airControl: 0.58,
    turnSpeed: 15.8,
    jumpVelocity: 12.1,
    slideInitialSpeed: 14.2,
    slideDuration: 0.78,
    slideFriction: 8.6,
    dodgeSpeed: 15.8,
    dodgeDuration: 0.34,

    idleBreathFreq: 2.1,
    idleBreathAmp: 0.036,
    idleTorsoPitch: 0.1,
    idleArmFlare: 0.25,
    idleStanceShift: 0.06,
    idleLookAmp: 0.32,

    walkCycleFreq: 8.2,
    runCycleFreq: 12.6,
    sprintCycleFreq: 15.8,
    runTorsoLean: 0.34,
    sprintTorsoLean: 0.52,
    runArmSweepBack: 0.65,
    runArmPump: 0.85,
    runShoulderSway: 0.07,
    runLegSwing: 1.12,
    runBounceAmp: 0.085,
    turnBankFactor: 0.48,

    jumpTorsoTilt: 0.15,
    jumpArmRaise: 0.78,
    jumpKneeTuck: 0.96,
    jumpTwist: 0.42,
    landSquashDepth: 0.22,
    landTorsoForward: 0.36,

    crouchDrop: 0.36,
    crouchTorsoLean: 0.42,
    slideDrop: 0.58,
    slideTorsoLeanBack: -0.68,

    blendStiffness: 16.5,
    styleTag: 'Agile & Tactical',
  },
};

/**
 * Transparent documentation of Phase 2 animation readiness.
 * All listed states actively animate on the procedural hierarchical rigs today
 * and map 1:1 to expected Blender GLB clip names for future rigged assets.
 */
export const ANIMATION_IMPLEMENTATION_STATUS: Array<{
  state: string;
  source: 'procedural' | 'glb-ready';
  expectedClipName: string;
  notes: string;
}> = [
  { state: 'IDLE', source: 'procedural', expectedClipName: 'Idle', notes: 'Unique breathing, stance & look-around per hero' },
  { state: 'WALK', source: 'procedural', expectedClipName: 'Walk', notes: 'Distinct stride cadence & posture' },
  { state: 'RUN', source: 'procedural', expectedClipName: 'Run', notes: 'Swept stealth / boxer pump / heavy stomp / aero sprint' },
  { state: 'SPRINT', source: 'procedural', expectedClipName: 'Sprint', notes: 'Amplified lean, stride & wing/cape flare' },
  { state: 'JUMP', source: 'procedural', expectedClipName: 'Jump', notes: 'Unique launch & mid-air pose per hero' },
  { state: 'FALL', source: 'procedural', expectedClipName: 'Fall', notes: 'Airborne flail/tuck balance pose' },
  { state: 'LAND', source: 'procedural', expectedClipName: 'Land', notes: 'Velocity-scaled impact squash & recovery' },
  { state: 'CROUCH', source: 'procedural', expectedClipName: 'Crouch', notes: 'Dropped hips & braced knees' },
  { state: 'CROUCH_WALK', source: 'procedural', expectedClipName: 'CrouchWalk', notes: 'Stealth stalk locomotion' },
  { state: 'SLIDE', source: 'procedural', expectedClipName: 'Slide', notes: 'Sprint-only forward slide with friction' },
  { state: 'DODGE', source: 'procedural', expectedClipName: 'Dodge', notes: 'Quick lateral/forward evade dash & spin' },
  { state: 'AIM', source: 'procedural', expectedClipName: 'Aim_Placeholder', notes: 'Placeholder raised-arm stance (no weapon yet)' },
  { state: 'SHOOT', source: 'procedural', expectedClipName: 'Shoot_Placeholder', notes: 'Placeholder recoil pulse (no firing yet)' },
  { state: 'RELOAD', source: 'procedural', expectedClipName: 'Reload_Placeholder', notes: 'Placeholder chest-level hand cycle' },
  { state: 'HIT', source: 'procedural', expectedClipName: 'Hit_Placeholder', notes: 'Placeholder flinch reaction' },
  { state: 'KNOCKDOWN', source: 'procedural', expectedClipName: 'Knockdown_Placeholder', notes: 'Placeholder ground slump pose' },
  { state: 'VICTORY', source: 'procedural', expectedClipName: 'Victory', notes: 'Unique celebratory pose per hero' },
  { state: 'GREET', source: 'procedural', expectedClipName: 'Greet', notes: 'Friendly wave emote' },
  { state: 'DANCE', source: 'procedural', expectedClipName: 'Dance', notes: 'Cartoon groove emote' },
];
