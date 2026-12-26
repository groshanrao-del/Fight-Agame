import { type CSSProperties, useState } from 'react';
import { IconArrowLeft, IconCheck, IconPlay, IconSettings } from '../components/Icons';
import { MAP_DEFINITIONS, type MapId, isMapUnlocked } from '../game/maps/mapConfig';
import { multiplayerClient } from '../multiplayer/ColyseusClient';
import { useMultiplayerStore } from '../multiplayer/useMultiplayerStore';
import { useSessionStore } from '../store/useSessionStore';
import { useGameStore } from '../store/useGameStore';
import { useMapStore } from '../store/useMapStore';

/** Stylized lightweight SVG terrain artwork preview per map (avoids loading all 5 WebGL scenes at once). */
function MapPreviewArt({ mapId, accent }: { mapId: MapId; accent: string }) {
  return (
    <svg viewBox="0 0 320 132" className="map-card__svg" aria-hidden="true">
      {mapId === 'green-valley' && (
        <>
          <circle cx="262" cy="30" r="18" fill="#fff2a8" opacity="0.9" />
          <path d="M0 92 Q70 52 145 78 T320 68 L320 132 L0 132 Z" fill="#46ab53" />
          <path d="M0 104 Q90 80 185 98 T320 92 L320 132 L0 132 Z" fill="#2c7f3b" />
          <ellipse cx="235" cy="112" rx="48" ry="11" fill="#32c5f4" opacity="0.88" />
          <rect x="78" y="72" width="18" height="14" fill="#d9a166" />
          <polygon points="75,72 87,60 99,72" fill="#b84a32" />
          <rect x="130" y="96" width="28" height="5" fill="#7d4f2d" />
          <polygon points="34,94 46,56 58,94" fill="#1e5e31" />
        </>
      )}
      {mapId === 'desert-storm' && (
        <>
          <circle cx="248" cy="32" r="22" fill="#ffe099" opacity="0.72" />
          <polygon points="28,88 58,42 96,42 120,88" fill="#9e532b" />
          <path d="M0 96 Q80 68 170 92 T320 76 L320 132 L0 132 Z" fill="#de9e4b" />
          <path d="M0 108 Q105 90 215 108 T320 100 L320 132 L0 132 Z" fill="#b8732a" />
          <rect x="190" y="78" width="24" height="16" fill="#d6b485" />
          <rect x="220" y="82" width="18" height="12" fill="#c29563" />
          <path d="M20 44 Q140 30 290 54" stroke="#f7dfa4" strokeWidth="4" fill="none" opacity="0.45" />
          <path d="M40 62 Q165 48 310 70" stroke="#f7dfa4" strokeWidth="3" fill="none" opacity="0.35" />
        </>
      )}
      {mapId === 'dark-forest' && (
        <>
          <circle cx="70" cy="32" r="14" fill="#b8f7dd" opacity="0.7" />
          <path d="M0 84 Q120 60 320 82 L320 132 L0 132 Z" fill="#17382c" />
          {[28, 66, 108, 198, 238, 278].map((x, i) => (
            <polygon
              key={x}
              points={`${x - 18},112 ${x},${44 + (i % 2) * 14} ${x + 18},112`}
              fill={i % 2 === 0 ? '#0f2b21' : '#184434'}
            />
          ))}
          <rect x="136" y="76" width="38" height="24" fill="#2d383b" />
          <polygon points="132,76 155,58 178,76" fill="#1c2426" />
          <circle cx="155" cy="88" r="4" fill={accent} />
          <rect x="0" y="96" width="320" height="36" fill="#214242" opacity="0.35" />
        </>
      )}
      {mapId === 'frozen-fortress' && (
        <>
          <polygon points="0,92 52,32 108,92" fill="#89a8c4" />
          <polygon points="34,53 52,32 70,53" fill="#ffffff" />
          <polygon points="196,92 252,26 312,92" fill="#7796b3" />
          <polygon points="231,51 252,26 274,51" fill="#f0f9ff" />
          <path d="M0 94 Q160 80 320 94 L320 132 L0 132 Z" fill="#e6f4ff" />
          <rect x="116" y="64" width="84" height="32" fill="#4f6175" />
          <rect x="122" y="72" width="72" height="5" fill="#7ef0ff" />
          <ellipse cx="64" cy="112" rx="44" ry="10" fill="#8ce0ff" opacity="0.82" />
        </>
      )}
      {mapId === 'volcano-island' && (
        <>
          <polygon points="78,108 158,28 242,108" fill="#2c2029" />
          <polygon points="140,46 158,28 176,46" fill="#ff5226" />
          <path d="M158 42 Q142 74 126 112" stroke="#ff6b26" strokeWidth="8" fill="none" />
          <path d="M162 44 Q182 78 202 114" stroke="#ff4d1c" strokeWidth="7" fill="none" />
          <path d="M0 106 Q90 92 160 106 T320 100 L320 132 L0 132 Z" fill="#1e161f" />
          <ellipse cx="62" cy="116" rx="34" ry="7" fill="#ff4d1c" opacity="0.9" />
          <ellipse cx="262" cy="116" rx="34" ry="7" fill="#ff4d1c" opacity="0.9" />
          <circle cx="158" cy="18" r="14" fill="#3a2a30" opacity="0.65" />
        </>
      )}
    </svg>
  );
}

/**
 * Map Selection & Level-Based Unlocking Screen (Maps 1–5).
 * Syncs with server-verified anonymous session level — no login required!
 */
export function MapSelectPage() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const profile = useSessionStore((s) => s.profile);
  const selectedMapId = useMapStore((s) => s.selectedMapId);
  const selectMap = useMapStore((s) => s.selectMap);

  const mpRoomId = useMultiplayerStore((s) => s.roomId);
  const mpHostId = useMultiplayerStore((s) => s.hostSessionId);
  const mpMyId = useMultiplayerStore((s) => s.mySessionId);
  const isLobbyHost = Boolean(mpRoomId && mpHostId && mpHostId === mpMyId);

  // Authoritative account level (guests start strictly at Level 1)
  const playerLevel = profile?.level ?? 1;

  const [mapMsg, setMapMsg] = useState<string | null>(null);

  const handleSelectMap = (mapId: MapId) => {
    const def = MAP_DEFINITIONS.find((m) => m.id === mapId);
    if (!isMapUnlocked(mapId, playerLevel)) {
      if (def) {
        setMapMsg(`${def.name} unlocks at Level ${def.requiredLevel} (you are Level ${playerLevel}). Play online matches to earn XP!`);
      }
      return;
    }
    setMapMsg(null);
    selectMap(mapId, playerLevel);
    if (isLobbyHost) {
      multiplayerClient.send('select_map', { mapId });
    }
  };

  return (
    <section className="levels-page" aria-label="Map Selection">
      <header className="top-nav">
        <div className="top-nav__left">
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen(mpRoomId ? 'lobby' : 'home')}
          >
            <IconArrowLeft size={16} />
            <span>{mpRoomId ? 'Back to Lobby' : 'Main Menu'}</span>
          </button>
          <div className="hud-title-badge">
            <span className="brand-chip__dot" />
            <span>MAP PROGRESSION</span>
          </div>
        </div>

        <div className="top-nav__actions">
          <div className="levels-stat-chip" style={{ padding: '6px 12px', minWidth: 'auto' }}>
            <small>{profile ? profile.username.toUpperCase() : 'SURVIVOR'}</small>
            <strong>LVL {playerLevel}</strong>
          </div>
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

      <main className="levels-main">
        <div className="levels-hero">
          <div>
            <span className="hero-badge">5 UNIQUE BATTLEGROUNDS · LEVEL-GATED UNLOCKS</span>
            <h1 className="levels-title">SELECT BATTLEGROUND</h1>
            <p className="levels-sub">
              Unlock new maps by earning XP in completed matches. Server-verified level:{' '}
              <strong>Level {playerLevel}</strong> ({MAP_DEFINITIONS.filter((m) => playerLevel >= m.requiredLevel).length} / 5 unlocked).
            </p>
          </div>
          <div className="levels-summary-stats">
            <button
              type="button"
              className="btn btn--cyan"
              onClick={() => setScreen(mpRoomId ? 'lobby' : 'play')}
            >
              <IconPlay size={16} />
              <span>{mpRoomId ? 'RETURN TO LOBBY' : 'PLAY SELECTED MAP'}</span>
            </button>
          </div>
        </div>

        {mapMsg && <div className="lobby-toast" role="status">{mapMsg}</div>}

        <div className="levels-grid maps-grid">
          {MAP_DEFINITIONS.map((map) => {
            const unlocked = isMapUnlocked(map.id, playerLevel);
            const isSelected = selectedMapId === map.id;

            return (
              <article
                key={map.id}
                className={`level-card map-card ${unlocked ? '' : 'level-card--locked map-card--locked'} ${
                  isSelected ? 'map-card--selected' : ''
                }`}
                style={{ '--lvl-accent': map.accentColor, cursor: unlocked ? 'pointer' : 'not-allowed' } as CSSProperties}
                onClick={() => handleSelectMap(map.id)}
              >
                <div
                  className="map-card__preview"
                  style={{ background: map.previewGradient }}
                >
                  <MapPreviewArt mapId={map.id} accent={map.previewAccent} />
                  <span className="map-card__weather">{map.weatherLabel}</span>
                  {!unlocked && (
                    <div className="map-lock-overlay" aria-label={`Locked until level ${map.requiredLevel}`}>
                      <span className="map-lock-icon" aria-hidden="true">🔒</span>
                      <strong>LEVEL {map.requiredLevel} REQUIRED</strong>
                    </div>
                  )}
                  {isSelected && unlocked && (
                    <span className="map-selected-pill">
                      <IconCheck size={12} /> SELECTED
                    </span>
                  )}
                </div>

                <div className="level-card__head">
                  <span className="level-card__badge">{map.subtitle}</span>
                  <span className={`diff-tag ${unlocked ? 'diff-tag--easy' : 'diff-tag--extreme'}`}>
                    {unlocked ? 'UNLOCKED' : `LVL ${map.requiredLevel}`}
                  </span>
                </div>

                <h2 className="level-card__title">{map.name}</h2>
                <p className="level-card__desc">{map.description}</p>

                <div className="map-features-list">
                  {map.features.map((feat) => (
                    <span key={feat} className="trait-chip">
                      {feat}
                    </span>
                  ))}
                </div>

                {map.hasHazardZones && (
                  <div className="map-hazard-note">
                    ⚠ Contains active volcanic lava hazard zones!
                  </div>
                )}

                <div className="level-card__foot">
                  <span className="level-best">Unlocks at Level {map.requiredLevel}</span>
                  <button
                    type="button"
                    className={`btn ${isSelected ? 'btn--ghost' : 'btn--cyan'}`}
                    disabled={!unlocked}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectMap(map.id);
                    }}
                  >
                    {!unlocked
                      ? `LOCKED (LVL ${map.requiredLevel})`
                      : isSelected
                        ? 'SELECTED'
                        : 'SELECT MAP'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </section>
  );
}
