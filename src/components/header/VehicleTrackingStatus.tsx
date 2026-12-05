"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useVehicleTracking } from "@/components/map/VehicleTrackingProvider";
import { playTrackingPulse } from "@/components/map/trackingPulse";

export default function VehicleTrackingStatus() {
  const t = useTranslations("Layout");
  const { tracking, pulseStartedAt } = useVehicleTracking();
  const { status } = tracking;
  const dotRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    if (!dot) return;

    if (status === "live" && pulseStartedAt !== null) {
      playTrackingPulse(dot, pulseStartedAt);
    } else {
      dot.classList.remove("is-pulsing");
    }
  }, [status, pulseStartedAt]);

  const labels = {
    checking: t("trackingChecking"),
    live: t("liveTracking"),
    offline: t("trackingOffline"),
    unavailable: t("trackingUnavailable"),
  };

  return (
    <span
      role="status"
      className="flex min-w-0 items-center gap-1.5 text-end text-[9px] font-bold tracking-widest text-amber-400"
    >
      <span
        ref={dotRef}
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-full ${
          status === "live" ? "tracking-live-dot bg-cyan-500 shadow-[0_0_9px_#06b6d4]" : "bg-slate-400"
        }`}
      />
      {labels[status]}
    </span>
  );
}
