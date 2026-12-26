import { useState } from 'react';
import { CHARACTER_MAP } from '../game/characters/characterData';
import { isMapUnlocked } from '../game/maps/mapConfig';
import { multiplayerClient } from '../multiplayer/ColyseusClient';
import { useGameStore } from '../store/useGameStore';
import { useMapStore } from '../store/useMapStore';
import { useSessionStore } from '../store/useSessionStore';
import { HowToPlayModal } from './HowToPlayModal';
import {
  IconMap,
  IconPlay,
  IconSettings,
  IconUsers,
} from './Icons';

export function MainMenuOverlay() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const selectedCharacterId = useGameStore((s) => s.selectedCharacterId);
  const playerName = useGameStore((s) => s.playerName);
  const authToken = useSessionStore((s) => s.token);
  const profile = useSessionStore((s) => s.profile);
  const selectedMapId = useMapStore((s) => s.selectedMapId);
  const selectedChar = CHARACTER_MAP[selectedCharacterId];
  const [howToOpen, setHowToOpen] = useState(false);

  const handleCreatePrivate = async () => {
    const safeMap = isMapUnlocked(selectedMapId, profile?.level ?? 1) ? selectedMapId : 'green-valley';
    setScreen('lobby');
    await multiplayerClient.createPrivateRoom(playerName, selectedCharacterId, authToken, safeMap);
  };

  return (
    <div className="menu-shell">
      {/* Top Bar */}
      <header className="top-nav">
        <div className="brand-chip">
          <span className="brand-chip__dot" />
          <span className="brand-chip__text">FULL EDITION · PHASES 1–12</span>
        </div>

        <nav className="top-nav__actions" aria-label="Primary navigation">
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen('portal')}
          >
            <span>Hub · Leaderboard · Stats</span>
          </button>
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen('maps')}
          >
            <IconMap size={16} />
            <span>Maps (1–5)</span>
          </button>
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen('environment')}
          >
            <IconMap size={16} />
            <span>Explore Island</span>
          </button>
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen('characters')}
          >
            <IconUsers size={16} />
            <span>Characters</span>
          </button>
          <button
            type="button"
            className="nav-pill"
            onClick={() => setHowToOpen(true)}
          >
            <span>How to Play</span>
          </button>
          <button
            type="button"
            className="nav-pill nav-pill--icon"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open Settings"
          >
            <IconSettings size={17} />
          </button>
        </nav>
      </header>

      {/* Center-Left Hero Title & Actions */}
      <main className="hero-panel">
        <div className="hero-panel__content">
          <div className="hero-badge">ORIGINAL CARTOON 3D · ONLINE &amp; SOLO</div>
          <h1 className="hero-title">
            BATTLE
            <span>ROYALE</span>
          </h1>
          <p className="hero-subtitle">
            Drop online with 2–5 players via real-time Colyseus matchmaking and private room codes, or practice combat solo on the five-region island.
          </p>

          <div className="hero-actions">
            <button
              type="button"
              className="btn btn--cyan btn--play"
              onClick={() => setScreen('levels')}
            >
              <span className="btn__play-left">
                <IconPlay size={18} />
                <span>CAMPAIGN &amp; BOSS</span>
              </span>
              <span className="btn__phase-tag">5 LEVELS</span>
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setScreen('maps')}
            >
              <IconMap size={16} />
              <span>SELECT MAP</span>
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setScreen('lobby')}
            >
              <IconPlay size={16} />
              <span>PLAY ONLINE</span>
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={handleCreatePrivate}
            >
              <span>CREATE ROOM</span>
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setScreen('lobby')}
            >
              <span>JOIN ROOM</span>
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setScreen('play')}
            >
              <IconPlay size={16} />
              <span>SOLO RANGE</span>
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setScreen('characters')}
            >
              <IconUsers size={17} />
              <span>CHARACTERS</span>
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setSettingsOpen(true)}
            >
              <IconSettings size={17} />
              <span>SETTINGS</span>
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setHowToOpen(true)}
            >
              <span>HOW TO PLAY</span>
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Status Strip */}
      <footer className="home-footer">
        <button
          type="button"
          className="loadout-pill"
          onClick={() => setScreen('characters')}
        >
          <span
            className="loadout-pill__swatch"
            style={{ backgroundColor: selectedChar.accentColor, boxShadow: `0 0 14px ${selectedChar.glowColor}` }}
          />
          <span className="loadout-pill__meta">
            <small>{playerName}</small>
            <strong>{selectedChar.name}</strong>
          </span>
          <span className="loadout-pill__role">{selectedChar.role}</span>
        </button>

        <div className="region-summary-pill">
          <span>2–5 PLAYERS</span>
          <span className="sep">•</span>
          <span>5 REGIONS</span>
          <span className="sep">•</span>
          <span>COLYSEUS SERVER</span>
        </div>
      </footer>

      <HowToPlayModal open={howToOpen} onClose={() => setHowToOpen(false)} />
    </div>
  );
}
