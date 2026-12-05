"use client";

import { Route } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { useRouteEstimate } from "./useRouteEstimate";

type Props = {
  vehicleLive: boolean;
  state: ReturnType<typeof useRouteEstimate>["state"];
  onCalculate: () => void;
};

export default function RouteEstimatePanel({ vehicleLive, state, onCalculate }: Props) {
  const t = useTranslations("Map");
  const format = useFormatter();

  if (!vehicleLive) return <p className="mt-1 text-[10px] text-slate-300">{t("routeOffline")}</p>;

  const result = state.status === "ok" ? state.estimate : null;
  const minutes = result ? Math.ceil(result.durationSeconds / 60) : 0;
  const duration = minutes >= 60
    ? t("routeHours", { hours: format.number(Math.floor(minutes / 60)), minutes: format.number(minutes % 60) })
    : t("routeMinutes", { minutes: format.number(minutes) });

  return (
    <div className="mt-1.5 border-t border-cyan-400/25 pt-1.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={state.status === "loading"}
          onClick={onCalculate}
          className="flex min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border border-cyan-400/60 bg-slate-950/60 px-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/15 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <Route size={15} aria-hidden="true" />
          {t(state.status === "loading" ? "routeLoading" : result ? "routeRefresh" : "routeCalculate")}
        </button>
        <div className="min-w-0 text-end text-[11px] leading-snug" role="status" aria-live="polite">
          {result && (
            <>
              <span className="font-bold text-amber-400">{format.number(result.distanceMeters / 1000, { maximumFractionDigits: 1 })} km</span>
              <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
              <span className="font-bold text-cyan-300">{duration}</span>
              <p className="text-[10px] text-slate-200">{t("routeEstimateNote")}</p>
            </>
          )}
          {state.status === "error" && <p className="text-[10px] text-amber-200">{t(`routeError_${state.error}`)}</p>}
        </div>
      </div>
      <p className="mt-1 text-[10px] leading-snug text-slate-300">
        {t("routePrivacy")} <a href="https://www.geoapify.com/privacy-policy/" target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">Geoapify</a>.
        {result && <> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">© OpenStreetMap</a></>}
      </p>
    </div>
  );
}
