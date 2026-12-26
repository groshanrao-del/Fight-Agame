import { useEffect, useState, type CSSProperties } from 'react';
import { IconArrowLeft, IconPlay } from '../components/Icons';
import { CHARACTERS } from '../game/characters/characterData';
import {
  FUTURE_MAPS_REGISTRY,
  GAME_MODES_REGISTRY,
  UPDATE_NOTES,
} from '../game/content/contentRegistry';
import {
  apiClient,
  type LeaderboardEntry,
  type ProgressionCatalog,
} from '../services/apiClient';
import { useGameStore } from '../store/useGameStore';
import { useSessionStore } from '../store/useSessionStore';

type PortalTab = 'about' | 'leaderboard' | 'stats' | 'rewards' | 'support' | 'legal';

/**
 * Zero-Login Battle Royale Hub:
 * Direct access to Leaderboard, Anonymous Player Stats & History,
 * Daily Missions, Cosmetic Rewards, Support, and Privacy Notice.
 * No login, registration, email, or password required anywhere!
 */
export function WebsitePage() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const session = useSessionStore();

  const [tab, setTab] = useState<PortalTab>('about');
  const [lbScope, setLbScope] = useState<'global' | 'weekly' | 'monthly'>('global');
  const [lbSort, setLbSort] = useState<'wins' | 'eliminations' | 'level'>('wins');
  const [lbRows, setLbRows] = useState<LeaderboardEntry[]>([]);
  const [lbError, setLbError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<ProgressionCatalog | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');

  // Feedback form
  const [fbType, setFbType] = useState<'feedback' | 'bug'>('feedback');
  const [fbText, setFbText] = useState('');

  useEffect(() => {
    if (!session.profile) {
      session.initSession();
    }
    apiClient
      .catalog()
      .then((res) => setCatalog(res))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (session.profile?.username) {
      setNameInput(session.profile.username);
    }
  }, [session.profile?.username]);

  useEffect(() => {
    if (tab !== 'leaderboard') return;
    setLbError(null);
    apiClient
      .leaderboard(lbScope, lbSort)
      .then((res) => setLbRows(res.entries))
      .catch((err) => setLbError(err instanceof Error ? err.message : 'Server unreachable'));
  }, [tab, lbScope, lbSort]);

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const cleaned = nameInput.trim().slice(0, 18);
    if (cleaned.length < 2) {
      setStatusMsg('Display name must be at least 2 characters.');
      return;
    }
    setPlayerName(cleaned);
    const ok = await session.updateName(cleaned);
    setStatusMsg(ok ? 'Display name updated on server!' : 'Display name saved locally.');
  };

  const handleClaimMission = async (missionId: string) => {
    if (!session.token) return;
    try {
      const res = await apiClient.claimMission(session.token, missionId);
      session.setProfile(res.profile);
      setStatusMsg('Mission reward claimed!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Claim failed');
    }
  };

  const handleClaimPass = async (tier: number) => {
    if (!session.token) return;
    try {
      const res = await apiClient.claimPassTier(session.token, tier);
      session.setProfile(res.profile);
      setStatusMsg(`Battle Pass Tier ${tier} reward claimed!`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Claim failed');
    }
  };

  const handleSkin = async (skinId: string) => {
    if (!session.token) return;
    try {
      const res = await apiClient.selectSkin(session.token, skinId);
      session.setProfile(res.profile);
      setStatusMsg(res.action === 'unlocked' ? 'Skin unlocked & equipped!' : 'Skin equipped!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.submitFeedback(fbType, session.profile?.username ?? 'Survivor', fbText);
      setFbText('');
      setStatusMsg('Report sent to server! Thank you.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not send report');
    }
  };

  const profile = session.profile;

  return (
    <section className="screen screen--full portal-screen" aria-label="Battle Royale Hub">
      <header className="top-nav">
        <div className="top-nav__left">
          <button type="button" className="nav-pill" onClick={() => setScreen('home')}>
            <IconArrowLeft size={16} />
            <span>Back to Game</span>
          </button>
          <div className="hud-title-badge">
            <span className="brand-chip__dot" />
            <span>BATTLE ROYALE HUB · NO LOGIN</span>
          </div>
        </div>
        <div className="top-nav__actions">
          <button type="button" className="btn btn--cyan portal-play-btn" onClick={() => setScreen('lobby')}>
            <IconPlay size={15} />
            <span>PLAY NOW</span>
          </button>
        </div>
      </header>

      <div className="portal-tabs" role="tablist">
        {(
          [
            ['about', 'About & Features'],
            ['leaderboard', 'Leaderboard'],
            ['stats', profile ? `Stats (${profile.username})` : 'Player Stats'],
            ['rewards', 'Rewards & Pass'],
            ['support', 'Support & Notes'],
            ['legal', 'Terms & Privacy'],
          ] as Array<[PortalTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`pose-tab ${tab === id ? 'pose-tab--active' : ''}`}
            onClick={() => { setTab(id); setStatusMsg(null); }}
          >
            {label}
          </button>
        ))}
      </div>

      <main className="portal-body">
        {statusMsg && <div className="lobby-toast">{statusMsg}</div>}

        {tab === 'about' && (
          <div className="portal-grid">
            <div className="lobby-panel">
              <span className="eyebrow">ORIGINAL CARTOON 3D · INSTANT PLAY</span>
              <h2>About Battle Royale</h2>
              <p className="lobby-desc">
                Jump straight in with zero sign-up or login. Battle across five unlockable maps, five uniquely animated human heroes, a 5-level campaign culminating in the giant boss COLOSSUS, six weapon classes, vehicles, airdrops, spatial 3D Web Audio music &amp; SFX, and cross-platform Colyseus multiplayer.
              </p>
              <h3>Game Modes</h3>
              <div className="portal-list">
                {GAME_MODES_REGISTRY.map((m) => (
                  <div key={m.id} className="portal-item-row">
                    <div>
                      <strong>{m.name}</strong>
                      <small>{m.description}</small>
                    </div>
                    <span className={`ready-tag ${m.status === 'active' ? 'ready-tag--yes' : ''}`}>
                      {m.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lobby-panel">
              <span className="eyebrow">ROSTER &amp; MAPS</span>
              <h3>Playable Heroes (5)</h3>
              <div className="lobby-char-grid">
                {CHARACTERS.map((c) => (
                  <div key={c.id} className="lobby-char-btn" style={{ '--char-accent': c.accentColor, '--char-glow': c.glowColor } as CSSProperties}>
                    <span className="lobby-char-btn__swatch" />
                    <div>
                      <strong>{c.name}</strong>
                      <small>{c.role}</small>
                    </div>
                  </div>
                ))}
              </div>
              <h3 style={{ marginTop: 18 }}>Maps Architecture</h3>
              <div className="portal-list">
                {FUTURE_MAPS_REGISTRY.map((m) => (
                  <div key={m.id} className="portal-item-row">
                    <div>
                      <strong>{m.name}</strong>
                      <small>{m.regions} regions</small>
                    </div>
                    <span className={`ready-tag ${m.status === 'active' ? 'ready-tag--yes' : ''}`}>
                      {m.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'leaderboard' && (
          <div className="lobby-panel">
            <div className="lobby-room-head">
              <div>
                <span className="eyebrow">SERVER-VALIDATED ANONYMOUS RANKINGS</span>
                <h2>Leaderboard</h2>
              </div>
              <div className="portal-controls-row">
                {(['global', 'weekly', 'monthly'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    className={`pose-tab ${lbScope === sc ? 'pose-tab--active' : ''}`}
                    onClick={() => setLbScope(sc)}
                  >
                    {sc.toUpperCase()}
                  </button>
                ))}
                {(['wins', 'eliminations', 'level'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`pose-tab ${lbSort === st ? 'pose-tab--active' : ''}`}
                    onClick={() => setLbSort(st)}
                  >
                    BY {st.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            {lbError && <div className="lobby-error">{lbError}</div>}
            {lbRows.length === 0 ? (
              <p className="lobby-desc">
                No completed matches recorded yet. Play an online match to appear on the rankings!
              </p>
            ) : (
              <div className="lb-table">
                {lbRows.map((row, idx) => (
                  <div key={row.id} className="lobby-player-row">
                    <strong className="lb-rank">#{idx + 1}</strong>
                    <span className="lobby-player-swatch" style={{ backgroundColor: row.avatarColor }} />
                    <div className="lobby-player-meta">
                      <strong>{row.username}</strong>
                      <small>Level {row.level} · {row.totalMatches} Matches</small>
                    </div>
                    <span className="ready-tag">{row.wins} Wins</span>
                    <span className="ready-tag ready-tag--yes">{row.eliminations} Elims</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'stats' && (
          <div className="lobby-panel">
            {!profile ? (
              <p className="lobby-desc">
                Anonymous session connects automatically when the multiplayer server is reachable. You can still play Solo, Campaign, and Boss battles anytime!
              </p>
            ) : (
              <div>
                <div className="lobby-room-head">
                  <div>
                    <span className="eyebrow">ANONYMOUS PLAYER ID: {profile.id}</span>
                    <h2>{profile.username}</h2>
                    <small style={{ color: '#9eb9d6' }}>
                      No email or password stored · Session saved automatically
                    </small>
                  </div>
                </div>

                <form className="lobby-join-row" style={{ marginTop: 12, marginBottom: 16 }} onSubmit={handleRename}>
                  <input
                    className="text-input"
                    value={nameInput}
                    maxLength={18}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Display Name"
                    aria-label="Display Name"
                  />
                  <button type="submit" className="btn btn--cyan">
                    Update Name
                  </button>
                </form>

                <div className="results-stats-grid">
                  <div><small>LEVEL</small><strong>{profile.level}</strong></div>
                  <div><small>COINS</small><strong>{profile.coins}</strong></div>
                  <div><small>WINS / MATCHES</small><strong>{profile.wins} / {profile.totalMatches}</strong></div>
                  <div><small>ELIMINATIONS</small><strong>{profile.eliminations}</strong></div>
                </div>

                <div className="hud-bar-group">
                  <div className="hud-bar-group__head">
                    <span>XP TO LEVEL {profile.level + 1}</span>
                    <span>{profile.xp} / {profile.xpForNextLevel}</span>
                  </div>
                  <div className="hud-armor-bar">
                    <div className="hud-armor-bar__fill" style={{ width: `${Math.min(100, (profile.xp / profile.xpForNextLevel) * 100)}%` }} />
                  </div>
                </div>

                <h3 style={{ marginTop: 18 }}>Recent Match History</h3>
                {profile.matchHistory.length === 0 ? (
                  <p className="lobby-desc">No completed online matches yet.</p>
                ) : (
                  <div className="portal-list">
                    {profile.matchHistory.map((m) => (
                      <div key={m.matchId} className="portal-item-row">
                        <div>
                          <strong>{m.won ? 'VICTORY #1' : `Place #${m.placement}`} · {m.characterId.toUpperCase()}</strong>
                          <small>{m.eliminations} Elims · {m.damageDealt} DMG · {m.survivalTime}s</small>
                        </div>
                        <span className="ready-tag ready-tag--yes">+{m.xpEarned} XP</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'rewards' && (
          <div className="portal-grid">
            <div className="lobby-panel">
              <span className="eyebrow">FAIR COSMETICS ONLY</span>
              <h3>Daily Missions</h3>
              {!profile ? (
                <p className="lobby-desc">Connect to the game server to track and claim server-validated daily missions automatically.</p>
              ) : (
                <div className="portal-list">
                  {profile.missions.map((m) => (
                    <div key={m.id} className="portal-item-row">
                      <div>
                        <strong>{m.title}</strong>
                        <small>{m.progress}/{m.target} · +{m.xpReward} XP · +{m.coinReward} Coins</small>
                      </div>
                      <button
                        type="button"
                        className="mini-action-btn"
                        disabled={m.claimed || m.progress < m.target}
                        onClick={() => handleClaimMission(m.id)}
                      >
                        {m.claimed ? 'CLAIMED' : m.progress >= m.target ? 'CLAIM' : 'IN PROGRESS'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <h3 style={{ marginTop: 18 }}>Cosmetic Skins</h3>
              <div className="portal-list">
                {catalog?.skins.map((s) => {
                  const owned = profile?.unlockedSkins.includes(s.id) ?? false;
                  const equipped = profile?.equippedSkin === s.id;
                  return (
                    <div key={s.id} className="portal-item-row">
                      <div>
                        <strong>{s.name}</strong>
                        <small>{s.description}</small>
                      </div>
                      <button
                        type="button"
                        className="mini-action-btn"
                        disabled={!profile || equipped}
                        onClick={() => handleSkin(s.id)}
                      >
                        {equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `${s.cost} COINS`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lobby-panel">
              <span className="eyebrow">SEASON PASS FOUNDATION (NO PAYMENTS)</span>
              <h3>Free &amp; Premium Track Preview</h3>
              <p className="lobby-desc">
                Season XP: <strong>{profile?.seasonXp ?? 0}</strong> (earned by playing matches &amp; completing missions). Premium track is preview-only with no real-money payments.
              </p>
              <div className="portal-list">
                {catalog?.battlePassTiers.map((t) => {
                  const claimed = profile?.claimedPassTiers.includes(t.tier) ?? false;
                  const unlocked = (profile?.seasonXp ?? 0) >= t.seasonXpRequired;
                  return (
                    <div key={t.tier} className="portal-item-row">
                      <div>
                        <strong>Tier {t.tier} — {t.freeRewardLabel}</strong>
                        <small>{t.seasonXpRequired} Season XP · Premium: {t.premiumPreviewLabel}</small>
                      </div>
                      <button
                        type="button"
                        className="mini-action-btn"
                        disabled={!profile || claimed || !unlocked}
                        onClick={() => handleClaimPass(t.tier)}
                      >
                        {claimed ? 'CLAIMED' : unlocked ? 'CLAIM' : 'LOCKED'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <h3 style={{ marginTop: 18 }}>Achievements</h3>
              <div className="portal-list">
                {catalog?.achievements.map((a) => {
                  const got = profile?.achievements.includes(a.id) ?? false;
                  return (
                    <div key={a.id} className="portal-item-row">
                      <div>
                        <strong>{a.title}</strong>
                        <small>{a.description}</small>
                      </div>
                      <span className={`ready-tag ${got ? 'ready-tag--yes' : ''}`}>
                        {got ? 'UNLOCKED' : `+${a.coinReward}c`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'support' && (
          <div className="portal-grid">
            <div className="lobby-panel">
              <span className="eyebrow">COMMUNITY SYSTEM</span>
              <h3>Send Feedback / Bug Report</h3>
              <form className="auth-form" onSubmit={handleFeedback}>
                <div className="portal-controls-row">
                  <button type="button" className={`pose-tab ${fbType === 'feedback' ? 'pose-tab--active' : ''}`} onClick={() => setFbType('feedback')}>FEEDBACK</button>
                  <button type="button" className={`pose-tab ${fbType === 'bug' ? 'pose-tab--active' : ''}`} onClick={() => setFbType('bug')}>BUG REPORT</button>
                </div>
                <textarea
                  className="text-input portal-textarea"
                  rows={4}
                  value={fbText}
                  onChange={(e) => setFbText(e.target.value)}
                  placeholder="Describe your idea or issue (stored on server)..."
                  required
                  minLength={5}
                />
                <button type="submit" className="btn btn--cyan">Submit Report</button>
              </form>
            </div>
            <div className="lobby-panel">
              <span className="eyebrow">CHANGELOG</span>
              <h3>Update Notes</h3>
              <div className="portal-list">
                {UPDATE_NOTES.map((u) => (
                  <div key={u.version} className="portal-item-row">
                    <div>
                      <strong>v{u.version} — {u.title}</strong>
                      <small>{u.notes}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'legal' && (
          <div className="lobby-panel">
            <span className="eyebrow">TERMS, PRIVACY &amp; CONTACT</span>
            <h2>Terms of Play &amp; Privacy Notice</h2>
            <p className="lobby-desc">
              <strong>No Accounts Required:</strong> Battle Royale does not ask for emails, passwords, phone numbers, or social logins.
            </p>
            <p className="lobby-desc">
              <strong>Minimal Data Stored:</strong> Only an anonymous server-generated player ID, optional chosen display name, gameplay stats (XP, level, coins, unlocked maps, match summaries), and optional feedback reports are stored. No third-party advertising trackers or payment SDKs are bundled.
            </p>
            <p className="lobby-desc">
              <strong>Original IP &amp; Audio:</strong> All heroes, maps, weapons, UI, and built-in procedural Web Audio tracks are original designs.
            </p>
          </div>
        )}
      </main>
    </section>
  );
}
