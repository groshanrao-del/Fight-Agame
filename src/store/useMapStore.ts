import { create } from 'zustand';
import {
  MAP_DEFINITION_MAP,
  type MapId,
  isMapUnlocked,
} from '../game/maps/mapConfig';

const SELECTED_MAP_KEY = 'br-selected-map-v1';

function loadSelectedMap(): MapId {
  if (typeof window === 'undefined') return 'green-valley';
  try {
    const raw = window.localStorage.getItem(SELECTED_MAP_KEY);
    if (raw && raw in MAP_DEFINITION_MAP) return raw as MapId;
  } catch {
    // ignore storage errors
  }
  return 'green-valley';
}

interface MapStoreState {
  selectedMapId: MapId;
  loadingMapId: MapId | null;
  loadingProgress: number;
  loadingError: string | null;
  selectMap: (mapId: MapId, playerLevel: number) => boolean;
  forceSetMapFromServer: (mapId: MapId) => void;
  setLoadingState: (mapId: MapId | null, progress: number, error?: string | null) => void;
}

export const useMapStore = create<MapStoreState>((set) => ({
  selectedMapId: loadSelectedMap(),
  loadingMapId: null,
  loadingProgress: 0,
  loadingError: null,

  selectMap: (mapId, playerLevel) => {
    if (!isMapUnlocked(mapId, playerLevel)) return false;
    try {
      window.localStorage.setItem(SELECTED_MAP_KEY, mapId);
    } catch {
      // ignore storage errors
    }
    set({ selectedMapId: mapId, loadingError: null });
    return true;
  },

  forceSetMapFromServer: (mapId) => {
    if (!(mapId in MAP_DEFINITION_MAP)) return;
    set({ selectedMapId: mapId });
  },

  setLoadingState: (loadingMapId, loadingProgress, loadingError = null) =>
    set({ loadingMapId, loadingProgress, loadingError }),
}));
