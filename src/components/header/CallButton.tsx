"use client";

import { useEffect, useRef, useState } from "react";
import ContactOptions from "@/components/contact/ContactOptions";
import { useVehicleTracking } from "@/components/map/VehicleTrackingProvider";
import { playTrackingPulse } from "@/components/map/trackingPulse";

export default function CallButton() {
  const [callStarted, setCallStarted] = useState(false);
  const { tracking, pulseStartedAt } = useVehicleTracking();
  const radarRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const radar = radarRef.current;
    if (!radar) return;

    if (!callStarted && tracking.status === "live" && pulseStartedAt !== null) {
      playTrackingPulse(radar, pulseStartedAt);
    } else {
      radar.classList.remove("is-pulsing");
    }
  }, [callStarted, tracking.status, pulseStartedAt]);

  return (
    <div className="pointer-events-auto fixed right-3 bottom-3 z-50">
      <ContactOptions
        floating
        className="flex flex-col items-center gap-1.5"
        callStarted={callStarted}
        onCallAction={() => setCallStarted(true)}
        triggerClassName="call-button group relative flex h-14 w-14 cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-slate-950 text-cyan-400 border-2 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.6)] hover:shadow-[0_0_30px_rgba(245,158,11,0.9)] backdrop-blur-md transition-all duration-300 hover:bg-slate-900 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400"
      >
        <span className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden rounded-xl">
          <span ref={radarRef} aria-hidden="true" className="call-radar-wave size-8 rounded-full border-2 border-cyan-500" />
        </span>

        <span className="call-phone-buzz relative z-10 inline-flex items-center justify-center">
          <span className="call-ring-lines" aria-hidden="true">
            <span className="call-ring-left-top" />
            <span className="call-ring-left-middle" />
            <span className="call-ring-left-bottom" />
            <span className="call-ring-right-top" />
            <span className="call-ring-right-middle" />
            <span className="call-ring-right-bottom" />
          </span>

          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            stroke="currentColor"
            fill="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-7 w-7 animate-[spin_10s_linear_infinite] [animation-delay:0.3s] sm:h-8 sm:w-8 motion-reduce:animate-none"
            aria-hidden="true"
          >
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69a2 2 0 0 1 1.74 2.04Z" />
          </svg>
        </span>
      </ContactOptions>
    </div>
  );
}
