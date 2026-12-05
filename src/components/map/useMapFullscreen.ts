"use client";

import { useEffect, useState, type RefObject } from "react";

type FullscreenMode = "none" | "native" | "viewport";

export function useMapFullscreen(rootRef: RefObject<HTMLDivElement | null>) {
  const [mode, setMode] = useState<FullscreenMode>("none");

  useEffect(() => {
    const root = rootRef.current;

    function handleFullscreenChange() {
      setMode((current) =>
        document.fullscreenElement === root
          ? "native"
          : current === "native" ? "none" : current,
      );
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      if (root && document.fullscreenElement === root) {
        void document.exitFullscreen().catch(() => undefined);
      }
    };
  }, [rootRef]);

  useEffect(() => {
    if (mode !== "viewport") return;

    const root = rootRef.current;
    document.documentElement.classList.add("map-viewport-fullscreen");

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMode("none");
        root?.querySelector<HTMLButtonElement>("[data-fullscreen-toggle]")?.focus();
      } else if (event.key === "Tab" && root) {
        const focusable = Array.from(root.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex="-1"])',
        )).filter((element) => element.getClientRects().length > 0);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (!first || !last) return;

        if (event.shiftKey && (active === first || !root.contains(active))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (active === last || !root.contains(active))) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.documentElement.classList.remove("map-viewport-fullscreen");
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mode, rootRef]);

  async function toggleFullscreen() {
    const root = rootRef.current;
    if (!root) return;

    if (document.fullscreenElement === root) {
      await document.exitFullscreen().catch(() => undefined);
      return;
    }

    if (mode === "viewport") {
      setMode("none");
      return;
    }

    if (document.fullscreenEnabled && root.requestFullscreen) {
      try {
        await root.requestFullscreen();
        return;
      } catch {
        // Fall back to the full browser viewport if native fullscreen is denied.
      }
    }

    if (rootRef.current === root && root.isConnected) setMode("viewport");
  }

  return { mode, toggleFullscreen };
}
