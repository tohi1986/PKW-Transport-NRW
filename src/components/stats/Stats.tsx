"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import styles from "./Stats.module.css";

const targets = { experience: 5, interventions: 9000 };
const duration = 2600;
const stepDelay = 120;
const startDelay = 500;
const visibilityThreshold = 0.8;

function countAt(elapsed: number, target: number, delay = 0) {
  const progress = Math.min(1, Math.max(0, (elapsed - delay) / duration));
  const eased = 1 - (1 - progress) ** 2;

  return Math.round(target * eased);
}

export default function Stats() {
  const t = useTranslations("Stats");
  const locale = useLocale();
  const sectionRef = useRef<HTMLElement>(null);

  // The final values are rendered even when JavaScript or motion is disabled.
  const [counts, setCounts] = useState(targets);
  const [phase, setPhase] = useState<"static" | "pending" | "revealed">("static");

  const numberFormat = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  useEffect(() => {
    const section = sectionRef.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!section || motion.matches || !("IntersectionObserver" in window)) {
      return;
    }

    let frame = 0;
    let delayTimer: number | undefined;

    function clearDelay() {
      if (delayTimer !== undefined) {
        window.clearTimeout(delayTimer);
        delayTimer = undefined;
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (motion.matches) return;

        setPhase("pending");

        // Wait until the strip is almost entirely inside the visible area.
        if (entry.intersectionRatio < visibilityThreshold) {
          clearDelay();
          return;
        }

        if (delayTimer !== undefined) return;

        delayTimer = window.setTimeout(() => {
          observer.disconnect();

          if (motion.matches) {
            setPhase("static");
            return;
          }

          setCounts({ experience: 0, interventions: 0 });
          setPhase("revealed");

          const start = performance.now();

          function animate(now: number) {
            const elapsed = now - start;

            setCounts({
              experience: countAt(elapsed, targets.experience),
              interventions: countAt(
                elapsed,
                targets.interventions,
                stepDelay * 2,
              ),
            });

            if (elapsed < duration + stepDelay * 2) {
              frame = requestAnimationFrame(animate);
            }
          }

          frame = requestAnimationFrame(animate);
        }, startDelay);
      },
      { threshold: visibilityThreshold, rootMargin: "0px 0px -64px 0px" },
    );

    function handleMotionChange() {
      if (!motion.matches) return;

      observer.disconnect();
      clearDelay();
      cancelAnimationFrame(frame);
      setCounts(targets);
      setPhase("static");
    }

    observer.observe(section);
    motion.addEventListener("change", handleMotionChange);

    return () => {
      observer.disconnect();
      clearDelay();
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", handleMotionChange);
    };
  }, []);

  const stats = [
    {
      key: "experience",
      number: numberFormat.format(counts.experience),
      suffix: "+",
      finalValue: `${numberFormat.format(targets.experience)}+`,
    },
    {
      key: "availability",
      number: "24",
      suffix: "/7",
      finalValue: "24/7",
    },
    {
      key: "interventions",
      number: numberFormat.format(counts.interventions),
      suffix: "+",
      finalValue: `${numberFormat.format(targets.interventions)}+`,
    },
    {
      key: "international",
      number: "EU",
      suffix: "",
      finalValue: "EU",
    },
  ] as const;

  return (
    <section
      ref={sectionRef}
      aria-label={t("label")}
      className="relative isolate border-y border-amber-400/25 bg-[#020714]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-amber-400/70 to-transparent"
      />

      <dl className="mx-auto grid max-w-6xl grid-cols-4 py-7 sm:px-5 sm:py-10 lg:py-12">
        {stats.map((stat, index) => (
          <div
            key={stat.key}
            className={`flex min-w-0 flex-col items-center justify-start px-1.5 text-center sm:px-5 ${index > 0 ? "border-s border-amber-400/20" : ""} ${phase === "pending" ? styles.pending : phase === "revealed" ? styles.reveal : ""}`}
            style={{ animationDelay: `${index * stepDelay}ms` }}
          >
            <dt className="order-2 mt-2 text-[10px] font-semibold leading-snug text-cyan-400 [overflow-wrap:anywhere] min-[380px]:text-[11px] sm:mt-3 sm:text-sm md:text-base">
              {t(stat.key)}
            </dt>

            <dd className="order-1">
              <span className="sr-only" dir="ltr">
                {stat.finalValue}
              </span>
              <span
                aria-hidden="true"
                dir="ltr"
                className="inline-block whitespace-nowrap text-[clamp(0.95rem,5.25vw,3.75rem)] font-bold leading-none tracking-tight text-amber-400 tabular-nums"
              >
                {stat.number}
                <span className="text-cyan-400">{stat.suffix}</span>
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-cyan-400/35 to-transparent"
      />
    </section>
  );
}
