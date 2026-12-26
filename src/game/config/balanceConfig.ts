/**
 * Centralized gameplay balancing configuration (Phase 5).
 * Mirrors `server/src/config/balanceConfig.ts` for client UI & solo range consistency.
 */
export const GAME_BALANCE = {
  player: {
    maxHealth: 100,
    maxArmor: 100,
    startingArmor: 50,
    armorAbsorptionRatio: 0.5,
  },
  weapons: {
    globalDamageMultiplier: 1.0,
    shotgunPellets: 6,
    shotgunPelletSpread: 0.085,
  },
  zone: {
    damageMultiplier: 1.0,
    firstWaitSeconds: 18,
  },
  airdrop: {
    firstDropSeconds: 20,
    intervalSeconds: 45,
    fallSpeed: 6.5,
    spawnAltitude: 58,
  },
  loot: {
    rarityWeights: {
      common: 0.58,
      rare: 0.3,
      epic: 0.12,
    },
  },
  vehicle: {
    maxHealth: 220,
    maxSpeed: 18.5,
    reverseSpeed: 7.5,
    acceleration: 20,
    brakeRate: 26,
    turnRate: 2.25,
    seats: 2,
  },
} as const;
