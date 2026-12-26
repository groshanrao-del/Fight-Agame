import { Schema, MapSchema, type } from '@colyseus/schema';

export type MatchPhase =
  | 'waiting'
  | 'countdown'
  | 'starting'
  | 'active'
  | 'shrinking'
  | 'ended';

export class PlayerState extends Schema {
  @type('string') sessionId: string = '';
  @type('string') userId: string = ''; // Linked account ID (if signed in)
  @type('string') name: string = 'Player';
  @type('string') characterId: string = 'shadow';
  @type('string') skinId: string = 'default';

  // Position & rotation (server-authoritative)
  @type('number') x: number = 0;
  @type('number') y: number = 5;
  @type('number') z: number = 26;
  @type('number') yaw: number = Math.PI;
  @type('number') pitch: number = 0;

  // Movement & animation sync
  @type('string') movementMode: string = 'IDLE';
  @type('string') animState: string = 'IDLE';
  @type('boolean') grounded: boolean = true;
  @type('boolean') crouching: boolean = false;
  @type('boolean') isAiming: boolean = false;
  @type('string') vehicleId: string = '';
  @type('string') vehicleSeat: string = ''; // 'driver' | 'passenger' | ''

  // Vitals (server-authoritative)
  @type('number') health: number = 100;
  @type('number') maxHealth: number = 100;
  @type('number') armor: number = 50;
  @type('number') maxArmor: number = 100;
  @type('boolean') alive: boolean = true;
  @type('boolean') connected: boolean = true;
  @type('boolean') inSafeZone: boolean = true;
  @type('boolean') inHazardZone: boolean = false;

  // Weapon & ammo (server-authoritative)
  @type('string') activeSlot: string = 'primary';
  @type('string') activeWeaponId: string = 'assault-rifle';
  @type('number') primaryAmmo: number = 30;
  @type('number') secondaryAmmo: number = 15;
  @type('string') primaryWeaponId: string = 'assault-rifle';
  @type('string') secondaryWeaponId: string = 'pistol';
  @type('number') reserveLight: number = 45;
  @type('number') reserveMedium: number = 90;
  @type('number') reserveHeavy: number = 15;
  @type('boolean') isReloading: boolean = false;
  @type('number') medkits: number = 1;
  @type('number') bandages: number = 3;
  @type('number') armorPlates: number = 1;
  @type('boolean') isHealing: boolean = false;

  // Lobby & Match Results
  @type('boolean') ready: boolean = false;
  @type('boolean') isHost: boolean = false;
  @type('number') eliminations: number = 0;
  @type('number') damageDealt: number = 0;
  @type('number') itemsCollected: number = 0;
  @type('number') placement: number = 0;
  @type('number') survivalTime: number = 0;
}

export class SafeZoneState extends Schema {
  @type('number') centerX: number = 0;
  @type('number') centerZ: number = 0;
  @type('number') radius: number = 70;
  @type('number') nextCenterX: number = 0;
  @type('number') nextCenterZ: number = 0;
  @type('number') nextRadius: number = 45;
  @type('number') stage: number = 1;
  @type('boolean') shrinking: boolean = false;
  @type('number') phaseTimer: number = 15;
  @type('number') damagePerSecond: number = 4;
}

export class SupplyItemState extends Schema {
  @type('string') id: string = '';
  @type('string') category: string = 'ammo'; // 'ammo' | 'consumable' | 'weapon' | 'container'
  @type('string') itemKey: string = 'medium';
  @type('string') rarity: string = 'common'; // 'common' | 'rare' | 'epic'
  @type('number') amount: number = 1;
  @type('number') x: number = 0;
  @type('number') z: number = 0;
  @type('boolean') collected: boolean = false;
}

export class AirdropState extends Schema {
  @type('string') id: string = '';
  @type('number') x: number = 0;
  @type('number') y: number = 58;
  @type('number') z: number = 0;
  @type('number') groundY: number = 5;
  @type('boolean') landed: boolean = false;
  @type('boolean') opened: boolean = false;
  @type('boolean') active: boolean = false;
  @type('string') rewardWeaponId: string = 'sniper-rifle';
}

export class VehicleState extends Schema {
  @type('string') id: string = '';
  @type('string') name: string = 'SAND BUGGY';
  @type('number') x: number = 0;
  @type('number') y: number = 5;
  @type('number') z: number = 28;
  @type('number') yaw: number = 0;
  @type('number') speed: number = 0;
  @type('number') health: number = 220;
  @type('number') maxHealth: number = 220;
  @type('boolean') destroyed: boolean = false;
  @type('string') driverId: string = '';
  @type('string') passengerId: string = '';
}

export class BattleRoyaleState extends Schema {
  @type('string') roomCode: string = '';
  @type('string') mapId: string = 'green-valley';
  @type('string') mapName: string = 'GREEN VALLEY';
  @type('boolean') isPrivate: boolean = false;
  @type('string') hostSessionId: string = '';
  @type('string') phase: string = 'waiting';
  @type('number') phaseTimer: number = 0;
  @type('number') matchElapsed: number = 0;
  @type('number') aliveCount: number = 0;
  @type('number') totalMatchPlayers: number = 0;
  @type('number') minPlayers: number = 2;
  @type('number') maxPlayers: number = 5;
  @type('string') winnerSessionId: string = '';
  @type('string') winnerName: string = '';
  @type('string') winnerCharacterId: string = '';
  @type('string') endReason: string = '';
  @type(SafeZoneState) safeZone: SafeZoneState = new SafeZoneState();
  @type(AirdropState) airdrop: AirdropState = new AirdropState();
  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
  @type({ map: SupplyItemState }) supplies = new MapSchema<SupplyItemState>();
  @type({ map: VehicleState }) vehicles = new MapSchema<VehicleState>();
}
