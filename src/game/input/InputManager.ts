import type { AnimationState, BindableAction, WeaponSlotKey } from '../types';
import { CONTROLS_MAP, resolveBindingList } from './ControlsConfig';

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
  zoomCyclePressed: boolean;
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
 * Shared direct multitouch input state written by `MobileControls.tsx`.
 * Merges natively into `InputManager.consumeSnapshot()` so mobile, tablet,
 * laptop, and desktop players drive the EXACT same player controller & server protocol.
 */
export const virtualTouchInput = {
  moveX: 0,
  moveZ: 0,
  sprint: false,
  crouch: false,
  aimHeld: false,
  fireDown: false,
  firePressedQueued: false,
  jumpQueued: false,
  reloadQueued: false,
  interactQueued: false,
  healQueued: false,
  dodgeQueued: false,
  slotRequest: null as WeaponSlotKey | null,
  cameraDeltaX: 0,
  cameraDeltaY: 0,
  reset(): void {
    this.moveX = 0;
    this.moveZ = 0;
    this.sprint = false;
    this.crouch = false;
    this.aimHeld = false;
    this.fireDown = false;
    this.firePressedQueued = false;
    this.jumpQueued = false;
    this.reloadQueued = false;
    this.interactQueued = false;
    this.healQueued = false;
    this.dodgeQueued = false;
    this.slotRequest = null;
    this.cameraDeltaX = 0;
    this.cameraDeltaY = 0;
  },
};

let runtimeKeyBindingGetter: (() => Partial<Record<BindableAction, string>>) | null = null;

export function registerKeyBindingProvider(
  getter: () => Partial<Record<BindableAction, string>>
): void {
  runtimeKeyBindingGetter = getter;
}

/**
 * Lightweight cross-platform input manager combining:
 * - Desktop keyboard & mouse (Pointer Lock + drag fallback + customizable key bindings)
 * - Direct multitouch virtual joystick, camera swipe, and action buttons
 */
export class InputManager {
  private keys = new Set<string>();
  private jumpQueued = false;
  private dodgeQueued = false;
  private fireDown = false;
  private firePressedQueued = false;
  private reloadQueued = false;
  private zoomCycleQueued = false;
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

  private getBindings() {
    return runtimeKeyBindingGetter ? runtimeKeyBindingGetter() : undefined;
  }

  private matches(code: string, action: keyof typeof CONTROLS_MAP): boolean {
    return resolveBindingList(action, this.getBindings()).includes(code);
  }

  private isAnyHeld(action: keyof typeof CONTROLS_MAP): boolean {
    const list = resolveBindingList(action, this.getBindings());
    for (let i = 0; i < list.length; i++) {
      if (this.keys.has(list[i])) return true;
    }
    return false;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.disposed) return;

    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (this.matches(e.code, 'pause')) {
      if (!e.repeat) this.onPauseToggle?.();
      return;
    }

    if (this.matches(e.code, 'inventory')) {
      e.preventDefault();
      if (!e.repeat) this.onInventoryToggle?.();
      return;
    }

    if (
      this.matches(e.code, 'jump') ||
      this.matches(e.code, 'crouch') ||
      this.matches(e.code, 'moveForward') ||
      this.matches(e.code, 'moveBackward')
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (this.matches(e.code, 'jump')) this.jumpQueued = true;
      if (this.matches(e.code, 'dodge')) this.dodgeQueued = true;
      if (this.matches(e.code, 'slotPrimary')) this.slotQueued = 'primary';
      if (this.matches(e.code, 'slotSecondary')) this.slotQueued = 'secondary';
      if (this.matches(e.code, 'slotMelee')) this.slotQueued = 'melee';
      if (this.matches(e.code, 'reload')) this.reloadQueued = true;
      if (this.matches(e.code, 'cycleZoom')) this.zoomCycleQueued = true;
      if (this.matches(e.code, 'dropWeapon')) this.dropQueued = true;
      if (this.matches(e.code, 'useHeal')) this.healQueued = true;
      if (this.matches(e.code, 'interact')) this.interactQueued = true;
      if (this.matches(e.code, 'testDamage')) this.testDamageQueued = true;
      if (this.matches(e.code, 'victoryPose')) this.pendingEmote = 'VICTORY';
      if (this.matches(e.code, 'greetPose')) this.pendingEmote = 'GREET';
      if (this.matches(e.code, 'dancePose')) this.pendingEmote = 'DANCE';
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

  public consumeSnapshot(): InputSnapshot {
    const kbMoveX = (this.isAnyHeld('moveRight') ? 1 : 0) - (this.isAnyHeld('moveLeft') ? 1 : 0);
    const kbMoveZ = (this.isAnyHeld('moveForward') ? 1 : 0) - (this.isAnyHeld('moveBackward') ? 1 : 0);

    // Combine keyboard & virtual analog joystick cleanly (clamped to unit radius)
    let moveX = kbMoveX + virtualTouchInput.moveX;
    let moveZ = kbMoveZ + virtualTouchInput.moveZ;
    const mag = Math.hypot(moveX, moveZ);
    if (mag > 1) {
      moveX /= mag;
      moveZ /= mag;
    }

    const snap: InputSnapshot = {
      moveX,
      moveZ,
      sprint: this.isAnyHeld('sprint') || virtualTouchInput.sprint,
      crouch: this.isAnyHeld('crouch') || virtualTouchInput.crouch,
      jumpPressed: this.jumpQueued || virtualTouchInput.jumpQueued,
      jumpHeld: this.isAnyHeld('jump'),
      dodgePressed: this.dodgeQueued || virtualTouchInput.dodgeQueued,
      aimHeld: this.aimHeld || virtualTouchInput.aimHeld,
      fireDown: this.fireDown || virtualTouchInput.fireDown,
      firePressed: this.firePressedQueued || virtualTouchInput.firePressedQueued,
      reloadPressed: this.reloadQueued || virtualTouchInput.reloadQueued,
      zoomCyclePressed: this.zoomCycleQueued,
      dropPressed: this.dropQueued,
      healPressed: this.healQueued || virtualTouchInput.healQueued,
      interactPressed: this.interactQueued || virtualTouchInput.interactQueued,
      testDamagePressed: this.testDamageQueued,
      slotRequest: this.slotQueued ?? virtualTouchInput.slotRequest,
      pointerDeltaX: this.deltaX + virtualTouchInput.cameraDeltaX,
      pointerDeltaY: this.deltaY + virtualTouchInput.cameraDeltaY,
      wheelDelta: this.wheelDelta,
      pointerLocked: this.pointerLocked,
      pendingEmote: this.pendingEmote,
    };

    // Consume one-shot queues
    this.jumpQueued = false;
    this.dodgeQueued = false;
    this.firePressedQueued = false;
    this.reloadQueued = false;
    this.zoomCycleQueued = false;
    this.dropQueued = false;
    this.healQueued = false;
    this.interactQueued = false;
    this.testDamageQueued = false;
    this.slotQueued = null;
    this.pendingEmote = null;
    this.deltaX = 0;
    this.deltaY = 0;
    this.wheelDelta = 0;

    virtualTouchInput.jumpQueued = false;
    virtualTouchInput.dodgeQueued = false;
    virtualTouchInput.firePressedQueued = false;
    virtualTouchInput.reloadQueued = false;
    virtualTouchInput.interactQueued = false;
    virtualTouchInput.healQueued = false;
    virtualTouchInput.slotRequest = null;
    virtualTouchInput.cameraDeltaX = 0;
    virtualTouchInput.cameraDeltaY = 0;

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
    this.zoomCycleQueued = false;
    this.dropQueued = false;
    this.healQueued = false;
    this.interactQueued = false;
    this.testDamageQueued = false;
    this.slotQueued = null;
    this.pendingEmote = null;
    this.deltaX = 0;
    this.deltaY = 0;
    this.wheelDelta = 0;
    virtualTouchInput.reset();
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
    virtualTouchInput.reset();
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
