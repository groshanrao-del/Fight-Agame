import { Suspense, lazy, useEffect } from 'react';
import { LoadingScreen } from './components/LoadingScreen';
import { SettingsModal } from './components/SettingsModal';
import { soundFx } from './game/effects/SoundEffects';
import { useDocumentTitle } from './hooks/useDocumentTitle';
import { useMultiplayerStore } from './multiplayer/useMultiplayerStore';
import { useAuthStore } from './store/useAuthStore';
import { useGameStore } from './store/useGameStore';

const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const CharacterSelectPage = lazy(() =>
  import('./pages/CharacterSelectPage').then((m) => ({ default: m.CharacterSelectPage }))
);
const EnvironmentPreviewPage = lazy(() =>
  import('./pages/EnvironmentPreviewPage').then((m) => ({ default: m.EnvironmentPreviewPage }))
);
const PlayPage = lazy(() =>
  import('./pages/PlayPage').then((m) => ({ default: m.PlayPage }))
);
const LobbyPage = lazy(() =>
  import('./pages/LobbyPage').then((m) => ({ default: m.LobbyPage }))
);
const MultiplayerPlayPage = lazy(() =>
  import('./pages/MultiplayerPlayPage').then((m) => ({ default: m.MultiplayerPlayPage }))
);
const WebsitePage = lazy(() =>
  import('./pages/WebsitePage').then((m) => ({ default: m.WebsitePage }))
);
const LevelSelectPage = lazy(() =>
  import('./pages/LevelSelectPage').then((m) => ({ default: m.LevelSelectPage }))
);
const CampaignPlayPage = lazy(() =>
  import('./pages/CampaignPlayPage').then((m) => ({ default: m.CampaignPlayPage }))
);
const MapSelectPage = lazy(() =>
  import('./pages/MapSelectPage').then((m) => ({ default: m.MapSelectPage }))
);

export function App() {
  const screen = useGameStore((s) => s.screen);
  const settings = useGameStore((s) => s.settings);
  const mpPhase = useMultiplayerStore((s) => s.phase);
  const winnerSessionId = useMultiplayerStore((s) => s.winnerSessionId);
  const mySessionId = useMultiplayerStore((s) => s.mySessionId);
  const initSession = useAuthStore((s) => s.initSession);

  useDocumentTitle(screen);

  // Restore saved authenticated session silently on app boot
  useEffect(() => {
    initSession();
  }, [initSession]);

  // Sync Phase 9 audio mixer volumes live
  useEffect(() => {
    soundFx.enabled = settings.soundEnabled;
    soundFx.setVolumes({
      master: settings.masterVolume,
      music: settings.musicVolume,
      sfx: settings.sfxVolume,
      muted: !settings.soundEnabled,
    });
  }, [settings.soundEnabled, settings.masterVolume, settings.musicVolume, settings.sfxVolume]);

  // Switch procedural background music mood by screen / match outcome
  useEffect(() => {
    if (screen === 'home' || screen === 'characters' || screen === 'environment' || screen === 'portal') {
      soundFx.setMusicMood('menu');
    } else if (screen === 'lobby') {
      soundFx.setMusicMood('lobby');
    } else if (screen === 'multiplayer-play' && mpPhase === 'ended') {
      soundFx.setMusicMood(winnerSessionId === mySessionId ? 'victory' : 'defeat');
    } else {
      soundFx.setMusicMood('match');
    }
  }, [screen, mpPhase, winnerSessionId, mySessionId]);

  return (
    <div className="app-root">
      <Suspense fallback={<LoadingScreen />}>
        {screen === 'home' && <HomePage />}
        {screen === 'characters' && <CharacterSelectPage />}
        {screen === 'environment' && <EnvironmentPreviewPage />}
        {screen === 'play' && <PlayPage />}
        {screen === 'lobby' && <LobbyPage />}
        {screen === 'multiplayer-play' && <MultiplayerPlayPage />}
        {screen === 'portal' && <WebsitePage />}
        {screen === 'levels' && <LevelSelectPage />}
        {screen === 'campaign-play' && <CampaignPlayPage />}
        {screen === 'maps' && <MapSelectPage />}
      </Suspense>

      <SettingsModal />
    </div>
  );
}

export default App;
