import { SERVER_BALANCE } from '../config/balanceConfig';
import { getMapSupportGroundHeightServer, isServerMapId } from '../data/mapData';
import type { BattleRoyaleState, PlayerState } from '../schemas/BattleRoyaleState';

/**
 * Server-authoritative Airdrop Event System (Phase 5).
 * Drops special rare/epic loot crates inside the active safe zone with falling
 * physics, landing lock, and single-claim loot protection.
 */
export class AirdropSystem {
  private timer: number = SERVER_BALANCE.airdrop.firstDropSeconds;
  private dropCount = 0;

  public reset(state: BattleRoyaleState): void {
    this.timer = SERVER_BALANCE.airdrop.firstDropSeconds;
    this.dropCount = 0;
    const drop = state.airdrop;
    drop.id = '';
    drop.active = false;
    drop.landed = false;
    drop.opened = false;
    drop.x = 0;
    drop.y = SERVER_BALANCE.airdrop.spawnAltitude;
    drop.z = 0;
    drop.groundY = 5;
    drop.rewardWeaponId = 'sniper-rifle';
  }

  public spawnNow(state: BattleRoyaleState): void {
    this.dropCount += 1;
    const z = state.safeZone;
    const maxR = Math.max(4, Math.min(z.radius * 0.65, 34));
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * maxR;
    const x = Math.max(-38, Math.min(38, z.centerX + Math.cos(angle) * dist));
    const zPos = Math.max(-38, Math.min(38, z.centerZ + Math.sin(angle) * dist));

    const drop = state.airdrop;
    const mapId = isServerMapId(state.mapId) ? state.mapId : 'green-valley';
    drop.id = `airdrop-${this.dropCount}`;
    drop.x = Number(x.toFixed(2));
    drop.z = Number(zPos.toFixed(2));
    drop.groundY = getMapSupportGroundHeightServer(mapId, drop.x, drop.z);
    drop.y = drop.groundY + SERVER_BALANCE.airdrop.spawnAltitude;
    drop.landed = false;
    drop.opened = false;
    drop.active = true;
    drop.rewardWeaponId = this.dropCount % 2 === 1 ? 'sniper-rifle' : 'shotgun';
  }

  public update(
    state: BattleRoyaleState,
    dt: number,
    onEvent?: (text: string) => void
  ): void {
    if (state.phase !== 'active' && state.phase !== 'shrinking') return;
    const drop = state.airdrop;

    if (!drop.active) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.spawnNow(state);
        this.timer = SERVER_BALANCE.airdrop.intervalSeconds;
        onEvent?.(`AIRDROP incoming! Check your radar marker.`);
      }
      return;
    }

    if (!drop.landed) {
      drop.y = Math.max(drop.groundY, drop.y - SERVER_BALANCE.airdrop.fallSpeed * dt);
      if (drop.y <= drop.groundY + 0.05) {
        drop.y = drop.groundY;
        drop.landed = true;
        onEvent?.(`Airdrop crate landed — special epic loot available!`);
      }
    }
  }

  public tryClaim(state: BattleRoyaleState, player: PlayerState): string | null {
    const drop = state.airdrop;
    if (!player.alive || !drop.active || !drop.landed || drop.opened) return null;

    const dist = Math.hypot(player.x - drop.x, player.z - drop.z);
    if (dist > SERVER_BALANCE.airdrop.interactRadius) return null;

    // Atomically lock opened flag server-side so two players cannot double-claim
    drop.opened = true;
    drop.active = false;
    player.primaryWeaponId = drop.rewardWeaponId;
    player.activeSlot = 'primary';
    player.activeWeaponId = drop.rewardWeaponId;
    player.primaryAmmo = drop.rewardWeaponId === 'shotgun' ? 6 : 5;
    player.reserveHeavy = Math.min(40, player.reserveHeavy + 12);
    player.medkits = Math.min(3, player.medkits + 1);
    player.armorPlates = Math.min(4, player.armorPlates + 1);
    player.itemsCollected += 1;

    return `Airdrop claimed: ${drop.rewardWeaponId.toUpperCase()} + MEDKIT + ARMOR!`;
  }
}
