import { Client, type Room } from 'colyseus.js';
import * as THREE from 'three';
import { combatVfx } from '../game/effects/CombatEffects';
import { soundFx } from '../game/effects/SoundEffects';
import { MAP_DEFINITION_MAP, type MapId } from '../game/maps/mapConfig';
import type { CharacterId, WeaponSlotKey } from '../game/types';
import type {
  MatchPhase,
  ShotEventPayload,
  SyncedAirdrop,
  SyncedPlayerData,
  SyncedSupplyItem,
  SyncedVehicle,
} from './NetworkTypes';
import { useMultiplayerStore } from './useMultiplayerStore';

const DEFAULT_HOST =
  typeof window !== 'undefined' && window.location.hostname
    ? window.location.hostname
    : '127.0.0.1';
const WS_URL =
  import.meta.env.VITE_MULTIPLAYER_SERVER_URL || `ws://${DEFAULT_HOST}:2567`;
const HTTP_URL = WS_URL.replace(/^ws:/, 'http:').replace(/^wss:/, 'https:');

/** Imperative ref map updated directly by Colyseus state sync for jitter-free 60 FPS lerping. */
export const remotePlayerTargets = new Map<string, SyncedPlayerData>();

/** Local authoritative player position target reconciled smoothly inside PlayerController. */
export let localAuthoritativePlayer: SyncedPlayerData | null = null;

class MultiplayerService {
  private client: Client | null = null;
  private room: Room | null = null;
  private pingInterval: number | null = null;
  private manualLeave = false;
  private reconnectionToken: string | null = null;

  private getClient(): Client {
    if (!this.client) {
      this.client = new Client(WS_URL);
    }
    return this.client;
  }

  public getRoom(): Room | null {
    return this.room;
  }

  public getServerUrl(): string {
    return WS_URL;
  }

  private extractSnapshot(room: Room) {
    const state = room.state as Record<string, any>;
    const players: SyncedPlayerData[] = [];
    const supplies: SyncedSupplyItem[] = [];

    if (state.players?.forEach) {
      state.players.forEach((p: any, sid: string) => {
        const entry: SyncedPlayerData = {
          sessionId: p.sessionId || sid,
          name: p.name || 'Guest',
          characterId: (p.characterId || 'shadow') as CharacterId,
          x: Number(p.x) || 0,
          y: Number(p.y) || 0,
          z: Number(p.z) || 0,
          yaw: Number(p.yaw) || 0,
          pitch: Number(p.pitch) || 0,
          movementMode: p.movementMode || 'IDLE',
          animState: p.animState || 'IDLE',
          grounded: Boolean(p.grounded),
          crouching: Boolean(p.crouching),
          isAiming: Boolean(p.isAiming),
          vehicleId: p.vehicleId || '',
          vehicleSeat: p.vehicleSeat || '',
          skinId: p.skinId || 'default',
          health: Number(p.health) ?? 100,
          maxHealth: Number(p.maxHealth) || 100,
          armor: Number(p.armor) ?? 0,
          maxArmor: Number(p.maxArmor) || 100,
          alive: Boolean(p.alive),
          connected: Boolean(p.connected),
          inSafeZone: Boolean(p.inSafeZone),
          inHazardZone: Boolean(p.inHazardZone),
          activeSlot: (p.activeSlot || 'primary') as WeaponSlotKey,
          activeWeaponId: p.activeWeaponId || 'assault-rifle',
          primaryWeaponId: p.primaryWeaponId || 'assault-rifle',
          secondaryWeaponId: p.secondaryWeaponId || 'pistol',
          primaryAmmo: Number(p.primaryAmmo) || 0,
          secondaryAmmo: Number(p.secondaryAmmo) || 0,
          reserveLight: Number(p.reserveLight) || 0,
          reserveMedium: Number(p.reserveMedium) || 0,
          reserveHeavy: Number(p.reserveHeavy) || 0,
          isReloading: Boolean(p.isReloading),
          medkits: Number(p.medkits) || 0,
          bandages: Number(p.bandages) || 0,
          armorPlates: Number(p.armorPlates) || 0,
          isHealing: Boolean(p.isHealing),
          ready: Boolean(p.ready),
          isHost: Boolean(p.isHost),
          eliminations: Number(p.eliminations) || 0,
          damageDealt: Number(p.damageDealt) || 0,
          placement: Number(p.placement) || 0,
          survivalTime: Number(p.survivalTime) || 0,
        };
        players.push(entry);

        if (entry.sessionId === room.sessionId) {
          localAuthoritativePlayer = entry;
        } else {
          remotePlayerTargets.set(entry.sessionId, entry);
        }
      });
    }

    // Remove disconnected remote player targets
    for (const sid of Array.from(remotePlayerTargets.keys())) {
      if (!players.some((p) => p.sessionId === sid)) {
        remotePlayerTargets.delete(sid);
      }
    }

    if (state.supplies?.forEach) {
      state.supplies.forEach((s: any) => {
        supplies.push({
          id: s.id,
          category: s.category,
          itemKey: s.itemKey,
          rarity: s.rarity || 'common',
          amount: Number(s.amount) || 1,
          x: Number(s.x) || 0,
          z: Number(s.z) || 0,
          collected: Boolean(s.collected),
        });
      });
    }

    const vehicles: SyncedVehicle[] = [];
    if (state.vehicles?.forEach) {
      state.vehicles.forEach((v: any) => {
        vehicles.push({
          id: v.id,
          name: v.name || 'BUGGY',
          x: Number(v.x) || 0,
          y: Number(v.y) || 0,
          z: Number(v.z) || 0,
          yaw: Number(v.yaw) || 0,
          speed: Number(v.speed) || 0,
          health: Number(v.health) || 0,
          maxHealth: Number(v.maxHealth) || 220,
          destroyed: Boolean(v.destroyed),
          driverId: v.driverId || '',
          passengerId: v.passengerId || '',
        });
      });
    }

    const ad = state.airdrop;
    const airdrop: SyncedAirdrop | null = ad
      ? {
          id: ad.id || '',
          x: Number(ad.x) || 0,
          y: Number(ad.y) || 0,
          z: Number(ad.z) || 0,
          groundY: Number(ad.groundY) || 5,
          landed: Boolean(ad.landed),
          opened: Boolean(ad.opened),
          active: Boolean(ad.active),
          rewardWeaponId: ad.rewardWeaponId || 'sniper-rifle',
        }
      : null;

    const sz = state.safeZone || {};
    const resolvedMapId = (
      state.mapId && state.mapId in MAP_DEFINITION_MAP ? state.mapId : 'green-valley'
    ) as MapId;
    return {
      roomCode: state.roomCode || '',
      mapId: resolvedMapId,
      mapName: state.mapName || MAP_DEFINITION_MAP[resolvedMapId].name,
      isPrivate: Boolean(state.isPrivate),
      hostSessionId: state.hostSessionId || '',
      phase: (state.phase || 'waiting') as MatchPhase,
      phaseTimer: Number(state.phaseTimer) || 0,
      matchElapsed: Number(state.matchElapsed) || 0,
      aliveCount: Number(state.aliveCount) || 0,
      totalMatchPlayers: Number(state.totalMatchPlayers) || 0,
      minPlayers: Number(state.minPlayers) || 2,
      maxPlayers: Number(state.maxPlayers) || 5,
      winnerSessionId: state.winnerSessionId || '',
      winnerName: state.winnerName || '',
      winnerCharacterId: state.winnerCharacterId || '',
      endReason: state.endReason || '',
      safeZone: {
        centerX: Number(sz.centerX) || 0,
        centerZ: Number(sz.centerZ) || 0,
        radius: Number(sz.radius) || 70,
        nextCenterX: Number(sz.nextCenterX) || 0,
        nextCenterZ: Number(sz.nextCenterZ) || 0,
        nextRadius: Number(sz.nextRadius) || 44,
        stage: Number(sz.stage) || 1,
        shrinking: Boolean(sz.shrinking),
        phaseTimer: Number(sz.phaseTimer) || 0,
        damagePerSecond: Number(sz.damagePerSecond) || 3,
      },
      airdrop,
      vehicles,
      players,
      supplies,
    };
  }

  private bindRoom(room: Room): void {
    this.room = room;
    this.reconnectionToken = room.reconnectionToken;
    this.manualLeave = false;

    const store = useMultiplayerStore.getState();
    store.setConnection('connected', null);
    store.setRoomMeta(room.roomId, room.sessionId);

    room.onStateChange(() => {
      useMultiplayerStore.getState().applyStateSnapshot(this.extractSnapshot(room));
    });

    room.onMessage('pong', (payload: { t: number }) => {
      if (payload?.t) {
        useMultiplayerStore.getState().setPingMs(Math.max(1, Date.now() - payload.t));
      }
    });

    room.onMessage('match_event', (payload: { text: string }) => {
      if (payload?.text) {
        if (payload.text.toLowerCase().includes('airdrop incoming')) {
          soundFx.playAirdropAlert();
        }
        useMultiplayerStore.getState().showMpToast(payload.text);
      }
    });

    room.onMessage('error_msg', (payload: { message: string }) => {
      if (payload?.message) {
        useMultiplayerStore.getState().showMpToast(payload.message);
      }
    });

    room.onMessage('pickup_ok', (payload: { label: string }) => {
      soundFx.playPickup();
      if (payload?.label) {
        useMultiplayerStore.getState().showMpToast(`Picked up ${payload.label}`);
      }
    });

    room.onMessage('reload_done', () => {
      useMultiplayerStore.getState().showMpToast('Reload complete');
    });

    room.onMessage('heal_done', (payload: { text: string }) => {
      soundFx.playHeal();
      if (payload?.text) {
        useMultiplayerStore.getState().showMpToast(payload.text);
      }
    });

    room.onMessage('shot_rejected', (payload: { reason?: string }) => {
      if (payload?.reason === 'empty_mag') {
        soundFx.playEmptyClick();
        useMultiplayerStore.getState().showMpToast('Empty magazine — Press R');
      }
    });

    room.onMessage('shot_event', (event: ShotEventPayload) => {
      const origin = new THREE.Vector3(event.origin.x, event.origin.y, event.origin.z);
      const end = new THREE.Vector3(event.endPoint.x, event.endPoint.y, event.endPoint.z);
      soundFx.playShot(
        event.weaponId,
        event.shooterId === room.sessionId ? undefined : { x: origin.x, y: origin.y, z: origin.z }
      );

      if (event.weaponId !== 'melee') {
        combatVfx.addTracer(
          origin,
          end,
          event.weaponId === 'sniper-rifle' ? '#ffdd73' : '#fff0a6'
        );
      }

      if (event.hitPlayerId && event.damage) {
        combatVfx.addImpact(end, true, Boolean(event.critical));
        combatVfx.addDamageNumber(
          end.x,
          end.y + 0.35,
          end.z,
          event.damage,
          Boolean(event.critical),
          Boolean(event.eliminated)
        );
        if (event.shooterId === room.sessionId) {
          soundFx.playHit(Boolean(event.critical));
          useMultiplayerStore
            .getState()
            .flashHitMarker(Boolean(event.critical), Boolean(event.eliminated));
        }
        if (event.eliminated && event.shooterId === room.sessionId) {
          soundFx.playTargetBreak();
        }
      } else {
        soundFx.playBulletImpact({ x: end.x, y: end.y, z: end.z });
        combatVfx.addImpact(end, false, false);
      }
    });

    room.onMessage(
      'elimination',
      (payload: { killerName: string; victimName: string; weaponId?: string }) => {
        soundFx.playElimination();
        const isZone = payload.weaponId === 'zone';
        useMultiplayerStore
          .getState()
          .pushKillFeed(
            isZone
              ? `${payload.victimName} fell outside the Safe Zone`
              : `${payload.killerName} eliminated ${payload.victimName}`,
            isZone
          );
      }
    );

    room.onLeave(async () => {
      this.stopPing();
      if (this.manualLeave) {
        return;
      }

      // Attempt automatic reconnection once on unexpected drop
      if (this.reconnectionToken) {
        useMultiplayerStore.getState().setConnection('reconnecting', 'Connection lost — attempting to reconnect...');
        try {
          const reconnected = await this.getClient().reconnect(this.reconnectionToken);
          this.bindRoom(reconnected);
          useMultiplayerStore.getState().showMpToast('Reconnected to match!');
          return;
        } catch {
          // Reconnect failed
        }
      }

      this.room = null;
      remotePlayerTargets.clear();
      localAuthoritativePlayer = null;
      useMultiplayerStore.getState().setConnection('error', 'Disconnected from multiplayer server.');
    });

    this.startPing();
  }

  private startPing(): void {
    this.stopPing();
    this.pingInterval = window.setInterval(() => {
      if (this.room) {
        this.room.send('ping', { t: Date.now() });
      }
    }, 2000);
  }

  private stopPing(): void {
    if (this.pingInterval !== null) {
      window.clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  public async quickMatch(
    name: string,
    characterId: CharacterId,
    authToken?: string | null,
    mapId: MapId = 'green-valley'
  ): Promise<boolean> {
    try {
      await this.leaveRoom();
      useMultiplayerStore.getState().setConnection('connecting', null);
      const room = await this.getClient().joinOrCreate('battle_royale', {
        name,
        characterId,
        authToken: authToken ?? undefined,
        isPrivate: false,
        mapId,
      });
      this.bindRoom(room);
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Could not connect to multiplayer server (${WS_URL}): ${err.message}`
          : 'Failed to join public match.';
      useMultiplayerStore.getState().setConnection('error', msg);
      return false;
    }
  }

  public async createPrivateRoom(
    name: string,
    characterId: CharacterId,
    authToken?: string | null,
    mapId: MapId = 'green-valley'
  ): Promise<boolean> {
    try {
      await this.leaveRoom();
      useMultiplayerStore.getState().setConnection('connecting', null);
      const room = await this.getClient().create('battle_royale', {
        name,
        characterId,
        authToken: authToken ?? undefined,
        isPrivate: true,
        mapId,
      });
      this.bindRoom(room);
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Could not create room (${WS_URL}): ${err.message}`
          : 'Failed to create private room.';
      useMultiplayerStore.getState().setConnection('error', msg);
      return false;
    }
  }

  public async joinByRoomCode(
    code: string,
    name: string,
    characterId: CharacterId
  ): Promise<boolean> {
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) {
      useMultiplayerStore.getState().setConnection('error', 'Please enter a valid 6-character room code.');
      return false;
    }

    try {
      await this.leaveRoom();
      useMultiplayerStore.getState().setConnection('connecting', null);

      const res = await fetch(`${HTTP_URL}/api/rooms/by-code/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok || !data?.roomId) {
        useMultiplayerStore
          .getState()
          .setConnection('error', data?.message || `Room code "${clean}" not found.`);
        return false;
      }

      let savedToken: string | undefined;
      try {
        savedToken = window.localStorage.getItem('br-anon-session-v1') ?? undefined;
      } catch {
        savedToken = undefined;
      }
      const room = await this.getClient().joinById(data.roomId, {
        name,
        characterId,
        authToken: savedToken,
      });
      this.bindRoom(room);
      return true;
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to join room.';
      const friendly = raw.toLowerCase().includes('full') || raw.toLowerCase().includes('locked')
        ? 'That room is currently full.'
        : `Join failed: ${raw}`;
      useMultiplayerStore.getState().setConnection('error', friendly);
      return false;
    }
  }

  public send(type: string, message?: unknown): void {
    if (!this.room) return;
    this.room.send(type, message);
  }

  public async leaveRoom(): Promise<void> {
    this.manualLeave = true;
    this.stopPing();
    const current = this.room;
    this.room = null;
    this.reconnectionToken = null;
    remotePlayerTargets.clear();
    localAuthoritativePlayer = null;
    if (current) {
      try {
        await current.leave(true);
      } catch {
        // Ignore leave errors
      }
    }
    useMultiplayerStore.getState().reset();
  }
}

export const multiplayerClient = new MultiplayerService();
