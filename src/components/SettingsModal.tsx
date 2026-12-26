import { CAMERA_CONFIG } from '../game/camera/CameraSettings';
import { CONTROL_LEGEND } from '../game/input/ControlsConfig';
import type { QualityLevel } from '../game/types';
import { useGameStore } from '../store/useGameStore';
import { IconClose } from './Icons';

export function SettingsModal() {
  const open = useGameStore((s) => s.settingsOpen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const settings = useGameStore((s) => s.settings);
  const playerName = useGameStore((s) => s.playerName);
  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const setQuality = useGameStore((s) => s.setQuality);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Game, camera, and graphics settings"
      onClick={() => setSettingsOpen(false)}
    >
      <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-card__head">
          <div>
            <span className="eyebrow">SYSTEM CONFIG · SAVED LOCALLY</span>
            <h2>Settings & Controls</h2>
          </div>
          <button
            type="button"
            className="nav-pill nav-pill--icon"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close Settings"
          >
            <IconClose size={18} />
          </button>
        </div>

        <div className="modal-grid">
          <div>
            <div className="modal-section">
              <label className="modal-label" htmlFor="player-name-input">
                Player Name
              </label>
              <input
                id="player-name-input"
                type="text"
                className="text-input"
                maxLength={18}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="PLAYER 01"
              />
            </div>

            <div className="modal-section">
              <span className="modal-label">Graphics Quality</span>
              <div className="segmented-control">
                {(['low', 'medium', 'high'] as QualityLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`segmented-btn ${settings.quality === lvl ? 'segmented-btn--active' : ''}`}
                    onClick={() => setQuality(lvl)}
                  >
                    {lvl.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="modal-section modal-sliders">
              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Mouse Sensitivity</span>
                  <span>{settings.mouseSensitivity.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={CAMERA_CONFIG.minSensitivity}
                  max={CAMERA_CONFIG.maxSensitivity}
                  step={0.05}
                  value={settings.mouseSensitivity}
                  onChange={(e) => updateSettings({ mouseSensitivity: Number(e.target.value) })}
                />
              </label>

              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Camera Distance</span>
                  <span>{settings.cameraDistance.toFixed(1)} m</span>
                </div>
                <input
                  type="range"
                  min={CAMERA_CONFIG.minDistance}
                  max={CAMERA_CONFIG.maxDistance}
                  step={0.2}
                  value={settings.cameraDistance}
                  onChange={(e) => updateSettings({ cameraDistance: Number(e.target.value) })}
                />
              </label>

              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Camera Height</span>
                  <span>{settings.cameraHeight.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={CAMERA_CONFIG.minHeight}
                  max={CAMERA_CONFIG.maxHeight}
                  step={0.05}
                  value={settings.cameraHeight}
                  onChange={(e) => updateSettings({ cameraHeight: Number(e.target.value) })}
                />
              </label>

              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Master Volume</span>
                  <span>{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) => updateSettings({ masterVolume: Number(e.target.value) })}
                />
              </label>

              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Music Volume</span>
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

              <label className="slider-row">
                <div className="slider-row__head">
                  <span>SFX Volume</span>
                  <span>{Math.round(settings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
                />
              </label>
            </div>
          </div>

          <div>
            <div className="modal-section modal-toggles">
              <span className="modal-label">Options</span>
              <label className="toggle-row">
                <span>Invert Camera Y-Axis</span>
                <input
                  type="checkbox"
                  checked={settings.invertY}
                  onChange={(e) => updateSettings({ invertY: e.target.checked })}
                />
              </label>
              <label className="toggle-row">
                <span>Shadows</span>
                <input
                  type="checkbox"
                  checked={settings.showShadows}
                  onChange={(e) => updateSettings({ showShadows: e.target.checked })}
                />
              </label>
              <label className="toggle-row">
                <span>Animated Clouds</span>
                <input
                  type="checkbox"
                  checked={settings.showClouds}
                  onChange={(e) => updateSettings({ showClouds: e.target.checked })}
                />
              </label>
              <label className="toggle-row">
                <span>Region Pins in Explorer</span>
                <input
                  type="checkbox"
                  checked={settings.showRegionLabels}
                  onChange={(e) => updateSettings({ showRegionLabels: e.target.checked })}
                />
              </label>
              <label className="toggle-row">
                <span>Show Collision Bounds</span>
                <input
                  type="checkbox"
                  checked={settings.showColliders}
                  onChange={(e) => updateSettings({ showColliders: e.target.checked })}
                />
              </label>
              <label className="toggle-row">
                <span>Auto-Rotate Character Preview</span>
                <input
                  type="checkbox"
                  checked={settings.autoRotatePreview}
                  onChange={(e) => updateSettings({ autoRotatePreview: e.target.checked })}
                />
              </label>
              <label className="toggle-row">
                <span>Smooth Camera Damping</span>
                <input
                  type="checkbox"
                  checked={settings.cameraDamping}
                  onChange={(e) => updateSettings({ cameraDamping: e.target.checked })}
                />
              </label>
              <label className="toggle-row">
                <span>Mute All Audio</span>
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) =>
                    updateSettings({ muted: e.target.checked, soundEnabled: !e.target.checked })
                  }
                />
              </label>
              <label className="toggle-row">
                <span>Background Music</span>
                <input
                  type="checkbox"
                  checked={settings.musicEnabled}
                  onChange={(e) => updateSettings({ musicEnabled: e.target.checked })}
                />
              </label>
              <label className="toggle-row">
                <span>Sound Effects</span>
                <input
                  type="checkbox"
                  checked={settings.sfxEnabled}
                  onChange={(e) => updateSettings({ sfxEnabled: e.target.checked })}
                />
              </label>
            </div>

            <div className="modal-section">
              <span className="modal-label">Controls Reference</span>
              <div className="legend-list">
                {CONTROL_LEGEND.slice(0, 9).map((entry) => (
                  <div key={entry.keys} className="legend-row">
                    <kbd>{entry.keys}</kbd>
                    <span>{entry.action}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="modal-card__foot">
          <button
            type="button"
            className="btn btn--cyan"
            onClick={() => setSettingsOpen(false)}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
