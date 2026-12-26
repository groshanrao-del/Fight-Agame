import { CONTROL_LEGEND } from '../game/input/ControlsConfig';
import { IconClose } from './Icons';

export function HowToPlayModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="How to play" onClick={onClose}>
      <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-card__head">
          <div>
            <span className="eyebrow">BATTLE ROYALE GUIDE</span>
            <h2>How to Play</h2>
          </div>
          <button type="button" className="nav-pill nav-pill--icon" onClick={onClose} aria-label="Close How to Play">
            <IconClose size={18} />
          </button>
        </div>

        <div className="modal-grid">
          <div className="modal-section">
            <span className="modal-label">Multiplayer Objective</span>
            <p className="howto-copy">
              Join a public room via <strong>Quick Match</strong>, or share a 6-character code from a <strong>Private Room</strong> with 2–5 players. The server spawns everyone across the island, shrinks the <strong>Safe Zone</strong> over 4 stages, deals periodic storm damage outside the perimeter, validates all shots/armor/damage, and crowns the last survivor!
            </p>
            <span className="modal-label" style={{ marginTop: 14 }}>Solo Range</span>
            <p className="howto-copy">
              Test movement, weapons, reloads, sniper zoom, armor absorption, healing, and destructible training targets anytime in the <strong>Solo Training Range</strong>.
            </p>
          </div>

          <div className="modal-section">
            <span className="modal-label">Controls</span>
            <div className="legend-list">
              {CONTROL_LEGEND.slice(0, 12).map((entry) => (
                <div key={entry.keys} className="legend-row">
                  <kbd>{entry.keys}</kbd>
                  <span>{entry.action}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-card__foot">
          <button type="button" className="btn btn--cyan" onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
