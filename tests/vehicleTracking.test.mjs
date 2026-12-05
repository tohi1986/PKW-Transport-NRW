import assert from "node:assert/strict";
import { test } from "node:test";
import { parseVehicleTracking, parsePolledVehicleTracking } from "../src/components/map/vehicleTracking.ts";

const now = 1_800_000_000_000;
const maxAge = 45_000;
const live = {
  status: "live",
  latitude: 51.45,
  longitude: 7.01,
  recorded_at: now - 2_000,
  updated_at: now - 1_000,
};
const parse = (payload) => parseVehicleTracking(payload, now, maxAge);

test("live position uses MapLibre longitude-latitude order and the oldest timestamp as expiry", () => {
  assert.deepEqual(parse(live), {
    status: "live",
    coordinates: [7.01, 51.45],
    expiresAt: now + 43_000,
    updatedAt: now - 1_000,
    recordedAt: now - 2_000,
  });
});

test("offline responses never retain coordinates", () => {
  assert.deepEqual(parse({ ...live, status: "offline" }), { status: "offline" });
});

test("stale or future-dated locations are hidden", () => {
  for (const timestamps of [
    { recorded_at: now - maxAge },
    { updated_at: now - maxAge - 1 },
    { recorded_at: now + 11_000 },
    { updated_at: now + 11_000 },
  ]) {
    assert.equal(parse({ ...live, ...timestamps }).status, "offline");
  }
});

test("malformed coordinates, timestamps or responses cannot create markers", () => {
  for (const invalid of [
    null, [], {}, { ...live, latitude: "51.45" },
    { ...live, latitude: 91 }, { ...live, longitude: 181 },
    { ...live, longitude: NaN }, { ...live, updated_at: null },
    { ...live, recorded_at: 1.1 }, { ...live, status: "unexpected" },
  ]) {
    assert.equal(parse(invalid).status, "unavailable");
  }
});

test("browser freshness uses the server clock and elapsed network time", () => {
  const response = { ...live, server_time: now };
  assert.deepEqual(parsePolledVehicleTracking(response, 500, maxAge), {
    tracking: parse(live),
    expiresInMs: 42_500,
  });
  assert.deepEqual(parsePolledVehicleTracking(response, 43_000, maxAge), {
    tracking: { status: "offline" },
    expiresInMs: 0,
  });
});

test("browser rejects missing server time and handles offline without coordinates", () => {
  assert.equal(parsePolledVehicleTracking(live, 0, maxAge).tracking.status, "unavailable");
  assert.deepEqual(
    parsePolledVehicleTracking({ status: "offline", server_time: now }, 100, maxAge),
    { tracking: { status: "offline" }, expiresInMs: 0 },
  );
});
