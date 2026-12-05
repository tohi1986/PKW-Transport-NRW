"use client";

import { useTranslations } from "next-intl";
import { useVehicleTracking } from "@/components/map/VehicleTrackingProvider";

export default function VehicleTrackingStatus() {
  const t = useTranslations("Layout");
  const { status } = useVehicleTracking();

  const labels = {
    checking: t("trackingChecking"),
    live: t("liveTracking"),
    offline: t("trackingOffline"),
    unavailable: t("trackingUnavailable"),
  };

  return (
    <span
      role="status"
      className={`flex min-w-0 items-center gap-1.5 text-end text-[9px] font-bold tracking-widest ${
        status === "live" ? "text-cyan-400" : "text-amber-400"
      }`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 rounded-full ${
          status === "live" ? "bg-cyan-400 shadow-[0_0_6px_#22d3ee]" : "bg-slate-400"
        }`}
      />
      {labels[status]}
    </span>
  );
}
