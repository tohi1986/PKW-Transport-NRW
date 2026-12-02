import type { Map, Marker } from "maplibre-gl";

const MAP_STORAGE_KEY = "pkw-service-map-state";

type SavedMapState = {
  center: [number, number];
  zoom: number;
  userPin: [number, number] | null;
};

export function readMapState(): SavedMapState | null {
  try {
    const stored = sessionStorage.getItem(MAP_STORAGE_KEY);

    if (!stored) return null;

    const state: SavedMapState = JSON.parse(stored);

    if (
      !Array.isArray(state.center) ||
      state.center.length !== 2 ||
      !state.center.every(Number.isFinite) ||
      !Number.isFinite(state.zoom) ||
      (state.userPin !== null &&
        (!Array.isArray(state.userPin) ||
          state.userPin.length !== 2 ||
          !state.userPin.every(Number.isFinite)))
    ) {
      return null;
    }

    return state;
  } catch {
    return null;
  }
}

export function saveMapState(map: Map, userMarker: Marker | null) {
  const center = map.getCenter();
  const pin = userMarker?.getLngLat();

  const state: SavedMapState = {
    center: [center.lng, center.lat],
    zoom: map.getZoom(),
    userPin: pin ? [pin.lng, pin.lat] : null,
  };

  try {
    sessionStorage.setItem(MAP_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable; the map must remain usable.
  }
}
