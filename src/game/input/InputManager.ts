import type { AnimationState, WeaponSlotKey } from '../types';
import { CONTROLS_MAP } from './ControlsConfig';

export interface InputSnapshot {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  crouch: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  dodgePressed: boolean;
  aimHeld: boolean;
  fireDown: boolean;
  firePressed: boolean;
  reloadPressed: boolean;
  dropPressed: boolean;
  healPressed: boolean;
  interactPressed: boolean;
  testDamagePressed: boolean;
  slotRequest: WeaponSlotKey | null;
  pointerDeltaX: number;
  pointerDeltaY: number;
  wheelDelta: number;
  pointerLocked: boolean;
  pendingEmote: AnimationState | null;
}

/**
 * Lightweight event-driven input manager supporting Pointer Lock AND
 * drag-rotation fallback, plus all Phase 2 movement and Phase 3 combat bindings.
 */
export class InputManager {
  private keys = new Set<string>();
  private jumpQueued = false;
  private dodgeQueued = false;
  private fireDown = false;
  private firePressedQueued = false;
  private reloadQueued = false;
  private dropQueued = false;
  private healQueued = false;
  private interactQueued = false;
  private testDamageQueued = false;
  private slotQueued: WeaponSlotKey | null = null;
  private pendingEmote: AnimationState | null = null;
  private aimHeld = false;
  private isDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private deltaX = 0;
  private deltaY = 0;
  private wheelDelta = 0;
  private pointerLocked = false;
  private targetEl: HTMLElement | null = null;
  private onPauseToggle?: () => void;
  private onInventoryToggle?: () => void;
  private onPointerLockChange?: (locked: boolean) => void;
  private disposed = false;

  constructor(
    targetEl: HTMLElement | null,
    callbacks?: {
      onPauseToggle?: () => void;
      onInventoryToggle?: () => void;
      onPointerLockChange?: (locked: boolean) => void;
    }
  ) {
    this.targetEl = targetEl;
    this.onPauseToggle = callbacks?.onPauseToggle;
    this.onInventoryToggle = callbacks?.onInventoryToggle;
    this.onPointerLockChange = callbacks?.onPointerLockChange;
    this.attach();
  }

  private matches(code: string, list: readonly string[]): boolean {
    return list.includes(code);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.disposed) return;

    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (this.matches(e.code, CONTROLS_MAP.pause)) {
      if (!e.repeat) this.onPauseToggle?.();
      return;
    }

    if (this.matches(e.code, CONTROLS_MAP.inventory)) {
      e.preventDefault();
      if (!e.repeat) this.onInventoryToggle?.();
      return;
    }

    if (
      this.matches(e.code, CONTROLS_MAP.jump) ||
      this.matches(e.code, CONTROLS_MAP.crouch) ||
      this.matches(e.code, CONTROLS_MAP.moveForward) ||
      this.matches(e.code, CONTROLS_MAP.moveBackward)
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (this.matches(e.code, CONTROLS_MAP.jump)) this.jumpQueued = true;
      if (this.matches(e.code, CONTROLS_MAP.dodge)) this.dodgeQueued = true;
      if (this.matches(e.code, CONTROLS_MAP.slotPrimary)) this.slotQueued = 'primary';
      if (this.matches(e.code, CONTROLS_MAP.slotSecondary)) this.slotQueued = 'secondary';
      if (this.matches(e.code, CONTROLS_MAP.slotMelee)) this.slotQueued = 'melee';
      if (this.matches(e.code, CONTROLS_MAP.reload)) this.reloadQueued = true;
      if (this.matches(e.code, CONTROLS_MAP.dropWeapon)) this.dropQueued = true;
      if (this.matches(e.code, CONTROLS_MAP.useHeal)) this.healQueued = true;
      if (this.matches(e.code, CONTROLS_MAP.interact)) this.interactQueued = true;
      if (this.matches(e.code, CONTROLS_MAP.testDamage)) this.testDamageQueued = true;
      if (this.matches(e.code, CONTROLS_MAP.victoryPose)) this.pendingEmote = 'VICTORY';
      if (this.matches(e.code, CONTROLS_MAP.greetPose)) this.pendingEmote = 'GREET';
      if (this.matches(e.code, CONTROLS_MAP.dancePose)) this.pendingEmote = 'DANCE';
    }

    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.disposed) return;
    if (this.pointerLocked) {
      this.deltaX += e.movementX;
      this.deltaY += e.movementY;
    } else if (this.isDragging) {
      this.deltaX += e.clientX - this.lastMouseX;
      this.deltaY += e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.disposed) return;
    if (e.button === 2) {
      this.aimHeld = true;
      return;
    }
    if (e.button === 0) {
      this.isDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.fireDown = true;
      this.firePressedQueued = true;
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 2) {
      this.aimHeld = false;
    }
    if (e.button === 0) {
      this.isDragging = false;
      this.fireDown = false;
    }
  };

  private handleDoubleClick = (): void => {
    this.requestPointerLock();
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.disposed) return;
    e.preventDefault();
    this.wheelDelta += e.deltaY;
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handlePointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.targetEl && this.targetEl !== null;
    this.pointerLocked = locked;
    this.onPointerLockChange?.(locked);
  };

  private handleBlur = (): void => {
    this.clearTransient();
  };

  public requestPointerLock(): void {
    if (!this.targetEl || this.pointerLocked) return;
    try {
      this.targetEl.requestPointerLock?.();
    } catch {
      // Fallback drag look remains active
    }
  }

  public releasePointerLock(): void {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
  }

  private isAnyHeld(list: readonly string[]): boolean {
    for (let i = 0; i < list.length; i++) {
      if (this.keys.has(list[i])) return true;
    }
    return false;
  }

  public consumeSnapshot(): InputSnapshot {
    const forward = this.isAnyHeld(CONTROLS_MAP.moveForward) ? 1 : 0;
    const backward = this.isAnyHeld(CONTROLS_MAP.moveBackward) ? 1 : 0;
    const left = this.isAnyHeld(CONTROLS_MAP.moveLeft) ? 1 : 0;
    const right = this.isAnyHeld(CONTROLS_MAP.moveRight) ? 1 : 0;

    const snap: InputSnapshot = {
      moveX: right - left,
      moveZ: forward - backward,
      sprint: this.isAnyHeld(CONTROLS_MAP.sprint),
      crouch: this.isAnyHeld(CONTROLS_MAP.crouch),
      jumpPressed: this.jumpQueued,
      jumpHeld: this.isAnyHeld(CONTROLS_MAP.jump),
      dodgePressed: this.dodgeQueued,
      aimHeld: this.aimHeld,
      fireDown: this.fireDown,
      firePressed: this.firePressedQueued,
      reloadPressed: this.reloadQueued,
      dropPressed: this.dropQueued,
      healPressed: this.healQueued,
      interactPressed: this.interactQueued,
      testDamagePressed: this.testDamageQueued,
      slotRequest: this.slotQueued,
      pointerDeltaX: this.deltaX,
      pointerDeltaY: this.deltaY,
      wheelDelta: this.wheelDelta,
      pointerLocked: this.pointerLocked,
      pendingEmote: this.pendingEmote,
    };

    this.jumpQueued = false;
    this.dodgeQueued = false;
    this.firePressedQueued = false;
    this.reloadQueued = false;
    this.dropQueued = false;
    this.healQueued = false;
    this.interactQueued = false;
    this.testDamageQueued = false;
    this.slotQueued = null;
    this.pendingEmote = null;
    this.deltaX = 0;
    this.deltaY = 0;
    this.wheelDelta = 0;

    return snap;
  }

  public clearTransient(): void {
    this.keys.clear();
    this.aimHeld = false;
    this.isDragging = false;
    this.fireDown = false;
    this.firePressedQueued = false;
    this.jumpQueued = false;
    this.dodgeQueued = false;
    this.reloadQueued = false;
    this.dropQueued = false;
    this.healQueued = false;
    this.interactQueued = false;
    this.testDamageQueued = false;
    this.slotQueued = null;
    this.pendingEmote = null;
    this.deltaX = 0;
    this.deltaY = 0;
    this.wheelDelta = 0;
  }

  private attach(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    if (this.targetEl) {
      this.targetEl.addEventListener('mousedown', this.handleMouseDown);
      this.targetEl.addEventListener('dblclick', this.handleDoubleClick);
      this.targetEl.addEventListener('wheel', this.handleWheel, { passive: false });
      this.targetEl.addEventListener('contextmenu', this.handleContextMenu);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.releasePointerLock();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);

    if (this.targetEl) {
      this.targetEl.removeEventListener('mousedown', this.handleMouseDown);
      this.targetEl.removeEventListener('dblclick', this.handleDoubleClick);
      this.targetEl.removeEventListener('wheel', this.handleWheel);
      this.targetEl.removeEventListener('contextmenu', this.handleContextMenu);
    }
  }
}
