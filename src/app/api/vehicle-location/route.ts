import { getVehicleTracking } from "@/lib/getVehicleTracking";

export const dynamic = "force-dynamic";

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
  const tracking = await getVehicleTracking();
  const now = Date.now();

  if (tracking.status === "unavailable") {
    return json({ status: "unavailable" }, 502);
  }
  if (tracking.status !== "live" || tracking.expiresAt <= now) {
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
}
