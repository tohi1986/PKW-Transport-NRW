import { TRACKING_PULSE_DURATION_MS } from "@/config/map";

export function playTrackingPulse(element: HTMLElement, startedAt: number) {
  const elapsed = Math.max(0, performance.now() - startedAt);

  if (
    elapsed >= TRACKING_PULSE_DURATION_MS ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  // Both the marker and status dot follow the same update timestamp.
  element.classList.remove("is-pulsing");
  element.style.setProperty("--tracking-pulse-duration", `${TRACKING_PULSE_DURATION_MS}ms`);
  element.style.animationDelay = `-${elapsed}ms`;
  void element.offsetWidth;
  element.classList.add("is-pulsing");
}
