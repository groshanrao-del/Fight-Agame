import { Suspense, lazy, useEffect } from 'react';
import { LoadingScreen } from './components/LoadingScreen';
import { MusicPlayerWidget } from './components/MusicPlayerWidget';
import { OrientationAndNetworkBanner } from './components/OrientationBanner';
import { SettingsModal } from './components/SettingsModal';
import { soundFx } from './game/effects/SoundEffects';
import { registerKeyBindingProvider } from './game/input/InputManager';
import { useDocumentTitle } from './hooks/useDocumentTitle';
import { useMusicDirector } from './hooks/useMusicDirector';
import { useDeviceProfile } from './game/platform/deviceDetection';
import { useSessionStore } from './store/useSessionStore';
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
  const initSession = useSessionStore((s) => s.initSession);
  const device = useDeviceProfile();

  useDocumentTitle(screen);
  useMusicDirector();

  // Restore saved authenticated session & bind customizable desktop keys
  useEffect(() => {
    registerKeyBindingProvider(() => useGameStore.getState().settings.keyBindings);
    initSession();
  }, [initSession]);

  // Sync full audio mixer volumes & independent toggles live
  useEffect(() => {
    const isMuted = Boolean(settings.muted || !settings.soundEnabled);
    soundFx.enabled = !isMuted && settings.sfxEnabled;
    soundFx.setVolumes({
      master: settings.masterVolume,
      music: settings.musicVolume,
      sfx: settings.sfxVolume,
      muted: isMuted,
      musicEnabled: settings.musicEnabled,
      sfxEnabled: settings.sfxEnabled,
    });
  }, [
    settings.soundEnabled,
    settings.muted,
    settings.musicEnabled,
    settings.sfxEnabled,
    settings.masterVolume,
    settings.musicVolume,
    settings.sfxVolume,
  ]);

  return (
    <div
      className="app-root"
      data-device={device.deviceType}
      data-orientation={device.isPortrait ? 'portrait' : 'landscape'}
      data-touch={device.hasTouch ? 'true' : 'false'}
    >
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

      <OrientationAndNetworkBanner />
      <MusicPlayerWidget />
      <SettingsModal />
    </div>
  );
}

export default App;
