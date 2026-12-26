import { useEffect, useState } from 'react';

interface MobileControlsProps {
  onFire?: () => void;
  onJump?: () => void;
  onCrouch?: () => void;
  onReload?: () => void;
  onAimToggle?: () => void;
}

/**
 * Phase 10 Responsive Mobile Touch Overlay.
 * Displays clean touch buttons only on touch-capable or narrow mobile viewports,
 * leaving desktop keyboard & mouse controls completely untouched.
 */
export function MobileControls({
  onFire,
  onJump,
  onCrouch,
  onReload,
  onAimToggle,
}: MobileControlsProps) {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const check = () => {
      const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsTouch(touch && window.innerWidth <= 920);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (!isTouch) return null;

  const fireKey = (code: string, down: boolean) => {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  };

  return (
    <div className="mobile-controls" aria-label="Touch controls">
      <div className="mobile-dpad">
        <button type="button" onTouchStart={() => fireKey('KeyW', true)} onTouchEnd={() => fireKey('KeyW', false)}>▲</button>
        <div className="mobile-dpad__mid">
          <button type="button" onTouchStart={() => fireKey('KeyA', true)} onTouchEnd={() => fireKey('KeyA', false)}>◀</button>
          <button type="button" onTouchStart={() => fireKey('KeyS', true)} onTouchEnd={() => fireKey('KeyS', false)}>▼</button>
          <button type="button" onTouchStart={() => fireKey('KeyD', true)} onTouchEnd={() => fireKey('KeyD', false)}>▶</button>
        </div>
      </div>

      <div className="mobile-actions">
        <button type="button" className="m-btn m-btn--fire" onTouchStart={onFire}>FIRE</button>
        <button type="button" className="m-btn" onTouchStart={onAimToggle}>AIM</button>
        <button type="button" className="m-btn" onTouchStart={onJump}>JUMP</button>
        <button type="button" className="m-btn" onTouchStart={onCrouch}>CROUCH</button>
        <button type="button" className="m-btn" onTouchStart={onReload}>RELOAD</button>
      </div>
    </div>
  );
}
