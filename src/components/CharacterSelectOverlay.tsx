import type { CSSProperties } from 'react';
import { CHARACTERS, CHARACTER_MAP } from '../game/characters/characterData';
import { CHARACTER_ANIMATION_PROFILES } from '../game/animations/CharacterAnimationConfig';
import { getCharacterAssetMeta } from '../game/models/glbLoader';
import type { AnimationState } from '../game/types';
import { useGameStore } from '../store/useGameStore';
import {
  IconArrowLeft,
  IconCheck,
  IconMap,
  IconPlay,
  IconSettings,
} from './Icons';

const PREVIEW_POSES: AnimationState[] = [
  'IDLE',
  'RUN',
  'SPRINT',
  'JUMP',
  'CROUCH',
  'SLIDE',
  'DODGE',
  'VICTORY',
];

export function CharacterSelectOverlay() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const previewCharacterId = useGameStore((s) => s.previewCharacterId);
  const selectedCharacterId = useGameStore((s) => s.selectedCharacterId);
  const previewPose = useGameStore((s) => s.previewPose);
  const setPreviewCharacterId = useGameStore((s) => s.setPreviewCharacterId);
  const setPreviewPose = useGameStore((s) => s.setPreviewPose);
  const confirmSelectedCharacter = useGameStore((s) => s.confirmSelectedCharacter);

  const character = CHARACTER_MAP[previewCharacterId];
  const profile = CHARACTER_ANIMATION_PROFILES[previewCharacterId];
  const isConfirmed = previewCharacterId === selectedCharacterId;
  const assetMeta = getCharacterAssetMeta(character.id);

  return (
    <div className="char-shell pointer-none">
      {/* Top Bar */}
      <header className="top-nav pointer-auto">
        <div className="top-nav__left">
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen('home')}
          >
            <IconArrowLeft size={16} />
            <span>Back</span>
          </button>
          <div className="hud-title-badge">
            <span className="brand-chip__dot" />
            <span>CHARACTER ROSTER</span>
          </div>
        </div>

        <div className="top-nav__actions">
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen('environment')}
          >
            <IconMap size={16} />
            <span>Island Preview</span>
          </button>
          <button
            type="button"
            className="nav-pill nav-pill--icon"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open Settings"
          >
            <IconSettings size={17} />
          </button>
        </div>
      </header>

      {/* Main Split: Left Roster Cards | Open Center 3D Preview | Right Details */}
      <div className="char-layout">
        <aside className="char-roster pointer-auto" aria-label="Playable characters">
          {CHARACTERS.map((item) => {
            const isPreviewed = item.id === previewCharacterId;
            const isActiveSelection = item.id === selectedCharacterId;
            return (
              <button
                key={item.id}
                type="button"
                className={`char-card ${isPreviewed ? 'char-card--preview' : ''} ${
                  isActiveSelection ? 'char-card--selected' : ''
                }`}
                style={
                  {
                    '--char-accent': item.accentColor,
                    '--char-glow': item.glowColor,
                  } as CSSProperties
                }
                onClick={() => setPreviewCharacterId(item.id)}
              >
                <div className="char-card__avatar">
                  <span className="char-card__swatch" />
                  <span className="char-card__initial">{item.name[0]}</span>
                </div>
                <div className="char-card__body">
                  <div className="char-card__top">
                    <strong>{item.name}</strong>
                    <span className={`gender-tag gender-tag--${item.gender}`}>
                      {item.gender === 'female' ? 'F' : 'M'}
                    </span>
                    {isActiveSelection && (
                      <span className="selected-badge">
                        <IconCheck size={11} />
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <span className="char-card__role">{item.role}</span>
                  <span className="char-card__weapon">{item.weaponSpecialty}</span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Open viewport center allows dragging/orbiting the 3D character */}
        <div className="char-preview-spacer" />

        <aside
          className="char-details pointer-auto"
          style={
            {
              '--char-accent': character.accentColor,
              '--char-glow': character.glowColor,
            } as CSSProperties
          }
        >
          <span className="char-details__role">
            {character.gender.toUpperCase()} · {character.role} · {profile.styleTag.toUpperCase()}
          </span>
          <h2 className="char-details__name">{character.name}</h2>
          <p className="char-details__tagline">{character.tagline}</p>
          <p className="char-details__desc">{character.description}</p>

          <div className="char-specialty-box">
            <span className="char-specialty-box__label">WEAPON SPECIALTY</span>
            <strong>{character.weaponSpecialty}</strong>
          </div>

          <div className="char-traits">
            {character.traits.map((trait) => (
              <span key={trait} className="trait-chip">
                {trait}
              </span>
            ))}
          </div>

          <div className="stat-list">
            {(
              [
                ['STEALTH', character.stats.stealth],
                ['POWER', character.stats.power],
                ['SPEED', character.stats.speed],
                ['ARMOR', character.stats.armor],
              ] as const
            ).map(([label, val]) => (
              <div key={label} className="stat-row">
                <div className="stat-row__head">
                  <span>{label}</span>
                  <span>{val}</span>
                </div>
                <div className="stat-bar">
                  <div className="stat-bar__fill" style={{ width: `${val}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="glb-note">
            <span className="glb-note__dot" />
            <span>
              Modular placeholder rig · GLB slot: <code>{assetMeta.path}</code>
            </span>
          </div>

          <div className="char-actions-row">
            <button
              type="button"
              className={`btn btn--select ${isConfirmed ? 'btn--selected' : ''}`}
              onClick={() => confirmSelectedCharacter(character.id)}
            >
              {isConfirmed ? (
                <>
                  <IconCheck size={17} />
                  <span>SELECTED</span>
                </>
              ) : (
                <span>SELECT {character.name}</span>
              )}
            </button>
            <button
              type="button"
              className="btn btn--cyan"
              onClick={() => {
                confirmSelectedCharacter(character.id);
                setScreen('levels');
              }}
            >
              <IconPlay size={16} />
              <span>LEVELS</span>
            </button>
          </div>
        </aside>
      </div>

      <footer className="char-footer pointer-auto">
        <div className="preview-pose-strip" role="tablist" aria-label="Preview character animation">
          {PREVIEW_POSES.map((pose) => (
            <button
              key={pose}
              type="button"
              role="tab"
              aria-selected={previewPose === pose}
              className={`pose-tab ${previewPose === pose ? 'pose-tab--active' : ''}`}
              onClick={() => setPreviewPose(pose)}
            >
              {pose}
            </button>
          ))}
        </div>
        <div className="controls-hint">
          Drag character to rotate 360° · Scroll to zoom · Switch poses to compare hero animations
        </div>
      </footer>
    </div>
  );
}
