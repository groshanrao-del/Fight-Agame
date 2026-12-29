import type { CSSProperties } from 'react';
import { useGameStore } from '../store/useGameStore';

/**
 * Lightweight, zero-obstruction damage feedback overlay (Phone, Tablet & Desktop):
 * - Capped transparent edge damage numbers (e.g., `-3`, `-5`, `-25`), never boxes or banners.
 * - Subtle directional red perimeter arcs rotated around the outer ring so the center crosshair
 *   and enemies remain 100% unobstructed.
 * - Pure GPU `transform` + `opacity` animations for smooth 60 FPS on low-end mobile GPUs.
 */
export function DamageFeedbackLayer() {
  const paused = useGameStore((s) => s.paused);
  const damageIndicators = useGameStore((s) => s.damageIndicators);
  const damageArcs = useGameStore((s) => s.damageArcs);

  if (paused || (damageIndicators.length === 0 && damageArcs.length === 0)) {
    return null;
  }

  const leftNums = damageIndicators.filter((item) => item.side === 'left');
  const rightNums = damageIndicators.filter((item) => item.side === 'right');

  return (
    <div className="dmg-feedback-layer pointer-none" aria-hidden="true">
      {/* Subtle directional edge arcs around an open outer perimeter ring */}
      {damageArcs.length > 0 && (
        <div className="dmg-arc-ring">
          {damageArcs.map((arc) => (
            <div
              key={`${arc.bucket}-${arc.expiresAt}`}
              className="dmg-arc"
              style={
                {
                  '--dmg-angle': `${arc.angleDeg}deg`,
                  '--dmg-intensity': String(Math.min(0.85, arc.intensity * 0.72)),
                } as CSSProperties
              }
            >
              <svg viewBox="0 0 100 100" className="dmg-arc__svg">
                <path
                  d="M 32 10 A 44 44 0 0 1 68 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Compact edge damage numbers (never centered, never rectangular boxes) */}
      {leftNums.length > 0 && (
        <div className="dmg-edge-list dmg-edge-list--left">
          {leftNums.map((item) => (
            <span
              key={`${item.id}-${item.hits}`}
              className={`dmg-num ${item.armored ? 'dmg-num--armor' : ''} ${
                item.critical ? 'dmg-num--crit' : ''
              }`}
            >
              -{item.amount}
            </span>
          ))}
        </div>
      )}

      {rightNums.length > 0 && (
        <div className="dmg-edge-list dmg-edge-list--right">
          {rightNums.map((item) => (
            <span
              key={`${item.id}-${item.hits}`}
              className={`dmg-num ${item.armored ? 'dmg-num--armor' : ''} ${
                item.critical ? 'dmg-num--crit' : ''
              }`}
            >
              -{item.amount}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
