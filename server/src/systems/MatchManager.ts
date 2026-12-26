import {
  SERVER_MAP_DEFS,
  getMapSupportGroundHeightServer,
  isServerMapId,
} from '../data/mapData';
import type { BattleRoyaleState } from '../schemas/BattleRoyaleState';
import { createRuntimePhysics, type RuntimePlayerPhysics } from './PhysicsSystem';

/**
 * Controls server-authoritative Battle Royale match lifecycle:
 * waiting -> countdown -> starting -> active / shrinking -> ended.
 */
export class MatchManager {
  public readonly countdownSeconds: number;

  constructor(countdownSeconds = 5) {
    this.countdownSeconds = countdownSeconds;
  }

  public countAlive(state: BattleRoyaleState): number {
    let alive = 0;
    state.players.forEach((p) => {
      if (p.alive) alive += 1;
    });
    return alive;
  }

  public countConnected(state: BattleRoyaleState): number {
    let count = 0;
    state.players.forEach((p) => {
      if (p.connected) count += 1;
    });
    return count;
  }

  public canStart(state: BattleRoyaleState): { ok: boolean; reason?: string } {
    if (state.phase !== 'waiting') {
      return { ok: false, reason: 'Match already in progress.' };
    }
    const connected = this.countConnected(state);
    if (connected < state.minPlayers) {
      return { ok: false, reason: `Need at least ${state.minPlayers} players to start.` };
    }
    return { ok: true };
  }

  public startCountdown(state: BattleRoyaleState): void {
    state.phase = 'countdown';
    state.phaseTimer = this.countdownSeconds;
    state.winnerSessionId = '';
    state.winnerName = '';
    state.winnerCharacterId = '';
    state.endReason = '';
  }

  public spawnAllPlayers(
    state: BattleRoyaleState,
    runtimeMap: Map<string, RuntimePlayerPhysics>
  ): void {
    const mapId = isServerMapId(state.mapId) ? state.mapId : 'green-valley';
    // Shuffle spawn slots so matches feel varied while keeping wide separation
    const pool = [...SERVER_MAP_DEFS[mapId].spawns].sort(() => Math.random() - 0.5);
    let idx = 0;
    state.players.forEach((player) => {
      const sp = pool[idx % pool.length];
      idx += 1;

      player.x = sp.x;
      player.z = sp.z;
      player.y = getMapSupportGroundHeightServer(mapId, sp.x, sp.z);
      player.inHazardZone = false;
      player.yaw = sp.yaw;
      player.pitch = 0;
      player.grounded = true;
      player.crouching = false;
      player.isAiming = false;
      player.movementMode = 'IDLE';
      player.animState = 'IDLE';
      player.health = 100;
      player.maxHealth = 100;
      player.armor = 50;
      player.maxArmor = 100;
      player.alive = true;
      player.inSafeZone = true;
      player.activeSlot = 'primary';
      player.activeWeaponId = 'assault-rifle';
      player.primaryWeaponId = 'assault-rifle';
      player.secondaryWeaponId = 'pistol';
      player.primaryAmmo = 30;
      player.secondaryAmmo = 15;
      player.reserveLight = 45;
      player.reserveMedium = 90;
      player.reserveHeavy = 15;
      player.medkits = 1;
      player.bandages = 3;
      player.armorPlates = 1;
      player.isReloading = false;
      player.isHealing = false;
      player.eliminations = 0;
      player.damageDealt = 0;
      player.placement = 0;
      player.survivalTime = 0;

      runtimeMap.set(player.sessionId, createRuntimePhysics());
    });

    state.totalMatchPlayers = idx;
    state.aliveCount = idx;
    state.matchElapsed = 0;
  }

  public checkWinner(state: BattleRoyaleState): boolean {
    if (state.phase !== 'active' && state.phase !== 'shrinking') return false;

    const alivePlayers: Array<BattleRoyaleState['players'] extends Map<string, infer V> ? V : never> = [];
    state.players.forEach((p) => {
      if (p.alive) alivePlayers.push(p);
    });
    state.aliveCount = alivePlayers.length;

    if (alivePlayers.length === 1 && state.totalMatchPlayers >= 2) {
      const winner = alivePlayers[0];
      winner.placement = 1;
      winner.survivalTime = Math.round(state.matchElapsed);
      winner.animState = 'VICTORY';
      state.winnerSessionId = winner.sessionId;
      state.winnerName = winner.name;
      state.winnerCharacterId = winner.characterId;
      state.endReason = 'last_standing';
      state.phase = 'ended';
      state.phaseTimer = 0;
      return true;
    }

    if (alivePlayers.length === 0) {
      state.endReason = 'no_survivors';
      state.phase = 'ended';
      state.phaseTimer = 0;
      return true;
    }

    return false;
  }

  public returnToLobby(state: BattleRoyaleState): void {
    state.phase = 'waiting';
    state.phaseTimer = 0;
    state.matchElapsed = 0;
    state.winnerSessionId = '';
    state.winnerName = '';
    state.winnerCharacterId = '';
    state.endReason = '';
    state.players.forEach((p) => {
      p.ready = false;
      p.alive = true;
      p.health = 100;
      p.armor = 50;
      p.inSafeZone = true;
      p.inHazardZone = false;
      p.vehicleId = '';
      p.vehicleSeat = '';
      p.isReloading = false;
      p.isHealing = false;
      p.animState = 'IDLE';
      p.movementMode = 'IDLE';
    });
    state.aliveCount = this.countConnected(state);
  }
}
