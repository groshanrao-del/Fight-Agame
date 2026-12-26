import { IconClose } from '../../components/Icons';
import { useGameStore } from '../../store/useGameStore';
import { CONSUMABLE_CONFIGS } from '../items/HealingItems';
import type { ConsumableType, WeaponSlotKey } from '../types';
import { AMMO_LABELS } from '../weapons/WeaponConfig';

interface InventoryUIProps {
  open: boolean;
  onClose: () => void;
  onSelectSlot: (slot: WeaponSlotKey) => void;
  onDropCurrent: () => void;
  onUseConsumable: (type: ConsumableType) => void;
}

export function InventoryUI({
  open,
  onClose,
  onSelectSlot,
  onDropCurrent,
  onUseConsumable,
}: InventoryUIProps) {
  const combat = useGameStore((s) => s.combatSnapshot);

  if (!open) return null;

  return (
    <div className="inv-backdrop pointer-auto" role="dialog" aria-modal="true" aria-label="Player inventory" onClick={onClose}>
      <div className="inv-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-card__head">
          <div>
            <span className="eyebrow">LOADOUT · TAB TO CLOSE</span>
            <h2>Inventory</h2>
          </div>
          <button type="button" className="nav-pill nav-pill--icon" onClick={onClose} aria-label="Close Inventory">
            <IconClose size={18} />
          </button>
        </div>

        <div className="inv-section">
          <span className="modal-label">Weapon Slots</span>
          <div className="inv-slots">
            {(['primary', 'secondary', 'melee'] as WeaponSlotKey[]).map((slotKey, idx) => {
              const slot = combat.slots[slotKey];
              const active = combat.activeSlot === slotKey;
              return (
                <button
                  key={slotKey}
                  type="button"
                  disabled={!slot.weaponId}
                  className={`inv-slot ${active ? 'inv-slot--active' : ''}`}
                  onClick={() => onSelectSlot(slotKey)}
                >
                  <div className="inv-slot__top">
                    <kbd>{idx + 1}</kbd>
                    <span>{slotKey.toUpperCase()}</span>
                  </div>
                  <strong>{slot.weaponId ? slot.name : 'EMPTY'}</strong>
                  {!slot.isMelee && slot.weaponId && (
                    <small>
                      {slot.magAmmo} / {slot.magSize} ({slot.reserveAmmo} res)
                    </small>
                  )}
                  {slot.isMelee && <small>∞ CLOSE RANGE</small>}
                </button>
              );
            })}
          </div>
          {combat.activeSlot !== 'melee' && combat.slots[combat.activeSlot].weaponId && (
            <button type="button" className="btn btn--ghost inv-drop-btn" onClick={onDropCurrent}>
              Drop Active Weapon (G)
            </button>
          )}
        </div>

        <div className="inv-section">
          <span className="modal-label">Ammunition Reserve</span>
          <div className="inv-ammo-grid">
            {(['light', 'medium', 'heavy'] as const).map((type) => (
              <div key={type} className="inv-ammo-chip">
                <span>{AMMO_LABELS[type]}</span>
                <strong>{combat.ammoReserves[type]}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="inv-section">
          <span className="modal-label">Consumables</span>
          <div className="inv-items">
            {(['medkit', 'bandage', 'armorPlate'] as ConsumableType[]).map((type) => {
              const def = CONSUMABLE_CONFIGS[type];
              const count = combat.consumables[type];
              return (
                <button
                  key={type}
                  type="button"
                  disabled={count <= 0 || combat.isHealing}
                  className="inv-item-btn"
                  onClick={() => onUseConsumable(type)}
                >
                  <div>
                    <strong>{def.name}</strong>
                    <small>{def.description}</small>
                  </div>
                  <span className="inv-count">×{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
