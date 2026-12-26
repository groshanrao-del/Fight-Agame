import type { MutableRefObject, ReactNode } from 'react';
import type { CharacterRigRefs } from '../animations/AnimationController';
import type { CharacterId } from '../types';
import { BlazeCharacter } from './BlazeCharacter';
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
 * Central dispatcher mapping each `CharacterId` to its dedicated articulated component.
 * Swap individual entries with GLB-backed wrappers in future phases.
 */
export function CharacterRenderer({
  characterId,
  isSelected = false,
  showGroundRing = true,
  rigRef,
  rightHandSlot,
}: CharacterRendererProps) {
  switch (characterId) {
    case 'shadow':
      return <ShadowCharacter isSelected={isSelected} showGroundRing={showGroundRing} rigRef={rigRef} rightHandSlot={rightHandSlot} />;
    case 'blaze':
      return <BlazeCharacter isSelected={isSelected} showGroundRing={showGroundRing} rigRef={rigRef} rightHandSlot={rightHandSlot} />;
    case 'titan':
      return <TitanCharacter isSelected={isSelected} showGroundRing={showGroundRing} rigRef={rigRef} rightHandSlot={rightHandSlot} />;
    case 'nova':
      return <NovaCharacter isSelected={isSelected} showGroundRing={showGroundRing} rigRef={rigRef} rightHandSlot={rightHandSlot} />;
  }
}
