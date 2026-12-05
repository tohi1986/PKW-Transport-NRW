// MapLibre coordinates are ordered [longitude, latitude].
export const ESSEN_LOCATION: [number, number] = [7.0116, 51.4556];

export const VEHICLE_LOCATION_URL =
  process.env.NEXT_PUBLIC_VEHICLE_LOCATION_URL ??
  "https://pkw-location-api.pkw-transport-nrw.workers.dev/location";

export const TRACKING_POLL_INTERVAL_MS = 15_000;
export const TRACKING_MAX_AGE_MS = 45_000;
