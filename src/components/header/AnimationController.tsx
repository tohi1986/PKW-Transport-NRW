"use client";

import { useEffect, type ReactNode } from "react";

const PAUSE = 5000;
const FLAG_ANIMATION_LIMIT = 7;

const sequence = [
  { name: "link1", duration: 2500 },
  { name: "link2", duration: 2500 },
  { name: "flags", duration: 2400 },
  { name: "pause", duration: 1800 },
] as const;

export default function AnimationController({
  children,
}: {
  children: ReactNode;
}) {
  useEffect(() => {
    const root = document.documentElement;
    const motion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let index = 0;
    let flagRuns = 0;
    let timer: ReturnType<typeof setTimeout>;

    const stop = () => {
      clearTimeout(timer);
      root.dataset.animationStage = "pause";
    };

    const run = () => {
      const current = sequence[index];

      if (current.name === "flags") {
        const shouldSpin =
          flagRuns < FLAG_ANIMATION_LIMIT &&
          root.dataset.skipFlagAnimation !== "true";

        if (shouldSpin) flagRuns++;
        root.dataset.animationStage = shouldSpin ? "flags" : "pause";
      } else {
        root.dataset.animationStage = current.name;
      }

      timer = setTimeout(() => {
        root.dataset.animationStage = "pause";

        timer = setTimeout(() => {
          index = (index + 1) % sequence.length;
          run();
        }, PAUSE);
      }, current.duration);
    };

    const sync = () => {
      stop();
      index = 0;

      if (motion.matches || document.hidden) return;

      run();
    };

    sync();

    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);

    return () => {
      stop();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      delete root.dataset.animationStage;
    };
  }, []);

  return children;
}
