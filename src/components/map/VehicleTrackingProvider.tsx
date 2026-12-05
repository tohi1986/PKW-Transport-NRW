"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  TRACKING_MAX_AGE_MS,
  TRACKING_POLL_INTERVAL_MS,
  VEHICLE_LOCATION_URL,
} from "@/config/map";
import { parsePolledVehicleTracking, type VehicleTracking } from "./vehicleTracking";

const VehicleTrackingContext = createContext<VehicleTracking>({
  status: "checking",
});

export function useVehicleTracking() {
  return useContext(VehicleTrackingContext);
}

export default function VehicleTrackingProvider({ children }: { children: ReactNode }) {
  const [tracking, setTracking] = useState<VehicleTracking>({ status: "checking" });

  useEffect(() => {
    let generation = 0;
    let pollTimer: number | undefined;
    let expiryTimer: number | undefined;
    let request: AbortController | undefined;

    function clearPending() {
      generation++;
      window.clearTimeout(pollTimer);
      window.clearTimeout(expiryTimer);
      request?.abort();
      request = undefined;
    }

    async function poll() {
      const currentGeneration = generation;
      const startedAt = performance.now();
      const controller = new AbortController();
      request = controller;
      const timeout = window.setTimeout(() => controller.abort(), 8_000);

      try {
        const response = await fetch(VEHICLE_LOCATION_URL, {
          cache: "no-store",
          credentials: "same-origin",
          redirect: "error",
          signal: controller.signal,
        });

        if (!response.ok) throw new Error("Location service unavailable");

        const payload: unknown = await response.json();
        const { tracking: result, expiresInMs } = parsePolledVehicleTracking(
          payload,
          performance.now() - startedAt,
          TRACKING_MAX_AGE_MS,
        );

        if (currentGeneration !== generation) return;

        window.clearTimeout(expiryTimer);
        setTracking(result);

        if (result.status === "live") {
          expiryTimer = window.setTimeout(() => {
            if (currentGeneration === generation) setTracking({ status: "offline" });
          }, expiresInMs);
        }
      } catch {
        if (currentGeneration !== generation) return;
        window.clearTimeout(expiryTimer);
        setTracking({ status: "unavailable" });
      } finally {
        window.clearTimeout(timeout);

        if (currentGeneration === generation) {
          request = undefined;
          pollTimer = window.setTimeout(
            poll,
            Math.max(0, TRACKING_POLL_INTERVAL_MS - (performance.now() - startedAt)),
          );
        }
      }
    }

    function handleVisibilityChange() {
      clearPending();
      setTracking({ status: "checking" });

      if (!document.hidden) void poll();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    if (!document.hidden) void poll();

    return () => {
      clearPending();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <VehicleTrackingContext.Provider value={tracking}>
      {children}
    </VehicleTrackingContext.Provider>
  );
}
