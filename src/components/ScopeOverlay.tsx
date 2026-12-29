import { SNIPER_ZOOM_LEVELS, WEAPON_CONFIGS } from '../game/weapons/WeaponConfig';
import type { WeaponId } from '../game/types';
import { useGameStore } from '../store/useGameStore';

interface ScopeOverlayProps {
  weaponId: WeaponId | null | undefined;
  isAiming: boolean;
  hidden?: boolean;
}

/**
 * Per-weapon optical sight & reticle overlay (shared across Solo, Campaign & Multiplayer):
 * - Melee (`none`): no overlay, normal camera
 * - Pistol / Shotgun (`iron`): clean iron-sight reticle (zero dark scope mask)
 * - Assault Rifle / SMG (`red-dot`): sleek holographic red-dot optic with clear peripheral vision
 * - Sniper Rifle (`telescopic`): centered circular optical scope with mil-dot range markings
 *   and live 2x / 4x / 6x / 8x zoom badge
 */
export function ScopeOverlay({ weaponId, isAiming, hidden }: ScopeOverlayProps) {
  const sniperZoomIndex = useGameStore((s) => s.sniperZoomIndex);
  const cycleSniperZoom = useGameStore((s) => s.cycleSniperZoom);

  if (hidden || !isAiming || !weaponId) return null;
  const weapon = WEAPON_CONFIGS[weaponId];
  if (!weapon || weapon.sightType === 'none') return null;

  if (weapon.sightType === 'iron') {
    const isShotgun = weapon.id === 'shotgun';
    return (
      <div
        className={`optic-iron ${isShotgun ? 'optic-iron--wide' : ''}`}
        aria-hidden="true"
      >
        <span className="optic-iron__dot" />
        <span className="optic-iron__wing optic-iron__wing--l" />
        <span className="optic-iron__wing optic-iron__wing--r" />
        <span className="optic-iron__post" />
        {isShotgun && (
          <>
            <span className="optic-iron__bracket optic-iron__bracket--l" />
            <span className="optic-iron__bracket optic-iron__bracket--r" />
          </>
        )}
      </div>
    );
  }

  if (weapon.sightType === 'red-dot') {
    return (
      <div className="optic-reddot" aria-hidden="true">
        <div className="optic-reddot__housing">
          <span className="optic-reddot__dot" />
          <span className="optic-reddot__tick optic-reddot__tick--t" />
          <span className="optic-reddot__tick optic-reddot__tick--l" />
          <span className="optic-reddot__tick optic-reddot__tick--r" />
        </div>
      </div>
    );
  }

  // Telescopic Sniper Scope (Stratos-S9)
  const zoomLevel =
    SNIPER_ZOOM_LEVELS[Math.max(0, Math.min(SNIPER_ZOOM_LEVELS.length - 1, sniperZoomIndex))];

  return (
    <div className="sniper-scope" aria-label={`Sniper scope ${zoomLevel}x`}>
      <div className="sniper-scope__lens">
        <svg viewBox="0 0 200 200" className="sniper-scope__reticle" aria-hidden="true">
          {/* Thin outer optical edge ring */}
          <circle cx="100" cy="100" r="98" fill="none" stroke="rgba(22,30,42,0.85)" strokeWidth="4" />
          <circle cx="100" cy="100" r="93" fill="none" stroke="rgba(160,224,255,0.22)" strokeWidth="0.7" />
          {/* Primary fine crosshairs */}
          <line x1="6" y1="100" x2="194" y2="100" stroke="rgba(235,245,255,0.88)" strokeWidth="0.7" />
          <line x1="100" y1="6" x2="100" y2="194" stroke="rgba(235,245,255,0.88)" strokeWidth="0.7" />
          {/* Thick outer tactical stadia posts */}
          <line x1="6" y1="100" x2="48" y2="100" stroke="rgba(10,16,24,0.92)" strokeWidth="2.8" />
          <line x1="152" y1="100" x2="194" y2="100" stroke="rgba(10,16,24,0.92)" strokeWidth="2.8" />
          <line x1="100" y1="152" x2="100" y2="194" stroke="rgba(10,16,24,0.92)" strokeWidth="2.8" />
          {/* Range / mil-dot markings (vertical bullet drop & horizontal windage) */}
          {[70, 80, 90, 110, 120, 130].map((x) => (
            <line key={`hx-${x}`} x1={x} y1="97" x2={x} y2="103" stroke="rgba(235,245,255,0.85)" strokeWidth="0.7" />
          ))}
          {[112, 122, 132, 142].map((y, idx) => (
            <line
              key={`vy-${y}`}
              x1={idx % 2 === 0 ? 94 : 96.5}
              y1={y}
              x2={idx % 2 === 0 ? 106 : 103.5}
              y2={y}
              stroke="rgba(235,245,255,0.85)"
              strokeWidth="0.75"
            />
          ))}
          {[78, 88].map((y) => (
            <line key={`vt-${y}`} x1="97" y1={y} x2="103" y2={y} stroke="rgba(235,245,255,0.75)" strokeWidth="0.7" />
          ))}
          {/* Illuminated center precision dot */}
          <circle cx="100" cy="100" r="1.4" fill="#ff545e" />
        </svg>

        <button
          type="button"
          className="sniper-scope__zoom-badge pointer-auto"
          onClick={() => cycleSniperZoom(1)}
          title="Cycle zoom (Z or Mouse Wheel)"
          aria-label={`Change sniper zoom from ${zoomLevel}x`}
        >
          {zoomLevel}×
        </button>
      </div>
    </div>
  );
}
