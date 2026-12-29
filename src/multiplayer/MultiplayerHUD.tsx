import { DamageFeedbackLayer } from '../components/DamageFeedbackLayer';
import { ScopeOverlay } from '../components/ScopeOverlay';
import { IconArrowLeft, IconSettings } from '../components/Icons';
import { MobileControls } from '../components/MobileControls';
import { CHARACTER_MAP } from '../game/characters/characterData';
import { useDeviceProfile } from '../game/platform/deviceDetection';
import type { CharacterId } from '../game/types';
import { WEAPON_CONFIGS } from '../game/weapons/WeaponConfig';
import { useGameStore } from '../store/useGameStore';
import { multiplayerClient } from './ColyseusClient';
import { useMultiplayerStore } from './useMultiplayerStore';

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function MultiplayerHUD({ onLeaveToMenu }: { onLeaveToMenu: () => void }) {
  const mp = useMultiplayerStore();
  const device = useDeviceProfile();
  const paused = useGameStore((s) => s.paused);
  const damagePulseSeq = useGameStore((s) => s.damagePulseSeq);
  const setPaused = useGameStore((s) => s.setPaused);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);

  const me = mp.players.find((p) => p.sessionId === mp.mySessionId) ?? null;
  const isHost = mp.hostSessionId === mp.mySessionId;
  const hpPct = me ? Math.max(0, Math.min(100, (me.health / me.maxHealth) * 100)) : 0;
  const armorPct = me ? Math.max(0, Math.min(100, (me.armor / me.maxArmor) * 100)) : 0;
  const activeWeapon = me ? WEAPON_CONFIGS[me.activeWeaponId] : null;
  const magAmmo = me ? (me.activeSlot === 'primary' ? me.primaryAmmo : me.secondaryAmmo) : 0;
  const reserveAmmo = me && activeWeapon
    ? activeWeapon.ammoType === 'light'
      ? me.reserveLight
      : activeWeapon.ammoType === 'medium'
        ? me.reserveMedium
        : activeWeapon.ammoType === 'heavy'
          ? me.reserveHeavy
          : 0
    : 0;

  // Radar minimap mapping (-74..+74 world coords -> responsive square px)
  const mapSize = device.deviceType === 'phone' ? 84 : device.deviceType === 'tablet' ? 110 : 136;
  const toMap = (coord: number) => ((coord + 74) / 148) * mapSize;
  const zoneR = (mp.safeZone.radius / 148) * mapSize * 2;
  const nextR = (mp.safeZone.nextRadius / 148) * mapSize * 2;

  return (
    <div className="game-hud pointer-none">
      {/* Top Bar: Match Status, Alive, Safe Zone Timer, Ping, Pause */}
      <header className="game-hud__top">
        <div className="mp-top-cluster pointer-auto">
          <div className="mp-stat-pill">
            <small>ALIVE</small>
            <strong>{mp.aliveCount}</strong>
          </div>
          <div className="mp-stat-pill">
            <small>MATCH</small>
            <strong>{formatTimer(mp.matchElapsed)}</strong>
          </div>
          <div className={`mp-stat-pill ${mp.safeZone.shrinking ? 'mp-stat-pill--danger' : ''}`}>
            <small>{mp.safeZone.shrinking ? `ZONE ${mp.safeZone.stage} SHRINK` : `ZONE ${mp.safeZone.stage}`}</small>
            <strong>{formatTimer(mp.safeZone.phaseTimer)}</strong>
          </div>
          <div className="mp-stat-pill">
            <span className={`conn-dot ${mp.status === 'connected' ? 'conn-dot--on' : 'conn-dot--off'}`} />
            <strong>{mp.pingMs > 0 ? `${mp.pingMs}ms` : '--'}</strong>
          </div>
        </div>

        <div className="game-hud__top-right pointer-auto">
          <div className="hud-phase-pill">{mp.mapName} · {mp.roomCode}</div>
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
            {paused ? 'RESUME' : 'PAUSE'}
          </button>
        </div>
      </header>

      {/* Outside Safe Zone Warning */}
      {me && me.alive && !me.inSafeZone && (mp.phase === 'active' || mp.phase === 'shrinking') && (
        <div className="zone-warning">
          WARNING: OUTSIDE SAFE ZONE · -{mp.safeZone.damagePerSecond} HP/s
        </div>
      )}

      {/* Volcanic Environmental Hazard Warning */}
      {me && me.alive && me.inHazardZone && (mp.phase === 'active' || mp.phase === 'shrinking') && (
        <div className="zone-warning zone-warning--lava">
          DANGER: VOLCANIC LAVA ZONE! MOVE TO SOLID GROUND!
        </div>
      )}

      {/* Match Countdown Banner */}
      {mp.phase === 'countdown' && (
        <div className="countdown-banner">
          <span className="eyebrow">BATTLE ROYALE</span>
          <strong>{Math.ceil(mp.phaseTimer)}</strong>
          <small>MATCH STARTING...</small>
        </div>
      )}

      {/* Compact Edge Damage Numbers & Directional Arcs */}
      <DamageFeedbackLayer />

      {/* Center Toast / Kill Feed */}
      <div className="toast-stack">
        {mp.mpToast && <div className="toast-pill toast-pill--combat">{mp.mpToast}</div>}
        {mp.killFeed.map((k) => (
          <div key={k.id} className={`toast-pill ${k.isZone ? 'toast-pill--warning' : 'toast-pill--combat'}`}>
            {k.text}
          </div>
        ))}
      </div>

      {/* Per-Weapon Optical Sight / Scope Overlay in Multiplayer */}
      {me?.alive && (mp.phase === 'active' || mp.phase === 'shrinking') && (
        <ScopeOverlay
          weaponId={me.activeWeaponId}
          isAiming={me.isAiming}
          hidden={paused}
        />
      )}

      {/* Crosshair & Hitmarker */}
      {!paused && me?.alive && (mp.phase === 'active' || mp.phase === 'shrinking') && (
        <>
          {!(me.isAiming && activeWeapon && activeWeapon.sightType !== 'none') && (
            <div className={`crosshair ${me.isAiming ? 'crosshair--aim' : ''}`} aria-hidden="true">
              <span className="crosshair__dot" />
              <span className="crosshair__tick crosshair__tick--t" />
              <span className="crosshair__tick crosshair__tick--b" />
              <span className="crosshair__tick crosshair__tick--l" />
              <span className="crosshair__tick crosshair__tick--r" />
            </div>
          )}
          {mp.mpHitMarker.active && (
            <div className={`hitmarker ${mp.mpHitMarker.kill ? 'hitmarker--kill' : mp.mpHitMarker.critical ? 'hitmarker--crit' : ''}`}>
              <span /><span /><span /><span />
            </div>
          )}
        </>
      )}

      {/* Minimap Radar showing Safe Zone & Next Zone */}
      <aside className="mp-radar" style={{ width: mapSize, height: mapSize }} aria-label="Safe zone radar">
        <div className="mp-radar__island" />
        {/* Next Zone ring */}
        <div
          className="mp-radar__zone-next"
          style={{
            width: nextR,
            height: nextR,
            left: toMap(mp.safeZone.nextCenterX) - nextR / 2,
            top: toMap(mp.safeZone.nextCenterZ) - nextR / 2,
          }}
        />
        {/* Current Zone ring */}
        <div
          className={`mp-radar__zone-cur ${mp.safeZone.shrinking ? 'mp-radar__zone-cur--shrink' : ''}`}
          style={{
            width: zoneR,
            height: zoneR,
            left: toMap(mp.safeZone.centerX) - zoneR / 2,
            top: toMap(mp.safeZone.centerZ) - zoneR / 2,
          }}
        />
        {/* Airdrop golden marker on minimap */}
        {mp.airdrop?.active && (
          <div
            className="mp-radar__dot mp-radar__dot--airdrop"
            style={{
              left: toMap(mp.airdrop.x) - 5,
              top: toMap(mp.airdrop.z) - 5,
            }}
          />
        )}
        {/* Player markers */}
        {mp.players
          .filter((p) => p.alive && (p.sessionId === mp.mySessionId || Math.hypot(p.x - (me?.x ?? 0), p.z - (me?.z ?? 0)) < 26))
          .map((p) => (
            <div
              key={p.sessionId}
              className={`mp-radar__dot ${p.sessionId === mp.mySessionId ? 'mp-radar__dot--me' : 'mp-radar__dot--enemy'}`}
              style={{
                left: toMap(p.x) - 4,
                top: toMap(p.z) - 4,
              }}
            />
          ))}
      </aside>

      {/* Vitals Bottom-Left */}
      {me && (
        <div className="combat-vitals pointer-auto">
          <div className="player-card__head">
            <div className="player-card__identity">
              <strong>{me.name} {me.alive ? '' : '(ELIMINATED)'}</strong>
              <span>{CHARACTER_MAP[me.characterId as CharacterId]?.name ?? me.characterId} · {me.eliminations} ELIMS</span>
            </div>
            <span className="mode-pill">{me.isReloading ? 'RELOAD' : me.isHealing ? 'HEAL' : me.movementMode}</span>
          </div>
          <div className="hud-bar-group">
            <div className="hud-bar-group__head">
              <span>ARMOR</span>
              <span>{me.armor} / {me.maxArmor}</span>
            </div>
            <div className="hud-armor-bar">
              <div className="hud-armor-bar__fill" style={{ width: `${armorPct}%` }} />
            </div>
          </div>
          <div className="hud-bar-group">
            <div className="hud-bar-group__head">
              <span>
                HEALTH
                {hpPct < 35 && me.health > 0 && <em className="hud-low-hp-tag">LOW</em>}
              </span>
              <span>{me.health} / {me.maxHealth}</span>
            </div>
            <div
              key={damagePulseSeq > 0 ? `mp-hp-${damagePulseSeq}` : 'mp-hp-idle'}
              className={`hud-health-bar ${damagePulseSeq > 0 ? 'hud-health-bar--hit' : ''}`}
            >
              <div className={`hud-health-bar__fill ${hpPct < 35 ? 'hud-health-bar__fill--low' : ''}`} style={{ width: `${hpPct}%` }} />
            </div>
          </div>
          <div className="combat-mini-actions">
            <button type="button" className="mini-action-btn" onClick={() => multiplayerClient.send('use_heal', { item: 'bandage' })} disabled={!me.alive || me.bandages <= 0}>
              BND ×{me.bandages}
            </button>
            <button type="button" className="mini-action-btn" onClick={() => multiplayerClient.send('use_heal', { item: 'medkit' })} disabled={!me.alive || me.medkits <= 0}>
              MED ×{me.medkits}
            </button>
            <button type="button" className="mini-action-btn" onClick={() => multiplayerClient.send('use_heal', { item: 'armorPlate' })} disabled={!me.alive || me.armorPlates <= 0}>
              ARM ×{me.armorPlates}
            </button>
            <button type="button" className="mini-action-btn" onClick={() => multiplayerClient.send('reload')} disabled={!me.alive || me.isReloading}>
              RELOAD (R)
            </button>
          </div>
        </div>
      )}

      {/* Weapon HUD Bottom-Right */}
      {me && (
        <div className="weapon-hud-panel pointer-auto">
          <div className="weapon-ammo-card">
            <div className="weapon-ammo-card__meta">
              <span className="weapon-ammo-card__tag">{activeWeapon?.name ?? 'UNARMED'}</span>
              <span className="weapon-ammo-card__score">#{me.alive ? mp.aliveCount : me.placement || '-'}</span>
            </div>
            <div className="weapon-ammo-card__counts">
              {activeWeapon?.type === 'melee' ? (
                <strong>MELEE ∞</strong>
              ) : (
                <>
                  <strong className={magAmmo === 0 ? 'ammo-empty' : ''}>{magAmmo}</strong>
                  <span>/ {reserveAmmo}</span>
                </>
              )}
            </div>
          </div>
          <div className="weapon-slots-row">
            {(['primary', 'secondary', 'melee'] as const).map((slot, idx) => (
              <button
                key={slot}
                type="button"
                className={`weapon-slot-chip ${me.activeSlot === slot ? 'weapon-slot-chip--active' : ''}`}
                onClick={() => multiplayerClient.send('switch_slot', { slot })}
                disabled={!me.alive}
              >
                <kbd>{idx + 1}</kbd>
                <span>{slot === 'primary' ? 'PRI' : slot === 'secondary' ? 'SEC' : 'BLADE'}</span>
              </button>
            ))}
            <button type="button" className="weapon-slot-chip" onClick={() => setPaused(true)}>
              <kbd>ESC</kbd>
              <span>MENU</span>
            </button>
          </div>
        </div>
      )}

      {/* Eliminated Spectating Banner */}
      {me && !me.alive && mp.phase !== 'ended' && (
        <div className="eliminated-banner">
          <strong>ELIMINATED · PLACE #{me.placement || mp.aliveCount + 1}</strong>
          <span>Spectating remaining players ({mp.aliveCount} alive)</span>
        </div>
      )}

      {/* Winner / Match Results Overlay */}
      {mp.phase === 'ended' && (
        <div className="pause-backdrop pointer-auto" role="dialog" aria-modal="true" aria-label="Match results">
          <div className="results-card">
            <span className="eyebrow">
              {mp.winnerSessionId === mp.mySessionId ? 'VICTORY ROYALE!' : 'MATCH COMPLETE'}
            </span>
            <h2>{mp.winnerName ? `${mp.winnerName} WINS` : 'MATCH ENDED'}</h2>
            <p className="pause-subtitle">
              Champion Hero:{' '}
              <strong>
                {CHARACTER_MAP[mp.winnerCharacterId as CharacterId]?.name ?? mp.winnerCharacterId}
              </strong>
            </p>

            {me && (
              <div className="results-stats-grid">
                <div><small>PLACEMENT</small><strong>#{me.placement || 1}</strong></div>
                <div><small>ELIMINATIONS</small><strong>{me.eliminations}</strong></div>
                <div><small>DAMAGE</small><strong>{me.damageDealt}</strong></div>
                <div><small>SURVIVED</small><strong>{formatTimer(me.survivalTime || mp.matchElapsed)}</strong></div>
              </div>
            )}

            <div className="pause-actions">
              {isHost ? (
                <button
                  type="button"
                  className="btn btn--cyan"
                  onClick={() => multiplayerClient.send('return_to_lobby')}
                >
                  Return to Lobby
                </button>
              ) : (
                <button type="button" className="btn btn--ghost" disabled>
                  Waiting for Host...
                </button>
              )}
              <button type="button" className="btn btn--ghost" onClick={onLeaveToMenu}>
                <IconArrowLeft size={16} />
                <span>Leave Room</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <MobileControls activeSlot={me?.activeSlot ?? 'primary'} activeWeaponId={me?.activeWeaponId ?? null} />

      {/* Pause Menu */}
      {paused && mp.phase !== 'ended' && (
        <div className="pause-backdrop pointer-auto" role="dialog" aria-modal="true" aria-label="Multiplayer pause menu">
          <div className="pause-card">
            <span className="eyebrow">ROOM {mp.roomCode}</span>
            <h2>PAUSED</h2>
            <p className="pause-subtitle">Online match continues in real time.</p>
            <div className="pause-actions">
              <button type="button" className="btn btn--cyan" onClick={() => setPaused(false)}>
                Resume
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setSettingsOpen(true)}>
                <IconSettings size={16} />
                <span>Settings</span>
              </button>
              <button type="button" className="btn btn--ghost" onClick={onLeaveToMenu}>
                <IconArrowLeft size={16} />
                <span>Leave Match</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
