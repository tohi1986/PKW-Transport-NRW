# Vehicle route estimate

The map sends a single `POST /api/route-estimate` automatically after a visitor actively chooses a location while tracking is live. A location restored from session storage is not automatically sent. The endpoint fetches a fresh vehicle position and uses Geoapify's EU routing endpoint. Only the two GPS points needed for routing are sent to Geoapify. The app does not add customer locations to D1 or persist the route.

## Local setup

1. Create a Geoapify project and API key.
2. Add `GEOAPIFY_API_KEY=your-key` to `.env.local` (ignored by Git). Restart Next.js.
3. Start the GPS tracker, set a customer pin using GPS, address, or a long press. The route and travel-time overlay appear automatically.
4. Use the small close button in the estimate card to clear the pin and route and recenter on the live vehicle or Essen. Test offline mode and moving the customer pin. An old route must disappear immediately; the latest selected pin automatically triggers a new estimate when the vehicle is live.

The API key is server-only. Never prefix it with `NEXT_PUBLIC_` or include it in the Android app. Rotate exposed keys before public deployment.

## Before production

- Configure `GEOAPIFY_API_KEY` as a secret on the Cloudflare Worker that hosts Next.js.
- Confirm the commercial plan and [Geoapify attribution requirements](https://www.geoapify.com/get-started-with-maps-api/). Monitor the free plan's credit quota; long routes can use multiple credits.
- Configure a shared Cloudflare edge rate-limit rule specifically for `POST /api/route-estimate`. The application has a per-instance request budget and client cooldown, which are not distributed or abuse-proof. Do not rely on these alone for public deployment.
- Review the [Data Processing Agreement](https://www.geoapify.com/data-processing-agreement/) with the client and document the GPS-coordinate disclosure in the site's privacy notice. The EU API endpoint is used; do not log request bodies or full upstream URLs (those contain coordinates and the key).
- The displayed route is an indicative standard-car route, not a dispatch confirmation or an estimate guaranteed to reflect live traffic or towing-specific restrictions. The route is a snapshot from the time of calculation; GPS polling does not recalculate it. It expires after two minutes or immediately when the customer pin changes or vehicle tracking goes offline. Select the location again to refresh the estimate; vehicle GPS polling never triggers a recalculation.

## Checks

`node --test tests/routeEstimate.test.mjs tests/vehicleTracking.test.mjs`

`npm run lint && npm run build`
