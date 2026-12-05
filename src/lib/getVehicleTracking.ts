import { TRACKING_MAX_AGE_MS } from "@/config/map";
import { parseVehicleTracking, type VehicleTracking } from "@/components/map/vehicleTracking";

export async function getVehicleTracking(): Promise<VehicleTracking> {
  const upstreamUrl =
    process.env.VEHICLE_LOCATION_API_URL ??
    process.env.NEXT_PUBLIC_VEHICLE_LOCATION_URL ??
    "https://pkw-location-api.pkw-transport-nrw.workers.dev/location";

  try {
    const response = await fetch(upstreamUrl, {
      method: "GET",
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(6_000),
    });
    if (!response.ok) return { status: "unavailable" };
    return parseVehicleTracking(await response.json(), Date.now(), TRACKING_MAX_AGE_MS);
  } catch {
    return { status: "unavailable" };
  }
}
