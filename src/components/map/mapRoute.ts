import { LngLatBounds, type Map, type GeoJSONSource } from "maplibre-gl";
import type { RouteEstimate } from "@/lib/routeEstimate";

const SOURCE_ID = "service-route";
const OUTLINE_ID = "service-route-outline";
const LINE_ID = "service-route-line";

export function clearMapRoute(map: Map) {
  if (map.getLayer(LINE_ID)) map.removeLayer(LINE_ID);
  if (map.getLayer(OUTLINE_ID)) map.removeLayer(OUTLINE_ID);
  if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
}

export function showMapRoute(map: Map, route: RouteEstimate) {
  const data = { type: "Feature" as const, geometry: route.geometry, properties: {} };
  const source = map.getSource<GeoJSONSource>(SOURCE_ID);
  if (source) {
    source.setData(data);
  } else {
    map.addSource(SOURCE_ID, {
      type: "geojson",
      data,
      attribution: '<a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">© Geoapify</a> | <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>',
    });
    const layout = { "line-cap": "round" as const, "line-join": "round" as const };
    map.addLayer({ id: OUTLINE_ID, type: "line", source: SOURCE_ID, layout, paint: { "line-color": "#082032", "line-width": 7, "line-opacity": 0.9 } });
    map.addLayer({ id: LINE_ID, type: "line", source: SOURCE_ID, layout, paint: { "line-color": "#22d3ee", "line-width": 4, "line-opacity": 0.95 } });
  }

  const bounds = new LngLatBounds();
  for (const line of route.geometry.coordinates) {
    for (const point of line) bounds.extend(point);
  }
  const height = map.getContainer().clientHeight;
  const panel = map.getContainer().parentElement?.querySelector(".map-location-panel");
  const overlay = panel?.querySelector("[data-route-estimate-overlay]");
  const bottom = Math.min((panel?.clientHeight ?? 50) + 64 + (overlay?.clientHeight ?? 0), Math.floor(height * 0.45));
  const top = Math.min(115, Math.floor(height * 0.3));
  map.fitBounds(bounds, { padding: { left: 36, right: 36, top, bottom }, maxZoom: 14, duration: 500 });
}
