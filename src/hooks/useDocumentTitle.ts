import { useEffect } from 'react';
import type { AppScreen } from '../game/types';

const TITLES: Record<AppScreen, string> = {
  home: 'BATTLE ROYALE — Hub',
  characters: 'Characters — BATTLE ROYALE',
  environment: 'Island Explorer — BATTLE ROYALE',
  play: 'Solo Training Range — BATTLE ROYALE',
  lobby: 'Multiplayer Lobby — BATTLE ROYALE',
  'multiplayer-play': 'Live Match — BATTLE ROYALE',
  portal: 'Website & Leaderboards — BATTLE ROYALE',
  levels: 'Campaign Levels — BATTLE ROYALE',
  'campaign-play': 'Mission Active — BATTLE ROYALE',
  maps: 'Map Progression — BATTLE ROYALE',
};

export function useDocumentTitle(screen: AppScreen): void {
  useEffect(() => {
    document.title = TITLES[screen];
  }, [screen]);
}
