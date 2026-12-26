import type { MutableRefObject, ReactNode } from 'react';
import type { CharacterRigRefs } from '../animations/AnimationController';
import type { CharacterId } from '../types';
import { BlazeCharacter } from './BlazeCharacter';
import { GhostCharacter } from './GhostCharacter';
import { NovaCharacter } from './NovaCharacter';
import { ShadowCharacter } from './ShadowCharacter';
import { TitanCharacter } from './TitanCharacter';

interface CharacterRendererProps {
  characterId: CharacterId;
  isSelected?: boolean;
  showGroundRing?: boolean;
  rigRef?: MutableRefObject<CharacterRigRefs>;
  rightHandSlot?: ReactNode;
}

/**
 * Dispatches each of the FIVE unique human-like cartoon characters:
 * NOVA (F), SHADOW (F), BLAZE (F), TITAN (M), GHOST (M).
 */
export function CharacterRenderer({
  characterId,
  isSelected = false,
  showGroundRing = true,
  rigRef,
  rightHandSlot,
}: CharacterRendererProps) {
  switch (characterId) {
    case 'nova':
      return <NovaCharacter isSelected={isSelected} showGroundRing={showGroundRing} rigRef={rigRef} rightHandSlot={rightHandSlot} />;
    case 'shadow':
      return <ShadowCharacter isSelected={isSelected} showGroundRing={showGroundRing} rigRef={rigRef} rightHandSlot={rightHandSlot} />;
    case 'blaze':
      return <BlazeCharacter isSelected={isSelected} showGroundRing={showGroundRing} rigRef={rigRef} rightHandSlot={rightHandSlot} />;
    case 'titan':
      return <TitanCharacter isSelected={isSelected} showGroundRing={showGroundRing} rigRef={rigRef} rightHandSlot={rightHandSlot} />;
    case 'ghost':
      return <GhostCharacter isSelected={isSelected} showGroundRing={showGroundRing} rigRef={rigRef} rightHandSlot={rightHandSlot} />;
  }
}
