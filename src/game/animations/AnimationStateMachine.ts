import type { AnimationState, MovementMode } from '../types';

/**
 * Priority map prevents incompatible animations from overriding higher-priority
 * actions (e.g. walk cannot interrupt slide or dodge mid-frame).
 */
const STATE_PRIORITY: Record<AnimationState, number> = {
  IDLE: 1,
  WALK: 2,
  CROUCH: 2,
  CROUCH_WALK: 2,
  RUN: 3,
  SPRINT: 3,
  AIM: 4,
  GREET: 4,
  DANCE: 4,
  VICTORY: 4,
  RELOAD: 5,
  WEAPON_SWITCH: 5,
  SHOOT: 6,
  MELEE_ATTACK: 7,
  LAND: 6,
  FALL: 7,
  JUMP: 7,
  SLIDE: 8,
  DODGE: 8,
  HIT: 9,
  KNOCKDOWN: 10,
};

/** Optional default durations (seconds) for one-shot states. */
const ONE_SHOT_DURATIONS: Partial<Record<AnimationState, number>> = {
  SHOOT: 0.18,
  RELOAD: 1.25,
  WEAPON_SWITCH: 0.34,
  MELEE_ATTACK: 0.38,
  HIT: 0.42,
  KNOCKDOWN: 1.6,
  VICTORY: 2.4,
  GREET: 1.65,
  DANCE: 2.8,
};

export interface StateMachineContext {
  movementMode: MovementMode;
  grounded: boolean;
  isAiming: boolean;
  shootTriggered: boolean;
  emoteRequested: AnimationState | null;
  dt: number;
}

/**
 * Reusable Animation State Machine handling smooth blend weights, transition
 * priorities, ground-to-air continuity, and interruptible one-shot states.
 */
export class AnimationStateMachine {
  public currentState: AnimationState = 'IDLE';
  public previousState: AnimationState = 'IDLE';
  public stateTime = 0;
  public transitionProgress = 1;
  private oneShotRemaining = 0;

  public forceState(next: AnimationState): void {
    if (next === this.currentState) return;
    this.previousState = this.currentState;
    this.currentState = next;
    this.stateTime = 0;
    this.transitionProgress = 0;
    this.oneShotRemaining = ONE_SHOT_DURATIONS[next] ?? 0;
  }

  public triggerOneShot(next: AnimationState, durationOverride?: number): void {
    const incomingPriority = STATE_PRIORITY[next];
    const currentPriority = STATE_PRIORITY[this.currentState];
    const canInterrupt =
      incomingPriority >= currentPriority ||
      this.oneShotRemaining <= 0;

    if (!canInterrupt) return;

    this.previousState = this.currentState;
    this.currentState = next;
    this.stateTime = 0;
    this.transitionProgress = 0;
    this.oneShotRemaining = durationOverride ?? ONE_SHOT_DURATIONS[next] ?? 0.5;
  }

  private mapMovementToAnim(mode: MovementMode): AnimationState {
    switch (mode) {
      case 'WALK':
      case 'BACKWARD':
      case 'STRAFE':
        return 'WALK';
      case 'RUN':
        return 'RUN';
      case 'SPRINT':
        return 'SPRINT';
      case 'JUMP':
        return 'JUMP';
      case 'FALL':
        return 'FALL';
      case 'LAND':
        return 'LAND';
      case 'CROUCH':
        return 'CROUCH';
      case 'CROUCH_WALK':
        return 'CROUCH_WALK';
      case 'SLIDE':
        return 'SLIDE';
      case 'DODGE':
        return 'DODGE';
      case 'IDLE':
      default:
        return 'IDLE';
    }
  }

  public update(ctx: StateMachineContext): AnimationState {
    const { dt, movementMode, isAiming, shootTriggered, emoteRequested } = ctx;
    this.stateTime += dt;
    this.transitionProgress = Math.min(1, this.transitionProgress + dt * 7.0);

    if (this.oneShotRemaining > 0) {
      this.oneShotRemaining = Math.max(0, this.oneShotRemaining - dt);
    }

    // Check explicit emote / combat / reload triggers
    if (emoteRequested) {
      this.triggerOneShot(emoteRequested);
      return this.currentState;
    }

    if (shootTriggered) {
      this.triggerOneShot('SHOOT');
      return this.currentState;
    }

    // Determine target locomotion state
    let desired = this.mapMovementToAnim(movementMode);

    // Upper-body aim pose applies when grounded & calm
    if (
      isAiming &&
      ctx.grounded &&
      (desired === 'IDLE' || desired === 'WALK' || desired === 'CROUCH' || desired === 'CROUCH_WALK')
    ) {
      desired = 'AIM';
    }

    // Movement immediately interrupts casual emotes (VICTORY, GREET, DANCE)
    const isCasualEmote =
      this.currentState === 'VICTORY' ||
      this.currentState === 'GREET' ||
      this.currentState === 'DANCE';
    const isMoving =
      movementMode !== 'IDLE' && movementMode !== 'CROUCH';

    if (isCasualEmote && isMoving) {
      this.oneShotRemaining = 0;
      this.forceState(desired);
      return this.currentState;
    }

    // Hold active non-interruptible one-shots until timer expires
    if (this.oneShotRemaining > 0) {
      const curPrio = STATE_PRIORITY[this.currentState];
      const desPrio = STATE_PRIORITY[desired];
      if (desPrio > curPrio) {
        this.oneShotRemaining = 0;
        this.forceState(desired);
      }
      return this.currentState;
    }

    if (desired !== this.currentState) {
      this.forceState(desired);
    }

    return this.currentState;
  }

  public reset(): void {
    this.currentState = 'IDLE';
    this.previousState = 'IDLE';
    this.stateTime = 0;
    this.transitionProgress = 1;
    this.oneShotRemaining = 0;
  }
}
