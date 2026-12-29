import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { soundFx } from '../game/effects/SoundEffects';
import { virtualTouchInput } from '../game/input/InputManager';
import { useDeviceProfile } from '../game/platform/deviceDetection';
import { SNIPER_ZOOM_LEVELS, WEAPON_CONFIGS } from '../game/weapons/WeaponConfig';
import type { WeaponId, WeaponSlotKey } from '../game/types';
import { useGameStore } from '../store/useGameStore';

interface MobileControlsProps {
  /** Active weapon slot for the cycle-weapon (`SWP`) button across solo/campaign/multiplayer. */
  activeSlot?: WeaponSlotKey;
  /** Currently equipped weapon ID so sniper zoom toggle & melee ADS suppression stay accurate. */
  activeWeaponId?: WeaponId | null;
}

const TOUCH_OFFSET_KEY = 'br-touch-layout-v2';
const JOYSTICK_DEAD_ZONE = 0.14;
const SLOT_CYCLE: WeaponSlotKey[] = ['primary', 'secondary', 'melee'];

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
 * Ergonomic Two-Thumb Cross-Platform Touch Controls (Phones & Tablets):
 * - Single authoritative input path via `virtualTouchInput` (zero duplicate events).
 * - Simultaneous multitouch via independent `pointerId` tracking:
 *   Left side: Analog Joystick (with dead zone + auto-sprint rim), Sprint Lock, Secondary Fire.
 *   Right side: Curved translucent circular combat arc (FIRE, ADS, JMP, CRCH, RLD, SWP, PICK, HEAL, GRND).
 * - Full-viewport swipe-to-look zone behind controls (`touch-action: none`).
 * - Customizable Left/Right handedness, Joystick Size, Button Size, Button Opacity,
 *   Sensitivity, and drag-to-reposition EDIT mode saved locally.
 */
export function MobileControls({
  activeSlot = 'primary',
  activeWeaponId = null,
}: MobileControlsProps) {
  const device = useDeviceProfile();
  const settings = useGameStore((s) => s.settings);
  const paused = useGameStore((s) => s.paused);
  const inventoryOpen = useGameStore((s) => s.inventoryOpen);
  const setInventoryOpen = useGameStore((s) => s.setInventoryOpen);
  const sniperZoomIndex = useGameStore((s) => s.sniperZoomIndex);
  const cycleSniperZoom = useGameStore((s) => s.cycleSniperZoom);

  const weaponDef = activeWeaponId ? WEAPON_CONFIGS[activeWeaponId] : null;
  const hasScopeZoom = Boolean(weaponDef?.scopeZoomLevels && weaponDef.scopeZoomLevels.length > 1);
  const isMelee = weaponDef?.sightType === 'none';
  const zoomLabel =
    SNIPER_ZOOM_LEVELS[Math.max(0, Math.min(SNIPER_ZOOM_LEVELS.length - 1, sniperZoomIndex))];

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
  const firePointerIdRef = useRef<number | null>(null);
  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastRef = useRef({ x: 0, y: 0 });
  const dragClusterRef = useRef<{
    kind: 'joystick' | 'actions';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      virtualTouchInput.reset();
    };
  }, []);

  // Reset held buttons cleanly whenever pause/inventory opens or switching to melee
  useEffect(() => {
    if (paused || inventoryOpen) {
      virtualTouchInput.fireDown = false;
      virtualTouchInput.moveX = 0;
      virtualTouchInput.moveZ = 0;
      virtualTouchInput.aimHeld = false;
      setAimOn(false);
      firePointerIdRef.current = null;
      joyPointerIdRef.current = null;
      setKnobPos({ x: 0, y: 0 });
    }
  }, [paused, inventoryOpen]);

  useEffect(() => {
    if (isMelee && aimOn) {
      setAimOn(false);
      virtualTouchInput.aimHeld = false;
    }
  }, [isMelee, aimOn]);

  const showTouch =
    device.hasTouch && (device.deviceType === 'phone' || device.deviceType === 'tablet');
  if (!showTouch || paused || inventoryOpen) return null;

  const isLeftHanded = settings.touchHandedness === 'left';
  const isTablet = device.deviceType === 'tablet';
  const joyScale = Math.max(0.7, Math.min(1.4, settings.touchJoystickScale ?? 1));
  const btnScale = Math.max(
    0.75,
    Math.min(1.3, (settings.touchButtonScale ?? 1) * (isTablet ? 1.06 : 1))
  );
  const opacity = Math.max(0.35, Math.min(1, settings.touchButtonOpacity ?? 0.78));
  const maxRadius = (isTablet ? 50 : 40) * joyScale;

  const saveOffsets = (next: TouchOffsets) => {
    setOffsets(next);
    try {
      window.localStorage.setItem(TOUCH_OFFSET_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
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

    const rawMag = clamped / maxRadius;
    if (rawMag < JOYSTICK_DEAD_ZONE) {
      virtualTouchInput.moveX = 0;
      virtualTouchInput.moveZ = 0;
      virtualTouchInput.sprint = sprintOn;
      return;
    }

    const rescaled = (rawMag - JOYSTICK_DEAD_ZONE) / (1 - JOYSTICK_DEAD_ZONE);
    const dirX = Math.cos(angle) * rescaled * settings.joystickSensitivity;
    const dirZ = -Math.sin(angle) * rescaled * settings.joystickSensitivity;
    virtualTouchInput.moveX = Math.max(-1, Math.min(1, dirX));
    virtualTouchInput.moveZ = Math.max(-1, Math.min(1, dirZ));
    virtualTouchInput.sprint = sprintOn || (dirZ > 0.88 && Math.abs(dirX) < 0.52);
  };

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
    joyOriginRef.current = {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoyVector(e.clientX, e.clientY);
  };

  const onJoyMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (editingLayout && dragClusterRef.current?.kind === 'joystick') {
      const d = dragClusterRef.current;
      saveOffsets({
        ...offsets,
        joystickX: Math.max(-120, Math.min(120, d.origX + (e.clientX - d.startX))),
        joystickY: Math.max(-140, Math.min(60, d.origY + (e.clientY - d.startY))),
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

  const onFireDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (editingLayout || firePointerIdRef.current !== null) return;
    firePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    virtualTouchInput.fireDown = true;
    virtualTouchInput.firePressedQueued = true;
  };

  const onFireUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (firePointerIdRef.current !== e.pointerId) return;
    firePointerIdRef.current = null;
    virtualTouchInput.fireDown = false;
  };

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

  const cycleWeapon = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (editingLayout) return;
    const idx = SLOT_CYCLE.indexOf(activeSlot);
    virtualTouchInput.slotRequest = SLOT_CYCLE[(idx + 1) % SLOT_CYCLE.length];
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

  const rootStyle = {
    '--touch-opacity': String(opacity),
    '--joy-scale': String(joyScale),
    '--btn-scale': String(btnScale),
  } as CSSProperties;

  const joyStyle: CSSProperties = {
    transform: `translate(${offsets.joystickX}px, ${offsets.joystickY}px) scale(${joyScale})`,
  };

  const actStyle: CSSProperties = {
    transform: `translate(${offsets.actionsX}px, ${offsets.actionsY}px) scale(${btnScale})`,
  };

  return (
    <div
      className={`mobile-controls ${isLeftHanded ? 'mobile-controls--left' : ''} ${
        isTablet ? 'mobile-controls--tablet' : ''
      } ${device.isPortrait ? 'mobile-controls--portrait' : 'mobile-controls--landscape'} ${
        editingLayout ? 'mobile-controls--editing' : ''
      }`}
      style={rootStyle}
      aria-label="Touch controls"
    >
      {/* Full open-area multitouch camera look pad (never intercepts buttons) */}
      <div
        className="touch-look-zone"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      />

      {/* Compact top-center utility bar tucked neatly beside top nav */}
      <div className="touch-top-bar">
        <button
          type="button"
          className="t-chip"
          onClick={() => setInventoryOpen(!inventoryOpen)}
        >
          BAG
        </button>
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
      </div>

      {editingLayout && (
        <div className="touch-edit-banner">
          Drag joystick or combat pad ·{' '}
          <button type="button" onClick={() => saveOffsets(DEFAULT_OFFSETS)}>
            Reset
          </button>
        </div>
      )}

      {/* LEFT SIDE: Secondary Fire, Sprint Lock & Translucent Analog Joystick */}
      <div className="touch-joy-wrap" style={joyStyle}>
        <div className="touch-left-extras">
          <button
            type="button"
            className="t-circle t-circle--fire-alt"
            aria-label="Secondary fire button"
            onPointerDown={onFireDown}
            onPointerUp={onFireUp}
            onPointerCancel={onFireUp}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M4 20L19 5M14 5h5v5" />
            </svg>
          </button>
          <button
            type="button"
            className={`t-sprint-pill ${sprintOn ? 't-circle--active' : ''}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (editingLayout) return;
              const next = !sprintOn;
              setSprintOn(next);
              virtualTouchInput.sprint = next;
            }}
          >
            {sprintOn ? 'RUN ●' : 'RUN'}
          </button>
        </div>

        <div
          className="touch-joystick"
          onPointerDown={onJoyDown}
          onPointerMove={onJoyMove}
          onPointerUp={onJoyUp}
          onPointerCancel={onJoyUp}
        >
          <div className="touch-joystick__ring" />
          <div
            className="touch-joystick__knob"
            style={{ transform: `translate(${knobPos.x}px, ${knobPos.y}px)` }}
          />
        </div>
      </div>

      {/* RIGHT SIDE: Ergonomic Curved Translucent Two-Thumb Combat Arc */}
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
            actionsY: Math.max(-140, Math.min(60, d.origY + (e.clientY - d.startY))),
          });
        }}
        onPointerUp={() => {
          if (dragClusterRef.current?.kind === 'actions') dragClusterRef.current = null;
        }}
      >
        <button
          type="button"
          className="t-circle t-circle--fire"
          aria-label="Fire weapon"
          onPointerDown={onFireDown}
          onPointerUp={onFireUp}
          onPointerCancel={onFireUp}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="7" />
            <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
          </svg>
          <span>FIRE</span>
        </button>

        <button
          type="button"
          className={`t-circle t-circle--ads ${aimOn ? 't-circle--active' : ''}`}
          disabled={isMelee}
          aria-label="Aim down sights"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout || isMelee) return;
            if (settings.mobileAdsMode === 'hold') {
              setAimOn(true);
              virtualTouchInput.aimHeld = true;
            } else {
              const next = !aimOn;
              setAimOn(next);
              virtualTouchInput.aimHeld = next;
            }
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            if (editingLayout || settings.mobileAdsMode !== 'hold') return;
            setAimOn(false);
            virtualTouchInput.aimHeld = false;
          }}
          onPointerCancel={() => {
            if (settings.mobileAdsMode !== 'hold') return;
            setAimOn(false);
            virtualTouchInput.aimHeld = false;
          }}
        >
          <span>{aimOn ? 'OPT' : 'ADS'}</span>
        </button>

        {hasScopeZoom && (
          <button
            type="button"
            className="t-circle t-circle--zoom"
            aria-label={`Cycle sniper zoom (${zoomLabel}x)`}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (editingLayout) return;
              cycleSniperZoom(1);
            }}
          >
            <span>{zoomLabel}×</span>
          </button>
        )}

        <button
          type="button"
          className="t-circle t-circle--jump"
          aria-label="Jump"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            virtualTouchInput.jumpQueued = true;
          }}
        >
          <span>JMP</span>
        </button>

        <button
          type="button"
          className={`t-circle t-circle--crouch ${crouchOn ? 't-circle--active' : ''}`}
          aria-label="Crouch"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            const next = !crouchOn;
            setCrouchOn(next);
            virtualTouchInput.crouch = next;
          }}
        >
          <span>{crouchOn ? 'STD' : 'CRC'}</span>
        </button>

        <button
          type="button"
          className="t-circle t-circle--reload"
          aria-label="Reload weapon"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            virtualTouchInput.reloadQueued = true;
          }}
        >
          <span>RLD</span>
        </button>

        <button
          type="button"
          className="t-circle t-circle--swap"
          aria-label="Switch weapon"
          onPointerDown={cycleWeapon}
        >
          <span>SWP</span>
        </button>

        <button
          type="button"
          className="t-circle t-circle--heal"
          aria-label="Use healing item"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            virtualTouchInput.healQueued = true;
          }}
        >
          <span>HEAL</span>
        </button>

        <button
          type="button"
          className="t-circle t-circle--pick"
          aria-label="Pick up or interact"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            virtualTouchInput.interactQueued = true;
          }}
        >
          <span>PICK</span>
        </button>

        <button
          type="button"
          className="t-circle t-circle--grnd"
          aria-label="Throw grenade cue"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (editingLayout) return;
            soundFx.playGrenade();
          }}
        >
          <span>GRN</span>
        </button>
      </div>
    </div>
  );
}
