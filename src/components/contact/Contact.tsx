import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  ArrowUpRight,
  Clock3,
  MapPin,
  Phone,
  Route,
  Truck,
  Wrench,
} from "lucide-react";

const phoneHref = "tel:+491772215875";
const phoneDisplay = "+49 177 2215875";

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
      value: phoneDisplay,
      href: phoneHref,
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
      className="relative isolate overflow-hidden border-t border-amber-400/35 bg-[#020714] text-white"
    >
      {/* Stvarna fotografija transporta iz galerije */}
      <Image
        src="/images/gallery/IMG-20261201-WA0024.jpg"
        alt=""
        fill
        sizes="100vw"
        className="pointer-events-none object-cover object-center opacity-55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-r from-[#020714]/98 via-[#020714]/90 to-[#020714]/65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#020714]/90 via-transparent to-[#020714]/45"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.8fr)] lg:items-center lg:gap-16">
        <div>
          <div className="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-amber-400">
            <span className="h-px w-9 shrink-0 bg-amber-400" aria-hidden="true" />
            <span>{t("eyebrow")}</span>
          </div>

          <h2
            id="contact-heading"
            className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl"
          >
            {t("heading")}
          </h2>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-200 md:text-lg">
            {t("description")}
          </p>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
            {benefits.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-sm font-medium text-slate-100">
                <Icon size={19} className="shrink-0 text-amber-400" aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <a
              href={phoneHref}
              className="inline-flex min-h-13 items-center justify-center gap-3 rounded-xl bg-amber-400 px-7 py-3.5 text-base font-extrabold text-slate-950 shadow-[0_8px_32px_rgba(245,158,11,0.22)] transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
            >
              <Phone size={20} aria-hidden="true" />
              {t("callNow")}
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>

            <a
              href="#services"
              className="inline-flex min-h-13 items-center justify-center gap-3 rounded-xl border border-amber-400/70 bg-slate-950/60 px-7 py-3.5 text-base font-bold text-white backdrop-blur-sm transition-colors hover:bg-amber-400/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
            >
              {t("viewServices")}
              <ArrowUpRight size={18} className="text-amber-400" aria-hidden="true" />
            </a>
          </div>
        </div>

        <aside
          aria-label={t("detailsHeading")}
          className="relative overflow-hidden rounded-3xl border border-white/15 bg-slate-950/80 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-amber-400 to-transparent"
          />
          <h3 className="mb-6 text-xl font-extrabold text-white sm:text-2xl">
            {t("detailsHeading")}
          </h3>

          <dl className="divide-y divide-white/10">
            {details.map(({ icon: Icon, label, value, href }) => (
              <div key={label} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400/12 text-amber-400"
                >
                  <Icon size={21} />
                </span>

                <div className="min-w-0">
                  <dt className="mb-1 text-sm font-medium text-slate-300">{label}</dt>
                  <dd className="text-base font-bold text-amber-400 sm:text-lg">
                    {href ? (
                      <a
                        href={href}
                        dir="ltr"
                        className="break-words hover:text-amber-300 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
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
