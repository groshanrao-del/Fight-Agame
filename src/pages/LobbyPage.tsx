import { useEffect, useState, type CSSProperties } from 'react';
import { IconArrowLeft, IconCheck, IconPlay, IconSettings } from '../components/Icons';
import { CHARACTERS, CHARACTER_MAP } from '../game/characters/characterData';
import { MAP_DEFINITION_MAP, isMapUnlocked } from '../game/maps/mapConfig';
import type { CharacterId } from '../game/types';
import { multiplayerClient } from '../multiplayer/ColyseusClient';
import { checkServerHealth, type ServerHealthResult } from '../multiplayer/serverConfig';
import { useMultiplayerStore } from '../multiplayer/useMultiplayerStore';
import { useSessionStore } from '../store/useSessionStore';
import { useGameStore } from '../store/useGameStore';
import { useMapStore } from '../store/useMapStore';

/**
 * Part 9 Multiplayer Lobby, Private Room Code Creation/Joining & Public Matchmaking.
 */
export function LobbyPage() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const playerName = useGameStore((s) => s.playerName);
  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const selectedCharacterId = useGameStore((s) => s.selectedCharacterId);
  const confirmSelectedCharacter = useGameStore((s) => s.confirmSelectedCharacter);

  const mp = useMultiplayerStore();
  const authToken = useSessionStore((s) => s.token);
  const profile = useSessionStore((s) => s.profile);
  const selectedMapId = useMapStore((s) => s.selectedMapId);
  const playerLevel = profile?.level ?? 1;
  const safeSelectedMap = isMapUnlocked(selectedMapId, playerLevel) ? selectedMapId : 'green-valley';
  const roomMapDef = MAP_DEFINITION_MAP[mp.mapId] ?? MAP_DEFINITION_MAP['green-valley'];
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [health, setHealth] = useState<ServerHealthResult>({ state: 'checking' });

  const refreshHealth = async () => {
    setHealth({ state: 'checking' });
    const res = await checkServerHealth(4000);
    setHealth(res);
  };

  useEffect(() => {
    void refreshHealth();
  }, []);

  const inRoom = mp.status === 'connected' && Boolean(mp.roomId);
  const me = mp.players.find((p) => p.sessionId === mp.mySessionId) ?? null;
  const isHost = Boolean(me?.isHost);
  const canStart = mp.players.filter((p) => p.connected).length >= mp.minPlayers;

  // Automatically enter the live 3D multiplayer match when server advances past lobby
  useEffect(() => {
    if (
      inRoom &&
      (mp.phase === 'countdown' || mp.phase === 'starting' || mp.phase === 'active' || mp.phase === 'shrinking')
    ) {
      setScreen('multiplayer-play');
    }
  }, [inRoom, mp.phase, setScreen]);

  const handleSelectCharacter = (id: CharacterId) => {
    confirmSelectedCharacter(id);
    if (inRoom) {
      multiplayerClient.send('select_character', { characterId: id });
    }
  };

  const handleNameChange = (value: string) => {
    setPlayerName(value);
    if (inRoom) {
      multiplayerClient.send('set_name', { name: value });
    }
  };

  const handleCopyCode = async () => {
    if (!mp.roomCode) return;
    try {
      await navigator.clipboard.writeText(mp.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permissions error
    }
  };

  const handleLeave = async () => {
    await multiplayerClient.leaveRoom();
  };

  return (
    <section className="screen screen--full lobby-screen" aria-label="Multiplayer Lobby">
      <header className="top-nav">
        <div className="top-nav__left">
          <button
            type="button"
            className="nav-pill"
            onClick={async () => {
              if (inRoom) await handleLeave();
              setScreen('home');
            }}
          >
            <IconArrowLeft size={16} />
            <span>Main Menu</span>
          </button>
          <div className="hud-title-badge">
            <span className="brand-chip__dot" />
            <span>MULTIPLAYER LOBBY · {mp.status.toUpperCase()}</span>
          </div>
        </div>

        <div className="top-nav__actions">
          {inRoom && (
            <div className="mp-stat-pill">
              <span className="conn-dot conn-dot--on" />
              <strong>{mp.pingMs > 0 ? `${mp.pingMs}ms` : 'OK'}</strong>
            </div>
          )}
          <button type="button" className="nav-pill nav-pill--icon" onClick={() => setSettingsOpen(true)} aria-label="Settings">
            <IconSettings size={17} />
          </button>
        </div>
      </header>

      <main className="lobby-container">
        {mp.errorMessage && (
          <div className="lobby-error" role="alert">
            {mp.errorMessage}
          </div>
        )}
        {mp.mpToast && <div className="lobby-toast">{mp.mpToast}</div>}

        {!inRoom ? (
          <div className="lobby-entry-grid">
            {/* Left: Identity & Character Picker */}
            <div className="lobby-panel">
              <span className="eyebrow">GUEST IDENTITY</span>
              <h2>Your Survivor</h2>
              <label className="modal-label" htmlFor="lobby-name-input">
                Display Name
              </label>
              <input
                id="lobby-name-input"
                type="text"
                className="text-input"
                value={playerName}
                maxLength={18}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="PLAYER 01"
              />

              <span className="modal-label" style={{ marginTop: 18 }}>
                Select Hero
              </span>
              <div className="lobby-char-grid">
                {CHARACTERS.map((c) => {
                  const active = selectedCharacterId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`lobby-char-btn ${active ? 'lobby-char-btn--active' : ''}`}
                      style={{ '--char-accent': c.accentColor, '--char-glow': c.glowColor } as CSSProperties}
                      onClick={() => handleSelectCharacter(c.id)}
                    >
                      <span className="lobby-char-btn__swatch" />
                      <div>
                        <strong>{c.name}</strong>
                        <small>{c.role}</small>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Matchmaking / Create / Join */}
            <div className="lobby-panel">
              <span className="eyebrow">COLYSEUS MULTIPLAYER · 2–5 PLAYERS</span>
              <h2>Play Online</h2>
              <p className="lobby-desc">
                Server: <code>{multiplayerClient.getServerUrl()}</code>{' '}
                <strong
                  style={{
                    color:
                      health.state === 'online'
                        ? '#5ef2b1'
                        : health.state === 'checking'
                          ? '#ffd866'
                          : '#ff8a96',
                  }}
                >
                  [{health.state.toUpperCase()}
                  {health.state === 'online' && health.latencyMs ? ` ${health.latencyMs}ms` : ''}]
                </strong>{' '}
                {health.state !== 'checking' && health.state !== 'online' && (
                  <button type="button" className="mini-action-btn" onClick={() => void refreshHealth()}>
                    RETRY
                  </button>
                )}
              </p>

              {health.state !== 'online' && health.state !== 'checking' && health.message && (
                <div className="lobby-error" role="status" style={{ marginBottom: 12 }}>
                  {health.message}
                </div>
              )}

              <div className="lobby-cta-stack">
                <button
                  type="button"
                  className="btn btn--cyan"
                  disabled={mp.status === 'connecting'}
                  onClick={() => multiplayerClient.quickMatch(playerName, selectedCharacterId, authToken, safeSelectedMap)}
                >
                  <IconPlay size={18} />
                  <span>{mp.status === 'connecting' ? 'CONNECTING...' : 'QUICK MATCH (PUBLIC)'}</span>
                </button>

                <button
                  type="button"
                  className="btn btn--ghost"
                  disabled={mp.status === 'connecting'}
                  onClick={() => multiplayerClient.createPrivateRoom(playerName, selectedCharacterId, authToken, safeSelectedMap)}
                >
                  CREATE PRIVATE ROOM
                </button>

                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setScreen('maps')}
                >
                  MAP: {MAP_DEFINITION_MAP[safeSelectedMap].name} (LVL {MAP_DEFINITION_MAP[safeSelectedMap].requiredLevel})
                </button>
              </div>

              <div className="lobby-divider"><span>OR JOIN WITH CODE</span></div>

              <div className="lobby-join-row">
                <input
                  type="text"
                  className="text-input lobby-code-input"
                  value={joinCode}
                  maxLength={6}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="EX: A7K9P2"
                />
                <button
                  type="button"
                  className="btn btn--cyan"
                  disabled={mp.status === 'connecting' || joinCode.trim().length < 4}
                  onClick={() =>
                    multiplayerClient.joinByRoomCode(joinCode, playerName, selectedCharacterId, authToken)
                  }
                >
                  JOIN
                </button>
              </div>

              <button
                type="button"
                className="btn btn--ghost lobby-solo-btn"
                onClick={() => setScreen('play')}
              >
                Or Practice in Solo Training Range (Phase 3)
              </button>
            </div>
          </div>
        ) : (
          <div className="lobby-room-grid">
            {/* Room Info & Player Roster */}
            <div className="lobby-panel">
              <div className="lobby-room-head">
                <div>
                  <span className="eyebrow">
                    {mp.isPrivate ? 'PRIVATE ROOM' : 'PUBLIC MATCHMAKING ROOM'}
                  </span>
                  <div className="room-code-display">
                    <strong>{mp.roomCode}</strong>
                    <button type="button" className="mini-action-btn" onClick={handleCopyCode}>
                      {copied ? 'COPIED!' : 'COPY CODE'}
                    </button>
                  </div>
                </div>
                <div className="lobby-count-badge">
                  {mp.players.length} / {mp.maxPlayers}
                </div>
              </div>

              <div className="lobby-map-banner" style={{ '--lvl-accent': roomMapDef.accentColor } as CSSProperties}>
                <div>
                  <small>SYNCHRONIZED ROOM MAP</small>
                  <strong>{roomMapDef.name}</strong>
                  <span>{roomMapDef.weatherLabel} · {roomMapDef.features.slice(0, 3).join(' · ')}</span>
                </div>
                {isHost ? (
                  <button type="button" className="mini-action-btn" onClick={() => setScreen('maps')}>
                    CHANGE MAP
                  </button>
                ) : (
                  <span className="ready-tag ready-tag--yes">SYNCED</span>
                )}
              </div>

              <div className="lobby-roster">
                {mp.players.map((p) => {
                  const charDef = CHARACTER_MAP[p.characterId];
                  return (
                    <div
                      key={p.sessionId}
                      className={`lobby-player-row ${p.sessionId === mp.mySessionId ? 'lobby-player-row--me' : ''}`}
                    >
                      <span
                        className="lobby-player-swatch"
                        style={{ backgroundColor: charDef?.accentColor ?? '#36d1ff' }}
                      />
                      <div className="lobby-player-meta">
                        <strong>
                          {p.name}
                          {p.isHost && <span className="host-tag">HOST</span>}
                          {p.sessionId === mp.mySessionId && <span className="you-tag">YOU</span>}
                        </strong>
                        <small>{charDef?.name ?? p.characterId}</small>
                      </div>
                      <span className={`ready-tag ${p.ready ? 'ready-tag--yes' : ''}`}>
                        {p.ready ? (
                          <>
                            <IconCheck size={12} /> READY
                          </>
                        ) : (
                          'WAITING'
                        )}
                      </span>
                      <span className={`conn-dot ${p.connected ? 'conn-dot--on' : 'conn-dot--off'}`} />
                    </div>
                  );
                })}
              </div>

              <div className="lobby-room-actions">
                <button
                  type="button"
                  className={`btn ${me?.ready ? 'btn--ghost' : 'btn--cyan'}`}
                  onClick={() => multiplayerClient.send('toggle_ready')}
                >
                  {me?.ready ? 'UNREADY' : 'READY UP'}
                </button>

                {isHost ? (
                  <button
                    type="button"
                    className="btn btn--cyan"
                    disabled={!canStart}
                    onClick={() => multiplayerClient.send('start_match')}
                    title={canStart ? 'Start Match' : `Need at least ${mp.minPlayers} players`}
                  >
                    <IconPlay size={16} />
                    <span>{canStart ? 'START MATCH' : `NEED ${mp.minPlayers} PLAYERS`}</span>
                  </button>
                ) : (
                  <button type="button" className="btn btn--ghost" disabled>
                    Waiting for Host to Start
                  </button>
                )}

                <button type="button" className="btn btn--ghost" onClick={handleLeave}>
                  Leave Room
                </button>
              </div>
            </div>

            {/* Independent Character Picker Inside Room */}
            <div className="lobby-panel">
              <span className="eyebrow">CHOOSE YOUR HERO</span>
              <h3>Character Select</h3>
              <p className="lobby-desc">
                Your choice syncs live to everyone in the room without affecting other players.
              </p>
              <div className="lobby-char-grid">
                {CHARACTERS.map((c) => {
                  const active = selectedCharacterId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`lobby-char-btn ${active ? 'lobby-char-btn--active' : ''}`}
                      style={{ '--char-accent': c.accentColor, '--char-glow': c.glowColor } as CSSProperties}
                      onClick={() => handleSelectCharacter(c.id)}
                    >
                      <span className="lobby-char-btn__swatch" />
                      <div>
                        <strong>{c.name}</strong>
                        <small>{c.tagline}</small>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>
    </section>
  );
}
