import { DamageFeedbackLayer } from '../../components/DamageFeedbackLayer';
import { ScopeOverlay } from '../../components/ScopeOverlay';
import { useGameStore } from '../../store/useGameStore';
import { InventoryUI } from '../inventory/InventoryUI';
import { CONSUMABLE_CONFIGS } from '../items/HealingItems';
import { WEAPON_CONFIGS } from '../weapons/WeaponConfig';
import type { WeaponSlotKey } from '../types';

/**
 * Full Phase 3 Cartoon Battle Royale Combat HUD.
 * Displays live health, armor, damage flash, crosshair + hitmarker, equipped
 * weapon, mag/reserve ammo, reload & heal progress bars, weapon slots (1/2/3),
 * consumables, pickup notifications, and toggleable Inventory (`Tab`).
 */
export function CombatHUD() {
  const combat = useGameStore((s) => s.combatSnapshot);
  const hud = useGameStore((s) => s.hudSnapshot);
  const notifications = useGameStore((s) => s.notifications);
  const damagePulseSeq = useGameStore((s) => s.damagePulseSeq);
  const paused = useGameStore((s) => s.paused);
  const inventoryOpen = useGameStore((s) => s.inventoryOpen);
  const setInventoryOpen = useGameStore((s) => s.setInventoryOpen);
  const dispatchCombatCommand = useGameStore((s) => s.dispatchCombatCommand);

  const activeSlot = combat.slots[combat.activeSlot];
  const hpPct = Math.max(0, Math.min(100, (combat.health / combat.maxHealth) * 100));
  const armorPct = Math.max(0, Math.min(100, (combat.armor / combat.maxArmor) * 100));
  const activeWeaponDef = activeSlot.weaponId ? WEAPON_CONFIGS[activeSlot.weaponId] : null;
  const hasActiveOptic = Boolean(
    hud.isAiming && activeWeaponDef && activeWeaponDef.sightType !== 'none'
  );

  return (
    <>
      {/* Subtle Edge-Only Damage Vignette (keeps center transparent) */}
      {combat.damageFlash > 0.02 && (
        <div
          className="damage-vignette"
          style={{ opacity: Math.min(0.42, combat.damageFlash * 0.42) }}
          aria-hidden="true"
        />
      )}

      {/* Compact Edge Damage Numbers & Directional Arcs */}
      <DamageFeedbackLayer />

      {/* Per-Weapon Optical Sight / Red-Dot / Iron Sight / Telescopic Sniper Scope */}
      <ScopeOverlay
        weaponId={activeSlot.weaponId}
        isAiming={hud.isAiming}
        hidden={paused || inventoryOpen}
      />

      {/* Dynamic Crosshair + Hitmarker */}
      {!paused && !inventoryOpen && !hasActiveOptic && (
        <div
          className={`crosshair ${hud.isAiming ? 'crosshair--aim' : ''} ${
            hud.movementMode === 'SPRINT' || hud.movementMode === 'SLIDE' ? 'crosshair--spread' : ''
          }`}
          aria-hidden="true"
        >
          <span className="crosshair__dot" />
          <span className="crosshair__tick crosshair__tick--t" />
          <span className="crosshair__tick crosshair__tick--b" />
          <span className="crosshair__tick crosshair__tick--l" />
          <span className="crosshair__tick crosshair__tick--r" />
        </div>
      )}

      {!paused && combat.hitMarkerActive && (
        <div
          className={`hitmarker ${combat.hitMarkerKill ? 'hitmarker--kill' : combat.hitMarkerCritical ? 'hitmarker--crit' : ''}`}
          aria-hidden="true"
        >
          <span />
          <span />
          <span />
          <span />
        </div>
      )}

      {/* Toast Notification Stack (top center) */}
      <div className="toast-stack" aria-live="polite">
        {notifications.map((item) => (
          <div key={item.id} className={`toast-pill toast-pill--${item.tone}`}>
            {item.text}
          </div>
        ))}
      </div>

      {/* Reload / Heal Center Progress Bars */}
      {!paused && combat.isReloading && (
        <div className="action-progress-pill">
          <span>RELOADING {activeSlot.name}...</span>
          <div className="action-progress-bar">
            <div className="action-progress-bar__fill" style={{ width: `${Math.round(combat.reloadProgress * 100)}%` }} />
          </div>
        </div>
      )}

      {!paused && combat.isHealing && combat.healingType && (
        <div className="action-progress-pill action-progress-pill--heal">
          <span>USING {CONSUMABLE_CONFIGS[combat.healingType].name}...</span>
          <div className="action-progress-bar">
            <div
              className="action-progress-bar__fill action-progress-bar__fill--heal"
              style={{ width: `${Math.round(combat.healingProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Nearby World Weapon Pickup Prompt */}
      {!paused && combat.nearbyPickupLabel && (
        <div className="pickup-prompt">{combat.nearbyPickupLabel}</div>
      )}

      {/* Knockdown Banner */}
      {!paused && combat.lifeState === 'KNOCKDOWN' && (
        <div className="knockdown-banner pointer-auto">
          <strong>KNOCKED DOWN</strong>
          <span>Use a Medkit/Bandage or respawn to continue testing</span>
          <button
            type="button"
            className="btn btn--cyan"
            onClick={() => dispatchCombatCommand({ type: 'respawnPlayer' })}
          >
            Respawn
          </button>
        </div>
      )}

      {/* Live Health & Armor Mini Overlay (synced cleanly next to bottom HUD) */}
      <div className="combat-vitals pointer-auto">
        <div className="hud-bar-group">
          <div className="hud-bar-group__head">
            <span>ARMOR</span>
            <span>{combat.armor} / {combat.maxArmor}</span>
          </div>
          <div className="hud-armor-bar">
            <div className="hud-armor-bar__fill" style={{ width: `${armorPct}%` }} />
          </div>
        </div>

        <div className="hud-bar-group">
          <div className="hud-bar-group__head">
            <span>
              HEALTH
              {hpPct < 35 && combat.health > 0 && <em className="hud-low-hp-tag">LOW</em>}
            </span>
            <span>{combat.health} / {combat.maxHealth}</span>
          </div>
          <div
            key={damagePulseSeq > 0 ? `hp-${damagePulseSeq}` : 'hp-idle'}
            className={`hud-health-bar ${damagePulseSeq > 0 ? 'hud-health-bar--hit' : ''}`}
          >
            <div
              className={`hud-health-bar__fill ${hpPct < 35 ? 'hud-health-bar__fill--low' : ''}`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        <div className="combat-mini-actions">
          <button
            type="button"
            className="mini-action-btn"
            onClick={() => dispatchCombatCommand({ type: 'useConsumable', item: 'bandage' })}
            disabled={combat.consumables.bandage <= 0 || combat.isHealing}
          >
            BND ×{combat.consumables.bandage}
          </button>
          <button
            type="button"
            className="mini-action-btn"
            onClick={() => dispatchCombatCommand({ type: 'useConsumable', item: 'medkit' })}
            disabled={combat.consumables.medkit <= 0 || combat.isHealing}
          >
            MED ×{combat.consumables.medkit}
          </button>
          <button
            type="button"
            className="mini-action-btn"
            onClick={() => dispatchCombatCommand({ type: 'useConsumable', item: 'armorPlate' })}
            disabled={combat.consumables.armorPlate <= 0 || combat.isHealing}
          >
            ARM ×{combat.consumables.armorPlate}
          </button>
          <button
            type="button"
            className="mini-action-btn mini-action-btn--warn hud-desktop-only"
            onClick={() => dispatchCombatCommand({ type: 'testDamage', amount: 25 })}
            title="Test armor absorption & healing"
          >
            -25 DMG (K)
          </button>
        </div>
      </div>

      {/* Bottom-Right Weapon Panel */}
      <div className="weapon-hud-panel pointer-auto">
        <div className="weapon-ammo-card">
          <div className="weapon-ammo-card__meta">
            <span className="weapon-ammo-card__tag">
              {activeSlot.weaponId ? activeSlot.name : 'UNARMED'}
            </span>
            <span className="weapon-ammo-card__score">
              TARGETS: {combat.targetsDestroyed}
            </span>
          </div>
          <div className="weapon-ammo-card__counts">
            {activeSlot.isMelee ? (
              <strong>MELEE ∞</strong>
            ) : (
              <>
                <strong className={activeSlot.magAmmo === 0 ? 'ammo-empty' : ''}>
                  {activeSlot.magAmmo}
                </strong>
                <span>/ {activeSlot.reserveAmmo}</span>
              </>
            )}
          </div>
        </div>

        <div className="weapon-slots-row">
          {(['primary', 'secondary', 'melee'] as WeaponSlotKey[]).map((key, idx) => {
            const slot = combat.slots[key];
            const isActive = combat.activeSlot === key;
            return (
              <button
                key={key}
                type="button"
                disabled={!slot.weaponId}
                className={`weapon-slot-chip ${isActive ? 'weapon-slot-chip--active' : ''}`}
                onClick={() => dispatchCombatCommand({ type: 'switchSlot', slot: key })}
              >
                <kbd>{idx + 1}</kbd>
                <span>{slot.weaponId ? slot.name.split(' ')[0] : 'EMPTY'}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="weapon-slot-chip"
            onClick={() => setInventoryOpen(!inventoryOpen)}
          >
            <kbd>TAB</kbd>
            <span>BAG</span>
          </button>
        </div>
      </div>

      <InventoryUI
        open={inventoryOpen}
        onClose={() => setInventoryOpen(false)}
        onSelectSlot={(slot) => dispatchCombatCommand({ type: 'switchSlot', slot })}
        onDropCurrent={() => dispatchCombatCommand({ type: 'dropWeapon' })}
        onUseConsumable={(item) => dispatchCombatCommand({ type: 'useConsumable', item })}
      />
    </>
  );
}
