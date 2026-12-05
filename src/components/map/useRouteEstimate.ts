import { useEffect, useRef, useState } from "react";
import { parseRouteEstimate, type Coordinates, type RouteEstimate } from "@/lib/routeEstimate";

type ErrorStatus = "vehicle_offline" | "rate_limited" | "no_route" | "unavailable";
type EstimateState =
  | { status: "idle" | "loading" | "expired" }
  | { status: "ok"; estimate: RouteEstimate }
  | { status: "error"; error: ErrorStatus };

type Snapshot = { destination: Coordinates; state: EstimateState };
const IDLE: EstimateState = { status: "idle" };
const LOADING: EstimateState = { status: "loading" };
const COOLDOWN_MS = 5_000;
const SELECTION_DELAY_MS = 250;
const ESTIMATE_MAX_AGE_MS = 120_000;

export function useRouteEstimate(vehicleLive: boolean, destination: Coordinates | null) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const lastRequestAt = useRef(-Infinity);

  // Only selection or a change in availability triggers routing, not GPS polling.
  useEffect(() => {
    if (!vehicleLive || !destination) {
      const clearTimer = window.setTimeout(() => setSnapshot(null), 0);
      return () => window.clearTimeout(clearTimer);
    }

    const controller = new AbortController();
    let cancelled = false;
    let timeout: number | undefined;
    let expiryTimer: number | undefined;
    let timedOut = false;
    const selected = destination;

    function update(state: EstimateState) {
      if (!cancelled) setSnapshot({ destination: selected, state });
    }

    async function calculate() {
      if (cancelled) return;
      lastRequestAt.current = performance.now();
      update(LOADING);
      timeout = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 18_000);

      try {
        const response = await fetch("/api/route-estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ destination: selected }),
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await response.json();
        if (cancelled) return;
        if (response.ok && data.status === "ok") {
          const estimate = parseRouteEstimate(data.estimate);
          if (estimate) {
            update({ status: "ok", estimate });
            expiryTimer = window.setTimeout(() => update({ status: "expired" }), ESTIMATE_MAX_AGE_MS);
            return;
          }
        }
        const error = data.status === "vehicle_offline" || data.status === "rate_limited" || data.status === "no_route"
          ? data.status
          : "unavailable";
        update({ status: "error", error });
      } catch {
        if (timedOut || !controller.signal.aborted) update({ status: "error", error: "unavailable" });
      } finally {
        window.clearTimeout(timeout);
      }
    }

    // Rapid changes replace the pending destination instead of triggering extra calls.
    const delay = Math.max(SELECTION_DELAY_MS, COOLDOWN_MS - (performance.now() - lastRequestAt.current));
    const startTimer = window.setTimeout(calculate, delay);
    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(startTimer);
      window.clearTimeout(timeout);
      window.clearTimeout(expiryTimer);
    };
  }, [vehicleLive, destination]);

  if (!vehicleLive || !destination) return IDLE;
  return snapshot?.destination === destination ? snapshot.state : LOADING;
}
