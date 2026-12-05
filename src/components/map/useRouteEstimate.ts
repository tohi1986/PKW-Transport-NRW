import { useCallback, useEffect, useRef, useState } from "react";
import { parseRouteEstimate, type Coordinates, type RouteEstimate } from "@/lib/routeEstimate";

type ErrorStatus = "vehicle_offline" | "rate_limited" | "no_route" | "unavailable";
type EstimateState =
  | { status: "idle" | "loading" }
  | { status: "ok"; estimate: RouteEstimate }
  | { status: "error"; error: ErrorStatus };

const IDLE: EstimateState = { status: "idle" };
const COOLDOWN_MS = 5_000;
const ESTIMATE_MAX_AGE_MS = 120_000;

export function useRouteEstimate(vehicleLive: boolean) {
  const [state, setState] = useState<EstimateState>(IDLE);
  const activeRequest = useRef<AbortController | null>(null);
  const lastRequestAt = useRef(-Infinity);

  const reset = useCallback(() => {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setState(IDLE);
  }, []);

  useEffect(() => {
    if (!vehicleLive) {
      activeRequest.current?.abort();
      const timer = window.setTimeout(reset, 0);
      return () => window.clearTimeout(timer);
    }
  }, [vehicleLive, reset]);

  useEffect(() => () => activeRequest.current?.abort(), []);

  useEffect(() => {
    if (state.status !== "ok") return;
    const timer = window.setTimeout(reset, ESTIMATE_MAX_AGE_MS);
    return () => window.clearTimeout(timer);
  }, [state, reset]);

  const calculate = useCallback(async (destination: Coordinates) => {
    if (!vehicleLive || activeRequest.current) return;
    if (performance.now() - lastRequestAt.current < COOLDOWN_MS) {
      setState({ status: "error", error: "rate_limited" });
      return;
    }
    lastRequestAt.current = performance.now();

    const controller = new AbortController();
    activeRequest.current = controller;
    setState({ status: "loading" });
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 18_000);
    try {
      const response = await fetch("/api/route-estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination }),
        cache: "no-store",
        signal: controller.signal,
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (response.ok && data.status === "ok") {
        const estimate = parseRouteEstimate(data.estimate);
        if (estimate) {
          setState({ status: "ok", estimate });
          return;
        }
      }
      const error = data.status === "vehicle_offline" || data.status === "rate_limited" || data.status === "no_route"
        ? data.status
        : "unavailable";
      setState({ status: "error", error });
    } catch {
      if (activeRequest.current === controller && (timedOut || !controller.signal.aborted)) {
        setState({ status: "error", error: "unavailable" });
      }
    } finally {
      window.clearTimeout(timeout);
      if (activeRequest.current === controller) activeRequest.current = null;
    }
  }, [vehicleLive]);

  return { state: vehicleLive ? state : IDLE, calculate, reset };
}
