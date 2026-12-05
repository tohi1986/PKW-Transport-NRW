# Vehicle location Worker

A Cloudflare Worker and D1 database for the current location of one consenting service vehicle. The site can read the current position; only the private driver app can begin a session, write updates, or stop sharing. A new session clears the previous coordinates. A stopped or stale position is never returned as live.

## Configuration

- Worker: `pkw-location-api`
- D1 binding: `DB` (database `pkw-transport-db`, EU jurisdiction)
- Secret: `TRACKER_TOKEN` (at least 32 characters; generate a private high-entropy secret and rotate any shared token)
- Optional `WEB_ORIGINS`: comma-separated allowed web origins, including the production HTTPS origin when the site is deployed. By default localhost port 3000 is allowed.

Create the database with EU jurisdiction and apply `migrations/0001_vehicle_locations.sql`; it is safe to run on the existing initial database. For dashboard deployment, paste `src/index.mjs` into the Worker code editor and deploy. Keep the dashboard binding and secret configured. Do not copy Cloudflare credentials into Git or the browser bundle.

For later Wrangler deployment, copy `wrangler.example.jsonc` to an ignored `wrangler.jsonc`, enter the actual D1 ID, configure the secret through Cloudflare, and use the correct account. The sample config is not deployable until configured.

## API

| Method | Path | Purpose | Authorization |
| --- | --- | --- | --- |
| GET | `/` | Verify database connection | None |
| GET | `/location` | Read a fresh position or `{"status":"offline"}` | None |
| POST | `/tracking/start` | Create a fresh tracking session | Bearer token |
| POST | `/location` | Send a fresh GPS fix | Bearer token |
| POST | `/tracking/stop` | Stop the active session and clear coordinates | Bearer token |

Start returns a `session_id` UUID. Send JSON with `session_id`, numeric `latitude`, `longitude`, `accuracy_m` (meters), and `recorded_at` (Unix milliseconds at the GPS fix, not at upload). Submit every ~15 seconds. Stop accepts JSON with only `session_id`.

The Worker rejects expired, invalid, duplicate, or out-of-order fixes. It keeps one row per vehicle and considers positions older than 45 seconds offline. If the driver loses connectivity, the last published location expires rather than remaining live. No location history is intentionally collected; D1's built-in recovery may retain prior database states. Public GET data is public, not a private driver-only endpoint; publish a real location only with the driver's informed agreement while sharing is enabled. Do not record locations in logs. CORS is a browser policy, not an authorization boundary.

## Website integration

The Next.js site polls its same-origin `/api/vehicle-location` route every 15 seconds while its tab is visible. The server reads the public Worker endpoint without exposing a tracker token. The header and MapLibre marker share one polling provider. The vehicle marker is removed for offline, stale, malformed, or failed responses. Polling resumes immediately when the tab becomes visible. The map centers on the vehicle when tracking first becomes live (or resumes after an offline response), pulses only when a new GPS update arrives, and offers native fullscreen with a viewport fallback.

The location route is configured in `src/app/api/vehicle-location/route.ts`. For a different deployment, set the server-side `VEHICLE_LOCATION_API_URL` to the public GET endpoint. The previous `NEXT_PUBLIC_VEHICLE_LOCATION_URL` setting remains supported as an upstream override. Do not set a tracker token in the frontend.

The same-origin route works from localhost, mobile test URLs, and the production domain without browser CORS changes. It validates freshness using the server clock, returns only the fields needed by the map, and never caches positions. `WEB_ORIGINS` is only required for other browser clients that call the Worker directly.

Run the frontend response-validation tests with Node.js 24+:

```bash
node --test tests/vehicleTracking.test.mjs
```

## Local tests

From the repository root with Node.js 24+:

```bash
node --test workers/location-api/test/worker.test.mjs
```

Tests use an isolated in-memory SQLite database and synthetic coordinates. They verify authentication, state transitions, session isolation, stale/invalid data rejection, and CORS. These are local API contract and SQL tests, not live Cloudflare integration tests.
