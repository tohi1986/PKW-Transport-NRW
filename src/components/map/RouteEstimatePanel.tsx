"use client";

import { Clock, Route } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { useRouteEstimate } from "./useRouteEstimate";

type Props = {
  vehicleLive: boolean;
  state: ReturnType<typeof useRouteEstimate>;
};

export default function RouteEstimatePanel({ vehicleLive, state }: Props) {
  const t = useTranslations("Map");
  const format = useFormatter();
  const result = state.status === "ok" ? state.estimate : null;
  const minutes = result ? Math.ceil(result.durationSeconds / 60) : 0;
  const duration = minutes >= 60
    ? t("routeHours", { hours: format.number(Math.floor(minutes / 60)), minutes: format.number(minutes % 60) })
    : t("routeMinutes", { minutes: format.number(minutes) });

  return (
    <div
      data-route-estimate-overlay
      role="status"
      aria-live="polite"
      className="w-fit max-w-full rounded-lg border border-cyan-400/50 bg-slate-950/85 px-3 py-1.5 text-center shadow-[0_0_14px_rgba(34,211,238,0.12)] backdrop-blur-md"
    >
      {!vehicleLive ? (
        <p className="text-[11px] font-semibold text-amber-300">{t("routeOffline")}</p>
      ) : result ? (
        <>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm font-bold sm:text-base">
            <span className="inline-flex items-center gap-1.5 text-amber-400">
              <Route size={16} aria-hidden="true" />
              <span dir="ltr">{format.number(result.distanceMeters / 1000, { maximumFractionDigits: 1 })} km</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-cyan-400">
              <Clock size={16} aria-hidden="true" />
              {duration}
            </span>
          </div>
          <p className="mt-0.5 text-[10px] leading-snug text-slate-200">{t("routeEstimateNote")}</p>
        </>
      ) : state.status === "error" ? (
        <p className="text-[11px] font-semibold text-amber-200">{t(`routeError_${state.error}`)}</p>
      ) : state.status === "expired" ? (
        <p className="text-[11px] font-semibold text-slate-200">{t("routeExpired")}</p>
      ) : (
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
          <Route size={15} aria-hidden="true" /> {t("routeLoading")}
        </p>
      )}
    </div>
  );
}
