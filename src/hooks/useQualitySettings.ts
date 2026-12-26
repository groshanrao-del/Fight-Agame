import { useMemo } from 'react';
import { useGameStore } from '../store/useGameStore';

/**
 * Returns WebGL renderer / Canvas DPR settings derived from user quality choice.
 */
export function useQualitySettings() {
  const quality = useGameStore((s) => s.settings.quality);
  const showShadows = useGameStore((s) => s.settings.showShadows);

  return useMemo(() => {
    switch (quality) {
      case 'low':
        return { dpr: [1, 1] as [number, number], shadows: false, antialias: false };
      case 'medium':
        return { dpr: [1, 1.5] as [number, number], shadows: showShadows, antialias: true };
      case 'high':
      default:
        return { dpr: [1, 2] as [number, number], shadows: showShadows, antialias: true };
    }
  }, [quality, showShadows]);
}
