"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { contact } from "@/config/contact";

type ContactOptionsProps = {
  children: ReactNode;
  className?: string;
  triggerClassName: string;
  triggerLabel?: string;
  floating?: boolean;
  callStarted?: boolean;
  onCallAction?: () => void;
};

export default function ContactOptions({
  children,
  className = "",
  triggerClassName,
  triggerLabel,
  floating = false,
  callStarted = false,
  onCallAction,
}: ContactOptionsProps) {
  const t = useTranslations("Contact");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function closeAndRestoreFocus() {
    setOpen(false);
    triggerRef.current?.focus();
  }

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
      className={`relative ${className}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerLabel ?? t("contactOptions")}
        aria-expanded={open}
        aria-controls={panelId}
        data-call-initiated={callStarted ? "true" : undefined}
        onClick={() => setOpen((current) => !current)}
        className={triggerClassName}
      >
        {children}
      </button>

      <div
        id={panelId}
        role="group"
        aria-label={t("contactOptions")}
        hidden={!open}
        className={`absolute bottom-full z-20 mb-3 w-52 max-w-[calc(100vw-3rem)] gap-2 rounded-xl border border-amber-400/40 bg-slate-950/95 p-2 shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md ${floating ? "right-0" : "start-0"} ${open ? "grid" : "hidden"}`}
      >
        <a
          href={contact.phoneHref}
          onClick={() => {
            onCallAction?.();
            closeAndRestoreFocus();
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
          onClick={closeAndRestoreFocus}
          className="inline-flex min-h-12 items-center gap-3 rounded-lg border border-emerald-400/35 bg-emerald-400/10 px-3 py-2 text-sm font-bold text-emerald-400 transition-colors hover:bg-emerald-400/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          <MessageCircle size={21} className="shrink-0" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      </div>

      {floating && (
        <a
          href={contact.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("whatsappAvailable")}
          onClick={closeAndRestoreFocus}
          className="inline-flex min-h-7 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-emerald-400/25 bg-slate-950/95 px-1.5 text-[11px] font-semibold text-emerald-400 shadow-md transition-colors hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          dir="ltr"
        >
          <MessageCircle size={12} className="shrink-0" aria-hidden="true" />
          WhatsApp
        </a>
      )}
    </div>
  );
}
