import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import styles from "./Hero.module.css";

const sloganKeys = ["slogan1", "slogan2", "slogan3"] as const;

export default function Hero() {
  const t = useTranslations("Hero");
  const tContact = useTranslations("Contact");

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative h-[40svh] min-h-65 w-full overflow-hidden md:h-[45svh]"
    >
      <Image
        src="/images/hero.png"
        alt=""
        loading="eager"
        fill
        sizes="100vw"
        className="object-cover object-bottom scale-[1.4] origin-bottom md:scale-100 md:object-[center_70%]"
      />

      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-slate-950/85 via-slate-950/25 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-5 pt-4 md:px-12 md:pt-12">
        <p className="mb-2 text-xs font-bold text-cyan-400 md:text-sm">
          {t("mapHint")}
        </p>

        <div
          aria-hidden="true"
          className="mt-1 mb-3 h-0.5 w-36 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee] mask-[linear-gradient(to_right,black_0%,black_15%,transparent_100%)]"
        />

        <h1
          id="hero-heading"
          className="max-w-2xl text-2xl font-extrabold leading-tight text-white scale-y-[1.15] md:text-4xl"
        >
          {t("heading")}
        </h1>

        {/* Provide a static alternative to the animated slogans for screen readers. */}
        <p className="sr-only">{t("slogan1")}</p>

        <div
          className="relative mt-2 h-20 max-w-2xl overflow-hidden text-xl font-bold leading-snug text-amber-400 md:h-24 md:text-3xl"
          aria-hidden="true"
        >
          {sloganKeys.map((key) => (
            <p key={key} className={`${styles.slogan} absolute inset-0`}>
              {t(key)}
            </p>
          ))}
        </div>
      </div>
      <p className="pointer-events-none absolute right-2 top-[calc(40svh-1.75rem)] z-10 flex w-22 items-center justify-center gap-1 text-[11px] font-semibold text-emerald-400 drop-shadow-[0_1px_3px_#000] md:top-[calc(45svh-1.75rem)]">
        <span className="sr-only">{tContact("whatsappAvailable")}</span>
        <MessageCircle size={12} aria-hidden="true" />
        <span aria-hidden="true">WhatsApp</span>
      </p>
    </section>
  );
}
