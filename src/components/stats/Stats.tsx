"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import styles from "./Stats.module.css";

const targets = { experience: 5, interventions: 9000 };
const duration = 1400;
const stepDelay = 100;

function countAt(elapsed: number, target: number, delay = 0) {
  const progress = Math.min(1, Math.max(0, (elapsed - delay) / duration));
  const eased = 1 - (1 - progress) ** 3;

  return Math.round(target * eased);
}

export default function Stats() {
  const t = useTranslations("Stats");
  const locale = useLocale();
  const sectionRef = useRef<HTMLElement>(null);

  // The final values are rendered even when JavaScript or motion is disabled.
  const [counts, setCounts] = useState(targets);
  const [revealed, setRevealed] = useState(false);

  const numberFormat = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  useEffect(() => {
    const section = sectionRef.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!section || motion.matches || !("IntersectionObserver" in window)) {
      return;
    }

    let frame = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        observer.disconnect();

        if (motion.matches) return;

        setRevealed(true);
        setCounts({ experience: 0, interventions: 0 });

        const start = performance.now();

        function animate(now: number) {
          if (motion.matches) {
            setCounts(targets);
            return;
          }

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
      },
      { threshold: 0.25 },
    );

    observer.observe(section);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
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

      <dl className="mx-auto grid max-w-6xl grid-cols-3 py-7 sm:px-5 sm:py-10 lg:py-12">
        {stats.map((stat, index) => (
          <div
            key={stat.key}
            className={`flex min-w-0 flex-col items-center justify-start px-2 text-center sm:px-5 ${index > 0 ? "border-s border-amber-400/20" : ""} ${revealed ? styles.reveal : ""}`}
            style={{ animationDelay: `${index * stepDelay}ms` }}
          >
            <dt className="order-2 mt-2 text-[11px] font-semibold leading-snug text-cyan-400 sm:mt-3 sm:text-sm md:text-base">
              {t(stat.key)}
            </dt>

            <dd className="order-1">
              <span className="sr-only" dir="ltr">
                {stat.finalValue}
              </span>
              <span
                aria-hidden="true"
                dir="ltr"
                className="inline-block whitespace-nowrap text-[clamp(1.4rem,6vw,3.75rem)] font-bold leading-none tracking-tight text-amber-400 tabular-nums"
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
