import type { ConsumableType } from '../types';

export interface ConsumableDefinition {
  id: ConsumableType;
  name: string;
  restoreHealth: number;
  restoreArmor: number;
  useDuration: number; // Seconds
  maxStack: number;
  color: string;
  accentColor: string;
  description: string;
}

export const CONSUMABLE_CONFIGS: Record<ConsumableType, ConsumableDefinition> = {
  medkit: {
    id: 'medkit',
    name: 'MEDKIT',
    restoreHealth: 75,
    restoreArmor: 0,
    useDuration: 2.2,
    maxStack: 3,
    color: '#f4f8fc',
    accentColor: '#e84855',
    description: 'Restores 75 HP after a brief patch-up.',
  },
  bandage: {
    id: 'bandage',
    name: 'BANDAGE',
    restoreHealth: 25,
    restoreArmor: 0,
    useDuration: 1.15,
    maxStack: 6,
    color: '#f6efe2',
    accentColor: '#41d194',
    description: 'Quick wrap restoring 25 HP.',
  },
  armorPlate: {
    id: 'armorPlate',
    name: 'ARMOR PLATE',
    restoreHealth: 0,
    restoreArmor: 50,
    useDuration: 1.65,
    maxStack: 4,
    color: '#203b59',
    accentColor: '#36d1ff',
    description: 'Reinforces shields by +50 Armor.',
  },
};

export interface HealingTaskState {
  active: boolean;
  type: ConsumableType | null;
  elapsed: number;
  duration: number;
}

export function createHealingTaskState(): HealingTaskState {
  return {
    active: false,
    type: null,
    elapsed: 0,
    duration: 0,
  };
}
