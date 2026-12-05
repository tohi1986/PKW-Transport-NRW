export type VehicleTracking =
  | { status: "checking" | "offline" | "unavailable" }
  | {
      status: "live";
      coordinates: [longitude: number, latitude: number];
      expiresAt: number;
      updatedAt: number;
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

  return { status: "live", coordinates: [longitude, latitude], expiresAt, updatedAt: updated_at };
}
