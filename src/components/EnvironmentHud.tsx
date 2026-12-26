import type { CSSProperties } from 'react';
import { REGIONS, REGION_MAP } from '../game/environment/regionConfig';
import { useGameStore } from '../store/useGameStore';
import {
  IconArrowLeft,
  IconReset,
  IconSettings,
  IconUsers,
} from './Icons';

export function EnvironmentHud() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const activeRegionId = useGameStore((s) => s.activeRegionId);
  const focusRegion = useGameStore((s) => s.focusRegion);
  const requestCameraReset = useGameStore((s) => s.requestCameraReset);

  const activeRegion = activeRegionId ? REGION_MAP[activeRegionId] : null;

  return (
    <div className="hud-shell pointer-none">
      {/* Top Bar */}
      <header className="top-nav pointer-auto">
        <div className="top-nav__left">
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen('home')}
          >
            <IconArrowLeft size={16} />
            <span>Menu</span>
          </button>
          <div className="hud-title-badge">
            <span className="brand-chip__dot" />
            <span>ISLAND PREVIEW</span>
          </div>
        </div>

        <div className="top-nav__actions">
          <button
            type="button"
            className="nav-pill"
            onClick={requestCameraReset}
          >
            <IconReset size={15} />
            <span>Overview</span>
          </button>
          <button
            type="button"
            className="nav-pill"
            onClick={() => setScreen('characters')}
          >
            <IconUsers size={16} />
            <span>Characters</span>
          </button>
          <button
            type="button"
            className="nav-pill nav-pill--icon"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open Settings"
          >
            <IconSettings size={17} />
          </button>
        </div>
      </header>

      {/* Active Region Info Card (compact bottom-left) */}
      {activeRegion && (
        <aside className="region-detail-card pointer-auto">
          <div className="region-detail-card__eyebrow" style={{ color: activeRegion.accentColor }}>
            {activeRegion.shortTag}
          </div>
          <h2>{activeRegion.name}</h2>
          <p>{activeRegion.description}</p>
        </aside>
      )}

      {/* Compact Region Selector Strip */}
      <footer className="env-footer pointer-auto">
        <div className="region-strip" role="tablist" aria-label="Island regions">
          {REGIONS.map((region) => {
            const active = activeRegionId === region.id;
            return (
              <button
                key={region.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`region-chip ${active ? 'region-chip--active' : ''}`}
                style={{ '--chip-accent': region.accentColor } as CSSProperties}
                onClick={() => focusRegion(region.id)}
              >
                <span className="region-chip__dot" />
                <span>{region.name}</span>
              </button>
            );
          })}
        </div>
        <div className="controls-hint">
          Drag to orbit · Scroll to zoom · Right-drag to pan
        </div>
      </footer>
    </div>
  );
}
