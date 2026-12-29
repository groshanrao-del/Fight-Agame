import { useEffect, useState } from 'react';
import { CAMERA_CONFIG } from '../game/camera/CameraSettings';
import {
  CONTROL_LEGEND,
  REBINDABLE_ACTIONS,
  formatKeyCode,
} from '../game/input/ControlsConfig';
import { useDeviceProfile } from '../game/platform/deviceDetection';
import type { BindableAction, QualityLevel } from '../game/types';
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
  const device = useDeviceProfile();

  const [rebinding, setRebinding] = useState<BindableAction | null>(null);

  useEffect(() => {
    if (!rebinding) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape' && rebinding !== 'pause') {
        setRebinding(null);
        return;
      }
      updateSettings({
        keyBindings: {
          ...settings.keyBindings,
          [rebinding]: e.code,
        },
      });
      setRebinding(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [rebinding, settings.keyBindings, updateSettings]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Game, camera, touch, audio, and graphics settings"
      onClick={() => {
        setRebinding(null);
        setSettingsOpen(false);
      }}
    >
      <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-card__head">
          <div>
            <span className="eyebrow">
              {device.deviceType.toUpperCase()} · {device.os.toUpperCase()} · {device.browser.toUpperCase()} · SAVED LOCALLY
            </span>
            <h2>Settings &amp; Controls</h2>
          </div>
          <button
            type="button"
            className="nav-pill nav-pill--icon"
            onClick={() => {
              setRebinding(null);
              setSettingsOpen(false);
            }}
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
              <div className="settings-label-row">
                <span className="modal-label" style={{ marginBottom: 0 }}>Graphics Quality</span>
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => setQuality(device.recommendedQuality)}
                >
                  Auto ({device.recommendedQuality.toUpperCase()})
                </button>
              </div>
              <div className="segmented-control segmented-control--4">
                {(['low', 'medium', 'high', 'ultra'] as QualityLevel[]).map((lvl) => (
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
                  <span>ADS / Scope Sensitivity</span>
                  <span>{settings.adsSensitivity.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1.6}
                  step={0.05}
                  value={settings.adsSensitivity}
                  onChange={(e) => updateSettings({ adsSensitivity: Number(e.target.value) })}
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

            {/* Mobile & Tablet Touch Control Customization */}
            <div className="modal-section modal-sliders">
              <span className="modal-label">Touch Controls (Phone &amp; Tablet)</span>
              <div className="segmented-control" style={{ marginBottom: 8 }}>
                {(['right', 'left'] as const).map((hand) => (
                  <button
                    key={hand}
                    type="button"
                    className={`segmented-btn ${settings.touchHandedness === hand ? 'segmented-btn--active' : ''}`}
                    onClick={() => updateSettings({ touchHandedness: hand })}
                  >
                    {hand === 'right' ? 'RIGHT-HANDED' : 'LEFT-HANDED'}
                  </button>
                ))}
              </div>
              <span className="modal-label" style={{ marginTop: 4 }}>Mobile ADS Mode</span>
              <div className="segmented-control" style={{ marginBottom: 8 }}>
                {(['hold', 'toggle'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`segmented-btn ${settings.mobileAdsMode === mode ? 'segmented-btn--active' : ''}`}
                    onClick={() => updateSettings({ mobileAdsMode: mode })}
                  >
                    {mode === 'hold' ? 'HOLD TO AIM' : 'TAP TO TOGGLE'}
                  </button>
                ))}
              </div>
              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Joystick Sensitivity</span>
                  <span>{settings.joystickSensitivity.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={settings.joystickSensitivity}
                  onChange={(e) => updateSettings({ joystickSensitivity: Number(e.target.value) })}
                />
              </label>
              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Touch Camera Sensitivity</span>
                  <span>{settings.touchCameraSensitivity.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.2}
                  step={0.05}
                  value={settings.touchCameraSensitivity}
                  onChange={(e) => updateSettings({ touchCameraSensitivity: Number(e.target.value) })}
                />
              </label>
              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Joystick Size</span>
                  <span>{Math.round(settings.touchJoystickScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.05}
                  value={settings.touchJoystickScale}
                  onChange={(e) => updateSettings({ touchJoystickScale: Number(e.target.value) })}
                />
              </label>
              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Touch Button Scale</span>
                  <span>{Math.round(settings.touchButtonScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.3}
                  step={0.05}
                  value={settings.touchButtonScale}
                  onChange={(e) => updateSettings({ touchButtonScale: Number(e.target.value) })}
                />
              </label>
              <label className="slider-row">
                <div className="slider-row__head">
                  <span>Touch Control Opacity</span>
                  <span>{Math.round(settings.touchButtonOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={1.0}
                  step={0.05}
                  value={settings.touchButtonOpacity}
                  onChange={(e) => updateSettings({ touchButtonOpacity: Number(e.target.value) })}
                />
              </label>
            </div>
          </div>

          <div>
            <div className="modal-section modal-toggles">
              <span className="modal-label">Performance &amp; Audio Options</span>
              <label className="toggle-row">
                <span>Battery-Friendly Mobile Mode</span>
                <input
                  type="checkbox"
                  checked={settings.batterySaver}
                  onChange={(e) => updateSettings({ batterySaver: e.target.checked })}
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
                <span>Smooth Camera Damping</span>
                <input
                  type="checkbox"
                  checked={settings.cameraDamping}
                  onChange={(e) => updateSettings({ cameraDamping: e.target.checked })}
                />
              </label>
            </div>

            {/* Customizable Desktop Key Bindings */}
            <div className="modal-section">
              <div className="settings-label-row">
                <span className="modal-label" style={{ marginBottom: 0 }}>Custom Key Bindings</span>
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => updateSettings({ keyBindings: {} })}
                >
                  Reset Keys
                </button>
              </div>
              <div className="rebind-grid">
                {REBINDABLE_ACTIONS.map((item) => {
                  const activeCode = settings.keyBindings[item.action] ?? item.defaultCode;
                  const isListening = rebinding === item.action;
                  return (
                    <button
                      key={item.action}
                      type="button"
                      className={`rebind-row ${isListening ? 'rebind-row--listening' : ''}`}
                      onClick={() => setRebinding(isListening ? null : item.action)}
                    >
                      <span>{item.label}</span>
                      <kbd>{isListening ? 'PRESS KEY...' : formatKeyCode(activeCode)}</kbd>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="modal-section">
              <span className="modal-label">Quick Reference</span>
              <div className="legend-list">
                {CONTROL_LEGEND.slice(5, 11).map((entry) => (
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
            onClick={() => {
              setRebinding(null);
              setSettingsOpen(false);
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
