export type Coordinates = [longitude: number, latitude: number];

export type RouteEstimate = {
  distanceMeters: number;
  durationSeconds: number;
  geometry: { type: "MultiLineString"; coordinates: Coordinates[][] };
};

export function isCoordinates(value: unknown): value is Coordinates {
  return (
    Array.isArray(value) && value.length === 2 &&
    typeof value[0] === "number" && Number.isFinite(value[0]) &&
    typeof value[1] === "number" && Number.isFinite(value[1]) &&
    Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90
  );
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function parseRouteEstimate(value: unknown): RouteEstimate | null {
  if (!value || typeof value !== "object") return null;
  const { distanceMeters, durationSeconds, geometry } = value as Record<string, unknown>;

  if (!isNonNegativeNumber(distanceMeters) || !isNonNegativeNumber(durationSeconds) ||
    !geometry || typeof geometry !== "object") return null;

  const { type, coordinates } = geometry as Record<string, unknown>;
  if (type !== "MultiLineString" || !Array.isArray(coordinates) || !coordinates.length ||
    !coordinates.every((line) => Array.isArray(line) && line.length >= 2 && line.every(isCoordinates))) {
    return null;
  }
  if (coordinates.reduce((sum, line) => sum + line.length, 0) > 100_000) return null;

  return { distanceMeters, durationSeconds, geometry: { type, coordinates } };
}

export function parseGeoapifyRoute(payload: unknown): RouteEstimate | null {
  if (!payload || typeof payload !== "object") return null;
  const { features } = payload as Record<string, unknown>;
  if (!Array.isArray(features) || !features[0] || typeof features[0] !== "object") return null;
  const { properties, geometry } = features[0];
  if (!properties || properties.distance_units !== "meters") return null;

  return parseRouteEstimate({
    distanceMeters: properties.distance,
    durationSeconds: properties.time,
    geometry,
  });
}

export function createRoutingUrl(from: Coordinates, to: Coordinates, key: string): URL {
  const url = new URL("https://api-eu.geoapify.com/v1/routing");
  url.search = new URLSearchParams({
    waypoints: `${from[1]},${from[0]}|${to[1]},${to[0]}`,
    mode: "drive",
    format: "geojson",
    units: "metric",
    apiKey: key,
  }).toString();
  return url;
}

// A per-instance guard. Production also needs a shared edge rate limit.
export function createRouteBudget(minuteLimit = 20, dailyLimit = 250) {
  let minute = -1;
  let day = -1;
  let minuteRequests = 0;
  let dayRequests = 0;

  return (now = Date.now()) => {
    const nextMinute = Math.floor(now / 60_000);
    const nextDay = Math.floor(now / 86_400_000);
    if (minute !== nextMinute) {
      minute = nextMinute;
      minuteRequests = 0;
    }
    if (day !== nextDay) {
      day = nextDay;
      dayRequests = 0;
    }
    if (minuteRequests >= minuteLimit || dayRequests >= dailyLimit) return false;
    minuteRequests++;
    dayRequests++;
    return true;
  };
}
