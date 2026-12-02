import Navbar from "./Navbar";
import CallButton from "./CallButton";
import { getTranslations } from "next-intl/server";

export default async function SiteHeader({ locale }: { locale: string }) {
  const t = await getTranslations({
    locale,
    namespace: "Layout",
  });

  return (
    <div className="fixed inset-x-0 top-0 z-50 flex flex-col pointer-events-none">
      <div id="map-header" className="pointer-events-auto">
        <Navbar />

        <section
          className="
            flex items-center justify-between
            border-b border-amber-400/55
            bg-slate-950/25 px-5 py-0.5 backdrop-blur-md
            shadow-[inset_0_1px_0_rgba(251,191,36,0.14),0_0_12px_rgba(245,158,11,0.12)]
          "
        >
          <span className="text-[9px] font-bold tracking-widest text-amber-500">
            24/7 &nbsp;&nbsp;&nbsp; ESSEN
          </span>

          <span className="flex items-center gap-1.5 text-[9px] font-bold tracking-widest text-amber-500">
            {t("liveTracking")}
          </span>
        </section>
      </div>

      <CallButton />
    </div>
  );
}
