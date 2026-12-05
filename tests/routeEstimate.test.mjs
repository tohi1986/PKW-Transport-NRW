import assert from "node:assert/strict";
import { test } from "node:test";
import { createRouteBudget, createRoutingUrl, isCoordinates, parseGeoapifyRoute, parseRouteEstimate } from "../src/lib/routeEstimate.ts";

const geometry = { type: "MultiLineString", coordinates: [[[7.01, 51.45], [7.03, 51.48]]] };
const payload = { type: "FeatureCollection", features: [{ properties: { distance: 4200, distance_units: "meters", time: 510.25 }, geometry }] };

test("GPS points use longitude/latitude order and finite geographic bounds", () => {
  assert.equal(isCoordinates([7.01, 51.45]), true);
  for (const point of [null, [], [7, 91], [181, 50], [NaN, 0], ["7", 51], [7, 51, 0]]) {
    assert.equal(isCoordinates(point), false);
  }
});

test("provider requests use the EU endpoint and correct coordinate order", () => {
  const url = createRoutingUrl([7.01, 51.45], [7.03, 51.48], "test-key");
  assert.equal(url.origin, "https://api-eu.geoapify.com");
  assert.equal(url.searchParams.get("waypoints"), "51.45,7.01|51.48,7.03");
  assert.equal(url.searchParams.get("mode"), "drive");
  assert.equal(url.searchParams.get("apiKey"), "test-key");
});

test("GeoJSON response returns only distance, duration and validated geometry", () => {
  assert.deepEqual(parseGeoapifyRoute(payload), { distanceMeters: 4200, durationSeconds: 510.25, geometry });
  assert.equal(parseGeoapifyRoute({ features: [] }), null);
  assert.equal(parseGeoapifyRoute({ features: [{ ...payload.features[0], properties: { distance: 4, distance_units: "miles", time: 10 } }] }), null);
  assert.equal(parseRouteEstimate({ distanceMeters: -12, durationSeconds: 5, geometry }), null);
  assert.equal(parseRouteEstimate({ distanceMeters: 5, durationSeconds: 3, geometry: { type: "MultiLineString", coordinates: [[[181, 51], [7, 51]]] } }), null);
});

test("the per-instance budget limits bursts and daily consumption", () => {
  const take = createRouteBudget(2, 3);
  assert.equal(take(0), true);
  assert.equal(take(1), true);
  assert.equal(take(2), false);
  assert.equal(take(60_000), true);
  assert.equal(take(120_000), false);
  assert.equal(take(86_400_000), true);
});
