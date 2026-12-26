import type { CSSProperties } from 'react';
import { IconArrowLeft, IconCheck, IconPlay, IconSettings, IconUsers } from '../components/Icons';
import { CHARACTER_MAP } from '../game/characters/characterData';
import { CAMPAIGN_LEVELS } from '../game/levels/levelConfig';
import { useCampaignStore } from '../store/useCampaignStore';
import { useGameStore } from '../store/useGameStore';

/**
 * Five Progressive Campaign Levels Select Screen:
 * Level 1: Training Ground (2 enemies)
 * Level 2: Enemy Village (4 enemies)
 * Level 3: Jungle War (6 enemies)
 * Level 4: Enemy Base (10 enemies)
 * Level 5: Giant Boss Battle — COLOSSUS
 */
export function LevelSelectPage() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const selectedCharacterId = useGameStore((s) => s.selectedCharacterId);
  const selectedChar = CHARACTER_MAP[selectedCharacterId];

  const unlockedLevel = useCampaignStore((s) => s.unlockedLevel);
  const completedLevels = useCampaignStore((s) => s.completedLevels);
  const bestScores = useCampaignStore((s) => s.bestScores);
  const totalKills = useCampaignStore((s) => s.totalKills);
  const totalCoinsEarned = useCampaignStore((s) => s.totalCoinsEarned);
  const startLevel = useCampaignStore((s) => s.startLevel);

  const handleLaunch = (id: 1 | 2 | 3 | 4 | 5) => {
    startLevel(id);
    setScreen('campaign-play');
  };

  return (
    <section className="levels-page" aria-label="Campaign Level Selection">
      <header className="top-nav">
        <div className="top-nav__left">
          <button type="button" className="nav-pill" onClick={() => setScreen('home')}>
            <IconArrowLeft size={16} />
            <span>Main Menu</span>
          </button>
          <div className="hud-title-badge">
            <span className="brand-chip__dot" />
            <span>CAMPAIGN MISSIONS</span>
          </div>
        </div>

        <div className="top-nav__actions">
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen('characters')}
          >
            <IconUsers size={16} />
            <span>{selectedChar.name} ({selectedChar.gender.toUpperCase()})</span>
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

      <main className="levels-main">
        <div className="levels-hero">
          <div>
            <span className="hero-badge">5 PROGRESSIVE STAGES · AI SQUADS &amp; GIANT BOSS</span>
            <h1 className="levels-title">SELECT MISSION</h1>
            <p className="levels-sub">
              Clear each stage to unlock the next. Equipped hero: <strong>{selectedChar.name}</strong> · Specialty: <strong>{selectedChar.weaponSpecialty}</strong>
            </p>
          </div>
          <div className="levels-summary-stats">
            <div className="levels-stat-chip">
              <small>UNLOCKED</small>
              <strong>{unlockedLevel} / 5</strong>
            </div>
            <div className="levels-stat-chip">
              <small>TOTAL KILLS</small>
              <strong>{totalKills}</strong>
            </div>
            <div className="levels-stat-chip">
              <small>COINS</small>
              <strong>{totalCoinsEarned}</strong>
            </div>
          </div>
        </div>

        <div className="levels-grid">
          {CAMPAIGN_LEVELS.map((lvl) => {
            const isUnlocked = lvl.id <= unlockedLevel;
            const isCompleted = completedLevels.includes(lvl.id);
            const best = bestScores[lvl.id] ?? 0;

            return (
              <article
                key={lvl.id}
                className={`level-card ${lvl.isBossLevel ? 'level-card--boss' : ''} ${
                  isUnlocked ? '' : 'level-card--locked'
                } ${isCompleted ? 'level-card--completed' : ''}`}
                style={{ '--lvl-accent': lvl.accentColor } as CSSProperties}
              >
                <div className="level-card__head">
                  <span className="level-card__badge">{lvl.subtitle}</span>
                  <span className={`diff-tag diff-tag--${lvl.difficulty.toLowerCase()}`}>
                    {lvl.difficulty}
                  </span>
                </div>

                <h2 className="level-card__title">{lvl.title}</h2>
                <p className="level-card__desc">{lvl.briefing}</p>

                <div className="level-card__meta">
                  <span>
                    {lvl.isBossLevel ? 'BOSS: COLOSSUS' : `${lvl.enemies.length} ENEMIES`}
                  </span>
                  <span>•</span>
                  <span>{lvl.regionName}</span>
                </div>

                <ul className="level-card__objectives">
                  {lvl.objectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>

                <div className="level-card__reward">
                  <span>REWARD: +{lvl.reward.xp} XP · +{lvl.reward.coins} Coins</span>
                  {isCompleted && (
                    <span className="completed-chip">
                      <IconCheck size={12} /> CLEARED
                    </span>
                  )}
                </div>

                <div className="level-card__foot">
                  <span className="level-best">Best: {best.toLocaleString()}</span>
                  <button
                    type="button"
                    className={`btn ${lvl.isBossLevel ? 'btn--boss' : 'btn--cyan'}`}
                    disabled={!isUnlocked}
                    onClick={() => handleLaunch(lvl.id)}
                  >
                    <IconPlay size={15} />
                    <span>
                      {!isUnlocked
                        ? 'LOCKED'
                        : isCompleted
                          ? 'REPLAY'
                          : lvl.isBossLevel
                            ? 'FIGHT BOSS'
                            : 'DEPLOY'}
                    </span>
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
