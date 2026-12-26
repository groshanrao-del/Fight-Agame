import { Suspense, lazy, useEffect, useRef } from 'react';
import { MAP_DEFINITION_MAP, type MapId } from './mapConfig';
import { setActiveMapId } from './mapTerrain';
import { useMapStore } from '../../store/useMapStore';

/**
 * Lazy-loaded map chunks: ONLY the selected map is ever loaded into memory
 * and mounted in the WebGL scene. Previous maps unmount & dispose cleanly.
 */
const GreenValleyMap = lazy(() => import('./worlds/GreenValleyMap'));
const DesertStormMap = lazy(() => import('./worlds/DesertStormMap'));
const DarkForestMap = lazy(() => import('./worlds/DarkForestMap'));
const FrozenFortressMap = lazy(() => import('./worlds/FrozenFortressMap'));
const VolcanoIslandMap = lazy(() => import('./worlds/VolcanoIslandMap'));

interface MapEnvironmentLoaderProps {
  mapId: MapId;
  showMarkers?: boolean;
}

export function MapEnvironmentLoader({
  mapId,
  showMarkers = false,
}: MapEnvironmentLoaderProps) {
  const safeMapId: MapId = mapId in MAP_DEFINITION_MAP ? mapId : 'green-valley';
  const prevLoadedRef = useRef<MapId | null>(null);
  const setLoadingState = useMapStore((s) => s.setLoadingState);

  useEffect(() => {
    // Prevent duplicate re-initialization of identical active map
    if (prevLoadedRef.current === safeMapId) return;
    prevLoadedRef.current = safeMapId;

    setActiveMapId(safeMapId);
    setLoadingState(safeMapId, 35, null);

    const t1 = window.setTimeout(() => setLoadingState(safeMapId, 78, null), 120);
    const t2 = window.setTimeout(() => setLoadingState(null, 100, null), 340);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [safeMapId, setLoadingState]);

  useEffect(() => {
    return () => {
      setActiveMapId('green-valley');
    };
  }, []);

  return (
    <Suspense fallback={null}>
      {safeMapId === 'green-valley' && <GreenValleyMap key="green-valley" showMarkers={showMarkers} />}
      {safeMapId === 'desert-storm' && <DesertStormMap key="desert-storm" />}
      {safeMapId === 'dark-forest' && <DarkForestMap key="dark-forest" />}
      {safeMapId === 'frozen-fortress' && <FrozenFortressMap key="frozen-fortress" />}
      {safeMapId === 'volcano-island' && <VolcanoIslandMap key="volcano-island" />}
    </Suspense>
  );
}
