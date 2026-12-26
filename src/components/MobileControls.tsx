import { type CSSProperties, type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { soundFx } from '../game/effects/SoundEffects';
import { virtualTouchInput } from '../game/input/InputManager';
import { useDeviceProfile } from '../game/platform/deviceDetection';
import { useGameStore } from '../store/useGameStore';

interface MobileControlsProps {
  onFire?: () => void;
  onJump?: () => void;
  onCrouch?: () => void;
  onReload?: () => void;
  onAimToggle?: () => void;
}

const TOUCH_OFFSET_KEY = 'br-touch-layout-v1';

interface TouchOffsets {
  joystickX: number;
  joystickY: number;
  actionsX: number;
  actionsY: number;
}

const DEFAULT_OFFSETS: TouchOffsets = {
  joystickX: 0,
  joystickY: 0,
  actionsX: 0,
  actionsY: 0,
};

function loadOffsets(): TouchOffsets {
  try {
    const raw = window.localStorage.getItem(TOUCH_OFFSET_KEY);
    if (!raw) return DEFAULT_OFFSETS;
    return { ...DEFAULT_OFFSETS, ...(JSON.parse(raw) as Partial<TouchOffsets>) };
  } catch {
    return DEFAULT_OFFSETS;
  }
}

/**
 * Full Cross-Platform Multitouch Battle Royale Controls (Phones & Tablets):
 * - Simultaneous multitouch via independent `pointerId` tracking:
 *   Move (analog virtual joystick), Swipe-Look (free camera touch zone),
 *   Fire (hold/tap), Aim/ADS toggle, Jump, Crouch/Slide, Sprint lock,
 *   Reload, Interact/Pickup, Heal, Grenade SFX cue, Weapon Slots (1/2/3),
 *   Inventory, Fullscreen toggle & Menu.
 * - Left-handed & Right-handed layout mirror, adjustable button scale,
 *   joystick & touch-camera sensitivity, plus drag-to-reposition edit mode.
 * - Zero interference with desktop keyboard/mouse controls.
 */
export function MobileControls({
  onReload,
}: MobileControlsProps) {
  const device = useDeviceProfile();
  const settings = useGameStore((s) => s.settings);
  const setInventoryOpen = useGameStore((s) => s.setInventoryOpen);
  const inventoryOpen = useGameStore((s) => s.inventoryOpen);
  const setPaused = useGameStore((s) => s.setPaused);

  const [aimOn, setAimOn] = useState(false);
  const [sprintOn, setSprintOn] = useState(false);
  const [crouchOn, setCrouchOn] = useState(false);
  const [editingLayout, setEditingLayout] = useState(false);
  const [offsets, setOffsets] = useState<TouchOffsets>(() =>
    typeof window !== 'undefined' ? loadOffsets() : DEFAULT_OFFSETS
  );
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });

  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef({ x: 0, y: 0 });
  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastRef = useRef({ x: 0, y: 0 });
  const dragClusterRef = useRef<{ kind: 'joystick' | 'actions'; startX: number; startY: number; origX: number; origY: number } | null>(null);

  useEffect(() => {
    return () => {
      virtualTouchInput.reset();
    };
  }, []);

  const showTouch = device.hasTouch && (device.deviceType === 'phone' || device.deviceType === 'tablet');
  if (!showTouch) return null;

  const isLeftHanded = settings.touchHandedness === 'left';
  const isTablet = device.deviceType === 'tablet';
  const maxRadius = isTablet ? 52 : 42;
  const scale = Math.max(0.78, Math.min(1.3, settings.touchButtonScale * (isTablet ? 1.08 : 1.0)));

  const saveOffsets = (next: TouchOffsets) => {
    setOffsets(next);
    try {
      window.localStorage.setItem(TOUCH_OFFSET_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  // Virtual Joystick pointer handlers
  const onJoyDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (editingLayout) {
      dragClusterRef.current = {
        kind: 'joystick',
        startX: e.clientX,
        startY: e.clientY,
        origX: offsets.joystickX,
        origY: offsets.joystickY,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (joyPointerIdRef.current !== null) return;
    joyPointerIdRef.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoyVector(e.clientX, e.clientY);
  };

  const updateJoyVector = (cx: number, cy: number) => {
    const dx = cx - joyOriginRef.current.x;
    const dy = cy - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setKnobPos({ x: kx, y: ky });

    const normX = (kx / maxRadius) * settings.joystickSensitivity;
    const normZ = (-ky / maxRadius) * settings.joystickSensitivity;
    virtualTouchInput.moveX = Math.max(-1, Math.min(1, normX));
    virtualTouchInput.moveZ = Math.max(-1, Math.min(1, normZ));
    // Auto-sprint forward when joystick pushed far near rim
    virtualTouchInput.sprint = sprintOn || (normZ > 0.85 && Math.abs(normX) < 0.55);
  };

  const onJoyMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (editingLayout && dragClusterRef.current?.kind === 'joystick') {
      const d = dragClusterRef.current;
      saveOffsets({
        ...offsets,
        joystickX: Math.max(-120, Math.min(120, d.origX + (e.clientX - d.startX))),
        joystickY: Math.max(-120, Math.min(80, d.origY + (e.clientY - d.startY))),
      });
      return;
    }
    if (e.pointerId !== joyPointerIdRef.current) return;
    updateJoyVector(e.clientX, e.clientY);
  };

  const onJoyUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (editingLayout && dragClusterRef.current?.kind === 'joystick') {
      dragClusterRef.current = null;
      return;
    }
    if (e.pointerId !== joyPointerIdRef.current) return;
    joyPointerIdRef.current = null;
    setKnobPos({ x: 0, y: 0 });
    virtualTouchInput.moveX = 0;
    virtualTouchInput.moveZ = 0;
    virtualTouchInput.sprint = sprintOn;
  };

  // Free swipe-to-look touch camera pad
  const onLookDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (editingLayout || lookPointerIdRef.current !== null) return;
    lookPointerIdRef.current = e.pointerId;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onLookMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerIdRef.current) return;
    const dx = e.clientX - lookLastRef.current.x;
    const dy = e.clientY - lookLastRef.current.y;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
    virtualTouchInput.cameraDeltaX += dx * 1.45 * settings.touchCameraSensitivity;
    virtualTouchInput.cameraDeltaY += dy * 1.3 * settings.touchCameraSensitivity;
  };

  const onLookUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId === lookPointerIdRef.current) {
      lookPointerIdRef.current = null;
    }
  };

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    } catch {
      // Unsupported on iOS Safari; degrades silently
    }
  };

  const joyStyle: CSSProperties = {
    transform: `translate(${offsets.joystickX}px, ${offsets.joystickY}px) scale(${scale})`,
  };
  const actStyle: CSSProperties = {
    transform: `translate(${offsets.actionsX}px, ${offsets.actionsY}px) scale(${scale})`,
  };

  return (
    <div
      className={`mobile-controls ${isLeftHanded ? 'mobile-controls--left' : ''} ${
        isTablet ? 'mobile-controls--tablet' : ''
      } ${editingLayout ? 'mobile-controls--editing' : ''}`}
      aria-label="Touch controls"
    >
      {/* Invisible multitouch camera swipe look zone on open half */}
      <div
        className="touch-look-zone"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      />

      {/* Top quick utility strip (slots, inventory, layout editor, fullscreen) */}
      <div className="touch-top-bar">
        <button type="button" className="t-chip" onClick={() => { virtualTouchInput.slotRequest = 'primary'; }}>1</button>
        <button type="button" className="t-chip" onClick={() => { virtualTouchInput.slotRequest = 'secondary'; }}>2</button>
        <button type="button" className="t-chip" onClick={() => { virtualTouchInput.slotRequest = 'melee'; }}>3</button>
        <button type="button" className="t-chip" onClick={() => setInventoryOpen(!inventoryOpen)}>BAG</button>
        <button
          type="button"
          className={`t-chip ${editingLayout ? 't-chip--active' : ''}`}
          onClick={() => setEditingLayout((v) => !v)}
        >
          {editingLayout ? 'DONE' : 'EDIT'}
        </button>
        {device.supportsFullscreen && (
          <button type="button" className="t-chip" onClick={toggleFullscreen}>
            FULL
          </button>
        )}
        <button type="button" className="t-chip" onClick={() => setPaused(true)}>
          ≡
        </button>
      </div>

      {editingLayout && (
        <div className="touch-edit-banner">
          Drag Joystick or Action Pad to customize ·{' '}
          <button type="button" onClick={() => saveOffsets(DEFAULT_OFFSETS)}>
            Reset
          </button>
        </div>
      )}

      {/* Analog Virtual Joystick */}
      <div className="touch-joy-wrap" style={joyStyle}>
        <div
          className="touch-joystick"
          onPointerDown={onJoyDown}
          onPointerMove={onJoyMove}
          onPointerUp={onJoyUp}
          onPointerCancel={onJoyUp}
        >
          <div
            className="touch-joystick__knob"
            style={{ transform: `translate(${knobPos.x}px, ${knobPos.y}px)` }}
          />
        </div>
        <button
          type="button"
          className={`m-btn m-btn--mini ${sprintOn ? 'm-btn--active' : ''}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            const next = !sprintOn;
            setSprintOn(next);
            virtualTouchInput.sprint = next;
          }}
        >
          {sprintOn ? 'RUN ON' : 'SPRINT'}
        </button>
      </div>

      {/* Right Action Cluster (draggable in edit mode) */}
      <div
        className="mobile-actions"
        style={actStyle}
        onPointerDown={(e) => {
          if (!editingLayout) return;
          dragClusterRef.current = {
            kind: 'actions',
            startX: e.clientX,
            startY: e.clientY,
            origX: offsets.actionsX,
            origY: offsets.actionsY,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!editingLayout || dragClusterRef.current?.kind !== 'actions') return;
          const d = dragClusterRef.current;
          saveOffsets({
            ...offsets,
            actionsX: Math.max(-120, Math.min(120, d.origX + (e.clientX - d.startX))),
            actionsY: Math.max(-120, Math.min(80, d.origY + (e.clientY - d.startY))),
          });
        }}
        onPointerUp={() => {
          if (dragClusterRef.current?.kind === 'actions') dragClusterRef.current = null;
        }}
      >
        <button
          type="button"
          className="m-btn m-btn--fire"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            virtualTouchInput.fireDown = true;
            virtualTouchInput.firePressedQueued = true;
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            virtualTouchInput.fireDown = false;
          }}
          onPointerCancel={() => {
            virtualTouchInput.fireDown = false;
          }}
        >
          FIRE
        </button>

        <button
          type="button"
          className={`m-btn ${aimOn ? 'm-btn--active' : ''}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            const next = !aimOn;
            setAimOn(next);
            virtualTouchInput.aimHeld = next;
          }}
        >
          ADS
        </button>

        <button
          type="button"
          className="m-btn"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            virtualTouchInput.jumpQueued = true;
          }}
        >
          JUMP
        </button>

        <button
          type="button"
          className={`m-btn ${crouchOn ? 'm-btn--active' : ''}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            const next = !crouchOn;
            setCrouchOn(next);
            virtualTouchInput.crouch = next;
          }}
        >
          {crouchOn ? 'STAND' : 'CROUCH'}
        </button>

        <button
          type="button"
          className="m-btn"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            virtualTouchInput.reloadQueued = true;
            onReload?.();
          }}
        >
          RLD
        </button>

        <button
          type="button"
          className="m-btn"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            virtualTouchInput.interactQueued = true;
          }}
        >
          PICK
        </button>

        <button
          type="button"
          className="m-btn"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            virtualTouchInput.healQueued = true;
          }}
        >
          HEAL
        </button>

        <button
          type="button"
          className="m-btn"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            soundFx.playGrenade();
          }}
        >
          GRND
        </button>
      </div>
    </div>
  );
}
