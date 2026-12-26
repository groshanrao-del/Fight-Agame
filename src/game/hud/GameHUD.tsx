import type { CSSProperties } from 'react';
import { IconArrowLeft, IconSettings, IconUsers } from '../../components/Icons';
import { MobileControls } from '../../components/MobileControls';
import { useGameStore } from '../../store/useGameStore';
import { CHARACTER_ANIMATION_PROFILES } from '../animations/CharacterAnimationConfig';
import { CHARACTER_MAP } from '../characters/characterData';
import { REGIONS } from '../environment/regionConfig';
import { CombatHUD } from './CombatHUD';

export function GameHUD() {
  const playerName = useGameStore((s) => s.playerName);
  const selectedCharacterId = useGameStore((s) => s.selectedCharacterId);
  const hud = useGameStore((s) => s.hudSnapshot);
  const paused = useGameStore((s) => s.paused);
  const setPaused = useGameStore((s) => s.setPaused);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setScreen = useGameStore((s) => s.setScreen);
  const respawnAtRegion = useGameStore((s) => s.respawnAtRegion);

  const character = CHARACTER_MAP[selectedCharacterId];
  const profile = CHARACTER_ANIMATION_PROFILES[selectedCharacterId];
  const speedPct = Math.min(100, Math.round((hud.speed / profile.sprintSpeed) * 100));

  return (
    <div className="game-hud pointer-none">
      {/* Top Bar: Region + Heading + Quick Pause/Settings */}
      <header className="game-hud__top">
        <div
          className="hud-region-pill pointer-auto"
          style={{ '--pin-accent': hud.currentRegionAccent } as CSSProperties}
        >
          <span className="world-pin__dot" />
          <span className="hud-region-pill__name">{hud.currentRegionName}</span>
          <span className="hud-region-pill__deg">{hud.headingDeg}°</span>
        </div>

        <div className="game-hud__top-right pointer-auto">
          <div className="hud-phase-pill">
            <span>{hud.pointerLocked ? 'MOUSE LOCKED · ESC' : 'DBL-CLICK TO LOCK MOUSE · LMB FIRE'}</span>
          </div>
          <button
            type="button"
            className="nav-pill nav-pill--icon"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open Settings"
          >
            <IconSettings size={16} />
          </button>
          <button
            type="button"
            className="nav-pill"
            onClick={() => setPaused(!paused)}
          >
            <span>{paused ? 'RESUME' : 'PAUSE'}</span>
          </button>
        </div>
      </header>

      {/* Phase 3 Combat HUD (Crosshair, Hitmarker, Vitals, Weapon Slots, Toasts, Inventory) */}
      <CombatHUD />
      <MobileControls
        onJump={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))}
        onCrouch={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' }))}
        onReload={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' }))}
        onFire={() => {
          window.dispatchEvent(new MouseEvent('mousedown', { button: 0 }));
          window.setTimeout(() => window.dispatchEvent(new MouseEvent('mouseup', { button: 0 })), 80);
        }}
        onAimToggle={() => {
          window.dispatchEvent(new MouseEvent('mousedown', { button: 2 }));
          window.setTimeout(() => window.dispatchEvent(new MouseEvent('mouseup', { button: 2 })), 300);
        }}
      />

      {/* Bottom Compact Identity Strip + Keys Hint */}
      <footer className="game-hud__bottom game-hud__bottom--compact">
        <div
          className="player-identity-chip pointer-auto"
          style={
            {
              '--char-accent': character.accentColor,
              '--char-glow': character.glowColor,
            } as CSSProperties
          }
        >
          <div className="player-card__avatar player-card__avatar--sm">
            <span>{character.name[0]}</span>
          </div>
          <div className="player-card__identity">
            <strong>{playerName}</strong>
            <span>{character.name} · {hud.movementMode} · {hud.animationState}</span>
          </div>
          <div className="mini-speed">
            <span>{hud.speed.toFixed(1)} m/s</span>
            <div className="hud-speed-bar">
              <div className="hud-speed-bar__fill" style={{ width: `${speedPct}%` }} />
            </div>
          </div>
        </div>

        <div className="hud-keys-strip pointer-auto">
          <span><kbd>WASD</kbd> Move</span>
          <span><kbd>LMB</kbd> Fire</span>
          <span><kbd>RMB</kbd> Aim</span>
          <span><kbd>R</kbd> Reload</span>
          <span><kbd>H</kbd> Heal</span>
          <span><kbd>G</kbd> Drop</span>
          <span><kbd>F</kbd> Pickup</span>
          <span><kbd>TAB</kbd> Bag</span>
        </div>
      </footer>

      {/* ESC Pause Overlay */}
      {paused && (
        <div className="pause-backdrop pointer-auto" role="dialog" aria-modal="true" aria-label="Pause menu">
          <div className="pause-card">
            <span className="eyebrow">SIMULATION PAUSED</span>
            <h2>BATTLE ROYALE</h2>
            <p className="pause-subtitle">
              Playing as <strong>{character.name}</strong> ({profile.styleTag})
            </p>

            <div className="pause-actions">
              <button type="button" className="btn btn--cyan" onClick={() => setPaused(false)}>
                Resume Island
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setSettingsOpen(true)}>
                <IconSettings size={16} />
                <span>Settings & Controls</span>
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setScreen('characters')}>
                <IconUsers size={16} />
                <span>Switch Character</span>
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setScreen('home')}>
                <IconArrowLeft size={16} />
                <span>Main Menu</span>
              </button>
            </div>

            <div className="pause-regions">
              <span className="modal-label">Quick Teleport to Region</span>
              <div className="pause-regions__grid">
                {REGIONS.map((region) => (
                  <button
                    key={region.id}
                    type="button"
                    className="region-jump-btn"
                    style={{ '--chip-accent': region.accentColor } as CSSProperties}
                    onClick={() => respawnAtRegion(region.id)}
                  >
                    <span className="region-chip__dot" />
                    <span>{region.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
