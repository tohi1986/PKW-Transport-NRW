"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  TRACKING_MAX_AGE_MS,
  TRACKING_POLL_INTERVAL_MS,
  VEHICLE_LOCATION_URL,
} from "@/config/map";
import { parsePolledVehicleTracking, type VehicleTracking } from "./vehicleTracking";

type TrackingState = {
  tracking: VehicleTracking;
  pulseStartedAt: number | null;
};

const initialState: TrackingState = {
  tracking: { status: "checking" },
  pulseStartedAt: null,
};

const VehicleTrackingContext = createContext<TrackingState>(initialState);

export function useVehicleTracking() {
  return useContext(VehicleTrackingContext);
}

export default function VehicleTrackingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TrackingState>(initialState);

  useEffect(() => {
    let generation = 0;
    let pollTimer: number | undefined;
    let expiryTimer: number | undefined;
    let request: AbortController | undefined;
    let lastUpdatedAt: number | null = null;
    let pulseStartedAt: number | null = null;

    function publish(tracking: VehicleTracking) {
      if (tracking.status === "live") {
        if (tracking.updatedAt !== lastUpdatedAt) {
          lastUpdatedAt = tracking.updatedAt;
          pulseStartedAt = performance.now();
        }
      } else {
        pulseStartedAt = null;
        if (tracking.status === "offline") lastUpdatedAt = null;
      }

      setState({ tracking, pulseStartedAt });
    }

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
        publish(result);

        if (result.status === "live") {
          expiryTimer = window.setTimeout(() => {
            if (currentGeneration === generation) publish({ status: "offline" });
          }, expiresInMs);
        }
      } catch {
        if (currentGeneration !== generation) return;
        window.clearTimeout(expiryTimer);
        publish({ status: "unavailable" });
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
      publish({ status: "checking" });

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
    <VehicleTrackingContext.Provider value={state}>
      {children}
    </VehicleTrackingContext.Provider>
  );
}
