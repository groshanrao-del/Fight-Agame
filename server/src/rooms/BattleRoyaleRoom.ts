import { Room, type Client } from '@colyseus/core';
import { SERVER_BALANCE } from '../config/balanceConfig';
import { db } from '../data/database';
import {
  ALLOWED_ANIM_STATES,
  ALLOWED_CHARACTERS,
  ALLOWED_MOVEMENT_MODES,
  SERVER_CONSUMABLES,
  SERVER_WEAPONS,
  type ServerWeaponId,
} from '../data/weaponData';
import {
  MAP_UNLOCK_LEVELS,
  SERVER_MAP_DEFS,
  generateRandomizedMapSupplies,
  getMapSupportGroundHeightServer,
  isServerMapId,
  type ServerMapId,
} from '../data/mapData';
import { roomCodeManager } from '../managers/RoomCodeManager';
import {
  BattleRoyaleState,
  PlayerState,
  SupplyItemState,
} from '../schemas/BattleRoyaleState';
import { sanitizeDisplayName, verifySessionToken } from '../services/SessionService';
import { COSMETIC_SKINS, recordAuthoritativeMatchResult } from '../services/ProgressionService';
import { AirdropSystem } from '../systems/AirdropSystem';
import {
  applyAuthoritativeDamage,
  processServerShot,
  startServerHeal,
  startServerReload,
  tickServerHeal,
  tickServerReload,
} from '../systems/CombatSystem';
import { MatchManager } from '../systems/MatchManager';
import {
  createRuntimePhysics,
  stepPlayerServerPhysics,
  type PlayerInputPayload,
  type RuntimePlayerPhysics,
} from '../systems/PhysicsSystem';
import { SafeZoneSystem } from '../systems/SafeZoneSystem';
import { VehicleSystem, type VehicleInput } from '../systems/VehicleSystem';

const DEFAULT_MIN_PLAYERS = Number(process.env.MIN_PLAYERS_TO_START || 2);
const DEFAULT_MAX_PLAYERS = Math.min(5, Math.max(2, Number(process.env.MAX_PLAYERS_PER_ROOM || 5)));
const DEFAULT_COUNTDOWN = SERVER_BALANCE.match.countdownSeconds;

interface JoinOptions {
  name?: string;
  characterId?: string;
  skinId?: string;
  authToken?: string;
  isPrivate?: boolean;
  roomCode?: string;
  mapId?: string;
}

export class BattleRoyaleRoom extends Room<BattleRoyaleState> {
  public maxClients = DEFAULT_MAX_PLAYERS;
  private runtimeMap = new Map<string, RuntimePlayerPhysics>();
  private latestInputs = new Map<string, PlayerInputPayload>();
  private vehicleInputs = new Map<string, VehicleInput>();
  private safeZoneSystem = new SafeZoneSystem();
  private airdropSystem = new AirdropSystem();
  private vehicleSystem = new VehicleSystem();
  private matchManager = new MatchManager(DEFAULT_COUNTDOWN);
  private startingTimer = 0;
  private matchRewardsRecorded = false;
  private hazardTickAccum = 0;
  private createdAtIso = new Date().toISOString();

  private syncRoomMetadata(): void {
    this.setMetadata({
      isPrivate: this.state.isPrivate,
      phase: this.state.phase,
      mapId: this.state.mapId,
      minPlayers: this.state.minPlayers,
      maxPlayers: this.maxClients,
      connectedPlayers: this.matchManager.countConnected(this.state),
      createdAt: this.createdAtIso,
      roomCode: this.state.isPrivate ? this.state.roomCode : '',
    });
  }

  private resolveValidatedMapId(requestedMapId: unknown, authToken?: string): { mapId: ServerMapId; rejectedReason?: string } {
    const candidate: ServerMapId = isServerMapId(requestedMapId) ? requestedMapId : 'green-valley';
    const required = MAP_UNLOCK_LEVELS[candidate];
    if (required <= 1) return { mapId: candidate };

    const uid = verifySessionToken(authToken);
    const user = uid ? db.getUserById(uid) : undefined;
    const playerLevel = user?.level ?? 1;
    if (playerLevel < required) {
      return {
        mapId: 'green-valley',
        rejectedReason: `${SERVER_MAP_DEFS[candidate].name} requires account Level ${required} (your level: ${playerLevel}).`,
      };
    }
    return { mapId: candidate };
  }

  onCreate(options: JoinOptions): void {
    this.createdAtIso = new Date().toISOString();
    this.setState(new BattleRoyaleState());
    this.state.isPrivate = Boolean(options?.isPrivate);
    this.state.minPlayers = DEFAULT_MIN_PLAYERS;
    this.state.maxPlayers = this.maxClients;
    this.state.roomCode = roomCodeManager.generateCode(this.roomId);

    const validated = this.resolveValidatedMapId(options?.mapId, options?.authToken);
    this.state.mapId = validated.mapId;
    this.state.mapName = SERVER_MAP_DEFS[validated.mapId].name;

    this.setPrivate(this.state.isPrivate);
    this.syncRoomMetadata();

    this.populateSupplies();
    this.safeZoneSystem.reset(this.state);
    this.airdropSystem.reset(this.state);
    this.vehicleSystem.reset(this.state);
    this.registerMessages();

    // 20 Hz authoritative simulation tick
    this.setSimulationInterval((deltaTime) => {
      this.onSimulationTick(Math.min(deltaTime / 1000, 0.1));
    }, 50);

    console.log(
      `[Room ${this.roomId}] Created (${this.state.isPrivate ? 'PRIVATE' : 'PUBLIC'}) map=${this.state.mapId} code=${this.state.roomCode}`
    );
  }

  private populateSupplies(): void {
    const mapId = isServerMapId(this.state.mapId) ? this.state.mapId : 'green-valley';
    this.state.supplies.clear();
    generateRandomizedMapSupplies(mapId).forEach((s) => {
      const item = new SupplyItemState();
      item.id = s.id;
      item.category = s.category;
      item.itemKey = s.itemKey;
      item.rarity = s.rarity;
      item.amount = s.amount;
      item.x = s.x;
      item.z = s.z;
      item.collected = false;
      this.state.supplies.set(s.id, item);
    });
  }

  private isRateLimited(rt: RuntimePlayerPhysics, label: string, maxPerSec = 45): boolean {
    const now = Date.now();
    if (now - rt.msgCountWindowStart >= 1000) {
      rt.msgCountWindowStart = now;
      rt.msgCountInWindow = 0;
    }
    rt.msgCountInWindow += 1;
    if (rt.msgCountInWindow > maxPerSec) {
      if (rt.msgCountInWindow === maxPerSec + 1) {
        db.recordSuspiciousAction(`Rate limit exceeded on ${label}`, label);
      }
      return true;
    }
    return false;
  }

  private finalizeMatchRewards(): void {
    if (this.matchRewardsRecorded) return;
    this.matchRewardsRecorded = true;
    let totalElims = 0;

    this.state.players.forEach((p) => {
      totalElims += p.eliminations;
      if (p.userId) {
        recordAuthoritativeMatchResult(p.userId, `${this.roomId}-${Date.now()}`, {
          characterId: p.characterId,
          placement: p.placement || (p.sessionId === this.state.winnerSessionId ? 1 : 2),
          eliminations: p.eliminations,
          damageDealt: p.damageDealt,
          survivalTime: p.survivalTime || this.state.matchElapsed,
          itemsCollected: p.itemsCollected,
          won: p.sessionId === this.state.winnerSessionId,
        });
      }
    });

    db.recordMatchAnalytics(this.state.matchElapsed, totalElims);
  }

  private registerMessages(): void {
    this.onMessage('ping', (client, payload: { t?: number }) => {
      client.send('pong', { t: payload?.t ?? Date.now() });
    });

    this.onMessage('select_character', (client, payload: { characterId?: string; skinId?: string }) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || this.isRateLimited(rt, 'select_character', 12)) return;
      if (this.state.phase !== 'waiting') return; // Lock character model/hitbox once match starts!
      if (!payload?.characterId || !ALLOWED_CHARACTERS.has(payload.characterId)) return;
      player.characterId = payload.characterId;
      if (payload.skinId && typeof payload.skinId === 'string') {
        const validSkin = COSMETIC_SKINS.some((s) => s.id === payload.skinId);
        if (validSkin) {
          const user = player.userId ? db.getUserById(player.userId) : undefined;
          if (!user || user.unlockedSkins.includes(payload.skinId) || payload.skinId === 'default') {
            player.skinId = payload.skinId;
          }
        }
      }
    });

    this.onMessage('set_name', (client, payload: { name?: string }) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || this.isRateLimited(rt, 'set_name', 8)) return;
      if (typeof payload?.name !== 'string') return;
      player.name = sanitizeDisplayName(payload.name, player.name);
    });

    this.onMessage('select_map', (client, payload: { mapId?: string }) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || this.isRateLimited(rt, 'select_map', 10)) return;
      if (!player.isHost) {
        client.send('error_msg', { message: 'Only the room host can select the match map.' });
        return;
      }
      if (this.state.phase !== 'waiting') {
        client.send('error_msg', { message: 'Cannot change map while a match is running.' });
        return;
      }
      if (!isServerMapId(payload?.mapId)) {
        client.send('error_msg', { message: 'Invalid map ID.' });
        return;
      }
      const required = MAP_UNLOCK_LEVELS[payload.mapId];
      const hostUser = player.userId ? db.getUserById(player.userId) : undefined;
      const hostLevel = hostUser?.level ?? 1;
      if (hostLevel < required) {
        client.send('error_msg', {
          message: `${SERVER_MAP_DEFS[payload.mapId].name} requires Level ${required} (you are Level ${hostLevel}).`,
        });
        return;
      }
      this.state.mapId = payload.mapId;
      this.state.mapName = SERVER_MAP_DEFS[payload.mapId].name;
      this.populateSupplies();
      this.safeZoneSystem.reset(this.state);
      this.vehicleSystem.reset(this.state);
      this.setMetadata({
        roomCode: this.state.isPrivate ? this.state.roomCode : '',
        isPrivate: this.state.isPrivate,
        phase: this.state.phase,
        mapId: this.state.mapId,
        minPlayers: this.state.minPlayers,
        maxPlayers: this.maxClients,
        connectedPlayers: this.matchManager.countConnected(this.state),
        createdAt: this.createdAtIso,
      });
      this.broadcast('match_event', { text: `Host selected map: ${this.state.mapName}` });
    });

    this.onMessage('toggle_ready', (client, payload?: { ready?: boolean }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || this.state.phase !== 'waiting') return;
      player.ready = typeof payload?.ready === 'boolean' ? payload.ready : !player.ready;
    });

    this.onMessage('start_match', (client) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || !player.isHost) {
        client.send('error_msg', { message: 'Only the room host can start the match.' });
        return;
      }
      const check = this.matchManager.canStart(this.state);
      if (!check.ok) {
        client.send('error_msg', { message: check.reason ?? 'Cannot start match.' });
        return;
      }
      this.matchRewardsRecorded = false;
      this.matchManager.startCountdown(this.state);
      this.lock();
      this.broadcast('match_event', { text: `Match starting in ${DEFAULT_COUNTDOWN}s!` });
      this.syncRoomMetadata();
    });

    this.onMessage('return_to_lobby', (client) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || !player.isHost || this.state.phase !== 'ended') return;
      this.matchRewardsRecorded = false;
      this.hazardTickAccum = 0;
      this.matchManager.returnToLobby(this.state);
      this.populateSupplies();
      this.safeZoneSystem.reset(this.state);
      this.airdropSystem.reset(this.state);
      this.vehicleSystem.reset(this.state);
      this.unlock();
      this.broadcast('match_event', { text: 'Returned to lobby.' });
      this.syncRoomMetadata();
    });

    this.onMessage('input', (client, payload: PlayerInputPayload) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || !payload) return;
      if (this.isRateLimited(rt, 'input', 60)) return;

      rt.lastInputTime = Date.now();
      this.latestInputs.set(client.sessionId, payload);

      // If driving a vehicle, feed throttle/steer to VehicleSystem
      if (player.vehicleId && player.vehicleSeat === 'driver') {
        this.vehicleInputs.set(client.sessionId, {
          throttle: Number(payload.moveZ) || 0,
          steer: Number(payload.moveX) || 0,
        });
      }

      if (player.alive && payload.animState && ALLOWED_ANIM_STATES.has(payload.animState) && payload.animState !== 'KNOCKDOWN') {
        player.animState = payload.animState;
      }
      if (player.alive && payload.movementMode && ALLOWED_MOVEMENT_MODES.has(payload.movementMode)) {
        player.movementMode = payload.movementMode;
      }
    });

    this.onMessage('fire', (client, payload: { dx: number; dy: number; dz: number }) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || !payload) return;
      if (this.isRateLimited(rt, 'fire', 35)) return;
      const dx = Number(payload.dx);
      const dy = Number(payload.dy);
      const dz = Number(payload.dz);
      if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dz)) return;

      const res = processServerShot(
        this.state,
        player,
        rt,
        { x: dx, y: dy, z: dz },
        this.vehicleSystem
      );

      if (!res.allowed) {
        client.send('shot_rejected', { reason: res.reason });
        return;
      }

      this.broadcast('shot_event', {
        shooterId: client.sessionId,
        weaponId: res.weaponId,
        origin: res.origin,
        endPoint: res.endPoint,
        hitPlayerId: res.hitPlayerId,
        damage: res.damage,
        critical: res.critical,
        eliminated: res.eliminated,
      });

      if (res.vehicleDestroyed) {
        this.broadcast('match_event', { text: 'A vehicle exploded!' });
      }

      if (res.eliminated && res.hitPlayerName) {
        this.broadcast('elimination', {
          killerName: player.name,
          victimName: res.hitPlayerName,
          victimId: res.hitPlayerId,
          weaponId: res.weaponId,
        });
        if (this.matchManager.checkWinner(this.state)) {
          this.finalizeMatchRewards();
        }
      }
    });

    this.onMessage('switch_slot', (client, payload: { slot?: string }) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || !player.alive) return;
      if (payload?.slot === 'primary' && player.primaryWeaponId) {
        player.activeSlot = 'primary';
        player.activeWeaponId = player.primaryWeaponId;
      } else if (payload?.slot === 'secondary' && player.secondaryWeaponId) {
        player.activeSlot = 'secondary';
        player.activeWeaponId = player.secondaryWeaponId;
      } else if (payload?.slot === 'melee') {
        player.activeSlot = 'melee';
        player.activeWeaponId = 'melee';
      } else {
        return;
      }
      rt.reloadTimer = 0;
      player.isReloading = false;
      rt.switchCooldown = 0.25;
      player.animState = 'WEAPON_SWITCH';
    });

    this.onMessage('reload', (client) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt) return;
      startServerReload(player, rt);
    });

    this.onMessage('use_heal', (client, payload: { item?: 'medkit' | 'bandage' | 'armorPlate' }) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || !payload?.item || !(payload.item in SERVER_CONSUMABLES)) return;
      startServerHeal(player, rt, payload.item);
    });

    this.onMessage('dodge', (client, payload: { dirX?: number; dirZ?: number }) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || this.isRateLimited(rt, 'dodge', 12) || !player.alive || player.vehicleId || rt.dodgeCooldown > 0) return;
      const rawX = Number(payload?.dirX ?? 0);
      const rawZ = Number(payload?.dirZ ?? -1);
      if (!Number.isFinite(rawX) || !Number.isFinite(rawZ)) return;
      const mag = Math.hypot(rawX, rawZ) || 1;
      rt.dodgeDirX = rawX / mag;
      rt.dodgeDirZ = rawZ / mag;
      rt.dodgeTimer = 0.36;
      rt.dodgeCooldown = 0.85;
      player.animState = 'DODGE';
    });

    // Vehicle enter/exit toggle
    this.onMessage('vehicle_toggle', (client) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || this.isRateLimited(rt, 'vehicle_toggle', 8) || !player.alive) return;
      const msg = this.vehicleSystem.toggleEnterExit(this.state, player);
      if (msg) client.send('pickup_ok', { label: msg });
    });

    // Airdrop claim
    this.onMessage('claim_airdrop', (client) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || this.isRateLimited(rt, 'claim_airdrop', 8) || !player.alive) return;
      const msg = this.airdropSystem.tryClaim(this.state, player);
      if (msg) {
        this.broadcast('match_event', { text: `${player.name} claimed the Airdrop!` });
        client.send('pickup_ok', { label: msg });
      }
    });

    // Authoritative pickup collection (prevents double-collect by two players!)
    this.onMessage('pickup_supply', (client, payload: { supplyId?: string }) => {
      const player = this.state.players.get(client.sessionId);
      const rt = this.runtimeMap.get(client.sessionId);
      if (!player || !rt || this.isRateLimited(rt, 'pickup_supply', 16) || !player.alive || !payload?.supplyId) return;
      const item = this.state.supplies.get(payload.supplyId);
      if (!item || item.collected) return;

      const dist = Math.hypot(player.x - item.x, player.z - item.z);
      if (dist > 3.2) {
        db.recordSuspiciousAction(`Out-of-range pickup ${item.id} (${dist.toFixed(1)}m)`, player.name);
        return;
      }

      // Immediately lock collected before awarding items
      item.collected = true;
      player.itemsCollected += 1;

      if (item.category === 'ammo') {
        if (item.itemKey === 'light') player.reserveLight = Math.min(120, player.reserveLight + item.amount);
        if (item.itemKey === 'medium') player.reserveMedium = Math.min(180, player.reserveMedium + item.amount);
        if (item.itemKey === 'heavy') player.reserveHeavy = Math.min(40, player.reserveHeavy + item.amount);
        client.send('pickup_ok', { label: `${item.itemKey.toUpperCase()} AMMO (+${item.amount})` });
      } else if (item.category === 'consumable') {
        if (item.itemKey === 'medkit') player.medkits = Math.min(3, player.medkits + item.amount);
        if (item.itemKey === 'bandage') player.bandages = Math.min(6, player.bandages + item.amount);
        if (item.itemKey === 'armorPlate') player.armorPlates = Math.min(4, player.armorPlates + item.amount);
        client.send('pickup_ok', { label: `${item.itemKey.toUpperCase()} (+${item.amount})` });
      } else if (item.category === 'container') {
        // Rare loot container awards bonus bundle!
        player.medkits = Math.min(3, player.medkits + 1);
        player.armorPlates = Math.min(4, player.armorPlates + 1);
        player.reserveMedium = Math.min(180, player.reserveMedium + 30);
        player.reserveHeavy = Math.min(40, player.reserveHeavy + 8);
        client.send('pickup_ok', { label: `${item.rarity.toUpperCase()} CRATE (Medkit + Armor + Ammo)` });
      } else if (item.category === 'weapon') {
        const spec = SERVER_WEAPONS[item.itemKey as ServerWeaponId];
        if (!spec) return;
        if (spec.slot === 'primary') {
          player.primaryWeaponId = spec.id;
          player.primaryAmmo = spec.magSize;
          player.activeSlot = 'primary';
          player.activeWeaponId = spec.id;
        }
        client.send('pickup_ok', { label: `${spec.id.toUpperCase()} (${item.rarity.toUpperCase()})` });
      }
    });
  }

  private onSimulationTick(dt: number): void {
    if (this.state.phase === 'countdown') {
      this.state.phaseTimer = Math.max(0, this.state.phaseTimer - dt);
      if (this.state.phaseTimer <= 0) {
        if (this.matchManager.countConnected(this.state) < this.state.minPlayers) {
          this.state.phase = 'waiting';
          this.unlock();
          this.syncRoomMetadata();
          this.broadcast('match_event', { text: 'Not enough players — waiting in lobby.' });
        } else {
          this.state.phase = 'starting';
          this.startingTimer = 1.2;
          this.hazardTickAccum = 0;
          this.populateSupplies();
          this.safeZoneSystem.reset(this.state);
          this.airdropSystem.reset(this.state);
          this.vehicleSystem.reset(this.state);
          this.matchManager.spawnAllPlayers(this.state, this.runtimeMap);
          this.syncRoomMetadata();
          this.broadcast('match_event', { text: 'Match started! Stay inside the safe zone!' });
        }
      }
      return;
    }

    if (this.state.phase === 'starting') {
      this.startingTimer -= dt;
      if (this.startingTimer <= 0) {
        this.state.phase = 'active';
      }
      return;
    }

    if (this.state.phase === 'active' || this.state.phase === 'shrinking') {
      this.state.matchElapsed += dt;

      this.state.players.forEach((player, sessionId) => {
        const rt = this.runtimeMap.get(sessionId);
        if (!rt) return;

        rt.fireCooldown = Math.max(0, rt.fireCooldown - dt);
        rt.switchCooldown = Math.max(0, rt.switchCooldown - dt);

        if (tickServerReload(player, rt, dt)) {
          this.clients.getById(sessionId)?.send('reload_done', { weaponId: player.activeWeaponId });
        }
        const healMsg = tickServerHeal(player, rt, dt);
        if (healMsg) {
          this.clients.getById(sessionId)?.send('heal_done', { text: healMsg });
        }

        // Skip walking physics while seated in a vehicle
        if (!player.vehicleId) {
          const input = this.latestInputs.get(sessionId);
          if (input) {
            const activeMap = isServerMapId(this.state.mapId) ? this.state.mapId : 'green-valley';
            stepPlayerServerPhysics(player, rt, input, dt, activeMap);
          }
        }
      });

      // Environmental hazard zone damage (e.g., Volcano Island molten lava pools)
      const activeMapId = isServerMapId(this.state.mapId) ? this.state.mapId : 'green-valley';
      const hazards = SERVER_MAP_DEFS[activeMapId].hazards;
      if (hazards.length > 0) {
        this.state.players.forEach((p) => {
          if (!p.alive) {
            p.inHazardZone = false;
            return;
          }
          p.inHazardZone = hazards.some((hz) => Math.hypot(p.x - hz.x, p.z - hz.z) <= hz.radius);
        });
        this.hazardTickAccum += dt;
        if (this.hazardTickAccum >= 1.0) {
          this.hazardTickAccum -= 1.0;
          this.state.players.forEach((p) => {
            if (!p.alive) return;
            const hz = hazards.find((item) => Math.hypot(p.x - item.x, p.z - item.z) <= item.radius);
            if (!hz) return;
            const res = applyAuthoritativeDamage(this.state, p, hz.damagePerSecond, null);
            if (res.eliminated) {
              this.vehicleSystem.removePlayer(this.state, p);
              this.broadcast('elimination', {
                killerName: 'VOLCANIC LAVA',
                victimName: p.name,
                victimId: p.sessionId,
                weaponId: 'zone',
              });
            }
          });
        }
      }

      this.vehicleSystem.update(this.state, this.vehicleInputs, dt);
      this.airdropSystem.update(this.state, dt, (text) => {
        this.broadcast('match_event', { text });
      });

      this.safeZoneSystem.update(this.state, dt, (victim) => {
        this.vehicleSystem.removePlayer(this.state, victim);
        this.broadcast('elimination', {
          killerName: 'SAFE ZONE',
          victimName: victim.name,
          victimId: victim.sessionId,
          weaponId: 'zone',
        });
      });

      if (this.matchManager.checkWinner(this.state)) {
        this.finalizeMatchRewards();
      }
    }
  }

  onJoin(client: Client, options: JoinOptions): void {
    // Reject late joins once a match has left the waiting lobby phase
    if (this.state.phase !== 'waiting') {
      throw new Error('Match already started.');
    }

    const player = new PlayerState();
    player.sessionId = client.sessionId;

    // Optional verified anonymous session link (never requires login or password!)
    const verifiedUid = verifySessionToken(options?.authToken);
    if (verifiedUid) {
      // Prevent duplicate active sessions for the same anonymous player in one room!
      let duplicateFound = false;
      this.state.players.forEach((existing) => {
        if (existing.userId === verifiedUid && existing.connected) {
          duplicateFound = true;
        }
      });
      if (duplicateFound) {
        db.recordSuspiciousAction(`Duplicate active session join blocked: ${verifiedUid}`);
        throw new Error('You are already connected to this match from another tab or device.');
      }
      const user = db.getUserById(verifiedUid);
      if (user) {
        player.userId = user.id;
        player.name = sanitizeDisplayName(user.username, `Survivor-${client.sessionId.slice(0, 4).toUpperCase()}`);
        player.skinId = user.equippedSkin;
      }
    }

    if (!player.userId) {
      const rawName = typeof options?.name === 'string' ? options.name : '';
      player.name = sanitizeDisplayName(rawName, `Survivor-${client.sessionId.slice(0, 4).toUpperCase()}`);
    }

    player.characterId =
      options?.characterId && ALLOWED_CHARACTERS.has(options.characterId)
        ? options.characterId
        : 'shadow';
    player.connected = true;

    const mapId = isServerMapId(this.state.mapId) ? this.state.mapId : 'green-valley';
    const spPool = SERVER_MAP_DEFS[mapId].spawns;
    const sp = spPool[this.state.players.size % spPool.length];
    player.x = sp.x;
    player.z = sp.z;
    player.y = getMapSupportGroundHeightServer(mapId, sp.x, sp.z);
    player.yaw = sp.yaw;

    if (!this.state.hostSessionId) {
      this.state.hostSessionId = client.sessionId;
      player.isHost = true;
    }

    this.state.players.set(client.sessionId, player);
    this.runtimeMap.set(client.sessionId, createRuntimePhysics());
    this.state.aliveCount = this.matchManager.countAlive(this.state);
    this.syncRoomMetadata();
    console.log(
      `[Room ${this.roomId}] ${player.name} joined (${this.state.players.size}/${this.maxClients}, ${this.state.isPrivate ? 'PRIVATE' : 'PUBLIC'})`
    );
  }

  async onLeave(client: Client, consented: boolean): Promise<void> {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    player.connected = false;
    this.vehicleSystem.removePlayer(this.state, player);

    if (!consented && (this.state.phase === 'active' || this.state.phase === 'shrinking' || this.state.phase === 'waiting')) {
      try {
        await this.allowReconnection(client, 15);
        player.connected = true;
        return;
      } catch {
        // Timed out
      }
    }

    if ((this.state.phase === 'active' || this.state.phase === 'shrinking') && player.alive) {
      applyAuthoritativeDamage(this.state, player, 9999, null);
      if (this.matchManager.checkWinner(this.state)) {
        this.finalizeMatchRewards();
      }
    }

    const wasHost = player.isHost;
    this.state.players.delete(client.sessionId);
    this.runtimeMap.delete(client.sessionId);
    this.latestInputs.delete(client.sessionId);
    this.vehicleInputs.delete(client.sessionId);

    if (wasHost) {
      this.state.hostSessionId = '';
      for (const [sid, p] of this.state.players.entries()) {
        p.isHost = true;
        this.state.hostSessionId = sid;
        break;
      }
    }

    this.state.aliveCount = this.matchManager.countAlive(this.state);
    this.syncRoomMetadata();
    console.log(
      `[Room ${this.roomId}] ${player.name} left (${this.state.players.size}/${this.maxClients})`
    );
  }

  onDispose(): void {
    roomCodeManager.release(this.roomId);
    console.log(`[Room ${this.roomId}] Disposed and room code released.`);
  }
}
