/**
 * Centralized control bindings and human-readable key legend for Phases 2 & 3.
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
  // Phase 3 Combat & Inventory Controls
  slotPrimary: ['Digit1'],
  slotSecondary: ['Digit2'],
  slotMelee: ['Digit3'],
  reload: ['KeyR'],
  dropWeapon: ['KeyG'],
  useHeal: ['KeyH'],
  interact: ['KeyF', 'KeyE'],
  inventory: ['Tab', 'KeyI'],
  testDamage: ['KeyK'],
  // Emotes (non-conflicting keys)
  victoryPose: ['KeyV'],
  greetPose: ['KeyY'],
  dancePose: ['KeyT'],
} as const;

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
  { keys: 'RMB', action: 'Aim (ADS / Sniper Zoom)', category: 'combat' },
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
