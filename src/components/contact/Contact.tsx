import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  Clock3,
  MapPin,
  MessageSquare,
  Phone,
  Route,
  Truck,
  Wrench,
} from "lucide-react";
import { contact } from "./contact.data";

export default function Contact() {
  const t = useTranslations("Contact");

  const benefits = [
    { icon: Truck, label: t("benefit1") },
    { icon: Route, label: t("benefit2") },
    { icon: Wrench, label: t("benefit3") },
  ];

  const details = [
    {
      icon: Phone,
      label: t("phoneLabel"),
      value: contact.phoneDisplay,
      href: contact.phoneHref,
    },
    {
      icon: MapPin,
      label: t("locationLabel"),
      value: t("locationValue"),
    },
    {
      icon: Route,
      label: t("areaLabel"),
      value: t("areaValue"),
    },
    {
      icon: Clock3,
      label: t("availabilityLabel"),
      value: t("availabilityValue"),
    },
  ];

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative isolate scroll-mt-24 overflow-hidden border-t border-amber-400/30 bg-[#020714] text-white"
    >
      <div className="mx-auto grid max-w-[1920px] gap-6 px-5 py-16 sm:gap-8 sm:px-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-center md:gap-10 md:py-20 xl:min-h-[clamp(30rem,35.6vw,47rem)] xl:grid-cols-[minmax(0,44fr)_minmax(0,28fr)_minmax(0,28fr)] xl:gap-x-[1.25vw] xl:px-[4vw] xl:py-[clamp(3rem,4vw,5rem)]">
        {/* CTA tekst */}
        <div className="relative z-10 min-w-0 md:col-span-2 xl:col-span-1">
          <div className="mb-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-cyan-400 sm:text-sm">
            <span className="h-px w-8 shrink-0 bg-amber-400 sm:w-12" aria-hidden="true" />
            <span>{t("eyebrow")}</span>
            <span className="h-px w-8 shrink-0 bg-amber-400 sm:w-12" aria-hidden="true" />
          </div>

          <h2
            id="contact-heading"
            className="text-[clamp(2rem,4.5vw,3rem)] font-bold leading-[1.13] tracking-tight xl:text-[clamp(2rem,2.85vw,3.75rem)]"
          >
            <span className="block">{t("headingLead")}</span>
            <span className="block">{t("heading")}</span>
          </h2>

          <p className="mt-5 max-w-3xl text-base leading-relaxed text-amber-400 sm:text-lg xl:text-[clamp(1rem,1.25vw,1.35rem)]">
            {t("description")}
          </p>

          <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            {benefits.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-sm font-bold text-white 2xl:text-base">
                <Icon size={22} className="shrink-0 text-amber-400" aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap xl:gap-4">
            <a
              href={contact.phoneHref}
              className="inline-flex min-h-14 flex-1 items-center justify-center gap-3 rounded-xl bg-amber-400 px-5 py-4 text-center text-base font-bold text-slate-950 shadow-[0_8px_32px_rgba(245,158,11,0.2)] transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 2xl:text-lg"
            >
              <Phone size={23} className="shrink-0" aria-hidden="true" />
              {t("callNow")}
            </a>

            <a
              href={contact.smsHref}
              className="inline-flex min-h-14 flex-1 items-center justify-center gap-3 rounded-xl border border-amber-400 bg-slate-950/60 px-5 py-4 text-center text-base font-bold text-cyan-400 transition-colors hover:bg-amber-400/10 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 2xl:text-lg"
            >
              <MessageSquare size={23} className="shrink-0" aria-hidden="true" />
              {t("sendRequest")}
            </a>
          </div>
        </div>

        {/* Na mobitelu je slika zaseban element; na desktopu je pozadina cijele sekcije. */}
        <div className="relative -mx-5 aspect-[6/5] overflow-hidden sm:-mx-8 sm:aspect-[16/10] md:mx-0 md:aspect-[4/3] md:rounded-2xl md:border md:border-white/10 xl:pointer-events-none xl:absolute xl:inset-0 xl:aspect-auto xl:rounded-none xl:border-0">
          <Image
            src="/images/contact/contact-bg.webp"
            alt=""
            fill
            sizes="(min-width: 1280px) 100vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover object-[62%_50%] xl:object-center rtl:xl:-scale-x-100"
          />
          {/* Na mobitelu se fotografija prirodno stapa s tamnom pozadinom sekcije. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-linear-to-b from-[#020714] to-transparent md:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-[#020714] to-transparent md:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-[#020714]/95 from-0% via-[#020714]/75 via-34% to-transparent to-53% xl:block rtl:bg-linear-to-l"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden bg-linear-to-t from-[#020714]/85 via-transparent to-[#020714]/25 xl:block"
          />
        </div>

        {/* Kontakt kartica */}
        <aside
          aria-label={t("detailsHeading")}
          className="relative z-10 min-w-0 rounded-2xl border border-white/25 bg-[#070c15]/85 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.35)] backdrop-blur-md sm:p-7 xl:col-start-3 xl:p-[clamp(1.25rem,2vw,2.25rem)]"
        >
          <dl className="divide-y divide-white/10">
            {details.map(({ icon: Icon, label, value, href }) => (
              <div key={label} className="flex items-center gap-3 py-4 first:pt-0 last:pb-0 sm:gap-4 2xl:py-5">
                <span
                  aria-hidden="true"
                  className="flex size-12 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-400 2xl:size-14"
                >
                  <Icon size={25} />
                </span>

                <div className="min-w-0">
                  <dt className="mb-1 text-sm font-bold text-white sm:text-base">{label}</dt>
                  <dd className="text-base font-bold text-amber-400 [overflow-wrap:anywhere] xl:text-lg 2xl:text-xl">
                    {href ? (
                      <a
                        href={href}
                        dir="ltr"
                        className="inline-block text-cyan-400 hover:text-cyan-300 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                      >
                        {value}
                      </a>
                    ) : (
                      <span>{value}</span>
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </section>
  );
}
