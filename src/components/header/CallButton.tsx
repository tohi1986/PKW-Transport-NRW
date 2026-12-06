"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { contact } from "@/config/contact";
import { useVehicleTracking } from "@/components/map/VehicleTrackingProvider";
import { playTrackingPulse } from "@/components/map/trackingPulse";

export default function CallButton() {
  const t = useTranslations("Contact");
  const [callStarted, setCallStarted] = useState(false);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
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

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="fixed bottom-6 right-6 z-50 pointer-events-auto"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={t("contactOptions")}
        aria-expanded={open}
        aria-controls="floating-contact-options"
        data-call-initiated={callStarted ? "true" : undefined}
        onClick={() => setOpen((current) => !current)}
        className="call-button group relative flex h-14 w-14 cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-slate-950 text-cyan-400 border-2 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.6)] hover:shadow-[0_0_30px_rgba(245,158,11,0.9)] backdrop-blur-md transition-all duration-300 hover:bg-slate-900 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400"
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
      </button>

      {open && (
        <div
          id="floating-contact-options"
          role="group"
          aria-label={t("contactOptions")}
          className="absolute right-0 bottom-full mb-3 grid w-52 max-w-[calc(100vw-3rem)] gap-2 rounded-xl border border-amber-400/40 bg-slate-950/95 p-2 shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md"
        >
          <a
            href={contact.phoneHref}
            onClick={() => {
              setCallStarted(true);
              setOpen(false);
              triggerRef.current?.focus();
            }}
            className="inline-flex min-h-12 items-center gap-3 rounded-lg border border-amber-400/45 bg-amber-400 px-3 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <Phone size={20} fill="currentColor" className="shrink-0 text-cyan-700" aria-hidden="true" />
            <span>{t("callNow")}</span>
          </a>
          <a
            href={contact.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              setOpen(false);
              triggerRef.current?.focus();
            }}
            className="inline-flex min-h-12 items-center gap-3 rounded-lg border border-emerald-400/35 bg-emerald-400/10 px-3 py-2 text-sm font-bold text-emerald-400 transition-colors hover:bg-emerald-400/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <MessageCircle size={21} className="shrink-0" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>
      )}
    </div>
  );
}
