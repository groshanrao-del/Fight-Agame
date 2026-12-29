import { create } from 'zustand';
import type {
  AnimationState,
  AppScreen,
  CharacterId,
  CombatHudSnapshot,
  ConsumableType,
  DamageArcItem,
  DamageIndicatorItem,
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
  adsSensitivity: 0.75,
  mobileAdsMode: 'hold',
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
  damageIndicators: DamageIndicatorItem[];
  damageArcs: DamageArcItem[];
  damagePulseSeq: number;
  sniperZoomIndex: number;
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
  pushDamageIndicator: (
    amount: number,
    opts?: { armored?: boolean; critical?: boolean; sourceAngleDeg?: number | null }
  ) => void;
  clearDamageFeedback: () => void;
  cycleSniperZoom: (delta?: 1 | -1) => void;
  setSniperZoomIndex: (index: number) => void;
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
let nextDmgId = 1;
let nextCmdNonce = 1;
let dmgCleanupTimer: number | null = null;
const MAX_DAMAGE_NUMBERS = 3;
const MAX_DAMAGE_ARCS = 4;
const DMG_NUMBER_TTL_MS = 850;
const DMG_COALESCE_WINDOW_MS = 280;
const DMG_ARC_TTL_MS = 620;

function scheduleDamageCleanup(set: (fn: (s: GameState) => Partial<GameState>) => void) {
  if (dmgCleanupTimer !== null) return;
  dmgCleanupTimer = window.setTimeout(() => {
    dmgCleanupTimer = null;
    const now = Date.now();
    let hasRemaining = false;
    set((state) => {
      const nextNums = state.damageIndicators.filter((item) => item.expiresAt > now);
      const nextArcs = state.damageArcs.filter((arc) => arc.expiresAt > now);
      hasRemaining = nextNums.length > 0 || nextArcs.length > 0;
      if (
        nextNums.length === state.damageIndicators.length &&
        nextArcs.length === state.damageArcs.length
      ) {
        return {};
      }
      return { damageIndicators: nextNums, damageArcs: nextArcs };
    });
    if (hasRemaining) {
      scheduleDamageCleanup(set);
    }
  }, 180);
}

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
  damageIndicators: [],
  damageArcs: [],
  damagePulseSeq: 0,
  sniperZoomIndex: 0,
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
      damageIndicators: [],
      damageArcs: [],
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
      notifications: [...state.notifications.slice(-2), { id, text, tone }],
    }));
    window.setTimeout(() => {
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      }));
    }, 2400);
  },

  pushDamageIndicator: (rawAmount, opts) => {
    const amount = Math.max(1, Math.round(rawAmount));
    const now = Date.now();
    const armored = Boolean(opts?.armored);
    const critical = Boolean(opts?.critical || amount >= 22);
    const angle = typeof opts?.sourceAngleDeg === 'number' && Number.isFinite(opts.sourceAngleDeg)
      ? opts.sourceAngleDeg
      : null;
    // Choose outer screen side based on attacker direction (alternates cleanly if unknown)
    const side: 'left' | 'right' =
      angle !== null ? (angle < 0 ? 'left' : 'right') : nextDmgId % 2 === 0 ? 'right' : 'left';

    set((state) => {
      const liveNums = state.damageIndicators.filter((item) => item.expiresAt > now);
      let nextNums: DamageIndicatorItem[];

      // Coalesce rapid consecutive hits on the same side/type within 280ms so continuous gunfire stays readable
      const mergeIdx = liveNums.findIndex(
        (item) =>
          item.side === side &&
          item.armored === armored &&
          now - item.createdAt <= DMG_COALESCE_WINDOW_MS
      );

      if (mergeIdx >= 0) {
        nextNums = liveNums.map((item, idx) =>
          idx === mergeIdx
            ? {
                ...item,
                amount: item.amount + amount,
                hits: item.hits + 1,
                critical: item.critical || critical,
                expiresAt: now + DMG_NUMBER_TTL_MS,
              }
            : item
        );
      } else {
        const entry: DamageIndicatorItem = {
          id: nextDmgId++,
          amount,
          hits: 1,
          armored,
          critical,
          side,
          createdAt: now,
          expiresAt: now + DMG_NUMBER_TTL_MS,
        };
        nextNums = [...liveNums.slice(-(MAX_DAMAGE_NUMBERS - 1)), entry];
      }

      // Quantize directional arc into 8 sectors (45 deg buckets) so multi-enemy hits stay crisp & capped
      let nextArcs = state.damageArcs.filter((arc) => arc.expiresAt > now);
      if (angle !== null) {
        const normalized = ((angle % 360) + 360) % 360; // 0..360
        const bucket = Math.round(normalized / 45) % 8;
        const bucketAngle = bucket === 0 ? 0 : bucket > 4 ? bucket * 45 - 360 : bucket * 45;
        const intensity = Math.min(1, 0.45 + amount / 32);
        const existingIdx = nextArcs.findIndex((a) => a.bucket === bucket);
        const arcEntry: DamageArcItem = {
          bucket,
          angleDeg: bucketAngle,
          intensity,
          expiresAt: now + DMG_ARC_TTL_MS,
        };
        if (existingIdx >= 0) {
          nextArcs = nextArcs.map((a, i) =>
            i === existingIdx ? { ...arcEntry, intensity: Math.max(a.intensity, intensity) } : a
          );
        } else {
          nextArcs = [...nextArcs.slice(-(MAX_DAMAGE_ARCS - 1)), arcEntry];
        }
      }

      return {
        damageIndicators: nextNums,
        damageArcs: nextArcs,
        damagePulseSeq: state.damagePulseSeq + 1,
      };
    });

    scheduleDamageCleanup(set);
  },

  clearDamageFeedback: () => {
    if (dmgCleanupTimer !== null) {
      window.clearTimeout(dmgCleanupTimer);
      dmgCleanupTimer = null;
    }
    set({ damageIndicators: [], damageArcs: [] });
  },

  cycleSniperZoom: (delta = 1) =>
    set((state) => ({
      sniperZoomIndex: (state.sniperZoomIndex + delta + 4) % 4,
    })),

  setSniperZoomIndex: (index) =>
    set({
      sniperZoomIndex: Math.max(0, Math.min(3, index)),
    }),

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
