import { create } from 'zustand';
import type { MapId } from '../game/maps/mapConfig';
import type {
  KillFeedEntry,
  MatchPhase,
  SyncedAirdrop,
  SyncedPlayerData,
  SyncedSafeZone,
  SyncedSupplyItem,
  SyncedVehicle,
} from './NetworkTypes';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error';

const DEFAULT_SAFE_ZONE: SyncedSafeZone = {
  centerX: 0,
  centerZ: 0,
  radius: 70,
  nextCenterX: 0,
  nextCenterZ: 0,
  nextRadius: 44,
  stage: 1,
  shrinking: false,
  phaseTimer: 18,
  damagePerSecond: 3,
};

interface MultiplayerState {
  status: ConnectionStatus;
  errorMessage: string | null;
  roomId: string | null;
  roomCode: string;
  mapId: MapId;
  mapName: string;
  isPrivate: boolean;
  mySessionId: string | null;
  hostSessionId: string;
  phase: MatchPhase;
  phaseTimer: number;
  matchElapsed: number;
  aliveCount: number;
  totalMatchPlayers: number;
  minPlayers: number;
  maxPlayers: number;
  winnerSessionId: string;
  winnerName: string;
  winnerCharacterId: string;
  endReason: string;
  pingMs: number;
  safeZone: SyncedSafeZone;
  airdrop: SyncedAirdrop | null;
  vehicles: SyncedVehicle[];
  players: SyncedPlayerData[];
  supplies: SyncedSupplyItem[];
  killFeed: KillFeedEntry[];
  mpHitMarker: { active: boolean; critical: boolean; kill: boolean };
  mpToast: string | null;

  setConnection: (status: ConnectionStatus, errorMessage?: string | null) => void;
  setRoomMeta: (roomId: string | null, mySessionId: string | null) => void;
  setPingMs: (pingMs: number) => void;
  applyStateSnapshot: (payload: {
    roomCode: string;
    mapId: MapId;
    mapName: string;
    isPrivate: boolean;
    hostSessionId: string;
    phase: MatchPhase;
    phaseTimer: number;
    matchElapsed: number;
    aliveCount: number;
    totalMatchPlayers: number;
    minPlayers: number;
    maxPlayers: number;
    winnerSessionId: string;
    winnerName: string;
    winnerCharacterId: string;
    endReason: string;
    safeZone: SyncedSafeZone;
    airdrop?: SyncedAirdrop | null;
    vehicles?: SyncedVehicle[];
    players: SyncedPlayerData[];
    supplies: SyncedSupplyItem[];
  }) => void;
  pushKillFeed: (text: string, isZone?: boolean) => void;
  showMpToast: (text: string) => void;
  flashHitMarker: (critical: boolean, kill: boolean) => void;
  reset: () => void;
}

let killSeq = 1;
let toastTimeout: number | undefined;
let hitTimeout: number | undefined;

export const useMultiplayerStore = create<MultiplayerState>((set) => ({
  status: 'disconnected',
  errorMessage: null,
  roomId: null,
  roomCode: '',
  mapId: 'green-valley',
  mapName: 'GREEN VALLEY',
  isPrivate: false,
  mySessionId: null,
  hostSessionId: '',
  phase: 'waiting',
  phaseTimer: 0,
  matchElapsed: 0,
  aliveCount: 0,
  totalMatchPlayers: 0,
  minPlayers: 2,
  maxPlayers: 5,
  winnerSessionId: '',
  winnerName: '',
  winnerCharacterId: '',
  endReason: '',
  pingMs: 0,
  safeZone: DEFAULT_SAFE_ZONE,
  airdrop: null,
  vehicles: [],
  players: [],
  supplies: [],
  killFeed: [],
  mpHitMarker: { active: false, critical: false, kill: false },
  mpToast: null,

  setConnection: (status, errorMessage = null) => set({ status, errorMessage }),

  setRoomMeta: (roomId, mySessionId) => set({ roomId, mySessionId }),

  setPingMs: (pingMs) => set({ pingMs }),

  applyStateSnapshot: (payload) => set(payload),

  pushKillFeed: (text, isZone = false) => {
    const id = killSeq++;
    set((s) => ({
      killFeed: [...s.killFeed.slice(-4), { id, text, isZone }],
    }));
    window.setTimeout(() => {
      set((s) => ({
        killFeed: s.killFeed.filter((k) => k.id !== id),
      }));
    }, 5000);
  },

  showMpToast: (text) => {
    if (toastTimeout) window.clearTimeout(toastTimeout);
    set({ mpToast: text });
    toastTimeout = window.setTimeout(() => set({ mpToast: null }), 2800);
  },

  flashHitMarker: (critical, kill) => {
    if (hitTimeout) window.clearTimeout(hitTimeout);
    set({ mpHitMarker: { active: true, critical, kill } });
    hitTimeout = window.setTimeout(() => {
      set({ mpHitMarker: { active: false, critical: false, kill: false } });
    }, kill ? 350 : 180);
  },

  reset: () =>
    set({
      status: 'disconnected',
      errorMessage: null,
      roomId: null,
      roomCode: '',
      mapId: 'green-valley',
      mapName: 'GREEN VALLEY',
      isPrivate: false,
      mySessionId: null,
      hostSessionId: '',
      phase: 'waiting',
      phaseTimer: 0,
      matchElapsed: 0,
      aliveCount: 0,
      totalMatchPlayers: 0,
      winnerSessionId: '',
      winnerName: '',
      winnerCharacterId: '',
      endReason: '',
      pingMs: 0,
      safeZone: DEFAULT_SAFE_ZONE,
      airdrop: null,
      vehicles: [],
      players: [],
      supplies: [],
      killFeed: [],
      mpHitMarker: { active: false, critical: false, kill: false },
      mpToast: null,
    }),
}));
