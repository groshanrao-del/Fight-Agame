import type { CSSProperties } from 'react';
import { IconArrowLeft, IconPlay, IconSettings, IconUsers } from './Icons';
import { MobileControls } from './MobileControls';
import { CombatHUD } from '../game/hud/CombatHUD';
import { CHARACTER_MAP } from '../game/characters/characterData';
import { LEVEL_MAP } from '../game/levels/levelConfig';
import { useCampaignStore } from '../store/useCampaignStore';
import { useGameStore } from '../store/useGameStore';

interface CampaignHUDProps {
  onRestart: () => void;
  onExitLevels: () => void;
  onNextLevel: () => void;
}

/**
 * Campaign & Boss Battle HUD overlay preserving the dark-blue/cyan futuristic style:
 * - Level objectives & enemy counter
 * - Score & kill counter
 * - Giant Top-Screen COLOSSUS Boss Health Bar (with Enraged phase + attack warning banner)
 * - Pause / Resume / Restart Level
 * - Level Completed, Game Over, and Boss Victory sequences
 */
export function CampaignHUD({
  onRestart,
  onExitLevels,
  onNextLevel,
}: CampaignHUDProps) {
  const selectedCharacterId = useGameStore((s) => s.selectedCharacterId);
  const playerName = useGameStore((s) => s.playerName);
  const hud = useGameStore((s) => s.hudSnapshot);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setScreen = useGameStore((s) => s.setScreen);

  const activeLevelId = useCampaignStore((s) => s.activeLevelId);
  const status = useCampaignStore((s) => s.status);
  const setStatus = useCampaignStore((s) => s.setStatus);
  const enemiesRemaining = useCampaignStore((s) => s.enemiesRemaining);
  const enemiesTotal = useCampaignStore((s) => s.enemiesTotal);
  const kills = useCampaignStore((s) => s.kills);
  const score = useCampaignStore((s) => s.score);
  const bossState = useCampaignStore((s) => s.bossState);

  const level = LEVEL_MAP[activeLevelId];
  const character = CHARACTER_MAP[selectedCharacterId];
  const bossHpPct =
    bossState && bossState.maxHp > 0
      ? Math.max(0, Math.min(100, Math.round((bossState.hp / bossState.maxHp) * 100)))
      : 0;

  return (
    <div className="game-hud pointer-none">
      {/* Top Bar */}
      <header className="game-hud__top">
        <div
          className="campaign-level-badge pointer-auto"
          style={{ '--lvl-accent': level.accentColor } as CSSProperties}
        >
          <span className="world-pin__dot" />
          <div>
            <strong>LVL {level.id}: {level.title}</strong>
            <small>{level.regionName}</small>
          </div>
        </div>

        <div className="campaign-top-metrics pointer-auto">
          <div className="metric-pill">
            <small>{level.isBossLevel ? 'BOSS' : 'ENEMIES'}</small>
            <strong>
              {level.isBossLevel
                ? bossState?.alive
                  ? 'ALIVE'
                  : 'DOWN'
                : `${enemiesRemaining} / ${enemiesTotal}`}
            </strong>
          </div>
          <div className="metric-pill">
            <small>KILLS</small>
            <strong>{kills}</strong>
          </div>
          <div className="metric-pill">
            <small>SCORE</small>
            <strong>{score.toLocaleString()}</strong>
          </div>
        </div>

        <div className="game-hud__top-right pointer-auto">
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
            onClick={() => setStatus(status === 'paused' ? 'playing' : 'paused')}
          >
            <span>{status === 'paused' ? 'RESUME' : 'PAUSE'}</span>
          </button>
        </div>
      </header>

      {/* Large Top-Screen Boss Health Bar (Level 5 COLOSSUS) */}
      {level.isBossLevel && bossState && (
        <div className={`boss-hud ${bossState.enraged ? 'boss-hud--enraged' : ''}`}>
          <div className="boss-hud__head">
            <span className="boss-hud__name">
              {bossState.name}
              {bossState.enraged && <em className="boss-enrage-tag">ENRAGED</em>}
            </span>
            <span className="boss-hud__hp">
              {bossState.hp.toLocaleString()} / {bossState.maxHp.toLocaleString()} HP
            </span>
          </div>
          <div className="boss-hp-track">
            <div className="boss-hp-fill" style={{ width: `${bossHpPct}%` }} />
          </div>
          {bossState.warningText && (
            <div className="boss-warning-banner">{bossState.warningText}</div>
          )}
        </div>
      )}

      {/* Compact Objectives Panel (Left Side) */}
      <aside className="campaign-objectives">
        <span className="campaign-objectives__title">OBJECTIVES</span>
        <ul>
          {level.objectives.map((obj) => (
            <li key={obj}>{obj}</li>
          ))}
        </ul>
      </aside>

      {/* Shared Combat Crosshair, Hitmarker, Vitals, Slots & Notifications */}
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

      {/* Bottom Identity & Controls */}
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
            <span>{character.name} · {hud.movementMode}</span>
          </div>
        </div>
        <div className="hud-keys-strip pointer-auto">
          <span><kbd>WASD</kbd> Move</span>
          <span><kbd>SHIFT</kbd> Sprint</span>
          <span><kbd>SPACE</kbd> Jump</span>
          <span><kbd>LMB</kbd> Fire</span>
          <span><kbd>RMB</kbd> Aim</span>
          <span><kbd>R</kbd> Reload</span>
          <span><kbd>H</kbd> Heal</span>
          <span><kbd>Q</kbd> Dodge</span>
        </div>
      </footer>

      {/* PAUSE OVERLAY */}
      {status === 'paused' && (
        <div className="pause-backdrop pointer-auto" role="dialog" aria-modal="true">
          <div className="pause-card">
            <span className="eyebrow">MISSION PAUSED</span>
            <h2>{level.title}</h2>
            <p className="pause-subtitle">
              Hero: <strong>{character.name}</strong> · Kills: <strong>{kills}</strong> · Score: <strong>{score}</strong>
            </p>
            <div className="pause-actions">
              <button type="button" className="btn btn--cyan" onClick={() => setStatus('playing')}>
                <IconPlay size={16} />
                <span>Resume Level</span>
              </button>
              <button type="button" className="btn btn--ghost" onClick={onRestart}>
                Restart Level
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setScreen('characters')}>
                <IconUsers size={16} />
                <span>Change Hero</span>
              </button>
              <button type="button" className="btn btn--ghost" onClick={onExitLevels}>
                <IconArrowLeft size={16} />
                <span>Level Select</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LEVEL COMPLETED OVERLAY */}
      {status === 'victory' && (
        <div className="pause-backdrop pointer-auto" role="dialog" aria-modal="true">
          <div className="pause-card campaign-outcome-card campaign-outcome-card--win">
            <span className="eyebrow">MISSION ACCOMPLISHED</span>
            <h2>LEVEL {level.id} CLEARED!</h2>
            <p className="pause-subtitle">{level.title} secured by <strong>{character.name}</strong></p>

            <div className="outcome-stats">
              <div><small>SCORE</small><strong>{score.toLocaleString()}</strong></div>
              <div><small>KILLS</small><strong>{kills}</strong></div>
              <div><small>XP</small><strong>+{level.reward.xp}</strong></div>
              <div><small>COINS</small><strong>+{level.reward.coins}</strong></div>
            </div>

            <div className="pause-actions">
              {level.id < 5 && (
                <button type="button" className="btn btn--cyan" onClick={onNextLevel}>
                  <IconPlay size={16} />
                  <span>{level.id === 4 ? 'ENTER BOSS ARENA' : `NEXT: LEVEL ${level.id + 1}`}</span>
                </button>
              )}
              <button type="button" className="btn btn--ghost" onClick={onRestart}>
                Replay Level
              </button>
              <button type="button" className="btn btn--ghost" onClick={onExitLevels}>
                Level Select
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOSS VICTORY OVERLAY */}
      {status === 'boss-victory' && (
        <div className="pause-backdrop pointer-auto" role="dialog" aria-modal="true">
          <div className="pause-card campaign-outcome-card campaign-outcome-card--boss">
            <span className="eyebrow">ULTIMATE VICTORY</span>
            <h2>COLOSSUS DEFEATED!</h2>
            <p className="pause-subtitle">
              <strong>{character.name}</strong> conquered all 5 levels and saved the island!
            </p>
            <div className="outcome-stats">
              <div><small>FINAL SCORE</small><strong>{score.toLocaleString()}</strong></div>
              <div><small>BADGE</small><strong>{level.reward.badge}</strong></div>
              <div><small>XP</small><strong>+{level.reward.xp}</strong></div>
              <div><small>COINS</small><strong>+{level.reward.coins}</strong></div>
            </div>
            <div className="pause-actions">
              <button type="button" className="btn btn--boss" onClick={onRestart}>
                Rematch Colossus
              </button>
              <button type="button" className="btn btn--cyan" onClick={onExitLevels}>
                Level Select
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setScreen('home')}>
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {status === 'gameover' && (
        <div className="pause-backdrop pointer-auto" role="dialog" aria-modal="true">
          <div className="pause-card campaign-outcome-card campaign-outcome-card--lose">
            <span className="eyebrow">ELIMINATED</span>
            <h2>MISSION FAILED</h2>
            <p className="pause-subtitle">
              <strong>{character.name}</strong> fell during {level.title}.
            </p>
            <div className="outcome-stats">
              <div><small>KILLS</small><strong>{kills}</strong></div>
              <div><small>SCORE</small><strong>{score.toLocaleString()}</strong></div>
            </div>
            <div className="pause-actions">
              <button type="button" className="btn btn--cyan" onClick={onRestart}>
                Retry Level
              </button>
              <button type="button" className="btn btn--ghost" onClick={onExitLevels}>
                Level Select
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setScreen('home')}>
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
