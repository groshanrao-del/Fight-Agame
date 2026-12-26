import type { CharacterDefinition, CharacterId } from '../types';
import { CHARACTER_GLB_PATHS } from '../models/glbLoader';
import { PALETTE } from '../materials/palette';

export const CHARACTERS: CharacterDefinition[] = [
  {
    id: 'shadow',
    name: 'SHADOW',
    role: 'STEALTH OPERATIVE',
    tagline: 'Silent. Unseen. Relentless.',
    description:
      'A nocturnal tactical specialist cloaked in matte obsidian armor and glowing violet optics. Excels at flanking through cover and vanishing in dark terrain.',
    accentColor: PALETTE.shadowSecondary,
    secondaryColor: PALETTE.shadowPrimary,
    glowColor: PALETTE.shadowGlow,
    glbPath: CHARACTER_GLB_PATHS.shadow,
    stats: {
      stealth: 96,
      power: 68,
      speed: 84,
      armor: 56,
    },
    traits: ['Stealth Cowl', 'Violet Visor', 'Twin Shadow Pods'],
  },
  {
    id: 'blaze',
    name: 'BLAZE',
    role: 'ASSAULT STRIKER',
    tagline: 'Strike fast. Burn bright.',
    description:
      'An aggressive front-line athlete clad in fiery orange and crimson combat gear. Built for bold pushes, explosive tempo, and unmistakable presence.',
    accentColor: PALETTE.blazePrimary,
    secondaryColor: PALETTE.blazeSecondary,
    glowColor: PALETTE.blazeGlow,
    glbPath: CHARACTER_GLB_PATHS.blaze,
    stats: {
      stealth: 48,
      power: 94,
      speed: 88,
      armor: 66,
    },
    traits: ['Flame Jacket', 'Impact Gauntlets', 'Solar Core'],
  },
  {
    id: 'titan',
    name: 'TITAN',
    role: 'HEAVY VANGUARD',
    tagline: 'Hold the line. Break the front.',
    description:
      'A powerhouse defender encased in reinforced blue and gunmetal-grey plating. Broad hexagonal pauldrons and a high-output reactor anchor any squad.',
    accentColor: PALETTE.titanPrimary,
    secondaryColor: PALETTE.titanSecondary,
    glowColor: PALETTE.titanGlow,
    glbPath: CHARACTER_GLB_PATHS.titan,
    stats: {
      stealth: 36,
      power: 86,
      speed: 52,
      armor: 98,
    },
    traits: ['Hex Pauldrons', 'Heavy Greaves', 'Reactor Pack'],
  },
  {
    id: 'nova',
    name: 'NOVA',
    role: 'AGILE SCOUT',
    tagline: 'Beyond the horizon.',
    description:
      'An aerodynamic futuristic runner wearing sleek cyan and crisp white composite armor. Lightweight fin thrusters keep her light on her feet across every biome.',
    accentColor: PALETTE.novaPrimary,
    secondaryColor: PALETTE.novaSecondary,
    glowColor: PALETTE.novaGlow,
    glbPath: CHARACTER_GLB_PATHS.nova,
    stats: {
      stealth: 72,
      power: 64,
      speed: 98,
      armor: 58,
    },
    traits: ['Aero Visor', 'Fin Thrusters', 'Cyan Pulse Trim'],
  },
];

export const CHARACTER_MAP: Record<CharacterId, CharacterDefinition> = CHARACTERS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<CharacterId, CharacterDefinition>
);
