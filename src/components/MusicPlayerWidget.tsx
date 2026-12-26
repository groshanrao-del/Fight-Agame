import { useEffect, useState } from 'react';
import { musicManager } from '../game/audio/MusicManager';
import type { MusicTrackDefinition } from '../game/audio/musicTracks';
import { useDeviceProfile } from '../game/platform/deviceDetection';
import { useGameStore } from '../store/useGameStore';
import { IconSettings } from './Icons';

/**
 * Compact non-intrusive floating Music Player pill displaying:
 * - Current soundtrack title & animated equalizer state
 * - Quick Music On/Off toggle
 * - Compact Volume popover slider
 * - Shortcut to full Audio Settings modal
 */
export function MusicPlayerWidget() {
  const [track, setTrack] = useState<MusicTrackDefinition | null>(() =>
    musicManager.getCurrentTrack()
  );
  const [expanded, setExpanded] = useState(false);

  const screen = useGameStore((s) => s.screen);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const device = useDeviceProfile();

  useEffect(() => {
    return musicManager.subscribe((next) => setTrack(next));
  }, []);

  const isPlaying = settings.musicEnabled && !settings.muted && Boolean(track);

  // Move slightly higher during live combat screens so it never crowds weapon slots
  const isGameplay =
    screen === 'play' || screen === 'multiplayer-play' || screen === 'campaign-play';

  // Hide floating music pill on mobile/tablet during live gameplay (audio controls remain in Pause -> Settings)
  if (isGameplay && (device.deviceType === 'phone' || device.deviceType === 'tablet')) {
    return null;
  }

  return (
    <div
      className={`music-widget ${isGameplay ? 'music-widget--gameplay' : ''}`}
      aria-label="Music player controls"
    >
      {expanded && (
        <div className="music-widget__popover">
          <div className="music-widget__meta">
            <strong>{track?.title ?? 'Idle'}</strong>
            <small>{track?.style ?? 'Audio Ready'}</small>
          </div>
          <label className="slider-row">
            <div className="slider-row__head">
              <span>MUSIC</span>
              <span>{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => updateSettings({ musicVolume: Number(e.target.value) })}
            />
          </label>
          <button
            type="button"
            className="mini-action-btn"
            onClick={() => updateSettings({ muted: !settings.muted, soundEnabled: settings.muted })}
          >
            {settings.muted ? 'UNMUTE ALL' : 'MUTE ALL'}
          </button>
        </div>
      )}

      <div className="music-widget__pill">
        <button
          type="button"
          className={`music-eq-btn ${isPlaying ? 'music-eq-btn--active' : ''}`}
          onClick={() => updateSettings({ musicEnabled: !settings.musicEnabled })}
          title={settings.musicEnabled ? 'Turn music off' : 'Turn music on'}
          aria-label={settings.musicEnabled ? 'Disable background music' : 'Enable background music'}
        >
          <span className="eq-bar eq-bar--1" />
          <span className="eq-bar eq-bar--2" />
          <span className="eq-bar eq-bar--3" />
        </button>

        <button
          type="button"
          className="music-widget__title"
          onClick={() => setExpanded((v) => !v)}
          title="Adjust music volume"
        >
          <span>{isPlaying ? track?.title : settings.muted ? 'MUTED' : 'MUSIC OFF'}</span>
        </button>

        <button
          type="button"
          className="music-widget__icon-btn"
          onClick={() => setSettingsOpen(true)}
          title="Open audio settings"
          aria-label="Open audio settings"
        >
          <IconSettings size={13} />
        </button>
      </div>
    </div>
  );
}
