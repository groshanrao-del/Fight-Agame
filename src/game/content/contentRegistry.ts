/**
 * Phase 12 Post-Launch Content Registry.
 * Central catalog allowing future maps, heroes, weapons, skins, vehicles, and
 * game modes to plug in cleanly without rewriting core engine systems.
 */
export interface GameModeDef {
  id: string;
  name: string;
  status: 'active' | 'planned';
  maxPlayers: number;
  description: string;
}

export const GAME_MODES_REGISTRY: GameModeDef[] = [
  {
    id: 'battle-royale-solo',
    name: 'Battle Royale (2–5 Online)',
    status: 'active',
    maxPlayers: 5,
    description: 'Authoritative multiplayer match with shrinking safe zone, airdrops & vehicles.',
  },
  {
    id: 'practice-range',
    name: 'Practice Range (Solo)',
    status: 'active',
    maxPlayers: 1,
    description: 'Test all 6 weapons, movement mechanics, healing & respawning targets offline.',
  },
  {
    id: 'duo',
    name: 'Duo (Planned)',
    status: 'planned',
    maxPlayers: 10,
    description: 'Two-player team matchmaking architecture scaffold (not yet enabled).',
  },
  {
    id: 'squad',
    name: 'Squad (Planned)',
    status: 'planned',
    maxPlayers: 16,
    description: 'Four-player squad battle royale scaffold (not yet enabled).',
  },
  {
    id: 'tdm',
    name: 'Team Deathmatch (Planned)',
    status: 'planned',
    maxPlayers: 8,
    description: 'Fast respawn arena combat mode scaffold (not yet enabled).',
  },
];

export const FUTURE_MAPS_REGISTRY = [
  { id: 'island-v1', name: 'Emerald Island', regions: 5, status: 'active' as const },
  { id: 'arctic-outpost', name: 'Frostbite Outpost', regions: 4, status: 'planned' as const },
  { id: 'volcano-atoll', name: 'Cinder Atoll', regions: 5, status: 'planned' as const },
];

export const UPDATE_NOTES = [
  { version: '0.4.0', title: 'Phases 1–12 Master Foundation', notes: '6 weapon classes, loot crates, airdrops, buggies, auth/profiles/leaderboards, XP/missions/battle pass, procedural music & SFX, mobile touch HUD, and deployment configs.' },
  { version: '0.3.0', title: 'Colyseus Multiplayer & Safe Zone', notes: 'Authoritative 2–5 player matches, room codes, matchmaking, radar minimap, and winner screen.' },
  { version: '0.2.0', title: 'Player Mechanics & Combat', notes: 'Third-person controller, unique character animations, weapons, damage, health, and training range.' },
];
