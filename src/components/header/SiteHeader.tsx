import Navbar from "./Navbar";
import CallButton from "./CallButton";
import VehicleTrackingStatus from "./VehicleTrackingStatus";

export default function SiteHeader() {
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

          <VehicleTrackingStatus />
        </section>
      </div>

      <CallButton />
    </div>
  );
}
