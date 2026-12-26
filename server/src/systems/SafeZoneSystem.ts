import { SERVER_MAP_DEFS, isServerMapId } from '../data/mapData';
import type { BattleRoyaleState, PlayerState } from '../schemas/BattleRoyaleState';
import { applyAuthoritativeDamage } from './CombatSystem';

interface ZoneStageConfig {
  waitSeconds: number;
  shrinkSeconds: number;
  nextRadius: number;
  damagePerSecond: number;
}

const ZONE_STAGES: ZoneStageConfig[] = [
  { waitSeconds: 18, shrinkSeconds: 22, nextRadius: 44, damagePerSecond: 3 },
  { waitSeconds: 15, shrinkSeconds: 18, nextRadius: 25, damagePerSecond: 6 },
  { waitSeconds: 12, shrinkSeconds: 16, nextRadius: 12, damagePerSecond: 10 },
  { waitSeconds: 10, shrinkSeconds: 14, nextRadius: 4, damagePerSecond: 15 },
];

/**
 * Server-authoritative shrinking safe zone controller.
 * Picks valid interior coordinates, broadcasts shrink phase timing, and applies
 * periodic damage to any player standing outside the zone perimeter.
 */
export class SafeZoneSystem {
  private startCenterX = 0;
  private startCenterZ = 0;
  private startRadius = 70;
  private shrinkElapsed = 0;
  private damageTickAccum = 0;

  public reset(state: BattleRoyaleState): void {
    const mapId = isServerMapId(state.mapId) ? state.mapId : 'green-valley';
    const mapDef = SERVER_MAP_DEFS[mapId];
    const z = state.safeZone;
    z.centerX = 0;
    z.centerZ = 0;
    z.radius = mapDef.initialZoneRadius;
    z.stage = 1;
    z.shrinking = false;
    z.phaseTimer = ZONE_STAGES[0].waitSeconds;
    z.damagePerSecond = ZONE_STAGES[0].damagePerSecond;

    this.pickNextCenter(z, ZONE_STAGES[0].nextRadius);
    this.shrinkElapsed = 0;
    this.damageTickAccum = 0;
  }

  private pickNextCenter(z: BattleRoyaleState['safeZone'], nextRadius: number): void {
    const maxOffset = Math.max(0, Math.min(z.radius - nextRadius, 46 - nextRadius));
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * maxOffset * 0.72;
    z.nextCenterX = Number((z.centerX + Math.cos(angle) * dist).toFixed(2));
    z.nextCenterZ = Number((z.centerZ + Math.sin(angle) * dist).toFixed(2));
    // Clamp gently inside main island interior
    const dFromOrigin = Math.hypot(z.nextCenterX, z.nextCenterZ);
    if (dFromOrigin > 32) {
      z.nextCenterX = Number(((z.nextCenterX / dFromOrigin) * 32).toFixed(2));
      z.nextCenterZ = Number(((z.nextCenterZ / dFromOrigin) * 32).toFixed(2));
    }
    z.nextRadius = nextRadius;
  }

  public update(
    state: BattleRoyaleState,
    dt: number,
    onZoneElimination?: (victim: PlayerState) => void
  ): void {
    if (state.phase !== 'active' && state.phase !== 'shrinking') return;

    const z = state.safeZone;
    const stageIdx = Math.min(ZONE_STAGES.length - 1, Math.max(0, z.stage - 1));
    const cfg = ZONE_STAGES[stageIdx];

    if (!z.shrinking) {
      z.phaseTimer = Math.max(0, z.phaseTimer - dt);
      state.phase = 'active';
      if (z.phaseTimer <= 0) {
        z.shrinking = true;
        state.phase = 'shrinking';
        z.phaseTimer = cfg.shrinkSeconds;
        this.startCenterX = z.centerX;
        this.startCenterZ = z.centerZ;
        this.startRadius = z.radius;
        this.shrinkElapsed = 0;
      }
    } else {
      this.shrinkElapsed += dt;
      const t = Math.min(1, this.shrinkElapsed / cfg.shrinkSeconds);
      z.centerX = this.startCenterX + (z.nextCenterX - this.startCenterX) * t;
      z.centerZ = this.startCenterZ + (z.nextCenterZ - this.startCenterZ) * t;
      z.radius = this.startRadius + (z.nextRadius - this.startRadius) * t;
      z.phaseTimer = Math.max(0, cfg.shrinkSeconds - this.shrinkElapsed);

      if (t >= 1) {
        z.shrinking = false;
        if (z.stage < ZONE_STAGES.length) {
          z.stage += 1;
          const nextCfg = ZONE_STAGES[z.stage - 1];
          z.damagePerSecond = nextCfg.damagePerSecond;
          z.phaseTimer = nextCfg.waitSeconds;
          this.pickNextCenter(z, nextCfg.nextRadius);
        } else {
          // Final tiny zone holds steady with max damage
          z.phaseTimer = 0;
          z.damagePerSecond = cfg.damagePerSecond;
        }
      }
    }

    // Track inSafeZone flag continuously + apply periodic damage every 1 second
    state.players.forEach((p) => {
      if (!p.alive) return;
      const dist = Math.hypot(p.x - z.centerX, p.z - z.centerZ);
      p.inSafeZone = dist <= z.radius;
    });

    this.damageTickAccum += dt;
    if (this.damageTickAccum >= 1.0) {
      this.damageTickAccum -= 1.0;
      state.players.forEach((p) => {
        if (!p.alive || p.inSafeZone) return;
        const res = applyAuthoritativeDamage(state, p, z.damagePerSecond, null);
        if (res.eliminated) {
          onZoneElimination?.(p);
        }
      });
    }
  }
}
