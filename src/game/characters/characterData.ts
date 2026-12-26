import type { CharacterDefinition, CharacterId } from '../types';
import { CHARACTER_GLB_PATHS } from '../models/glbLoader';
import { PALETTE } from '../materials/palette';

/**
 * Exactly FIVE original selectable human-like cartoon 3D characters:
 * 3 Female (NOVA, SHADOW, BLAZE) & 2 Male (TITAN, GHOST).
 */
export const CHARACTERS: CharacterDefinition[] = [
  {
    id: 'nova',
    name: 'NOVA',
    gender: 'female',
    role: 'BALANCED FIGHTER',
    weaponSpecialty: 'APEX-R1 Assault Rifle',
    startingWeaponId: 'assault-rifle',
    tagline: 'Adapt. Lead. Conquer.',
    description:
      'Female all-rounder with cyan-white tactical jacket, high ponytail, expressive eyes, and balanced speed, armor, and rifle precision.',
    accentColor: PALETTE.novaPrimary,
    secondaryColor: PALETTE.novaSecondary,
    glowColor: PALETTE.novaGlow,
    glbPath: CHARACTER_GLB_PATHS.nova,
    stats: { stealth: 74, power: 78, speed: 84, armor: 76 },
    traits: ['Female', 'High Ponytail', 'Assault Rifle Pro'],
  },
  {
    id: 'shadow',
    name: 'SHADOW',
    gender: 'female',
    role: 'SNIPER SPECIALIST',
    weaponSpecialty: 'STRATOS-S9 Sniper',
    startingWeaponId: 'sniper-rifle',
    tagline: 'One shot. Zero trace.',
    description:
      'Female precision marksman wearing a sleek plum-obsidian coat, asymmetric bob haircut, tactical half-scarf, and glowing violet optic lens.',
    accentColor: PALETTE.shadowSecondary,
    secondaryColor: PALETTE.shadowPrimary,
    glowColor: PALETTE.shadowGlow,
    glbPath: CHARACTER_GLB_PATHS.shadow,
    stats: { stealth: 95, power: 92, speed: 78, armor: 58 },
    traits: ['Female', 'Sleek Bob Cut', 'Sniper Specialist'],
  },
  {
    id: 'blaze',
    name: 'BLAZE',
    gender: 'female',
    role: 'FAST COMBAT SPECIALIST',
    weaponSpecialty: 'VIPER-S4 SMG',
    startingWeaponId: 'smg',
    tagline: 'Strike first. Outrun the storm.',
    description:
      'Female close-quarters sprinter sporting a cropped orange-crimson bomber jacket, twin fiery hair spikes/buns, fingerless gloves, and high-speed boots.',
    accentColor: PALETTE.blazePrimary,
    secondaryColor: PALETTE.blazeSecondary,
    glowColor: PALETTE.blazeGlow,
    glbPath: CHARACTER_GLB_PATHS.blaze,
    stats: { stealth: 62, power: 84, speed: 96, armor: 60 },
    traits: ['Female', 'Fiery Twin Buns', 'SMG Specialist'],
  },
  {
    id: 'titan',
    name: 'TITAN',
    gender: 'male',
    role: 'HEAVY COMBAT SPECIALIST',
    weaponSpecialty: 'THUNDER-8 Shotgun',
    startingWeaponId: 'shotgun',
    tagline: 'Unbreakable front line.',
    description:
      'Broad-shouldered male heavy trooper with sculpted square jaw, short dark fade haircut, thick blue-gunmetal exo-armor, and reinforced chest plating.',
    accentColor: PALETTE.titanPrimary,
    secondaryColor: PALETTE.titanSecondary,
    glowColor: PALETTE.titanGlow,
    glbPath: CHARACTER_GLB_PATHS.titan,
    stats: { stealth: 38, power: 90, speed: 58, armor: 98 },
    traits: ['Male', 'Heavy Exo-Armor', 'Shotgun Specialist'],
  },
  {
    id: 'ghost',
    name: 'GHOST',
    gender: 'male',
    role: 'AGILE FIGHTER',
    weaponSpecialty: 'VEX-9 & ION Blade',
    startingWeaponId: 'assault-rifle',
    tagline: 'Move like smoke.',
    description:
      'Lean athletic male recon fighter in silver-teal stealth vest, tousled dark-silver hair, tactical lower-face mask, utility belt, and agile boots.',
    accentColor: '#2ec4b6',
    secondaryColor: '#23313f',
    glowColor: '#80ffec',
    glbPath: CHARACTER_GLB_PATHS.ghost,
    stats: { stealth: 90, power: 72, speed: 94, armor: 64 },
    traits: ['Male', 'Tousled Silver Hair', 'Recon Agile'],
  },
];

export const CHARACTER_MAP: Record<CharacterId, CharacterDefinition> = CHARACTERS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<CharacterId, CharacterDefinition>
);
