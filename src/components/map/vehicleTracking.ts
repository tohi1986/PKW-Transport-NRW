export type VehicleTracking =
  | { status: "checking" | "offline" | "unavailable" }
  | {
      status: "live";
      coordinates: [longitude: number, latitude: number];
      expiresAt: number;
      updatedAt: number;
      recordedAt: number;
    };

export function parseVehicleTracking(
  payload: unknown,
  now: number,
  maxAge: number,
): VehicleTracking {
  if (!payload || typeof payload !== "object") {
    return { status: "unavailable" };
  }

  const data = payload as Record<string, unknown>;
  if (data.status === "offline") return { status: "offline" };
  if (data.status !== "live") return { status: "unavailable" };

  const { latitude, longitude, recorded_at, updated_at } = data;

  if (
    typeof latitude !== "number" ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    typeof longitude !== "number" ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180 ||
    typeof recorded_at !== "number" ||
    !Number.isSafeInteger(recorded_at) ||
    typeof updated_at !== "number" ||
    !Number.isSafeInteger(updated_at)
  ) {
    return { status: "unavailable" };
  }

  const expiresAt = Math.min(recorded_at, updated_at) + maxAge;

  if (
    expiresAt <= now ||
    recorded_at > now + 10_000 ||
    updated_at > now + 10_000
  ) {
    return { status: "offline" };
  }

  return {
    status: "live",
    coordinates: [longitude, latitude],
    expiresAt,
    updatedAt: updated_at,
    recordedAt: recorded_at,
  };
}

export function parsePolledVehicleTracking(
  payload: unknown,
  requestElapsed: number,
  maxAge: number,
): { tracking: VehicleTracking; expiresInMs: number } {
  if (!payload || typeof payload !== "object") {
    return { tracking: { status: "unavailable" }, expiresInMs: 0 };
  }

  const serverTime = (payload as Record<string, unknown>).server_time;
  if (typeof serverTime !== "number" || !Number.isSafeInteger(serverTime)) {
    return { tracking: { status: "unavailable" }, expiresInMs: 0 };
  }

  // Use the server clock, not the phone's clock, to determine freshness.
  const tracking = parseVehicleTracking(payload, serverTime, maxAge);
  if (tracking.status !== "live") return { tracking, expiresInMs: 0 };

  const expiresInMs = tracking.expiresAt - serverTime - Math.max(0, requestElapsed);
  if (expiresInMs <= 0) {
    return { tracking: { status: "offline" }, expiresInMs: 0 };
  }

  return { tracking, expiresInMs };
}
