import { TRACKING_MAX_AGE_MS } from "@/config/map";
import { parseVehicleTracking } from "@/components/map/vehicleTracking";

export const dynamic = "force-dynamic";

const upstreamUrl =
  process.env.VEHICLE_LOCATION_API_URL ??
  process.env.NEXT_PUBLIC_VEHICLE_LOCATION_URL ??
  "https://pkw-location-api.pkw-transport-nrw.workers.dev/location";

function json(data: Record<string, unknown>, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET() {
  try {
    const response = await fetch(upstreamUrl, {
      method: "GET",
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(6_000),
    });

    if (!response.ok) return json({ status: "unavailable" }, 502);

    const data: unknown = await response.json();
    const now = Date.now();
    const tracking = parseVehicleTracking(data, now, TRACKING_MAX_AGE_MS);

    if (tracking.status === "unavailable") {
      return json({ status: "unavailable" }, 502);
    }

    if (tracking.status !== "live") {
      return json({ status: "offline", server_time: now });
    }

    return json({
      status: "live",
      longitude: tracking.coordinates[0],
      latitude: tracking.coordinates[1],
      recorded_at: tracking.recordedAt,
      updated_at: tracking.updatedAt,
      server_time: now,
    });
  } catch {
    return json({ status: "unavailable" }, 502);
  }
}
