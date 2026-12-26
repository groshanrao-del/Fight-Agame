import { useMemo } from 'react';
import { useGameStore } from '../store/useGameStore';

/**
 * Returns WebGL renderer / Canvas DPR settings derived from adaptive quality tier
 * (`low` | `medium` | `high` | `ultra`) and Battery-Friendly Mobile Mode.
 */
export function useQualitySettings() {
  const quality = useGameStore((s) => s.settings.quality);
  const showShadows = useGameStore((s) => s.settings.showShadows);
  const batterySaver = useGameStore((s) => s.settings.batterySaver);

  return useMemo(() => {
    if (batterySaver) {
      return {
        dpr: [0.85, 1] as [number, number],
        shadows: false,
        antialias: false,
        particleScale: 0.45,
      };
    }

    switch (quality) {
      case 'low':
        return {
          dpr: [0.9, 1] as [number, number],
          shadows: false,
          antialias: false,
          particleScale: 0.5,
        };
      case 'medium':
        return {
          dpr: [1, 1.35] as [number, number],
          shadows: showShadows,
          antialias: true,
          particleScale: 0.75,
        };
      case 'ultra':
        return {
          dpr: [1, 2.25] as [number, number],
          shadows: showShadows,
          antialias: true,
          particleScale: 1.25,
        };
      case 'high':
      default:
        return {
          dpr: [1, 1.75] as [number, number],
          shadows: showShadows,
          antialias: true,
          particleScale: 1.0,
        };
    }
  }, [quality, showShadows, batterySaver]);
}
