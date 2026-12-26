import { create } from 'zustand';
import type {
  AnimationState,
  AppScreen,
  CharacterId,
  CombatHudSnapshot,
  ConsumableType,
  GameSettings,
  NotificationItem,
  PlayerHudSnapshot,
  QualityLevel,
  RegionId,
  WeaponSlotKey,
} from '../game/types';

const STORAGE_KEY = 'battle-royale-phase2-prefs';

const DEFAULT_SETTINGS: GameSettings = {
  quality: 'high',
  showShadows: true,
  showClouds: true,
  showColliders: false,
  showRegionLabels: true,
  autoRotatePreview: true,
  cameraDamping: true,
  mouseSensitivity: 1.0,
  cameraDistance: 6.2,
  cameraHeight: 2.35,
  invertY: false,
  soundEnabled: true,
  muted: false,
  musicEnabled: true,
  sfxEnabled: true,
  masterVolume: 0.75,
  musicVolume: 1.0,
  sfxVolume: 0.85,
  batterySaver: false,
  touchHandedness: 'right',
  joystickSensitivity: 1.0,
  touchCameraSensitivity: 1.0,
  touchJoystickScale: 1.0,
  touchButtonScale: 1.0,
  touchButtonOpacity: 0.78,
  keyBindings: {},
};

interface PersistedPrefs {
  playerName?: string;
  selectedCharacterId?: CharacterId;
  settings?: Partial<GameSettings>;
}

function loadPersistedPrefs(): PersistedPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedPrefs;
  } catch {
    return {};
  }
}

function savePersistedPrefs(data: PersistedPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

const persisted = typeof window !== 'undefined' ? loadPersistedPrefs() : {};

export interface EmoteTrigger {
  state: AnimationState;
  nonce: number;
}

export type CombatCommandInput =
  | { type: 'switchSlot'; slot: WeaponSlotKey }
  | { type: 'dropWeapon' }
  | { type: 'useConsumable'; item: ConsumableType }
  | { type: 'testDamage'; amount: number }
  | { type: 'respawnPlayer' };

export type CombatCommand = CombatCommandInput & { nonce: number };

interface GameState {
  screen: AppScreen;
  selectedCharacterId: CharacterId;
  previewCharacterId: CharacterId;
  previewPose: AnimationState;
  activeRegionId: RegionId | null;
  spawnRegionId: RegionId;
  respawnNonce: number;
  cameraResetNonce: number;
  settingsOpen: boolean;
  inventoryOpen: boolean;
  paused: boolean;
  playerName: string;
  settings: GameSettings;
  hudSnapshot: PlayerHudSnapshot;
  combatSnapshot: CombatHudSnapshot;
  notifications: NotificationItem[];
  emoteTrigger: EmoteTrigger | null;
  combatCommand: CombatCommand | null;

  setScreen: (screen: AppScreen) => void;
  setPreviewCharacterId: (id: CharacterId) => void;
  setPreviewPose: (pose: AnimationState) => void;
  confirmSelectedCharacter: (id?: CharacterId) => void;
  focusRegion: (id: RegionId | null) => void;
  respawnAtRegion: (id: RegionId) => void;
  requestCameraReset: () => void;
  setSettingsOpen: (open: boolean) => void;
  setInventoryOpen: (open: boolean) => void;
  setPaused: (paused: boolean) => void;
  setPlayerName: (name: string) => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
  setQuality: (quality: QualityLevel) => void;
  setHudSnapshot: (snapshot: PlayerHudSnapshot) => void;
  setCombatSnapshot: (snapshot: CombatHudSnapshot) => void;
  pushNotification: (text: string, tone?: NotificationItem['tone']) => void;
  triggerEmote: (state: AnimationState) => void;
  dispatchCombatCommand: (cmd: CombatCommandInput) => void;
}

const DEFAULT_HUD: PlayerHudSnapshot = {
  movementMode: 'IDLE',
  animationState: 'IDLE',
  speed: 0,
  grounded: true,
  isAiming: false,
  pointerLocked: false,
  currentRegionName: 'GREEN VALLEY',
  currentRegionAccent: '#69d457',
  headingDeg: 0,
};

const DEFAULT_COMBAT_HUD: CombatHudSnapshot = {
  health: 100,
  maxHealth: 100,
  armor: 50,
  maxArmor: 100,
  lifeState: 'ALIVE',
  activeSlot: 'primary',
  slots: {
    primary: { weaponId: 'assault-rifle', name: 'APEX-R1 RIFLE', magAmmo: 30, magSize: 30, ammoType: 'medium', reserveAmmo: 90, isMelee: false },
    secondary: { weaponId: 'pistol', name: 'VEX-9 PISTOL', magAmmo: 15, magSize: 15, ammoType: 'light', reserveAmmo: 45, isMelee: false },
    melee: { weaponId: 'melee', name: 'ION BLADE', magAmmo: 0, magSize: 0, ammoType: 'none', reserveAmmo: 0, isMelee: true },
  },
  ammoReserves: { light: 45, medium: 90, heavy: 15 },
  consumables: { medkit: 1, bandage: 3, armorPlate: 1 },
  isReloading: false,
  reloadProgress: 0,
  isSwitching: false,
  isHealing: false,
  healingType: null,
  healingProgress: 0,
  hitMarkerActive: false,
  hitMarkerCritical: false,
  hitMarkerKill: false,
  damageFlash: 0,
  nearbyPickupLabel: null,
  aimFovOverride: null,
  targetsDestroyed: 0,
};

let nextNotifId = 1;
let nextCmdNonce = 1;

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'home',
  selectedCharacterId: persisted.selectedCharacterId ?? 'shadow',
  previewCharacterId: persisted.selectedCharacterId ?? 'shadow',
  previewPose: 'IDLE',
  activeRegionId: null,
  spawnRegionId: 'green-valley',
  respawnNonce: 0,
  cameraResetNonce: 0,
  settingsOpen: false,
  inventoryOpen: false,
  paused: false,
  playerName: persisted.playerName ?? 'PLAYER 01',
  settings: {
    ...DEFAULT_SETTINGS,
    ...(persisted.settings ?? {}),
  },
  hudSnapshot: DEFAULT_HUD,
  combatSnapshot: DEFAULT_COMBAT_HUD,
  notifications: [],
  emoteTrigger: null,
  combatCommand: null,

  setScreen: (screen) =>
    set((state) => ({
      screen,
      settingsOpen: false,
      inventoryOpen: false,
      paused: false,
      previewCharacterId:
        screen === 'characters' ? state.selectedCharacterId : state.previewCharacterId,
      activeRegionId: screen === 'environment' ? state.activeRegionId : null,
      emoteTrigger: null,
    })),

  setPreviewCharacterId: (id) => set({ previewCharacterId: id }),

  setPreviewPose: (pose) => set({ previewPose: pose }),

  confirmSelectedCharacter: (id) =>
    set((state) => {
      const nextId = id ?? state.previewCharacterId;
      savePersistedPrefs({
        playerName: state.playerName,
        selectedCharacterId: nextId,
        settings: state.settings,
      });
      return {
        selectedCharacterId: nextId,
        previewCharacterId: nextId,
      };
    }),

  focusRegion: (id) => set({ activeRegionId: id }),

  respawnAtRegion: (id) =>
    set((state) => ({
      spawnRegionId: id,
      respawnNonce: state.respawnNonce + 1,
      paused: false,
    })),

  requestCameraReset: () =>
    set((state) => ({
      activeRegionId: null,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),

  setSettingsOpen: (open) => set({ settingsOpen: open }),

  setInventoryOpen: (open) => set({ inventoryOpen: open }),

  setPaused: (paused) =>
    set((state) => ({
      paused,
      inventoryOpen: paused ? false : state.inventoryOpen,
      settingsOpen: paused ? state.settingsOpen : false,
    })),

  setPlayerName: (name) => {
    const clean = name.slice(0, 18) || 'PLAYER 01';
    const state = get();
    savePersistedPrefs({
      playerName: clean,
      selectedCharacterId: state.selectedCharacterId,
      settings: state.settings,
    });
    set({ playerName: clean });
  },

  updateSettings: (partial) =>
    set((state) => {
      const nextSettings = { ...state.settings, ...partial };
      savePersistedPrefs({
        playerName: state.playerName,
        selectedCharacterId: state.selectedCharacterId,
        settings: nextSettings,
      });
      return { settings: nextSettings };
    }),

  setQuality: (quality) =>
    set((state) => {
      const nextSettings: GameSettings = {
        ...state.settings,
        quality,
        showShadows: quality !== 'low',
        showClouds: quality !== 'low',
        batterySaver: quality === 'low' ? state.settings.batterySaver : false,
      };
      savePersistedPrefs({
        playerName: state.playerName,
        selectedCharacterId: state.selectedCharacterId,
        settings: nextSettings,
      });
      return { settings: nextSettings };
    }),

  setHudSnapshot: (snapshot) => set({ hudSnapshot: snapshot }),

  setCombatSnapshot: (snapshot) => set({ combatSnapshot: snapshot }),

  pushNotification: (text, tone = 'info') => {
    const id = nextNotifId++;
    set((state) => ({
      notifications: [...state.notifications.slice(-3), { id, text, tone }],
    }));
    window.setTimeout(() => {
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      }));
    }, 2600);
  },

  triggerEmote: (emoteState) =>
    set((state) => ({
      emoteTrigger: {
        state: emoteState,
        nonce: (state.emoteTrigger?.nonce ?? 0) + 1,
      },
    })),

  dispatchCombatCommand: (cmd) =>
    set({
      combatCommand: { ...cmd, nonce: nextCmdNonce++ } as CombatCommand,
    }),
}));
