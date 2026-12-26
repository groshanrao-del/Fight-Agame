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
import { useAuthStore } from '../store/useAuthStore';
import { useGameStore } from '../store/useGameStore';

type PortalTab = 'about' | 'leaderboard' | 'account' | 'rewards' | 'support' | 'legal';

export function WebsitePage() {
  const setScreen = useGameStore((s) => s.setScreen);
  const auth = useAuthStore();

  const [tab, setTab] = useState<PortalTab>('about');
  const [lbScope, setLbScope] = useState<'global' | 'weekly' | 'monthly'>('global');
  const [lbSort, setLbSort] = useState<'wins' | 'eliminations' | 'level'>('wins');
  const [lbRows, setLbRows] = useState<LeaderboardEntry[]>([]);
  const [lbError, setLbError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<ProgressionCatalog | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Auth form
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Feedback form
  const [fbType, setFbType] = useState<'feedback' | 'bug'>('feedback');
  const [fbText, setFbText] = useState('');

  useEffect(() => {
    auth.initSession();
    apiClient
      .catalog()
      .then((res) => setCatalog(res))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (tab !== 'leaderboard') return;
    setLbError(null);
    apiClient
      .leaderboard(lbScope, lbSort)
      .then((res) => setLbRows(res.entries))
      .catch((err) => setLbError(err instanceof Error ? err.message : 'Server unreachable'));
  }, [tab, lbScope, lbSort]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const ok =
      authMode === 'register'
        ? await auth.register(username, email, password)
        : await auth.login(identifier, password);
    if (ok) {
      setPassword('');
      setStatusMsg(authMode === 'register' ? 'Account created & signed in!' : 'Signed in!');
    }
  };

  const handleClaimMission = async (missionId: string) => {
    if (!auth.token) return;
    try {
      const res = await apiClient.claimMission(auth.token, missionId);
      auth.setProfile(res.profile);
      setStatusMsg('Mission reward claimed!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Claim failed');
    }
  };

  const handleClaimPass = async (tier: number) => {
    if (!auth.token) return;
    try {
      const res = await apiClient.claimPassTier(auth.token, tier);
      auth.setProfile(res.profile);
      setStatusMsg(`Battle Pass Tier ${tier} reward claimed!`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Claim failed');
    }
  };

  const handleSkin = async (skinId: string) => {
    if (!auth.token) return;
    try {
      const res = await apiClient.selectSkin(auth.token, skinId);
      auth.setProfile(res.profile);
      setStatusMsg(res.action === 'unlocked' ? 'Skin unlocked & equipped!' : 'Skin equipped!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.submitFeedback(fbType, auth.profile?.username ?? 'Guest', fbText);
      setFbText('');
      setStatusMsg('Report sent to server! Thank you.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not send report');
    }
  };

  const profile = auth.profile;

  return (
    <section className="screen screen--full portal-screen" aria-label="Battle Royale Hub Website">
      <header className="top-nav">
        <div className="top-nav__left">
          <button type="button" className="nav-pill" onClick={() => setScreen('home')}>
            <IconArrowLeft size={16} />
            <span>Back to Game</span>
          </button>
          <div className="hud-title-badge">
            <span className="brand-chip__dot" />
            <span>BATTLE ROYALE HUB</span>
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
            ['account', profile ? `Profile (${profile.username})` : 'Login / Register'],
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
              <span className="eyebrow">ORIGINAL CARTOON 3D BRAND</span>
              <h2>About Battle Royale</h2>
              <p className="lobby-desc">
                Battle Royale is an original, browser-based low-poly 3D survival game featuring five handcrafted island regions, four uniquely animated heroes, six distinct weapon classes, airdrops, driveable buggies, shrinking safe zones, and authoritative Colyseus multiplayer.
              </p>
              <h3>Game Modes &amp; Roadmap</h3>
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
              <h3>Playable Heroes</h3>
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
                <span className="eyebrow">SERVER-VALIDATED RANKINGS</span>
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
                No registered accounts with recorded matches yet. Register in the Account tab and play a real match to appear here!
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

        {tab === 'account' && (
          <div className="lobby-panel">
            {!profile ? (
              <form className="auth-form" onSubmit={handleAuthSubmit}>
                <div className="portal-controls-row">
                  <button type="button" className={`pose-tab ${authMode === 'register' ? 'pose-tab--active' : ''}`} onClick={() => { setAuthMode('register'); auth.clearError(); }}>
                    REGISTER
                  </button>
                  <button type="button" className={`pose-tab ${authMode === 'login' ? 'pose-tab--active' : ''}`} onClick={() => { setAuthMode('login'); auth.clearError(); }}>
                    LOGIN
                  </button>
                </div>
                {auth.error && <div className="lobby-error">{auth.error}</div>}
                {authMode === 'register' ? (
                  <>
                    <label className="modal-label">Username</label>
                    <input className="text-input" value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="ShadowAce" />
                    <label className="modal-label">Email</label>
                    <input className="text-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
                  </>
                ) : (
                  <>
                    <label className="modal-label">Username or Email</label>
                    <input className="text-input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
                  </>
                )}
                <label className="modal-label">Password (salted scrypt hashed server-side)</label>
                <input className="text-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                <button type="submit" className="btn btn--cyan" disabled={auth.loading}>
                  {auth.loading ? 'Please wait...' : authMode === 'register' ? 'Create Account' : 'Sign In'}
                </button>
              </form>
            ) : (
              <div>
                <div className="lobby-room-head">
                  <div>
                    <span className="eyebrow">ID: {profile.id}</span>
                    <h2>{profile.username}</h2>
                    <small style={{ color: '#9eb9d6' }}>{profile.email}</small>
                  </div>
                  <button type="button" className="btn btn--ghost" onClick={auth.logout}>
                    Logout
                  </button>
                </div>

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
              <span className="eyebrow">PHASE 8 · FAIR COSMETICS ONLY</span>
              <h3>Daily Missions</h3>
              {!profile ? (
                <p className="lobby-desc">Sign in under the Account tab to track and claim server-validated daily missions.</p>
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
              <strong>Original IP:</strong> All heroes, maps, weapons, and UI are original designs. Do not redistribute copyrighted third-party assets.
            </p>
            <p className="lobby-desc">
              <strong>Privacy &amp; Telemetry:</strong> Only minimal gameplay stats (username, salted-hashed password, XP, match summaries, and anonymous aggregate match duration/error counts) are stored. Passwords are never stored in plain text and no third-party advertising trackers are used.
            </p>
            <p className="lobby-desc">
              <strong>Contact:</strong> Use the Support tab to submit bug reports or feedback directly to the server.
            </p>
          </div>
        )}
      </main>
    </section>
  );
}
