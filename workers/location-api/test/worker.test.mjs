import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../src/index.mjs";

const TOKEN = "test-only-token-never-deploy-0123456789";
const migration = readFileSync(new URL("../migrations/0001_vehicle_locations.sql", import.meta.url), "utf8");

function harness() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(migration);
  const env = {
    TRACKER_TOKEN: TOKEN,
    DB: {
      prepare(sql) {
        return {
          bind(...args) {
            const statement = sqlite.prepare(sql);
            return {
              first: async () => statement.get(...args) ?? null,
              run: async () => ({ meta: { changes: Number(statement.run(...args).changes) } }),
            };
          },
        };
      },
    },
  };
  async function req(path, { method = "GET", data, token, origin } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (origin) headers.Origin = origin;
    if (data !== undefined) headers["Content-Type"] = "application/json";

    const response = await worker.fetch(new Request(`https://test.invalid${path}`, {
      method,
      headers,
      body: data === undefined ? undefined : JSON.stringify(data),
    }), env);

    return { status: response.status, headers: response.headers, body: response.status === 204 ? null : await response.json() };
  }
  async function start() {
    const result = await req("/tracking/start", { method: "POST", token: TOKEN });
    assert.equal(result.status, 200);
    return result.body.session_id;
  }
  const point = (session_id, extra = {}) => ({
    session_id, latitude: 51.45, longitude: 7.01, accuracy_m: 12, recorded_at: Date.now(), ...extra,
  });
  const update = (data) => req("/location", { method: "POST", data, token: TOKEN });
  const stop = (session_id) => req("/tracking/stop", { method: "POST", data: { session_id }, token: TOKEN });
  return { sqlite, env, req, start, point, update, stop };
}

test("initial state and database binding", async () => {
  const h = harness();
  try {
    assert.deepEqual((await h.req("/")).body, { status: "ok", database: "connected", vehicle: { vehicle_id: "vehicle-1", is_tracking: 0 } });
    assert.deepEqual((await h.req("/location")).body, { status: "offline" });
    assert.equal((await h.req("/unknown")).status, 404);
    assert.equal((await h.req("/location", { method: "DELETE" })).status, 405);
  } finally { h.sqlite.close(); }
});

test("writes require a valid secret and a current session", async () => {
  const h = harness();
  try {
    for (const path of ["/tracking/start", "/location", "/tracking/stop"]) {
      assert.equal((await h.req(path, { method: "POST" })).status, 401);
      assert.equal((await h.req(path, { method: "POST", token: "wrong-token" })).status, 401);
    }
    const session = await h.start();
    assert.equal((await h.update(h.point(crypto.randomUUID()))).status, 409);
    assert.equal((await h.stop(crypto.randomUUID())).status, 409);
    h.env.TRACKER_TOKEN = undefined;
    assert.equal((await h.req("/tracking/start", { method: "POST", token: TOKEN })).status, 503);
    assert.equal((await h.req("/location")).body.status, "offline");
    assert.ok(session);
  } finally { h.sqlite.close(); }
});

test("location updates overwrite a single row; public reads never expose session IDs", async () => {
  const h = harness();
  try {
    const session = await h.start();
    assert.equal((await h.req("/location")).body.status, "offline");
    const timestamp = Date.now() - 3;
    assert.equal((await h.update(h.point(session, { recorded_at: timestamp }))).status, 200);
    assert.equal((await h.update(h.point(session, { longitude: 7.02, recorded_at: timestamp + 1 }))).status, 200);
    const live = await h.req("/location");
    assert.equal(live.body.status, "live");
    assert.equal(live.body.longitude, 7.02);
    assert.equal(live.body.latitude, 51.45);
    assert.equal(live.body.accuracy_m, 12);
    assert.ok(!("session_id" in live.body));
    assert.equal(h.sqlite.prepare("SELECT COUNT(*) AS count FROM vehicle_locations").get().count, 1);
    assert.equal((await h.update(h.point(session, { recorded_at: timestamp }))).status, 409);
    assert.equal((await h.stop(session)).status, 200);
    assert.deepEqual((await h.req("/location")).body, { status: "offline" });
    assert.equal(h.sqlite.prepare("SELECT latitude FROM vehicle_locations").get().latitude, null);
    assert.equal((await h.update(h.point(session))).status, 409);
  } finally { h.sqlite.close(); }
});

test("validate coordinate range, timestamp, accuracy, JSON body", async () => {
  const h = harness();
  try {
    const session = await h.start();
    const invalid = [
      { latitude: 91 }, { longitude: -181 }, { latitude: "51" },
      { accuracy_m: -1 }, { accuracy_m: null },
      { recorded_at: Date.now() - 46_000 }, { recorded_at: Date.now() + 30_000 },
    ];
    for (const extra of invalid) assert.equal((await h.update(h.point(session, extra))).status, 400);
    assert.equal((await h.update(h.point("bad-session"))).status, 400);
    assert.equal((await h.req("/location", { method: "POST", token: TOKEN, data: { long: "a".repeat(4_000) } })).status, 400);
    assert.equal((await h.req("/location")).body.status, "offline");
  } finally { h.sqlite.close(); }
});

test("stale GPS data is hidden and an old session cannot revive location", async () => {
  const h = harness();
  try {
    const session = await h.start();
    assert.equal((await h.update(h.point(session))).status, 200);
    h.sqlite.prepare("UPDATE vehicle_locations SET updated_at = ?").run(Date.now() - 46_000);
    assert.deepEqual((await h.req("/location")).body, { status: "offline" });
    const newSession = await h.start();
    assert.notEqual(newSession, session);
    assert.equal((await h.update(h.point(session))).status, 409);
    assert.equal((await h.stop(session)).status, 409);
    assert.equal((await h.update(h.point(newSession))).status, 200);
  } finally { h.sqlite.close(); }
});

test("CORS and caching policy", async () => {
  const h = harness();
  try {
    const local = await h.req("/location", { origin: "http://localhost:3000" });
    assert.equal(local.headers.get("Access-Control-Allow-Origin"), "http://localhost:3000");
    assert.equal(local.headers.get("Cache-Control"), "no-store");
    assert.equal((await h.req("/location", { origin: "https://other.invalid" })).headers.get("Access-Control-Allow-Origin"), null);
    const preflight = await h.req("/location", { method: "OPTIONS", origin: "http://localhost:3000" });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("Access-Control-Allow-Methods"), "GET, OPTIONS");
  } finally { h.sqlite.close(); }
});
