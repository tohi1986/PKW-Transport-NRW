import { getVehicleTracking } from "@/lib/getVehicleTracking";
import { createRouteBudget, createRoutingUrl, isCoordinates, parseGeoapifyRoute } from "@/lib/routeEstimate";

export const dynamic = "force-dynamic";

const consumeBudget = createRouteBudget();

function json(data: Record<string, unknown>, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return json({ status: "invalid_location" }, 415);
  }
  if (Number(request.headers.get("content-length")) > 512) {
    return json({ status: "invalid_location" }, 413);
  }
  let target: unknown;
  try {
    const body = await request.text();
    if (body.length > 512) return json({ status: "invalid_location" }, 413);
    target = JSON.parse(body)?.destination;
  } catch {
    return json({ status: "invalid_location" }, 400);
  }
  if (!isCoordinates(target)) return json({ status: "invalid_location" }, 400);

  const key = process.env.GEOAPIFY_API_KEY?.trim();
  if (!key) return json({ status: "not_configured" }, 503);
  if (!consumeBudget()) return json({ status: "rate_limited" }, 429);

  const vehicle = await getVehicleTracking();
  if (vehicle.status !== "live") return json({ status: "vehicle_offline" }, 409);

  try {
    const response = await fetch(createRoutingUrl(vehicle.coordinates, target, key), {
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 429) return json({ status: "rate_limited" }, 429);
    if (response.status === 400 || response.status === 404) return json({ status: "no_route" }, 422);
    if (!response.ok) return json({ status: "unavailable" }, 502);

    const result = parseGeoapifyRoute(await response.json());
    if (!result) return json({ status: "no_route" }, 422);
    return json({ status: "ok", estimate: result });
  } catch {
    return json({ status: "unavailable" }, 502);
  }
}
