import { SERVER_BALANCE } from '../config/balanceConfig';
import {
  SERVER_MAP_DEFS,
  getMapSupportGroundHeightServer,
  isServerMapId,
} from '../data/mapData';
import { BattleRoyaleState, PlayerState, VehicleState } from '../schemas/BattleRoyaleState';
import { resolveHorizontalCollisions } from './PhysicsSystem';

export interface VehicleInput {
  throttle: number; // -1..1
  steer: number; // -1..1
}

/**
 * Lightweight server-authoritative Vehicle System (Phase 5).
 * Supports enter/exit, driver + passenger seat, steering, braking, collisions,
 * vehicle health, destruction ejection, and full multiplayer sync.
 */
export class VehicleSystem {
  public reset(state: BattleRoyaleState): void {
    const mapId = isServerMapId(state.mapId) ? state.mapId : 'green-valley';
    const spawns = SERVER_MAP_DEFS[mapId].vehicleSpawns;
    state.vehicles.clear();
    spawns.forEach((sp) => {
      const v = new VehicleState();
      v.id = sp.id;
      v.name = sp.name;
      v.x = sp.x;
      v.z = sp.z;
      v.y = getMapSupportGroundHeightServer(mapId, sp.x, sp.z);
      v.yaw = sp.yaw;
      v.speed = 0;
      v.health = SERVER_BALANCE.vehicle.maxHealth;
      v.maxHealth = SERVER_BALANCE.vehicle.maxHealth;
      v.destroyed = false;
      v.driverId = '';
      v.passengerId = '';
      state.vehicles.set(v.id, v);
    });
  }

  public toggleEnterExit(state: BattleRoyaleState, player: PlayerState): string | null {
    if (!player.alive) return null;

    // Exit current vehicle if inside
    if (player.vehicleId) {
      const v = state.vehicles.get(player.vehicleId);
      if (v) {
        if (v.driverId === player.sessionId) {
          v.driverId = '';
          v.speed *= 0.4;
        }
        if (v.passengerId === player.sessionId) v.passengerId = '';
        const exitSide = player.vehicleSeat === 'driver' ? -2.2 : 2.2;
        const ex = v.x + Math.cos(v.yaw) * exitSide;
        const ez = v.z - Math.sin(v.yaw) * exitSide;
        const mapId = isServerMapId(state.mapId) ? state.mapId : 'green-valley';
        const safe = resolveHorizontalCollisions(ex, v.y, ez, 0.55, 2.0, mapId);
        player.x = safe.x;
        player.z = safe.z;
        player.y = getMapSupportGroundHeightServer(mapId, safe.x, safe.z);
      }
      player.vehicleId = '';
      player.vehicleSeat = '';
      return 'Exited vehicle';
    }

    // Enter closest non-destroyed vehicle with open seat
    let best: VehicleState | null = null;
    let bestDist: number = SERVER_BALANCE.vehicle.interactRadius;
    state.vehicles.forEach((v) => {
      if (v.destroyed) return;
      if (v.driverId && v.passengerId) return;
      const d = Math.hypot(player.x - v.x, player.z - v.z);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    });

    if (!best) return null;
    const veh = best as VehicleState;
    if (!veh.driverId) {
      veh.driverId = player.sessionId;
      player.vehicleSeat = 'driver';
    } else if (!veh.passengerId) {
      veh.passengerId = player.sessionId;
      player.vehicleSeat = 'passenger';
    } else {
      return null;
    }

    player.vehicleId = veh.id;
    player.x = veh.x;
    player.y = veh.y + 0.5;
    player.z = veh.z;
    player.yaw = veh.yaw;
    return `Entered ${veh.name} (${player.vehicleSeat})`;
  }

  public removePlayer(state: BattleRoyaleState, player: PlayerState): void {
    if (!player.vehicleId) return;
    const v = state.vehicles.get(player.vehicleId);
    if (v) {
      if (v.driverId === player.sessionId) v.driverId = '';
      if (v.passengerId === player.sessionId) v.passengerId = '';
    }
    player.vehicleId = '';
    player.vehicleSeat = '';
  }

  public damageVehicle(state: BattleRoyaleState, vehicleId: string, amount: number): boolean {
    const v = state.vehicles.get(vehicleId);
    if (!v || v.destroyed || amount <= 0) return false;
    v.health = Math.max(0, v.health - amount);
    if (v.health <= 0) {
      v.destroyed = true;
      v.speed = 0;
      [v.driverId, v.passengerId].forEach((sid) => {
        if (!sid) return;
        const occupant = state.players.get(sid);
        if (occupant) {
          const mapId = isServerMapId(state.mapId) ? state.mapId : 'green-valley';
          occupant.vehicleId = '';
          occupant.vehicleSeat = '';
          occupant.y = getMapSupportGroundHeightServer(mapId, occupant.x, occupant.z);
        }
      });
      v.driverId = '';
      v.passengerId = '';
      return true;
    }
    return false;
  }

  public update(
    state: BattleRoyaleState,
    driverInputs: Map<string, VehicleInput>,
    dt: number
  ): void {
    const cfg = SERVER_BALANCE.vehicle;
    state.vehicles.forEach((v) => {
      if (v.destroyed) return;
      const inp = v.driverId ? driverInputs.get(v.driverId) : undefined;
      const throttle = Math.max(-1, Math.min(1, inp?.throttle ?? 0));
      const steer = Math.max(-1, Math.min(1, inp?.steer ?? 0));

      if (throttle > 0.05) {
        v.speed = Math.min(cfg.maxSpeed, v.speed + cfg.acceleration * throttle * dt);
      } else if (throttle < -0.05) {
        v.speed = Math.max(-cfg.reverseSpeed, v.speed + cfg.brakeRate * throttle * dt);
      } else {
        // Gentle rolling friction
        v.speed *= Math.exp(-3.4 * dt);
        if (Math.abs(v.speed) < 0.08) v.speed = 0;
      }

      if (Math.abs(v.speed) > 0.3) {
        const dirSign = v.speed >= 0 ? 1 : -1;
        v.yaw -= steer * cfg.turnRate * dirSign * Math.min(1, Math.abs(v.speed) / 6) * dt;
      }

      const fwdX = -Math.sin(v.yaw);
      const fwdZ = -Math.cos(v.yaw);
      const nx = v.x + fwdX * v.speed * dt;
      const nz = v.z + fwdZ * v.speed * dt;
      const mapId = isServerMapId(state.mapId) ? state.mapId : 'green-valley';
      const resolved = resolveHorizontalCollisions(nx, v.y, nz, 1.55, 1.8, mapId);

      if (Math.hypot(resolved.x - nx, resolved.z - nz) > 0.08) {
        v.speed *= -0.25;
      }
      v.x = resolved.x;
      v.z = resolved.z;
      v.y = getMapSupportGroundHeightServer(mapId, v.x, v.z);

      // Keep occupants synced inside the vehicle
      [v.driverId, v.passengerId].forEach((sid, idx) => {
        if (!sid) return;
        const p = state.players.get(sid);
        if (!p || !p.alive) {
          if (idx === 0) v.driverId = '';
          else v.passengerId = '';
          return;
        }
        const sideOffset = idx === 0 ? -0.52 : 0.52;
        p.x = v.x + Math.cos(v.yaw) * sideOffset;
        p.z = v.z - Math.sin(v.yaw) * sideOffset;
        p.y = v.y + 0.55;
        p.yaw = v.yaw + Math.PI;
        p.grounded = true;
      });
    });
  }
}
