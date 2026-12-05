const VEHICLE_ID = "vehicle-1";
const MAX_AGE_MS = 45_000;
const MAX_FUTURE_MS = 10_000;
const MAX_BODY_BYTES = 2_048;
const encoder = new TextEncoder();

function isReadRoute(path) {
  return path === "/" || path === "/location";
}

function json(request, env, data, status = 200) {
  const headers = {
    "Cache-Control": "no-store",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
  };
  const origin = request.headers.get("Origin");
  const allowedOrigins = (env.WEB_ORIGINS ?? "http://localhost:3000,http://127.0.0.1:3000")
    .split(",")
    .map((value) => value.trim());

  if (origin && allowedOrigins.includes(origin) && isReadRoute(new URL(request.url).pathname)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
  }

  return Response.json(data, { status, headers });
}

async function authorized(request, secret) {
  if (typeof secret !== "string" || secret.length < 32) return false;

  const value = request.headers.get("Authorization") ?? "";
  if (value.length > 256) return false;

  const [actual, expected] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(value)),
    crypto.subtle.digest("SHA-256", encoder.encode(`Bearer ${secret}`)),
  ]);
  const a = new Uint8Array(actual);
  const b = new Uint8Array(expected);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

async function readJson(request) {
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new Error("Expected JSON");
  }

  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const decoder = new TextDecoder();
  let length = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error("Body too large");
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid JSON");
    return data;
  } finally {
    reader.releaseLock();
  }
}

function validSession(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function validLocation(data, now) {
  return validSession(data.session_id) &&
    Number.isFinite(data.latitude) && data.latitude >= -90 && data.latitude <= 90 &&
    Number.isFinite(data.longitude) && data.longitude >= -180 && data.longitude <= 180 &&
    Number.isFinite(data.accuracy_m) && data.accuracy_m >= 0 &&
    Number.isSafeInteger(data.recorded_at) &&
    data.recorded_at >= now - MAX_AGE_MS &&
    data.recorded_at <= now + MAX_FUTURE_MS;
}

const worker = {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const method = request.method;
    const respond = (data, status) => json(request, env, data, status);

    if (method === "OPTIONS" && isReadRoute(pathname)) {
      const response = respond({});
      return new Response(null, { status: 204, headers: response.headers });
    }

    try {
      if (method === "GET" && pathname === "/") {
        const vehicle = await env.DB.prepare(
          "SELECT vehicle_id, is_tracking FROM vehicle_locations WHERE vehicle_id = ?"
        ).bind(VEHICLE_ID).first();
        return respond({ status: "ok", database: "connected", vehicle });
      }

      if (method === "GET" && pathname === "/location") {
        const now = Date.now();
        const row = await env.DB.prepare(
          "SELECT latitude, longitude, accuracy_m, is_tracking, recorded_at, updated_at FROM vehicle_locations WHERE vehicle_id = ?"
        ).bind(VEHICLE_ID).first();

        // Never publish the last known position as live after tracking stops or expires.
        if (!row || row.is_tracking !== 1 ||
            !Number.isFinite(row.latitude) || !Number.isFinite(row.longitude) ||
            !Number.isSafeInteger(row.recorded_at) || !Number.isSafeInteger(row.updated_at) ||
            row.recorded_at < now - MAX_AGE_MS || row.updated_at < now - MAX_AGE_MS ||
            row.recorded_at > now + MAX_FUTURE_MS || row.updated_at > now) {
          return respond({ status: "offline" });
        }

        return respond({
          status: "live",
          latitude: row.latitude,
          longitude: row.longitude,
          accuracy_m: row.accuracy_m,
          recorded_at: row.recorded_at,
          updated_at: row.updated_at,
        });
      }

      const writeRoute = ["/tracking/start", "/location", "/tracking/stop"].includes(pathname);
      if (!writeRoute && !isReadRoute(pathname)) return respond({ error: "Not found" }, 404);
      if (method !== "POST" || !writeRoute) return respond({ error: "Method not allowed" }, 405);
      if (typeof env.TRACKER_TOKEN !== "string" || env.TRACKER_TOKEN.length < 32) {
        return respond({ error: "Tracking unavailable" }, 503);
      }
      if (!(await authorized(request, env.TRACKER_TOKEN))) {
        return respond({ error: "Unauthorized" }, 401);
      }

      if (pathname === "/tracking/start") {
        const sessionId = crypto.randomUUID();
        const result = await env.DB.prepare(`
          UPDATE vehicle_locations
          SET is_tracking = 1, session_id = ?, latitude = NULL, longitude = NULL,
              accuracy_m = NULL, recorded_at = NULL, updated_at = ?
          WHERE vehicle_id = ?
        `).bind(sessionId, Date.now(), VEHICLE_ID).run();

        if (result.meta.changes !== 1) return respond({ error: "Vehicle not configured" }, 503);
        return respond({ status: "started", session_id: sessionId });
      }

      let body;
      try {
        body = await readJson(request);
      } catch {
        return respond({ error: "Invalid JSON body" }, 400);
      }

      if (!validSession(body.session_id)) return respond({ error: "Invalid session" }, 400);

      if (pathname === "/tracking/stop") {
        const result = await env.DB.prepare(`
          UPDATE vehicle_locations
          SET is_tracking = 0, session_id = NULL, latitude = NULL, longitude = NULL,
              accuracy_m = NULL, recorded_at = NULL, updated_at = ?
          WHERE vehicle_id = ? AND session_id = ? AND is_tracking = 1
        `).bind(Date.now(), VEHICLE_ID, body.session_id).run();

        if (result.meta.changes !== 1) return respond({ error: "Inactive session" }, 409);
        return respond({ status: "stopped" });
      }

      const now = Date.now();
      if (!validLocation(body, now)) return respond({ error: "Invalid or stale location" }, 400);
      const result = await env.DB.prepare(`
        UPDATE vehicle_locations
        SET latitude = ?, longitude = ?, accuracy_m = ?, recorded_at = ?, updated_at = ?
        WHERE vehicle_id = ? AND session_id = ? AND is_tracking = 1
          AND (recorded_at IS NULL OR recorded_at < ?)
      `).bind(
        body.latitude, body.longitude, body.accuracy_m, body.recorded_at, now,
        VEHICLE_ID, body.session_id, body.recorded_at
      ).run();

      if (result.meta.changes !== 1) return respond({ error: "Inactive session or outdated location" }, 409);
      return respond({ status: "updated" });
    } catch {
      return respond({ error: "Service unavailable" }, 503);
    }
  },
};

export default worker;
