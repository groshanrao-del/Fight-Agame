import type { BindableAction } from '../types';

/**
 * Centralized control bindings and human-readable key legend.
 * Default bindings can be overridden per-user inside `SettingsModal` (`keyBindings`).
 */
export const CONTROLS_MAP = {
  moveForward: ['KeyW', 'ArrowUp'],
  moveBackward: ['KeyS', 'ArrowDown'],
  moveLeft: ['KeyA', 'ArrowLeft'],
  moveRight: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  crouch: ['ControlLeft', 'ControlRight', 'KeyC'],
  dodge: ['KeyQ'],
  pause: ['Escape'],
  slotPrimary: ['Digit1'],
  slotSecondary: ['Digit2'],
  slotMelee: ['Digit3'],
  reload: ['KeyR'],
  cycleZoom: ['KeyZ'],
  dropWeapon: ['KeyG'],
  useHeal: ['KeyH'],
  interact: ['KeyF', 'KeyE'],
  inventory: ['Tab', 'KeyI'],
  testDamage: ['KeyK'],
  victoryPose: ['KeyV'],
  greetPose: ['KeyY'],
  dancePose: ['KeyT'],
} as const;

export const REBINDABLE_ACTIONS: Array<{ action: BindableAction; label: string; defaultCode: string }> = [
  { action: 'moveForward', label: 'Move Forward', defaultCode: 'KeyW' },
  { action: 'moveBackward', label: 'Move Backward', defaultCode: 'KeyS' },
  { action: 'moveLeft', label: 'Move Left', defaultCode: 'KeyA' },
  { action: 'moveRight', label: 'Move Right', defaultCode: 'KeyD' },
  { action: 'sprint', label: 'Sprint', defaultCode: 'ShiftLeft' },
  { action: 'jump', label: 'Jump', defaultCode: 'Space' },
  { action: 'crouch', label: 'Crouch / Slide', defaultCode: 'KeyC' },
  { action: 'dodge', label: 'Dodge', defaultCode: 'KeyQ' },
  { action: 'reload', label: 'Reload', defaultCode: 'KeyR' },
  { action: 'interact', label: 'Interact / Pickup', defaultCode: 'KeyE' },
  { action: 'useHeal', label: 'Use Healing', defaultCode: 'KeyH' },
  { action: 'dropWeapon', label: 'Drop Weapon', defaultCode: 'KeyG' },
  { action: 'inventory', label: 'Inventory', defaultCode: 'Tab' },
  { action: 'pause', label: 'Pause / Menu', defaultCode: 'Escape' },
];

export function formatKeyCode(code: string): string {
  return code
    .replace(/^Key/, '')
    .replace(/^Digit/, '')
    .replace(/^ShiftLeft$/, 'L-SHIFT')
    .replace(/^ControlLeft$/, 'L-CTRL')
    .replace(/^Arrow/, '');
}

export function resolveBindingList(
  action: keyof typeof CONTROLS_MAP,
  overrides?: Partial<Record<BindableAction, string>>
): readonly string[] {
  const custom = overrides?.[action as BindableAction];
  if (custom) return [custom];
  return CONTROLS_MAP[action];
}

export interface ControlLegendEntry {
  keys: string;
  action: string;
  category: 'movement' | 'combat' | 'camera' | 'emotes';
}

export const CONTROL_LEGEND: ControlLegendEntry[] = [
  { keys: 'W A S D', action: 'Move player', category: 'movement' },
  { keys: 'SHIFT', action: 'Sprint (forward)', category: 'movement' },
  { keys: 'SPACE', action: 'Jump', category: 'movement' },
  { keys: 'CTRL / C', action: 'Crouch (or Slide while sprinting)', category: 'movement' },
  { keys: 'Q', action: 'Dodge evade', category: 'movement' },
  { keys: 'LMB', action: 'Fire weapon / Melee slash', category: 'combat' },
  { keys: 'RMB', action: 'Aim (Iron / Red-Dot / Sniper Scope)', category: 'combat' },
  { keys: 'Z / WHEEL', action: 'Cycle sniper zoom (2× / 4× / 6× / 8×)', category: 'combat' },
  { keys: '1 / 2 / 3', action: 'Primary / Secondary / Melee', category: 'combat' },
  { keys: 'R', action: 'Reload weapon', category: 'combat' },
  { keys: 'G', action: 'Drop current weapon', category: 'combat' },
  { keys: 'H', action: 'Use healing item (Medkit/Bandage)', category: 'combat' },
  { keys: 'F / E', action: 'Pickup nearby weapon', category: 'combat' },
  { keys: 'TAB / I', action: 'Toggle Inventory', category: 'combat' },
  { keys: 'WHEEL', action: 'Zoom camera distance', category: 'camera' },
  { keys: 'ESC', action: 'Pause menu', category: 'movement' },
  { keys: 'V / Y / T', action: 'Victory / Greet / Dance', category: 'emotes' },
  { keys: 'K', action: 'Test self-damage (-25 DMG)', category: 'combat' },
];
